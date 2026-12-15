import { Skeleton, SkeletonList } from "@/components/ui/Skeleton";
import { useState, useEffect, useCallback, useMemo } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import {
  listClients,
  listClientPayments,
  recordClientPayment,
  updateClient,
  getClientLogs,
  createClient,
  listEducationSystems,
  listSuperAdminUsers,
  listAssignableUsers,
  assignClient,
  type ClientListItem,
  type ClientPayment,
  type ActivityLogItem,
  type CreateClientDto,
  type UpdateClientDto,
  type EducationSystemInfo,
  type SuperAdminUser,
  type AssignableUser,
} from "@/lib/super-admin-api";
import {
  getAllClasses,
  type ClassRecord,
} from "@/lib/classes-api";
import { useAuthStore } from "@/store/auth";
import { useNavigate } from "react-router-dom";
import {
  Building2,
  Loader2,
  LogIn,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Plus,
  Activity,
  CheckCircle,
  XCircle,
  ClipboardList,
  X,
  Pencil,
  Save,
  Share2,
  Search,
  Filter,
  UserCheck,
  UserX,
  AlertCircle,
  TrendingUp,
  Info,
  Copy,
  Check,
  MessageCircle,
  Languages,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { ClassDivisionsPicker } from "@/components/ui/ClassDivisionsPicker";
import { toast } from "sonner";
import { ShareMadrasaLinksModal } from "@/components/admin/ShareMadrasaLinksModal";
import {
  buildMadrasaCredentialsText,
  copyTextToClipboard,
  type CreatedMadrasaCredentials,
  type CredentialsLanguage,
} from "@/components/admin/MadrasaCreatedCredentialsModal";

// ── Helpers ────────────────────────────────────────────────────────────────────

const isExpired = (d?: string) => !!d && new Date(d) < new Date();
const fmtDate = (d?: string) =>
  d
    ? new Date(d).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "—";
const fmtCurrency = (n: string | number) =>
  `₹${Number(n).toLocaleString("en-IN")}`;

const STATUS_OPTIONS = ["ACTIVE", "TRIAL", "SUSPENDED", "CANCELLED"] as const;
const STATUS_COLORS: Record<string, string> = {
  ACTIVE: "bg-primary-100 text-primary-700 border-primary-300",
  TRIAL: "bg-blue-100 text-blue-700 border-blue-300",
  SUSPENDED: "bg-amber-100 text-amber-700 border-amber-300",
  CANCELLED: "bg-gray-100 text-gray-600 border-gray-300",
};

// ── Edit Madrasa Drawer ────────────────────────────────────────────────────────

function EditMadrasaDrawer({
  client,
  token,
  onSaved,
  onClose,
}: {
  client: ClientListItem;
  token: string;
  onSaved: (updated: ClientListItem) => void;
  onClose: () => void;
}) {
  const [isMobile, setIsMobile] = useState(() => typeof window !== "undefined" ? window.innerWidth < 768 : true);
  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  const [form, setForm] = useState<UpdateClientDto & { adminIdentifier?: string; password?: string }>({
    name: client.name,
    arabicName: client.arabicName ?? "",
    city: client.city ?? "",
    state: client.state ?? "",
    status: client.status as UpdateClientDto["status"],
    isLoginEnabled: client.isLoginEnabled,
    attendanceMode: client.attendanceMode as UpdateClientDto["attendanceMode"],
    adminIdentifier: client.loginEmail || client.loginPhone || "",
    password: "",
    committieUsername: "",
    committiePassword: "",
    assigneeId: client.assigneeId ?? null,
  });
  const [saving, setSaving] = useState(false);
  const [superUsers, setSuperUsers] = useState<AssignableUser[]>([]);
  const [editDivisions, setEditDivisions] = useState<Record<string, string[]>>({});
  const [existingClasses, setExistingClasses] = useState<ClassRecord[]>([]);
  const [classesLoading, setClassesLoading] = useState(true);
  const [editGradeLevels, setEditGradeLevels] = useState<{ id: string; name: string; level: number }[]>([]);

  useEffect(() => {
    let cancelled = false;
    listAssignableUsers(token)
      .then((res) => {
        if (!cancelled) setSuperUsers(res.data || []);
      })
      .catch(() => {});
    Promise.all([
      getAllClasses(client.id, token),
      client.educationSystemId ? listEducationSystems(token) : Promise.resolve(null),
    ]).then(([classes, sysRes]) => {
      if (cancelled) return;
      setExistingClasses(classes);

      // Build grade level list from the client's education system
      const system = sysRes?.data?.find((s) => s.id === client.educationSystemId);
      const allGradeLevels = (system?.gradeLevels ?? []).sort((a, b) => a.level - b.level);
      setEditGradeLevels(allGradeLevels);

      // Start with all grade levels empty, then fill in existing divisions
      const map: Record<string, string[]> = {};
      for (const gl of allGradeLevels) {
        map[gl.id] = [];
      }
      for (const c of classes) {
        if (c.status !== 'ACTIVE' || !c.gradeLevelId || !c.division) continue;
        if (!map[c.gradeLevelId]) map[c.gradeLevelId] = [];
        map[c.gradeLevelId].push(c.division);
      }
      setEditDivisions(map);
    })
    .catch(() => {})
    .finally(() => setClassesLoading(false));
    return () => { cancelled = true; };
  }, [client.id, token]);

  const set = (k: string, v: any) =>
    setForm((f) => ({ ...f, [k]: v }));

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const handleSave = async () => {
    if (!form.name?.trim()) {
      toast.error("Name is required.");
      return;
    }
    setSaving(true);
    try {
      const gradeLevelIds = Object.keys(editDivisions)
        .filter((id) => (editDivisions[id]?.length ?? 0) > 0);
      const divisions: Record<string, string[]> = {};
      for (const glId of gradeLevelIds) {
        divisions[glId] = editDivisions[glId];
      }
      const dto: UpdateClientDto = {
        name: form.name?.trim(),
        arabicName: form.arabicName?.trim() || undefined,
        city: form.city?.trim() || undefined,
        state: form.state?.trim() || undefined,
        status: form.status,
        isLoginEnabled: form.isLoginEnabled,
        attendanceMode: form.attendanceMode,
        adminIdentifier: form.adminIdentifier?.trim() || undefined,
        password: form.password?.trim() || undefined,
        committieUsername: form.committieUsername?.trim() || undefined,
        committiePassword: form.committiePassword?.trim() || undefined,
        assigneeId: form.assigneeId || null,
        gradeLevelIds: gradeLevelIds.length > 0 ? gradeLevelIds : undefined,
        divisions: Object.keys(divisions).length > 0 ? divisions : undefined,
      };
      const updated = await updateClient(client.id, dto, token);
      const merged: ClientListItem = { ...client, ...updated };
      toast.success("Madrasa updated successfully");
      onSaved(merged);
      setTimeout(onClose, 800);
    } catch (e: unknown) {
      toast.error((e as Error)?.message ?? "Failed to save changes.");
    } finally {
      setSaving(false);
    }
  };

  const inputCls =
    "w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-400 bg-white";
  const labelCls = "text-xs text-gray-500 mb-1.5 block font-medium";
  const sectionCls =
    "text-xs font-bold text-gray-400 uppercase tracking-wide pt-6 pb-2 border-t border-gray-200 mt-8";

  return (
    <>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/40 z-40 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center pointer-events-none md:p-4">
        <motion.div
          initial={isMobile ? { y: "100%", opacity: 1, scale: 1 } : { y: 0, opacity: 0, scale: 0.95 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={isMobile ? { y: "100%", opacity: 1, scale: 1 } : { y: 0, opacity: 0, scale: 0.95 }}
          transition={isMobile ? { type: "spring", damping: 30, stiffness: 300 } : { duration: 0.2 }}
          className={cn(
            "w-full bg-white flex flex-col pointer-events-auto shadow-2xl relative",
            isMobile 
              ? "rounded-t-3xl max-h-[92dvh]" 
              : "rounded-3xl max-w-3xl max-h-[85dvh]"
          )}
        >
        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-gray-100 shrink-0">
          <div>
            <h2 className="text-base font-bold text-gray-900">Edit Madrasa</h2>
            <p className="text-xs text-gray-400 mt-0.5 font-mono">
              {client.slug}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-gray-400 hover:bg-gray-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto flex-1 px-5 py-4 space-y-3 pb-6">
          {/* Basic info */}
          <p className={cn(sectionCls, "border-t-0 mt-0")}>Madrasa Info</p>
          <div>
            <label className={labelCls}>Name *</label>
            <input
              value={form.name ?? ""}
              onChange={(e) => set("name", e.target.value)}
              className={inputCls}
              placeholder="Madrasa name"
            />
          </div>
          <div>
            <label className={labelCls}>Arabic Name</label>
            <input
              value={form.arabicName ?? ""}
              onChange={(e) => set("arabicName", e.target.value)}
              className={inputCls}
              placeholder="Optional"
              dir="rtl"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>City</label>
              <input
                value={form.city ?? ""}
                onChange={(e) => set("city", e.target.value)}
                className={inputCls}
                placeholder="Optional"
              />
            </div>
            <div>
              <label className={labelCls}>State</label>
              <input
                value={form.state ?? ""}
                onChange={(e) => set("state", e.target.value)}
                className={inputCls}
                placeholder="Optional"
              />
            </div>
          </div>

          {/* Assignee Selection */}
          <div>
            <label className={labelCls}>Madrasa Assignee / Account Manager</label>
            <select
              value={form.assigneeId || ""}
              onChange={(e) => setForm((f) => ({ ...f, assigneeId: e.target.value || null }))}
              className={inputCls}
            >
              <option value="">-- No Assignee (Unassigned) --</option>
              {superUsers.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.role?.replace(/_/g, " ")}) - {u.identifier} {u.clientName ? `[${u.clientName}]` : ""}
                </option>
              ))}
            </select>
            {!form.assigneeId && (
              <p className="text-[11px] text-amber-600 mt-1 flex items-center gap-1 font-medium">
                <AlertCircle className="w-3 h-3" />
                Assignee is required for customer success and usage accountability.
              </p>
            )}
          </div>

          {/* Admin Account */}
          <p className={sectionCls}>Admin Account</p>
          <div>
            <label className={labelCls}>Admin Username * (Email or Phone)</label>
            <input
              value={form.adminIdentifier ?? ""}
              onChange={(e) => set("adminIdentifier", e.target.value)}
              className={inputCls}
              placeholder="e.g. admin@darulhuda or 9876543210"
            />
          </div>
          {/* Browser autofill decoy trap to prevent Chrome from auto-injecting credentials */}
          <div style={{ position: "absolute", opacity: 0, height: 0, width: 0, overflow: "hidden", zIndex: -1 }}>
            <input type="text" name="fake_username_trap" tabIndex={-1} autoComplete="username" />
            <input type="password" name="fake_password_trap" tabIndex={-1} autoComplete="current-password" />
          </div>

          <div>
            <label className={labelCls}>Admin Password (leave blank to keep unchanged)</label>
            <input
              type="password"
              name="madrasa_admin_edit_pwd_custom"
              autoComplete="new-password"
              readOnly
              onFocus={(e) => e.target.removeAttribute("readOnly")}
              onMouseDown={(e) => (e.target as HTMLInputElement).removeAttribute("readOnly")}
              value={form.password ?? ""}
              onChange={(e) => set("password", e.target.value)}
              className={inputCls}
              placeholder="New password (optional)"
            />
          </div>

          {/* Committee Account */}
          <p className={sectionCls}>Committee Account</p>
          <div>
            <label className={labelCls}>Committee Username</label>
            <input
              value={form.committieUsername ?? ""}
              onChange={(e) => set("committieUsername", e.target.value)}
              className={inputCls}
              placeholder="e.g. committee.darulhuda"
            />
          </div>
          <div>
            <label className={labelCls}>Committee Password (leave blank to keep unchanged)</label>
            <input
              type="password"
              name="madrasa_committie_edit_pwd_custom"
              autoComplete="new-password"
              readOnly
              onFocus={(e) => e.target.removeAttribute("readOnly")}
              onMouseDown={(e) => (e.target as HTMLInputElement).removeAttribute("readOnly")}
              value={form.committiePassword ?? ""}
              onChange={(e) => set("committiePassword", e.target.value)}
              className={inputCls}
              placeholder="New committee password (optional)"
            />
          </div>

          {/* Status */}
          <p className={sectionCls}>Account Status</p>
          <div className="grid grid-cols-2 gap-2">
            {STATUS_OPTIONS.map((s) => (
              <button
                key={s}
                onClick={() => set("status", s)}
                className={cn(
                  "py-2 px-3 rounded-xl text-xs font-semibold border transition-all text-left",
                  form.status === s
                    ? STATUS_COLORS[s]
                    : "bg-gray-50 border-gray-200 text-gray-500 hover:bg-gray-100",
                )}
              >
                {s}
              </button>
            ))}
          </div>

          {/* Settings */}
          <p className={sectionCls}>Settings</p>

          {/* Login toggle */}
          <div className="flex items-center justify-between bg-gray-50 rounded-2xl px-4 py-3 border border-gray-100">
            <div>
              <p className="text-sm font-semibold text-gray-800">
                Login Access
              </p>
              <p className="text-xs text-gray-400 mt-0.5">
                Allow users to log in to this madrasa
              </p>
            </div>
            <button
              onClick={() => set("isLoginEnabled", !form.isLoginEnabled)}
              className={cn(
                "relative w-12 h-6 rounded-full transition-colors duration-200 shrink-0",
                form.isLoginEnabled ? "bg-primary-500" : "bg-gray-300",
              )}
            >
              <span
                className={cn(
                  "absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform duration-200",
                  form.isLoginEnabled ? "translate-x-6" : "translate-x-0",
                )}
              />
            </button>
          </div>

          {/* Attendance mode toggle */}
          <div className="bg-gray-50 rounded-2xl px-4 py-3 border border-gray-100">
            <p className="text-sm font-semibold text-gray-800 mb-2">
              Attendance Mode
            </p>
            <div className="flex gap-2">
              {(["CLASS_BASED", "PERIOD_BASED"] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => set("attendanceMode", m)}
                  className={cn(
                    "flex-1 py-2 rounded-xl text-xs font-semibold border transition-all",
                    form.attendanceMode === m
                      ? "bg-primary-600 border-primary-600 text-white"
                      : "bg-white border-gray-200 text-gray-600 hover:bg-gray-100",
                  )}
                >
                  {m === "CLASS_BASED" ? "Class Based" : "Period Based"}
                </button>
              ))}
            </div>
          </div>

          {/* Classes */}
          <p className={sectionCls}>Classes</p>

          {classesLoading ? (
            <div className="space-y-2 py-2"><Skeleton className="h-4 w-20" /><Skeleton className="h-10 w-full rounded-xl" /></div>
          ) : (
            <ClassDivisionsPicker
              value={editDivisions}
              onChange={setEditDivisions}
              gradeLevels={editGradeLevels}
              emptyLabel="No syllabus assigned. Set an education system in madrasa settings."
            />
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-gray-100 shrink-0 flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-3 text-sm font-semibold text-gray-500 bg-gray-100 rounded-2xl hover:bg-gray-200 transition-all"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex-1 flex items-center justify-center gap-2 py-3 text-sm font-semibold bg-primary-600 text-white rounded-2xl hover:bg-primary-700 disabled:opacity-60 transition-all"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Saving…
              </>
            ) : (
              <>
                <Save className="w-4 h-4" /> Save Changes
              </>
            )}
          </button>
        </div>
      </motion.div>
      </div>
    </>
  );
}

// ── Client Detail Panel (payments + logs) ─────────────────────────────────────

function ClientDetail({
  client,
  token,
}: {
  client: ClientListItem;
  token: string;
}) {
  const [tab, setTab] = useState<"payments" | "logs">("payments");
  const [payments, setPayments] = useState<ClientPayment[]>([]);
  const [logs, setLogs] = useState<ActivityLogItem[]>([]);
  const [loadingP, setLoadingP] = useState(false);
  const [loadingL, setLoadingL] = useState(false);
  const [showAddPayment, setShowAddPayment] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    amount: "",
    paidAt: new Date().toISOString().slice(0, 10),
    periodStart: new Date().toISOString().slice(0, 10),
    periodEnd: new Date(Date.now() + 365 * 86400000).toISOString().slice(0, 10),
    method: "CASH",
    reference: "",
    notes: "",
  });

  const loadPayments = useCallback(() => {
    setLoadingP(true);
    listClientPayments(client.id, token)
      .then((r) => setPayments(r.data))
      .catch(() => {})
      .finally(() => setLoadingP(false));
  }, [client.id, token]);

  const loadLogs = useCallback(() => {
    setLoadingL(true);
    getClientLogs(client.id, token)
      .then((r) => setLogs(r.data))
      .catch(() => {})
      .finally(() => setLoadingL(false));
  }, [client.id, token]);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  const handleTabChange = (t: "payments" | "logs") => {
    setTab(t);
    if (t === "logs" && logs.length === 0) loadLogs();
  };

  const handleRecordPayment = async () => {
    if (!form.amount || Number(form.amount) <= 0) return;
    setSaving(true);
    try {
      await recordClientPayment(
        client.id,
        {
          amount: Number(form.amount),
          paidAt: form.paidAt,
          periodStart: form.periodStart,
          periodEnd: form.periodEnd,
          method: form.method || undefined,
          reference: form.reference || undefined,
          notes: form.notes || undefined,
        },
        token,
      );
      setShowAddPayment(false);
      setForm((f) => ({ ...f, amount: "", reference: "", notes: "" }));
      loadPayments();
    } catch {
      // silent — payment errors shown by lack of new entry
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mt-3 bg-gray-50 rounded-2xl p-4 border border-gray-100">
      {/* Subscription status row */}
      <div className="flex items-center gap-2 mb-3 text-xs text-gray-500">
        <ClipboardList className="w-3.5 h-3.5 text-gray-400" />
        Subscription: {fmtDate(client.subscriptionStart)} →{" "}
        {fmtDate(client.subscriptionEnd)}
        {isExpired(client.subscriptionEnd) && (
          <span className="text-red-500 font-semibold">EXPIRED</span>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-3">
        {(["payments", "logs"] as const).map((t) => (
          <button
            key={t}
            onClick={() => handleTabChange(t)}
            className={cn(
              "px-3 py-1.5 rounded-lg text-xs font-semibold transition-all capitalize",
              tab === t
                ? "bg-white border border-gray-200 text-gray-800 shadow-sm"
                : "text-gray-400 hover:text-gray-600",
            )}
          >
            {t === "payments" ? "Payments" : "Activity Logs"}
          </button>
        ))}
        {tab === "payments" && (
          <button
            onClick={() => setShowAddPayment((s) => !s)}
            className="ml-auto flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-primary-600 text-white hover:bg-primary-700 transition-all"
          >
            <Plus className="w-3.5 h-3.5" /> Record Payment
          </button>
        )}
      </div>

      {/* Add payment form */}
      <AnimatePresence>
        {tab === "payments" && showAddPayment && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="bg-white rounded-xl p-4 border border-primary-100 mb-3 overflow-hidden"
          >
            <p className="text-xs font-semibold text-gray-600 mb-3">
              Record Subscription Payment
            </p>
            <div className="grid grid-cols-2 gap-3 mb-3">
              <div>
                <label className="text-xs text-gray-500 mb-1 block">
                  Amount (₹) *
                </label>
                <input
                  type="number"
                  min="0"
                  value={form.amount}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, amount: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-400"
                  placeholder="e.g. 2999"
                />
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1 block">
                  Paid On *
                </label>
                <input
                  type="date"
                  value={form.paidAt}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, paidAt: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-400"
                />
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1 block">
                  Period Start *
                </label>
                <input
                  type="date"
                  value={form.periodStart}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, periodStart: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-400"
                />
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1 block">
                  Period End *
                </label>
                <input
                  type="date"
                  value={form.periodEnd}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, periodEnd: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-400"
                />
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1 block">
                  Method
                </label>
                <select
                  value={form.method}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, method: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-400 bg-white"
                >
                  {["CASH", "BANK_TRANSFER", "UPI", "CHEQUE", "OTHER"].map(
                    (m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ),
                  )}
                </select>
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1 block">
                  Reference / Receipt #
                </label>
                <input
                  type="text"
                  value={form.reference}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, reference: e.target.value }))
                  }
                  placeholder="Optional"
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-400"
                />
              </div>
            </div>
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setShowAddPayment(false)}
                className="px-4 py-2 text-xs font-semibold text-gray-500 hover:text-gray-700 rounded-lg hover:bg-gray-50 transition-all"
              >
                Cancel
              </button>
              <button
                onClick={handleRecordPayment}
                disabled={saving || !form.amount}
                className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-all disabled:opacity-60"
              >
                {saving ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Plus className="w-3.5 h-3.5" />
                )}
                Save Payment
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Payments tab */}
      {tab === "payments" &&
        (loadingP ? (
          <SkeletonList count={3} className="py-3" />
        ) : payments.length === 0 ? (
          <p className="text-xs text-gray-400 text-center py-4">
            No payments recorded yet.
          </p>
        ) : (
          <div className="space-y-2">
            {payments.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between bg-white rounded-xl px-4 py-3 border border-gray-100"
              >
                <div>
                  <p className="text-sm font-bold text-primary-700">
                    {fmtCurrency(p.amount)}
                  </p>
                  <p className="text-xs text-gray-400">
                    {fmtDate(p.paidAt)} · {p.method ?? "—"}
                  </p>
                  {p.reference && (
                    <p className="text-xs text-gray-400">Ref: {p.reference}</p>
                  )}
                </div>
                <div className="text-right">
                  <p className="text-xs font-semibold text-gray-600">
                    {fmtDate(p.periodStart)}
                  </p>
                  <p className="text-xs text-gray-400">
                    to {fmtDate(p.periodEnd)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        ))}

      {/* Logs tab */}
      {tab === "logs" &&
        (loadingL ? (
          <SkeletonList count={3} className="py-3" />
        ) : logs.length === 0 ? (
          <p className="text-xs text-gray-400 text-center py-4">
            No activity yet.
          </p>
        ) : (
          <div className="space-y-1.5 max-h-72 overflow-y-auto">
            {logs.map((log) => (
              <div
                key={log.id}
                className="flex items-start gap-3 bg-white rounded-xl px-3 py-2.5 border border-gray-100"
              >
                <div className="w-1.5 h-1.5 rounded-full bg-primary-400 mt-1.5 shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-semibold text-gray-800">
                      {log.action}
                    </span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-gray-100 text-gray-500 font-medium">
                      {log.actorType}
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-400 leading-tight mt-0.5">
                    {log.actorName ?? log.actorId.slice(0, 16)} ·{" "}
                    {new Date(log.createdAt).toLocaleString("en-IN")}
                  </p>
                </div>
              </div>
            ))}
          </div>
        ))}
    </div>
  );
}

// ── New Madrasa Drawer ─────────────────────────────────────────────────────────

const emptyForm: CreateClientDto = {
  name: "",
  slug: "",
  arabicName: "",
  city: "",
  state: "",
  attendanceMode: "CLASS_BASED",
  adminName: "",
  adminIdentifier: "",
  adminPassword: "",
  committieUsername: "",
  committiePassword: "",
  status: "ACTIVE",
  isLoginEnabled: true,
  assigneeId: "",
};

function slugify(s: string) {
  return s
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .slice(0, 40);
}

function generateRandomPassword(length = 10) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  let result = "";
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

function NewMadrasaDrawer({
  token,
  onCreated,
  onClose,
}: {
  token: string;
  onCreated: (c: ClientListItem) => void;
  onClose: () => void;
}) {
  const [isMobile, setIsMobile] = useState(() => typeof window !== "undefined" ? window.innerWidth < 768 : true);
  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  const [form, setForm] = useState<CreateClientDto>(() => ({
    ...emptyForm,
    committiePassword: generateRandomPassword(),
  }));
  const [glDivisions, setGlDivisions] = useState<Record<string, string[]>>({});
  const [autoCreateClassTeacher, setAutoCreateClassTeacher] = useState(false);
  const [teacherAssignedClasses, setTeacherAssignedClasses] = useState<{ gradeLevelId: string; division: string }[]>([]);
  const [saving, setSaving] = useState(false);
  const [eduSystems, setEduSystems] = useState<EducationSystemInfo[]>([]);
  const [systemsLoading, setSystemsLoading] = useState(true);
  const [selectedSystem, setSelectedSystem] = useState<EducationSystemInfo | null>(null);
  const [superUsers, setSuperUsers] = useState<AssignableUser[]>([]);
  const [createdCredentials, setCreatedCredentials] = useState<CreatedMadrasaCredentials | null>(null);
  const [credentialsLang, setCredentialsLang] = useState<CredentialsLanguage>("en");
  const [credentialsCopied, setCredentialsCopied] = useState(false);

  const credentialsText = useMemo(() => {
    if (!createdCredentials) return "";
    return buildMadrasaCredentialsText(createdCredentials, credentialsLang);
  }, [createdCredentials, credentialsLang]);

  useEffect(() => {
    listAssignableUsers(token)
      .then((res) => setSuperUsers(res.data || []))
      .catch(() => {});
  }, [token]);

  useEffect(() => {
    listEducationSystems(token)
      .then((res) => setEduSystems(res.data))
      .catch(() => {})
      .finally(() => setSystemsLoading(false));
  }, [token]);

  const set = (k: keyof CreateClientDto, v: string) => {
    setForm((f) => {
      const next = { ...f, [k]: v };
      if (k === "name") next.slug = slugify(v);
      if (k === "adminIdentifier") next.committieUsername = v;
      return next;
    });
  };

  const enabledClasses = useMemo(() => {
    const list: { gradeLevelId: string; division: string; label: string }[] = [];
    for (const gl of selectedSystem?.gradeLevels ?? []) {
      const divs = glDivisions[gl.id] ?? [];
      for (const div of divs) {
        list.push({ gradeLevelId: gl.id, division: div, label: `${gl.name} ${div}` });
      }
    }
    return list;
  }, [selectedSystem, glDivisions]);

  const toggleTeacherClass = (gradeLevelId: string, division: string) => {
    setTeacherAssignedClasses((prev) => {
      const exists = prev.some((c) => c.gradeLevelId === gradeLevelId && c.division === division);
      if (exists) {
        return prev.filter((c) => !(c.gradeLevelId === gradeLevelId && c.division === division));
      }
      return [...prev, { gradeLevelId, division }];
    });
  };

  const handleSystemSelect = (sysId: string) => {
    const sys = eduSystems.find((s) => s.id === sysId) ?? null;
    setSelectedSystem(sys);
    setForm((f) => ({ ...f, educationSystemId: sysId }));
    setGlDivisions({});
  };

  const handleSubmit = async () => {
    if (
      !form.name ||
      !form.slug ||
      !form.adminName ||
      !form.adminIdentifier ||
      !form.adminPassword
    ) {
      toast.error("Please fill in all required fields.");
      return;
    }
    setSaving(true);
    try {
      const gradeLevelIds = Object.keys(glDivisions)
        .filter((id) => (glDivisions[id]?.length ?? 0) > 0);
      const divisions: Record<string, string[]> = {};
      for (const glId of gradeLevelIds) {
        divisions[glId] = glDivisions[glId];
      }
      const validTeacherClasses = autoCreateClassTeacher
        ? teacherAssignedClasses.filter((tc) =>
            enabledClasses.some(
              (ec) => ec.gradeLevelId === tc.gradeLevelId && ec.division === tc.division,
            ),
          )
        : undefined;
      const payload = {
        ...form,
        committieUsername: form.committieUsername?.trim() || form.adminIdentifier,
        assigneeId: form.assigneeId?.trim() || undefined,
        educationSystemId: selectedSystem?.id,
        gradeLevelIds: gradeLevelIds.length > 0 ? gradeLevelIds : undefined,
        divisions: Object.keys(divisions).length > 0 ? divisions : undefined,
        autoCreateClassTeacher: autoCreateClassTeacher || undefined,
        teacherAssignedClasses:
          validTeacherClasses && validTeacherClasses.length > 0
            ? validTeacherClasses
            : undefined,
      };
      const created = await createClient(payload, token);
      const credentials: CreatedMadrasaCredentials = {
        madrasaName: created.name,
        slug: created.slug,
        sadrUsername: form.adminIdentifier,
        sadrPassword: form.adminPassword,
        committeeUsername: payload.committieUsername,
        committeePassword: form.committiePassword ?? "",
        autoCreateClassTeacher,
        teacherUsername: autoCreateClassTeacher ? form.adminIdentifier : undefined,
        teacherPassword: autoCreateClassTeacher ? form.adminPassword : undefined,
      };
      const copied = await copyTextToClipboard(
        buildMadrasaCredentialsText(credentials, "en"),
      );
      if (!form.assigneeId) {
        toast.warning(
          copied
            ? "Madrasa created & details copied. Note: Assignee is required for account usage monitoring."
            : "Madrasa created. Note: Assignee is required for account usage monitoring.",
        );
      } else {
        toast.success(
          copied
            ? "Madrasa created successfully & login details copied to clipboard."
            : "Madrasa created successfully with assignee.",
        );
      }
      setCreatedCredentials(credentials);
      setCredentialsLang("en");
      setCredentialsCopied(copied);
      onCreated(created);
    } catch (e: unknown) {
      toast.error((e as Error)?.message ?? "Failed to create madrasa.");
    } finally {
      setSaving(false);
    }
  };

  const inputCls =
    "w-full px-3 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-400";
  const labelCls = "text-xs text-gray-500 mb-1 block font-medium";

  return (
    <>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/40 z-40 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center pointer-events-none md:p-4">
        <motion.div
          initial={isMobile ? { y: "100%", opacity: 1, scale: 1 } : { y: 0, opacity: 0, scale: 0.95 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={isMobile ? { y: "100%", opacity: 1, scale: 1 } : { y: 0, opacity: 0, scale: 0.95 }}
          transition={isMobile ? { type: "spring", damping: 30, stiffness: 300 } : { duration: 0.2 }}
          className={cn(
            "w-full bg-white flex flex-col pointer-events-auto shadow-2xl relative",
            isMobile 
              ? "rounded-t-3xl max-h-[90dvh]" 
              : "rounded-3xl max-w-3xl max-h-[85dvh]"
          )}
        >
        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-gray-100 shrink-0">
          {createdCredentials ? (
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-primary-100 text-primary-700 flex items-center justify-center">
                <CheckCircle className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-gray-900">
                  Madrasa Created Successfully
                </h2>
                <p className="text-xs text-gray-500 font-medium">
                  {createdCredentials.madrasaName}{" "}
                  <span className="font-mono text-gray-400">
                    ({createdCredentials.slug})
                  </span>
                </p>
              </div>
            </div>
          ) : (
            <h2 className="text-base font-bold text-gray-900">
              Add New Madrasa
            </h2>
          )}
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-gray-400 hover:bg-gray-100 transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {createdCredentials ? (
          <>
            {/* Language Switcher Tabs */}
            <div className="px-5 pt-4 pb-2 flex items-center justify-between gap-3 shrink-0">
              <div className="inline-flex items-center gap-1 p-1 bg-gray-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => {
                    setCredentialsLang("en");
                    setCredentialsCopied(false);
                  }}
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer",
                    credentialsLang === "en"
                      ? "bg-white text-gray-900 shadow-xs"
                      : "text-gray-500 hover:text-gray-700",
                  )}
                >
                  <Languages className="w-3.5 h-3.5" />
                  English
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCredentialsLang("ml");
                    setCredentialsCopied(false);
                  }}
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer",
                    credentialsLang === "ml"
                      ? "bg-white text-gray-900 shadow-xs"
                      : "text-gray-500 hover:text-gray-700",
                  )}
                >
                  <Languages className="w-3.5 h-3.5" />
                  മലയാളം
                </button>
              </div>

              {credentialsCopied && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary-700 bg-primary-50 border border-primary-200 px-2.5 py-1 rounded-full">
                  <Check className="w-3.5 h-3.5" />
                  Copied to clipboard
                </span>
              )}
            </div>

            {/* Scrollable Credentials Text */}
            <div className="overflow-y-auto flex-1 px-5 py-3">
              <div className="bg-gray-50 border border-gray-200 rounded-2xl p-4">
                <pre className="whitespace-pre-wrap break-words font-sans text-xs sm:text-sm text-gray-800 leading-relaxed select-all">
                  {credentialsText}
                </pre>
              </div>
            </div>

            {/* Footer */}
            <div className="px-5 py-4 border-t border-gray-100 shrink-0 flex flex-wrap gap-2.5 items-center justify-between">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 text-xs font-semibold text-gray-500 bg-gray-100 hover:bg-gray-200 rounded-xl transition-all cursor-pointer"
              >
                Close
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await copyTextToClipboard(credentialsText);
                    if (ok) {
                      setCredentialsCopied(true);
                      toast.success(
                        credentialsLang === "ml"
                          ? "വിവരങ്ങൾ ക്ലിപ്പ്ബോർഡിലേക്ക് പകർത്തി!"
                          : "Details copied to clipboard!",
                      );
                    } else {
                      toast.error("Failed to copy details");
                    }
                  }}
                  className="flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold bg-white border border-gray-200 hover:bg-gray-100 text-gray-700 rounded-xl transition-colors shadow-xs cursor-pointer"
                >
                  {credentialsCopied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-primary-600" />
                      <span className="text-primary-600">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-gray-500" />
                      <span>Copy All</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    window.open(
                      `https://wa.me/?text=${encodeURIComponent(credentialsText)}`,
                      "_blank",
                    );
                  }}
                  className="flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold bg-primary-600 hover:bg-primary-700 text-white rounded-xl transition-all shadow-xs cursor-pointer"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  Share via WhatsApp
                </button>
              </div>
            </div>
          </>
        ) : (
        <>
        {/* Scrollable body */}
        <div className="overflow-y-auto flex-1 px-5 py-4 space-y-3 pb-6">
          <div className="space-y-3">
            <p className="text-xs font-bold text-gray-500 uppercase tracking-wide border-t border-gray-100 pt-6 mt-8">
              Madrasa Info
            </p>
            <div>
              <label className={labelCls}>Name *</label>
              <input
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                className={inputCls}
                placeholder="e.g. Smart Madrasa"
              />
            </div>
            <div>
              <label className={labelCls}>Slug * (URL identifier)</label>
              <input
                value={form.slug}
                onChange={(e) => set("slug", e.target.value)}
                className={inputCls}
                placeholder="e.g. smart-madrasa"
              />
            </div>
            <div>
              <label className={labelCls}>Arabic Name</label>
              <input
                value={form.arabicName}
                onChange={(e) => set("arabicName", e.target.value)}
                className={inputCls}
                placeholder="Optional"
                dir="rtl"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>City</label>
                <input
                  value={form.city}
                  onChange={(e) => set("city", e.target.value)}
                  className={inputCls}
                  placeholder="Optional"
                />
              </div>
              <div>
                <label className={labelCls}>State</label>
                <input
                  value={form.state}
                  onChange={(e) => set("state", e.target.value)}
                  className={inputCls}
                  placeholder="Optional"
                />
              </div>
            </div>
            <div>
              <label className={labelCls}>Attendance Mode</label>
              <div className="flex gap-2">
                {(["CLASS_BASED", "PERIOD_BASED"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() =>
                      setForm((f) => ({ ...f, attendanceMode: m }))
                    }
                    className={cn(
                      "flex-1 py-2 text-xs font-semibold rounded-xl border transition-all",
                      form.attendanceMode === m
                        ? "bg-primary-600 border-primary-600 text-white"
                        : "bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100",
                    )}
                  >
                    {m === "CLASS_BASED" ? "Class Based" : "Period Based"}
                  </button>
                ))}
              </div>
            </div>

            {/* Status */}
            <div>
              <label className={labelCls}>Account Status</label>
              <div className="grid grid-cols-2 gap-2">
                {STATUS_OPTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, status: s }))}
                    className={cn(
                      "py-2 px-3 rounded-xl text-xs font-semibold border transition-all text-left",
                      form.status === s
                        ? STATUS_COLORS[s]
                        : "bg-gray-50 border-gray-200 text-gray-500 hover:bg-gray-100",
                    )}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {/* Settings */}
            <div>
              <label className={labelCls}>Settings</label>
              <div className="flex items-center justify-between bg-gray-50 rounded-2xl px-4 py-3 border border-gray-100">
                <div>
                  <p className="text-sm font-semibold text-gray-800">
                    Login Access
                  </p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    Allow users to log in to this madrasa
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, isLoginEnabled: !f.isLoginEnabled }))}
                  className={cn(
                    "relative w-12 h-6 rounded-full transition-colors duration-200 shrink-0",
                    form.isLoginEnabled ? "bg-primary-500" : "bg-gray-300",
                  )}
                >
                  <span
                    className={cn(
                      "absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform duration-200",
                      form.isLoginEnabled ? "translate-x-6" : "translate-x-0",
                    )}
                  />
                </button>
              </div>
            </div>

            {/* Syllabus */}
            <p className="text-xs font-bold text-gray-500 uppercase tracking-wide border-t border-gray-100 pt-6 mt-8">
              Syllabus
            </p>
            <div>
              <label className={labelCls}>Education System *</label>
              <select
                value={selectedSystem?.id ?? ""}
                onChange={(e) => {
                  const sys = eduSystems.find((s) => s.id === e.target.value) ?? null;
                  setSelectedSystem(sys);
                  setForm((f) => ({ ...f, educationSystemId: sys?.id }));
                  setGlDivisions({});
                }}
                className={inputCls}
                disabled={systemsLoading}
              >
                <option value="">
                  {systemsLoading ? "Loading..." : "Select education system"}
                </option>
                {eduSystems.map((sys) => (
                  <option key={sys.id} value={sys.id}>
                    {sys.name} ({sys.code})
                  </option>
                ))}
              </select>
            </div>

            {/* Classes */}
            <p className="text-xs font-bold text-gray-500 uppercase tracking-wide border-t border-gray-100 pt-6 mt-8">
              Classes
            </p>

            <ClassDivisionsPicker
              value={glDivisions}
              onChange={setGlDivisions}
              gradeLevels={selectedSystem?.gradeLevels ?? []}
            />

            <p className="text-xs font-bold text-gray-500 uppercase tracking-wide border-t border-gray-100 pt-6 mt-8">
              Account Ownership & Assignee
            </p>
            <div>
              <label className={labelCls}>
                Assigned Team Member <span className="text-amber-600 font-normal">(Default: Unassigned · Assignee required for usage tracking)</span>
              </label>
              <select
                value={form.assigneeId || ""}
                onChange={(e) => set("assigneeId", e.target.value)}
                className={inputCls}
              >
                <option value="">-- No Assignee (Default: Unassigned) --</option>
                {superUsers.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.role?.replace(/_/g, " ")}) - {u.identifier} {u.clientName ? `[${u.clientName}]` : ""}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-gray-500 mt-1">
                Every madrasa requires an internal assigned owner for product adoption, customer success, and usage tracking.
              </p>
            </div>

            <p className="text-xs font-bold text-gray-500 uppercase tracking-wide border-t border-gray-100 pt-6 mt-8">
              Admin Account
            </p>
            <div>
              <label className={labelCls}>Admin Name *</label>
              <input
                value={form.adminName}
                onChange={(e) => set("adminName", e.target.value)}
                className={inputCls}
                placeholder="e.g. Muhammad Ali"
              />
            </div>
            <div>
              <label className={labelCls}>Admin Phone Number *</label>
              <input
                value={form.adminIdentifier}
                onChange={(e) => set("adminIdentifier", e.target.value)}
                className={inputCls}
                placeholder="e.g. 9876543210"
              />
            </div>
            {/* Browser autofill decoy trap to prevent Chrome from auto-injecting credentials */}
            <div style={{ position: "absolute", opacity: 0, height: 0, width: 0, overflow: "hidden", zIndex: -1 }}>
              <input type="text" name="fake_username_trap" tabIndex={-1} autoComplete="username" />
              <input type="password" name="fake_password_trap" tabIndex={-1} autoComplete="current-password" />
            </div>

            <div>
              <label className={labelCls}>Admin Password *</label>
              <input
                type="password"
                name="madrasa_admin_create_pwd_custom"
                autoComplete="new-password"
                readOnly
                onFocus={(e) => e.target.removeAttribute("readOnly")}
                onMouseDown={(e) => (e.target as HTMLInputElement).removeAttribute("readOnly")}
                value={form.adminPassword}
                onChange={(e) => set("adminPassword", e.target.value)}
                className={inputCls}
                placeholder="Min 8 characters"
              />
            </div>

            <p className="text-xs font-bold text-gray-500 uppercase tracking-wide border-t border-gray-100 pt-6 mt-8">
              Committee Account
            </p>
            <div>
              <label className={labelCls}>Committee Username (same as Admin Phone Number)</label>
              <input
                value={form.committieUsername ?? ""}
                onChange={(e) => set("committieUsername", e.target.value)}
                className={inputCls}
                placeholder="Auto-filled from Admin Phone Number"
              />
            </div>
            <div>
              <label className={labelCls}>Committee Password (autogenerated)</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  name="madrasa_committie_create_pwd_custom"
                  autoComplete="new-password"
                  value={form.committiePassword ?? ""}
                  onChange={(e) => set("committiePassword", e.target.value)}
                  className={inputCls}
                  placeholder="Min 8 characters"
                />
                <button
                  type="button"
                  onClick={() => set("committiePassword", generateRandomPassword())}
                  className="px-3 py-2 text-xs font-semibold text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-xl shrink-0 transition-colors"
                >
                  Regenerate
                </button>
              </div>
            </div>

            <p className="text-xs font-bold text-gray-500 uppercase tracking-wide border-t border-gray-100 pt-6 mt-8">
              Class Teacher Account
            </p>
            <label className="flex items-center gap-2.5 cursor-pointer select-none bg-gray-50 rounded-2xl px-4 py-3 border border-gray-100">
              <input
                type="checkbox"
                checked={autoCreateClassTeacher}
                onChange={(e) => setAutoCreateClassTeacher(e.target.checked)}
                className="w-4 h-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
              />
              <div>
                <p className="text-sm font-semibold text-gray-800">
                  Auto-generate Class Teacher
                </p>
                <p className="text-xs text-gray-400">
                  Creates a class teacher using the same credentials as Admin
                </p>
              </div>
            </label>

            {autoCreateClassTeacher && (
              <div className="bg-gray-50/70 rounded-2xl p-4 border border-gray-100 space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-gray-600">
                    Assign Enabled Classes to Teacher
                  </label>
                  {enabledClasses.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        if (teacherAssignedClasses.length === enabledClasses.length) {
                          setTeacherAssignedClasses([]);
                        } else {
                          setTeacherAssignedClasses(
                            enabledClasses.map((c) => ({
                              gradeLevelId: c.gradeLevelId,
                              division: c.division,
                            })),
                          );
                        }
                      }}
                      className="text-xs font-semibold text-primary-600 hover:text-primary-700"
                    >
                      {teacherAssignedClasses.length === enabledClasses.length
                        ? "Clear All"
                        : "Select All"}
                    </button>
                  )}
                </div>
                {enabledClasses.length === 0 ? (
                  <p className="text-xs text-gray-400">
                    No classes enabled yet. Select classes in the Classes section above.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {enabledClasses.map((cls) => {
                      const isSelected = teacherAssignedClasses.some(
                        (tc) =>
                          tc.gradeLevelId === cls.gradeLevelId &&
                          tc.division === cls.division,
                      );
                      return (
                        <button
                          key={`${cls.gradeLevelId}-${cls.division}`}
                          type="button"
                          onClick={() =>
                            toggleTeacherClass(cls.gradeLevelId, cls.division)
                          }
                          className={cn(
                            "px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all",
                            isSelected
                              ? "bg-primary-600 border-primary-600 text-white shadow-sm"
                              : "bg-white border-gray-200 text-gray-600 hover:bg-gray-100",
                          )}
                        >
                          {cls.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-gray-100 shrink-0 flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-3 text-sm font-semibold text-gray-500 bg-gray-100 rounded-2xl hover:bg-gray-200 transition-all"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={saving}
            className="flex-1 flex items-center justify-center gap-2 py-3 text-sm font-semibold bg-primary-600 text-white rounded-2xl hover:bg-primary-700 transition-all disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Plus className="w-4 h-4" />
            )}
            Create Madrasa
          </button>
        </div>
        </>
        )}
      </motion.div>
      </div>
    </>
  );
}

// ── Assign Madrasa Modal ─────────────────────────────────────────────────────────

function AssignMadrasaModal({
  client,
  users,
  token,
  onClose,
  onUpdated,
}: {
  client: ClientListItem;
  users: AssignableUser[];
  token: string;
  onClose: () => void;
  onUpdated: (updatedClient: ClientListItem) => void;
}) {
  const [selectedUser, setSelectedUser] = useState<string>(client.assigneeId || "");
  const [userSearch, setUserSearch] = useState("");
  const [saving, setSaving] = useState(false);

  const filteredUsers = useMemo(() => {
    if (!userSearch.trim()) return users;
    const q = userSearch.toLowerCase();
    return users.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.identifier.toLowerCase().includes(q) ||
        (u.role && u.role.toLowerCase().includes(q)) ||
        (u.clientName && u.clientName.toLowerCase().includes(q))
    );
  }, [users, userSearch]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await assignClient(client.id, selectedUser || null, token);
      const merged: ClientListItem = {
        ...client,
        assigneeId: updated.assigneeId,
        assignee: updated.assignee,
      };
      toast.success(
        selectedUser
          ? `Madrasa assigned to ${users.find((u) => u.id === selectedUser)?.name || "user"}`
          : "Madrasa marked as unassigned"
      );
      onUpdated(merged);
      onClose();
    } catch (e: any) {
      toast.error(e?.message || "Failed to update assignee");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-100"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-4 border-b border-gray-100">
          <div>
            <h3 className="font-semibold text-gray-900 text-base">Assign Madrasa Ownership</h3>
            <p className="text-xs text-gray-500 mt-0.5">{client.name} {client.city ? `• ${client.city}` : ""}</p>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="py-4 space-y-3">
          <p className="text-xs text-gray-600 leading-relaxed">
            Select an account manager from available users. Each madrasa requires an assignee to track ibadah scoring, attendance health, and student engagement.
          </p>

          <div>
            <label className="text-xs font-semibold text-gray-700 block mb-1.5">
              Assigned Team Member <span className="text-red-500">* (Required)</span>
            </label>

            {users.length > 6 && (
              <div className="relative mb-2">
                <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  placeholder="Filter users by name or role..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary-500"
                />
              </div>
            )}

            <select
              value={selectedUser}
              onChange={(e) => setSelectedUser(e.target.value)}
              className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white"
            >
              <option value="">-- No Assignee (Unassigned) --</option>
              {filteredUsers.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.role?.replace(/_/g, " ")}) - {u.identifier} {u.clientName ? `[${u.clientName}]` : ""}
                </option>
              ))}
            </select>
          </div>

          {!selectedUser && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2 text-xs text-amber-800">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                <strong>Required:</strong> Madrasas should have an assignee from available users for operational telemetry and accountability.
              </span>
            </div>
          )}
        </div>

        <div className="pt-4 border-t border-gray-100 flex items-center justify-between gap-3">
          {client.assigneeId ? (
            <button
              type="button"
              onClick={() => setSelectedUser("")}
              disabled={saving || !selectedUser}
              className="text-xs text-red-600 hover:text-red-700 font-medium cursor-pointer"
            >
              Clear Assignment
            </button>
          ) : <div />}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-3 py-2 text-xs font-medium text-gray-600 hover:text-gray-800 rounded-xl border border-gray-200 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="px-4 py-2 text-xs font-semibold bg-primary-600 hover:bg-primary-700 text-white rounded-xl shadow-sm disabled:opacity-60 flex items-center gap-1.5 cursor-pointer"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              Save Assignment
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────────────

export default function AdminMadrasasPage() {
  const { accessToken, switchToClient, user } = useAuthStore();
  const navigate = useNavigate();
  const [clients, setClients] = useState<ClientListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [entering, setEntering] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [editingClient, setEditingClient] = useState<ClientListItem | null>(
    null,
  );
  const [sharingClient, setSharingClient] = useState<ClientListItem | null>(null);
  const [showNew, setShowNew] = useState(false);
  const [assigningClient, setAssigningClient] = useState<ClientListItem | null>(null);
  const [assignableUsers, setAssignableUsers] = useState<AssignableUser[]>([]);

  // Search & Filter states
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [assigneeFilter, setAssigneeFilter] = useState<"me" | "all" | "unassigned">("me");

  // Pagination states
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    if (!accessToken) return;
    listClients(accessToken)
      .then((r) => setClients(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));

    listAssignableUsers(accessToken)
      .then((r) => setAssignableUsers(r.data || []))
      .catch(() => {});
  }, [accessToken]);

  const handleEnterClient = (clientId: string, slug: string) => {
    setEntering(clientId);
    switchToClient(clientId, slug);
    navigate(`/m/${slug}/admin`);
  };

  const handleSaved = (updated: ClientListItem) => {
    setClients((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
  };

  const handleAssignUpdated = (updated: ClientListItem) => {
    setClients((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
    if (editingClient?.id === updated.id) {
      setEditingClient(updated);
    }
  };

  // Filtered clients based on search & status filter
  const filteredClients = useMemo(() => {
    return clients.filter((c) => {
      const q = search.toLowerCase().trim();
      const matchSearch =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.slug.toLowerCase().includes(q) ||
        (c.city && c.city.toLowerCase().includes(q)) ||
        (c.state && c.state.toLowerCase().includes(q));
      const matchStatus = statusFilter === "ALL" || c.status === statusFilter;
      const matchAssignee =
        assigneeFilter === "all" ||
        (assigneeFilter === "me" && c.assigneeId === user?.id) ||
        (assigneeFilter === "unassigned" && !c.assigneeId);
      return matchSearch && matchStatus && matchAssignee;
    });
  }, [clients, search, statusFilter, assigneeFilter, user?.id]);

  const totalFiltered = filteredClients.length;
  const totalPages = Math.ceil(totalFiltered / pageSize) || 1;

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter, assigneeFilter, pageSize]);

  // Paginated subset of clients
  const paginatedClients = useMemo(() => {
    return filteredClients.slice((page - 1) * pageSize, page * pageSize);
  }, [filteredClients, page, pageSize]);

  return (
    <DashboardLayout>
      <PageHeader
        title="Madrasas"
        icon={Building2}
        showActionOnMobile
        action={
          <button
            onClick={() => setShowNew(true)}
            className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white text-sm font-semibold rounded-xl hover:bg-primary-700 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" /> New Madrasa
          </button>
        }
      />

      {loading ? (
        <SkeletonList count={5} />
      ) : clients.length === 0 ? (
        <div className="text-center py-12">
          <Building2 className="w-12 h-12 text-gray-200 mx-auto mb-3" />
          <p className="text-sm text-gray-400">No madrasas registered yet.</p>
          <button
            onClick={() => setShowNew(true)}
            className="mt-3 px-4 py-2 bg-primary-600 text-white text-sm font-semibold rounded-xl hover:bg-primary-700 transition-all cursor-pointer"
          >
            Add First Madrasa
          </button>
        </div>
      ) : (
        <div className="space-y-4 pb-20">
          {/* Search + Filter toolbar */}
          <div className="bg-white rounded-2xl border border-gray-100 p-3.5 space-y-3 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-gray-800">All Registered Madrasas</p>
                <p className="text-xs text-gray-400 mt-0.5">
                  Showing {filteredClients.length} of {clients.length} madrasas
                </p>
              </div>

              {/* Search Bar */}
              <div className="relative w-full sm:w-72">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by name, slug, city..."
                  className="w-full pl-9 pr-3 py-1.5 text-xs bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                />
              </div>
            </div>

            {/* Assignee & Status Tabs */}
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                {[
                  { key: "ALL", label: "All", count: clients.length },
                  { key: "ACTIVE", label: "Active", count: clients.filter((c) => c.status === "ACTIVE").length },
                  { key: "TRIAL", label: "Trial", count: clients.filter((c) => c.status === "TRIAL").length },
                  { key: "SUSPENDED", label: "Suspended", count: clients.filter((c) => c.status === "SUSPENDED").length },
                  { key: "CANCELLED", label: "Cancelled", count: clients.filter((c) => c.status === "CANCELLED").length },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setStatusFilter(tab.key)}
                    className={cn(
                      "px-3 py-1 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border shrink-0 cursor-pointer",
                      statusFilter === tab.key
                        ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                        : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
                    )}
                  >
                    {tab.label} <span className="opacity-75 text-[10px]">({tab.count})</span>
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1 bg-gray-100 p-0.5 rounded-xl text-xs font-semibold">
                {(
                  [
                    { key: "me", label: "My Assigned" },
                    { key: "all", label: "All Madrasas" },
                    { key: "unassigned", label: "Unassigned" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setAssigneeFilter(opt.key)}
                    className={cn(
                      "px-2.5 py-1 rounded-lg transition-all cursor-pointer",
                      assigneeFilter === opt.key
                        ? "bg-white text-gray-900 shadow-2xs"
                        : "text-gray-600 hover:text-gray-900"
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {filteredClients.length === 0 ? (
            <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center text-gray-400 text-xs">
              No madrasas match your search or filter.
            </div>
          ) : (
            <div className="space-y-2">
            {paginatedClients.map((client) => {
              const expired = isExpired(client.subscriptionEnd);
              const isOpen = expanded === client.id;
              return (
                <motion.div
                  key={client.id}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-white rounded-2xl border border-gray-100 overflow-hidden"
                >
                  {/* Client row */}
                  <div className="p-4 flex items-center gap-3">
                    <div className="w-10 h-10 bg-primary-100 rounded-xl flex items-center justify-center shrink-0">
                      <Building2 className="w-5 h-5 text-primary-700" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-semibold text-gray-900 text-sm">
                          {client.name}
                        </p>
                        <span className="text-xs font-mono text-gray-400">
                          {client.slug}
                        </span>
                        <span
                          className={cn(
                            "text-[10px] font-bold px-1.5 py-0.5 rounded-full",
                            client.status === "ACTIVE"
                              ? "bg-primary-100 text-primary-700"
                              : client.status === "TRIAL"
                                ? "bg-blue-100 text-blue-700"
                                : "bg-gray-100 text-gray-500",
                          )}
                        >
                          {client.status}
                        </span>
                        {expired && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-red-100 text-red-600">
                            EXPIRED
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3 mt-0.5 text-xs text-gray-400">
                        <span>{client._count?.students ?? 0} students</span>
                        <span>{client._count?.users ?? 0} staff</span>
                        {client.currentAcademicYear && (
                          <span>{client.currentAcademicYear.name}</span>
                        )}
                        {client.city && <span>{client.city}</span>}
                      </div>
                      <div className="flex items-center gap-2 mt-0.5">
                        {client.isLoginEnabled ? (
                          <span className="flex items-center gap-0.5 text-[10px] text-primary-600 font-medium">
                            <CheckCircle className="w-3 h-3" /> Login on
                          </span>
                        ) : (
                          <span className="flex items-center gap-0.5 text-[10px] text-gray-400">
                            <XCircle className="w-3 h-3" /> Login off
                          </span>
                        )}
                        <span className="text-[10px] text-gray-400">·</span>
                        <span className="text-[10px] text-gray-400">
                          {client.attendanceMode === "PERIOD_BASED"
                            ? "Period-based"
                            : "Class-based"}{" "}
                          attendance
                        </span>
                      </div>
                      <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                        {client.assignee ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setAssigningClient(client);
                            }}
                            className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 cursor-pointer transition-colors"
                            title="Click to reassign account manager"
                          >
                            <UserCheck className="w-3 h-3 text-indigo-500" />
                            <span>Assignee: {client.assignee.name}</span>
                            <span className="text-[10px] text-indigo-500 underline ml-0.5">Change</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setAssigningClient(client);
                            }}
                            className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2 py-0.5 rounded-md bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 cursor-pointer transition-colors"
                            title="Assign account manager now"
                          >
                            <AlertCircle className="w-3 h-3 text-amber-600 animate-pulse" />
                            <span>Unassigned <span className="text-red-500">* (Required)</span></span>
                            <span className="text-[10px] text-amber-700 underline font-semibold ml-0.5">Assign now</span>
                          </button>
                        )}
                        <button
                          onClick={() => navigate(`/admin/usage-health?search=${encodeURIComponent(client.name)}`)}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-primary-600 hover:text-primary-700 hover:underline cursor-pointer"
                        >
                          <TrendingUp className="w-3 h-3" />
                          Usage Health Score
                        </button>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => setAssigningClient(client)}
                        className="p-1.5 rounded-xl text-gray-400 hover:bg-indigo-50 hover:text-indigo-600 transition-all cursor-pointer"
                        title="Assign / Reassign account manager"
                      >
                        <UserCheck className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setSharingClient(client)}
                        className="p-1.5 rounded-xl text-gray-400 hover:bg-gray-100 hover:text-primary-600 transition-all cursor-pointer"
                        title="Share login links"
                      >
                        <Share2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setEditingClient(client)}
                        className="p-1.5 rounded-xl text-gray-400 hover:bg-gray-100 hover:text-gray-700 transition-all cursor-pointer"
                        title="Edit madrasa"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleEnterClient(client.id, client.slug)}
                        disabled={entering === client.id}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-primary-600 text-white hover:bg-primary-700 disabled:opacity-60 transition-all cursor-pointer"
                      >
                        {entering === client.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <LogIn className="w-3.5 h-3.5" />
                        )}
                        Enter
                      </button>
                      <button
                        onClick={() => setExpanded(isOpen ? null : client.id)}
                        className="p-1.5 rounded-xl text-gray-400 hover:bg-gray-50 hover:text-gray-700 transition-all cursor-pointer"
                      >
                        {isOpen ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Expanded: payments + logs */}
                  <AnimatePresence>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden border-t border-gray-50"
                      >
                        <div className="px-4 pb-4">
                          <ClientDetail client={client} token={accessToken!} />
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </div>
          )}

          {/* Pagination bar */}
          {filteredClients.length > 0 && (
            <div className="flex items-center justify-between mt-4 px-1 gap-3 flex-wrap bg-white border border-gray-100 rounded-2xl p-4 shadow-xs">
              {/* Left side: stats and page size */}
              <div className="flex items-center gap-3">
                <span className="text-xs text-gray-500 font-medium whitespace-nowrap">
                  Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, totalFiltered)} of {totalFiltered}
                </span>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-gray-400 hidden sm:inline">Show</span>
                  <select
                    value={pageSize}
                    onChange={(e) => {
                      setPageSize(Number(e.target.value));
                      setPage(1);
                    }}
                    className="text-xs border border-gray-200 rounded-lg px-2 py-1.5 bg-white text-gray-700 font-medium focus:outline-none focus:ring-2 focus:ring-primary-500 cursor-pointer"
                  >
                    {[5, 10, 20, 50, 100].map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                  <span className="text-xs text-gray-400 hidden sm:inline">per page</span>
                </div>
              </div>

              {/* Right side: navigation */}
              {totalPages > 1 && (
                <div className="flex items-center gap-2">
                  <button
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                    className="w-8 h-8 rounded-xl border border-gray-200 bg-white flex items-center justify-center disabled:opacity-40 hover:bg-gray-50 transition-colors cursor-pointer"
                    aria-label="Previous page"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="text-sm text-gray-600 font-medium min-w-[5rem] text-center">
                    {page} / {totalPages}
                  </span>
                  <button
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="w-8 h-8 rounded-xl border border-gray-200 bg-white flex items-center justify-center disabled:opacity-40 hover:bg-gray-50 transition-colors cursor-pointer"
                    aria-label="Next page"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Edit drawer */}
      <AnimatePresence>
        {editingClient && (
          <EditMadrasaDrawer
            key={editingClient.id}
            client={editingClient}
            token={accessToken!}
            onSaved={(updated) => {
              handleSaved(updated);
            }}
            onClose={() => setEditingClient(null)}
          />
        )}
      </AnimatePresence>

      {/* New madrasa drawer */}
      <AnimatePresence>
        {showNew && (
          <NewMadrasaDrawer
            token={accessToken!}
            onCreated={(c) => {
              setClients((prev) => [c, ...prev]);
              setPage(1); // Go to first page to see the new item
            }}
            onClose={() => setShowNew(false)}
          />
        )}
      </AnimatePresence>
      {/* Share Links modal */}
      <ShareMadrasaLinksModal
        open={!!sharingClient}
        onClose={() => setSharingClient(null)}
        client={sharingClient}
      />

      {/* Quick Assign Modal */}
      {assigningClient && (
        <AssignMadrasaModal
          client={assigningClient}
          users={assignableUsers}
          token={accessToken!}
          onClose={() => setAssigningClient(null)}
          onUpdated={handleAssignUpdated}
        />
      )}
    </DashboardLayout>
  );
}
