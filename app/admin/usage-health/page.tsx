import { useState, useEffect, useCallback, useMemo } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import {
  getUsageHealth,
  listAssignableUsers,
  assignClient,
  type UsageHealthClientItem,
  type UsageHealthResponse,
  type UsagePeriodPreset,
  type UsageTrendInfo,
  type AssignableUser,
} from "@/lib/super-admin-api";
import { useAuthStore } from "@/store/auth";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Activity,
  AlertTriangle,
  AlertCircle,
  BookOpen,
  Calendar,
  Sparkles,
  UserCheck,
  ChevronLeft,
  ChevronRight,
  Search,
  ArrowUpDown,
  ExternalLink,
  X,
  RefreshCw,
  Building2,
  LogIn,
  ClipboardCheck,
  TrendingUp,
  TrendingDown,
  Minus,
  BarChart3,
  Clock,
  Info,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

// ── Constants & Helpers ─────────────────────────────────────────────────────

const PERIOD_OPTIONS: Array<{ key: UsagePeriodPreset; label: string }> = [
  { key: "today", label: "Today" },
  { key: "yesterday", label: "Yesterday" },
  { key: "7d", label: "Last 7d" },
  { key: "14d", label: "Last 14d" },
  { key: "30d", label: "Last 30d" },
  { key: "custom", label: "Custom" },
];

function getTierBadge(tier: "HEALTHY" | "MODERATE" | "AT_RISK" | "DORMANT") {
  switch (tier) {
    case "HEALTHY":
      return {
        label: "Champion",
        bg: "bg-emerald-50 text-emerald-700 border-emerald-200",
        dot: "bg-emerald-500",
      };
    case "MODERATE":
      return {
        label: "Steady",
        bg: "bg-sky-50 text-sky-700 border-sky-200",
        dot: "bg-sky-500",
      };
    case "AT_RISK":
      return {
        label: "At Risk",
        bg: "bg-amber-50 text-amber-700 border-amber-200",
        dot: "bg-amber-500",
      };
    case "DORMANT":
      return {
        label: "Dormant",
        bg: "bg-rose-50 text-rose-700 border-rose-200",
        dot: "bg-rose-500",
      };
  }
}

function getScoreColor(score: number) {
  if (score >= 70) return "text-emerald-600";
  if (score >= 40) return "text-sky-600";
  if (score >= 15) return "text-amber-600";
  return "text-rose-600";
}

function getBarColor(score: number) {
  if (score >= 70) return "bg-emerald-500";
  if (score >= 40) return "bg-sky-500";
  if (score >= 15) return "bg-amber-500";
  return "bg-rose-500";
}

function TrendPill({
  trend,
  compact = false,
  showStable = false,
  suffix,
}: {
  trend?: UsageTrendInfo;
  compact?: boolean;
  showStable?: boolean;
  suffix?: string;
}) {
  if (!trend) return null;
  const labelSuffix = suffix ? ` ${suffix}` : "";
  if (trend.direction === "UP") {
    return (
      <span
        title={trend.message}
        className={cn(
          "inline-flex items-center gap-0.5 font-semibold rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap",
          compact ? "text-[10px] px-1.5 py-0.5" : "text-[11px] px-2 py-0.5"
        )}
      >
        <TrendingUp className="w-3 h-3 shrink-0" />
        +{trend.deltaPct}%{labelSuffix}
      </span>
    );
  }
  if (trend.direction === "DOWN") {
    return (
      <span
        title={trend.message}
        className={cn(
          "inline-flex items-center gap-0.5 font-semibold rounded-full border whitespace-nowrap",
          trend.alertLevel === "CRITICAL_DROP"
            ? "bg-rose-50 text-rose-700 border-rose-200"
            : "bg-amber-50 text-amber-700 border-amber-200",
          compact ? "text-[10px] px-1.5 py-0.5" : "text-[11px] px-2 py-0.5"
        )}
      >
        <TrendingDown className="w-3 h-3 shrink-0" />
        {trend.deltaPct}%{labelSuffix}
      </span>
    );
  }
  if (!showStable) return null;
  return (
    <span
      title={trend.message}
      className={cn(
        "inline-flex items-center gap-0.5 font-medium rounded-full bg-gray-100 text-gray-500 border border-gray-200 whitespace-nowrap",
        compact ? "text-[10px] px-1.5 py-0.5" : "text-[11px] px-2 py-0.5"
      )}
    >
      <Minus className="w-2.5 h-2.5 shrink-0" />
      {trend.deltaPct >= 0 ? `+${trend.deltaPct}%` : `${trend.deltaPct}%`}
      {labelSuffix}
    </span>
  );
}

function MiniPillarBar({
  pct,
  primary,
  secondary,
  trend,
}: {
  pct: number;
  primary: string;
  secondary: string;
  trend?: UsageTrendInfo;
}) {
  return (
    <div className="space-y-1 min-w-[96px]">
      <div className="flex items-baseline justify-between gap-1.5">
        <span className="text-xs font-bold text-gray-900 tabular-nums">{primary}</span>
        <div className="flex items-center gap-1">
          {trend && trend.deltaPct !== 0 && (
            <span
              className={cn(
                "text-[10px] font-semibold tabular-nums",
                trend.deltaPct > 0 ? "text-emerald-600" : "text-rose-600"
              )}
            >
              {trend.deltaPct > 0 ? `↑${trend.deltaPct}%` : `↓${Math.abs(trend.deltaPct)}%`}
            </span>
          )}
          <span className={cn("text-[11px] font-bold tabular-nums", pct > 0 ? getScoreColor(pct) : "text-gray-400")}>
            {pct}%
          </span>
        </div>
      </div>
      <div className="w-full h-1.5 rounded-full bg-gray-100 overflow-hidden">
        <div
          className={cn("h-full rounded-full transition-all duration-300", pct > 0 ? getBarColor(pct) : "bg-transparent")}
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className="text-[10px] text-gray-400 truncate">{secondary}</p>
    </div>
  );
}

// ── Reassign Modal ──────────────────────────────────────────────────────────

function AssignModal({
  client,
  users,
  token,
  onClose,
  onUpdated,
}: {
  client: UsageHealthClientItem;
  users: AssignableUser[];
  token: string;
  onClose: () => void;
  onUpdated: (updatedId: string, newAssigneeId: string | null) => void;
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
      await assignClient(client.id, selectedUser || null, token);
      toast.success(
        selectedUser
          ? `Madrasa assigned to ${users.find((u) => u.id === selectedUser)?.name || "user"}`
          : "Madrasa marked as unassigned"
      );
      onUpdated(client.id, selectedUser || null);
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
            <p className="text-xs text-gray-500 mt-0.5">{client.name}</p>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="py-4 space-y-3">
          {users.length > 6 && (
            <div className="relative">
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
                {u.name} ({u.role?.replace(/_/g, " ")}) - {u.identifier}
              </option>
            ))}
          </select>
        </div>

        <div className="pt-4 border-t border-gray-100 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="px-4 py-2 text-xs font-medium text-gray-700 hover:bg-gray-100 rounded-xl transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="px-4 py-2 text-xs font-semibold text-white bg-primary-600 hover:bg-primary-700 rounded-xl shadow-sm transition-all disabled:opacity-50 cursor-pointer"
          >
            {saving ? "Saving..." : "Save Assignment"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Enhanced Detail Slide-Over Drawer ───────────────────────────────────────

function DetailDrawer({
  client,
  periodLabel,
  period,
  onClose,
  onOpenAssign,
}: {
  client: UsageHealthClientItem;
  periodLabel: string;
  period: UsagePeriodPreset;
  onClose: () => void;
  onOpenAssign: () => void;
}) {
  const navigate = useNavigate();
  const tierBadge = getTierBadge(client.scoring.healthTier);
  const { attendance, ibadah, homework, classTests, logins, diary } = client.metrics;

  useEffect(() => {
    const origOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = origOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  const metricCards = [
    {
      title: "Daily Attendance",
      icon: Calendar,
      tone: "bg-blue-50 text-blue-700",
      score: attendance.score,
      trend: attendance.trend,
      primary: `${attendance.avgClassesPerDay} / ${attendance.totalClasses} classes`,
      sub: `Avg/working day · ${attendance.avgStudentsMarkedPerDay} students marked/day`,
      weight: "35% weight",
    },
    {
      title: "Ibadah Submissions",
      icon: Sparkles,
      tone: "bg-emerald-50 text-emerald-700",
      score: ibadah.score,
      trend: ibadah.trend,
      primary: `${ibadah.avgStudentsPerDay} / ${ibadah.totalStudents} students`,
      sub: `${ibadah.uniqueStudentsInPeriod} unique students submitted in period`,
      weight: "35% weight",
    },
    {
      title: "Unique Portal Logins",
      icon: LogIn,
      tone: "bg-teal-50 text-teal-700",
      score: logins.score,
      trend: logins.trend,
      primary: `${logins.avgDailyUniqueLogins} / ${logins.totalPossible} avg/day`,
      sub: `${logins.uniqueUsersInPeriod} unique (${logins.breakdown.teachers}/${logins.breakdown.totalTeachers} teachers, ${logins.breakdown.parents}/${logins.breakdown.totalParents} parents)`,
      weight: "10% weight",
    },
    {
      title: "Homework Coverage",
      icon: BookOpen,
      tone: "bg-purple-50 text-purple-700",
      score: homework.score,
      trend: homework.trend,
      primary: `${homework.classesWithHomework} / ${homework.totalClasses} classes`,
      sub: `${homework.totalAssignments} homework assignment${homework.totalAssignments === 1 ? "" : "s"} in period`,
      weight: "15% weight",
    },
    {
      title: "Class Tests Running",
      icon: ClipboardCheck,
      tone: "bg-indigo-50 text-indigo-700",
      score: classTests.score,
      trend: classTests.trend,
      primary: `${classTests.classesWithTests} / ${classTests.totalClasses} classes`,
      sub: `${classTests.totalTestsRunning} active class/unit test${classTests.totalTestsRunning === 1 ? "" : "s"}`,
      weight: "5% weight",
    },
  ];

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/40 backdrop-blur-xs animate-in fade-in" onClick={onClose} />
      <div className="fixed right-0 top-0 bottom-0 z-50 w-full max-w-lg bg-white shadow-2xl border-l border-gray-100 flex flex-col animate-in slide-in-from-right duration-200 overflow-hidden">
        {/* Header */}
        <div className="p-5 border-b border-gray-100 flex items-center justify-between bg-gray-50/70 shrink-0">
          <div className="flex items-center gap-3 min-w-0 pr-2">
            <div className="w-10 h-10 rounded-xl bg-primary-100 text-primary-700 flex items-center justify-center font-bold text-base shrink-0">
              {client.name.charAt(0)}
            </div>
            <div className="min-w-0">
              <h2 className="font-semibold text-gray-900 text-base leading-tight truncate">{client.name}</h2>
              <p className="text-xs text-gray-500 mt-0.5 truncate">
                {client.slug} {client.city ? `• ${client.city}` : ""} • {periodLabel} ({client.workingDays} working day{client.workingDays === 1 ? "" : "s"})
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-gray-400 hover:text-gray-600 hover:bg-gray-100 shrink-0 cursor-pointer"
            aria-label="Close drawer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4 overscroll-contain">
          {/* Hero Score & Trend */}
          <div className="p-4 rounded-2xl bg-slate-900 text-white space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] uppercase font-semibold text-slate-400 tracking-wider">
                  Real Usage Health ({periodLabel})
                </p>
                <div className="flex items-baseline gap-2.5 mt-1">
                  <span className="text-3xl font-extrabold">{client.scoring.overallScore}</span>
                  <span className="text-xs text-slate-400">/ 100</span>
                  <TrendPill trend={client.scoring.trend} compact />
                </div>
              </div>
              <span className={cn("px-3 py-1 rounded-full text-xs font-bold border", tierBadge.bg)}>
                {tierBadge.label}
              </span>
            </div>

            <div className="p-3 rounded-xl bg-white/5 border border-white/10 space-y-1">
              <p className="text-xs font-semibold text-primary-300">{client.scoring.recommendation}</p>
              <p className="text-xs text-slate-300 leading-relaxed">{client.scoring.priorityAction}</p>
            </div>

            <button
              onClick={() => navigate(`/admin/usage-health/${client.id}?period=${period}`)}
              className="w-full py-2.5 px-4 rounded-xl bg-primary-600 hover:bg-primary-500 text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <BarChart3 className="w-4 h-4" />
              Open Global &amp; Class-Wise Charts
            </button>
          </div>

          {/* Assignee */}
          <div className="p-3.5 rounded-2xl border border-gray-200 bg-white flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <UserCheck className="w-4 h-4 text-primary-600 shrink-0" />
              <div className="min-w-0">
                <p className="text-[11px] text-gray-400 font-medium">Account Owner</p>
                <p className="text-xs font-semibold text-gray-900 truncate">
                  {client.assignee ? client.assignee.name : "Unassigned"}
                </p>
              </div>
            </div>
            <button
              onClick={onOpenAssign}
              className="text-xs font-semibold text-primary-600 hover:text-primary-700 px-3 py-1.5 rounded-lg bg-primary-50 hover:bg-primary-100 transition-colors cursor-pointer shrink-0"
            >
              {client.assignee ? "Reassign" : "Assign"}
            </button>
          </div>

          {/* Real Metrics List */}
          <div className="space-y-2.5">
            {metricCards.map((m) => (
              <div key={m.title} className="p-3.5 rounded-2xl border border-gray-200/90 bg-gray-50/40 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className={cn("p-1.5 rounded-lg shrink-0", m.tone)}>
                      <m.icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-gray-900">{m.title}</p>
                      <p className="text-[11px] text-gray-500">{m.weight}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <TrendPill trend={m.trend} compact />
                    <span className={cn("text-sm font-extrabold tabular-nums", getScoreColor(m.score))}>
                      {m.score}%
                    </span>
                  </div>
                </div>

                <div className="w-full bg-gray-200 rounded-full h-1.5 overflow-hidden">
                  <div
                    className={cn("h-full rounded-full transition-all duration-500", getBarColor(m.score))}
                    style={{ width: `${m.score}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-xs pt-0.5">
                  <span className="font-semibold text-gray-800">{m.primary}</span>
                </div>
                <p className="text-[11px] text-gray-500 leading-snug">{m.sub}</p>
              </div>
            ))}

            {diary && (
              <div className="p-3 rounded-2xl border border-gray-200/80 bg-white flex items-center justify-between text-xs">
                <span className="text-gray-600 font-medium">Parent Diary Activity</span>
                <span className="font-semibold text-gray-900">
                  {diary.classesWithDiary} classes · {diary.totalEntries} entries
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-100 bg-gray-50/80 flex items-center justify-between shrink-0">
          <button
            onClick={() => navigate(`/m/${client.slug}/admin`)}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-gray-700 hover:text-primary-700 bg-white border border-gray-200 rounded-xl cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Launch Portal
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-white bg-gray-900 hover:bg-gray-800 rounded-xl cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </>
  );
}

// ── Main Page Component ─────────────────────────────────────────────────────

export default function AdminUsageHealthPage() {
  const { accessToken, user } = useAuthStore();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // Period & Filters
  const [period, setPeriod] = useState<UsagePeriodPreset>(
    (searchParams.get("period") as UsagePeriodPreset) || "7d"
  );
  const [customFrom, setCustomFrom] = useState<string>(searchParams.get("from") || "");
  const [customTo, setCustomTo] = useState<string>(searchParams.get("to") || "");
  const [assigneeFilter, setAssigneeFilter] = useState<string>(searchParams.get("assigneeId") || "me");
  const [searchQuery, setSearchQuery] = useState<string>(searchParams.get("search") || "");
  const [tierFilter, setTierFilter] = useState<string>(searchParams.get("tier") || "ALL");
  const [sortBy, setSortBy] = useState<string>(searchParams.get("sortBy") || "overallScore");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">(
    (searchParams.get("sortOrder") as "asc" | "desc") || "desc"
  );
  const [page, setPage] = useState<number>(parseInt(searchParams.get("page") || "1", 10) || 1);
  const [limit, setLimit] = useState<number>(parseInt(searchParams.get("limit") || "10", 10) || 10);

  // Data
  const [loading, setLoading] = useState<boolean>(true);
  const [data, setData] = useState<UsageHealthResponse | null>(null);
  const [superUsers, setSuperUsers] = useState<AssignableUser[]>([]);

  // Modals & Drawers
  const [selectedClientForAssign, setSelectedClientForAssign] = useState<UsageHealthClientItem | null>(null);
  const [selectedClientForDrawer, setSelectedClientForDrawer] = useState<UsageHealthClientItem | null>(null);

  useEffect(() => {
    if (!accessToken) return;
    listAssignableUsers(accessToken)
      .then((res) => setSuperUsers(res.data || []))
      .catch((err) => console.error("Failed to load assignable users", err));
  }, [accessToken]);

  const loadData = useCallback(async (forceRefresh = false) => {
    if (!accessToken) return;
    if (period === "custom" && (!customFrom || !customTo)) return;
    setLoading(true);
    try {
      const res = await getUsageHealth(
        {
          page,
          limit,
          assigneeId: assigneeFilter,
          search: searchQuery.trim() || undefined,
          tier: tierFilter !== "ALL" ? tierFilter : undefined,
          sortBy,
          sortOrder,
          period,
          from: period === "custom" ? customFrom : undefined,
          to: period === "custom" ? customTo : undefined,
          refresh: forceRefresh,
        },
        accessToken
      );
      setData(res);
      setSelectedClientForDrawer((prev) => {
        if (!prev) return prev;
        return res.data.find((c) => c.id === prev.id) ?? prev;
      });
    } catch (e: any) {
      toast.error(e?.message || "Failed to load usage health telemetry");
    } finally {
      setLoading(false);
    }
  }, [accessToken, page, limit, assigneeFilter, searchQuery, tierFilter, sortBy, sortOrder, period, customFrom, customTo]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const next = new URLSearchParams();
    if (period !== "7d") next.set("period", period);
    if (period === "custom" && customFrom) next.set("from", customFrom);
    if (period === "custom" && customTo) next.set("to", customTo);
    if (assigneeFilter) next.set("assigneeId", assigneeFilter);
    if (searchQuery) next.set("search", searchQuery);
    if (tierFilter !== "ALL") next.set("tier", tierFilter);
    if (sortBy !== "overallScore") next.set("sortBy", sortBy);
    if (sortOrder !== "desc") next.set("sortOrder", sortOrder);
    if (page > 1) next.set("page", String(page));
    if (limit !== 10) next.set("limit", String(limit));
    setSearchParams(next, { replace: true });
  }, [period, customFrom, customTo, assigneeFilter, searchQuery, tierFilter, sortBy, sortOrder, page, limit, setSearchParams]);

  const handleAssignmentUpdated = () => {
    loadData();
  };

  const summary = data?.summary;
  const clientsList = data?.data || [];
  const pagination = data?.pagination;
  const activePeriodLabel = PERIOD_OPTIONS.find((p) => p.key === period)?.label || "Last 7d";

  return (
    <DashboardLayout>
      <div className="space-y-5 max-w-7xl mx-auto pb-12 w-full min-w-0">
        <PageHeader
          title="Usage & Health Intelligence"
          subtitle="Real adoption telemetry across Ibadah, Attendance, Logins, Homework & Class Tests"
          action={
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => loadData(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-gray-700 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors cursor-pointer"
              >
                <RefreshCw className={cn("w-3.5 h-3.5", loading && "animate-spin")} />
                Refresh
              </button>
              <button
                onClick={() => navigate("/admin/madrasas")}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-primary-600 rounded-xl hover:bg-primary-700 transition-colors cursor-pointer"
              >
                <Building2 className="w-3.5 h-3.5" />
                Madrasas
              </button>
            </div>
          }
        />

        {/* Period Selector Bar */}
        <div className="bg-white rounded-2xl border border-gray-100 p-3.5 shadow-2xs flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-xs font-semibold text-gray-500 mr-1 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-primary-600" />
              Period:
            </span>
            {PERIOD_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                onClick={() => {
                  setPeriod(opt.key);
                  setPage(1);
                }}
                className={cn(
                  "px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer",
                  period === opt.key
                    ? "bg-gray-900 text-white shadow-2xs"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {period === "custom" ? (
            <div className="flex items-center gap-2 flex-wrap">
              <input
                type="date"
                value={customFrom}
                onChange={(e) => {
                  setCustomFrom(e.target.value);
                  setPage(1);
                }}
                className="text-xs px-2.5 py-1.5 border border-gray-200 rounded-xl bg-white"
              />
              <span className="text-xs text-gray-400">to</span>
              <input
                type="date"
                value={customTo}
                onChange={(e) => {
                  setCustomTo(e.target.value);
                  setPage(1);
                }}
                className="text-xs px-2.5 py-1.5 border border-gray-200 rounded-xl bg-white"
              />
            </div>
          ) : (
            data?.period && (
              <span className="text-[11px] font-medium text-gray-500 bg-gray-50 px-2.5 py-1 rounded-lg border border-gray-100">
                {data.period.from} → {data.period.to} ({data.period.days}d)
              </span>
            )
          )}
        </div>

        {/* Unassigned Warning Banner */}
        {summary && summary.totalUnassignedCount > 0 && (
          <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
              <p className="text-xs font-semibold text-amber-900">
                {summary.totalUnassignedCount} madrasa{summary.totalUnassignedCount > 1 ? "s" : ""} currently have no assigned owner.
              </p>
            </div>
            <button
              onClick={() => {
                setAssigneeFilter("unassigned");
                setPage(1);
              }}
              className="px-3 py-1.5 text-xs font-bold text-amber-900 bg-amber-200/70 hover:bg-amber-200 rounded-xl transition-colors shrink-0 cursor-pointer"
            >
              Review Unassigned
            </button>
          </div>
        )}

        {/* Empty Period Hint Banner */}
        {summary &&
          summary.totalClientsInScope > 0 &&
          summary.avgOverallScore === 0 &&
          period !== "30d" &&
          period !== "custom" && (
            <div className="p-3.5 rounded-2xl bg-sky-50 border border-sky-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Info className="w-4 h-4 text-sky-700 shrink-0" />
                <p className="text-xs font-medium text-sky-900">
                  No activity was recorded between <strong>{data?.period.from}</strong> and{" "}
                  <strong>{data?.period.to}</strong> for these madrasas.
                </p>
              </div>
              <button
                onClick={() => {
                  setPeriod("30d");
                  setPage(1);
                }}
                className="px-3 py-1.5 text-xs font-bold text-sky-900 bg-sky-200/70 hover:bg-sky-200 rounded-xl transition-colors shrink-0 cursor-pointer"
              >
                Switch to Last 30d
              </button>
            </div>
          )}

        {/* Breathable KPI Summary Strip */}
        {summary && (
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
            <div className="p-4 rounded-2xl bg-white border border-gray-100 shadow-2xs flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">Health Index</span>
                <Activity className="w-4 h-4 text-indigo-600" />
              </div>
              <div className="flex items-center justify-between gap-1.5 flex-wrap">
                <div className="flex items-baseline gap-1">
                  <span className={cn("text-2xl font-extrabold tabular-nums", getScoreColor(summary.avgOverallScore))}>
                    {summary.avgOverallScore}
                  </span>
                  <span className="text-xs text-gray-400">/ 100</span>
                </div>
                <TrendPill trend={summary.trends?.overall} compact showStable suffix={data?.period.comparisonLabel} />
              </div>
              <div className="flex items-center gap-1.5 text-[10px] font-semibold flex-wrap">
                <span className="text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">{summary.healthyCount} Healthy</span>
                <span className="text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded">{summary.droppingCount} Dropping</span>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-gray-100 shadow-2xs flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">Attendance</span>
                <Calendar className="w-4 h-4 text-blue-600" />
              </div>
              <div className="flex items-center justify-between gap-1.5 flex-wrap">
                <span className={cn("text-2xl font-extrabold tabular-nums", getScoreColor(summary.avgAttendanceScore))}>
                  {summary.avgAttendanceScore}%
                </span>
                <TrendPill trend={summary.trends?.attendance} compact showStable />
              </div>
              <p className="text-[11px] text-gray-500 truncate">
                <strong className="text-gray-800">{summary.totalAvgAttClasses}</strong> / {summary.totalClassesInScope} classes/day
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-gray-100 shadow-2xs flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">Ibadah</span>
                <Sparkles className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="flex items-center justify-between gap-1.5 flex-wrap">
                <span className={cn("text-2xl font-extrabold tabular-nums", getScoreColor(summary.avgIbadahScore))}>
                  {summary.avgIbadahScore}%
                </span>
                <TrendPill trend={summary.trends?.ibadah} compact showStable />
              </div>
              <p className="text-[11px] text-gray-500 truncate">
                <strong className="text-gray-800">{summary.totalAvgIbadahStudents}</strong> / {summary.totalStudentsInScope} students/day
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-gray-100 shadow-2xs flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">Logins</span>
                <LogIn className="w-4 h-4 text-teal-600" />
              </div>
              <div className="flex items-center justify-between gap-1.5 flex-wrap">
                <span className={cn("text-2xl font-extrabold tabular-nums", getScoreColor(summary.avgLoginScore))}>
                  {summary.avgLoginScore}%
                </span>
                <TrendPill trend={summary.trends?.logins} compact showStable />
              </div>
              <p className="text-[11px] text-gray-500 truncate">
                <strong className="text-gray-800">{summary.totalAvgDailyLogins}</strong> / {summary.totalPossibleLogins} avg/day
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-gray-100 shadow-2xs flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">Homework</span>
                <BookOpen className="w-4 h-4 text-purple-600" />
              </div>
              <div className="flex items-center justify-between gap-1.5 flex-wrap">
                <span className={cn("text-2xl font-extrabold tabular-nums", getScoreColor(summary.avgHomeworkScore))}>
                  {summary.avgHomeworkScore}%
                </span>
                <TrendPill trend={summary.trends?.homework} compact showStable />
              </div>
              <p className="text-[11px] text-gray-500 truncate">
                <strong className="text-gray-800">{summary.totalHwClasses}</strong> / {summary.totalClassesInScope} classes active
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-gray-100 shadow-2xs flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">Class Tests</span>
                <ClipboardCheck className="w-4 h-4 text-indigo-600" />
              </div>
              <div className="flex items-center justify-between gap-1.5 flex-wrap">
                <span className={cn("text-2xl font-extrabold tabular-nums", getScoreColor(summary.avgClassTestScore))}>
                  {summary.avgClassTestScore}%
                </span>
                <TrendPill trend={summary.trends?.classTests} compact showStable />
              </div>
              <p className="text-[11px] text-gray-500 truncate">
                <strong className="text-gray-800">{summary.totalTestClasses}</strong> / {summary.totalClassesInScope} classes running
              </p>
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-2xs space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2 pb-3 border-b border-gray-100">
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                onClick={() => { setAssigneeFilter("me"); setPage(1); }}
                className={cn(
                  "px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer",
                  assigneeFilter === "me" ? "bg-primary-600 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                )}
              >
                My Assigned ({user?.name || "Me"})
              </button>
              <button
                onClick={() => { setAssigneeFilter("all"); setPage(1); }}
                className={cn(
                  "px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer",
                  assigneeFilter === "all" ? "bg-primary-600 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                )}
              >
                All Madrasas
              </button>
              <button
                onClick={() => { setAssigneeFilter("unassigned"); setPage(1); }}
                className={cn(
                  "px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center gap-1",
                  assigneeFilter === "unassigned"
                    ? "bg-amber-600 text-white"
                    : "bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200"
                )}
              >
                <AlertCircle className="w-3 h-3" />
                Unassigned
              </button>
            </div>

            <select
              value={["me", "all", "unassigned"].includes(assigneeFilter) ? "" : assigneeFilter}
              onChange={(e) => {
                if (e.target.value) {
                  setAssigneeFilter(e.target.value);
                  setPage(1);
                }
              }}
              className="text-xs px-2.5 py-1.5 border border-gray-200 rounded-xl bg-white text-gray-700"
            >
              <option value="">Filter by Team Member...</option>
              {superUsers.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.role?.replace(/_/g, " ")})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-between flex-wrap gap-2.5">
            <div className="relative min-w-[200px] flex-1 max-w-sm">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search madrasa name, slug, city..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                className="w-full pl-9 pr-3 py-1.5 text-xs border border-gray-200 rounded-xl bg-white"
              />
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <select
                value={tierFilter}
                onChange={(e) => { setTierFilter(e.target.value); setPage(1); }}
                className="text-xs px-2.5 py-1.5 border border-gray-200 rounded-xl bg-white text-gray-700 font-medium"
              >
                <option value="ALL">All Tiers</option>
                <option value="DROPPING">Dropping Usage ↓</option>
                <option value="HEALTHY">Champion (70-100)</option>
                <option value="MODERATE">Steady (40-69)</option>
                <option value="AT_RISK">At Risk (15-39)</option>
                <option value="DORMANT">Dormant (&lt;15)</option>
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="text-xs px-2.5 py-1.5 border border-gray-200 rounded-xl bg-white text-gray-700 font-medium"
              >
                <option value="overallScore">Overall Score</option>
                <option value="trendDelta">Trend Change</option>
                <option value="attendanceScore">Attendance %</option>
                <option value="ibadahScore">Ibadah %</option>
                <option value="loginScore">Logins %</option>
                <option value="homeworkScore">Homework %</option>
                <option value="classTestScore">Class Tests %</option>
                <option value="students">Students</option>
                <option value="name">Name</option>
              </select>

              <button
                onClick={() => setSortOrder(sortOrder === "desc" ? "asc" : "desc")}
                className="p-1.5 border border-gray-200 rounded-xl hover:bg-gray-50 text-gray-600 cursor-pointer"
                title={`Sort: ${sortOrder}`}
              >
                <ArrowUpDown className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Clean Directory Table */}
        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-2xs">
          {loading ? (
            <div className="p-12 text-center space-y-3">
              <RefreshCw className="w-8 h-8 text-primary-500 animate-spin mx-auto" />
              <p className="text-sm font-medium text-gray-600">Calculating real usage metrics...</p>
            </div>
          ) : clientsList.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <Building2 className="w-12 h-12 text-gray-300 mx-auto" />
              <h3 className="font-semibold text-gray-800 text-base">No Madrasas Found</h3>
              <p className="text-xs text-gray-500 max-w-sm mx-auto">
                Adjust your portfolio filter, period, or search query.
              </p>
            </div>
          ) : (
            <>
              {/* Mobile Card View */}
              <div className="md:hidden divide-y divide-gray-100">
                {clientsList.map((client) => {
                  const tierBadge = getTierBadge(client.scoring.healthTier);
                  const { attendance, ibadah, homework, classTests, logins } = client.metrics;
                  return (
                    <div
                      key={client.id}
                      onClick={() => setSelectedClientForDrawer(client)}
                      className="p-4 space-y-3 hover:bg-gray-50/70 transition-colors cursor-pointer"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-2.5 min-w-0">
                          <div className="relative shrink-0 mt-0.5">
                            <div className="w-9 h-9 rounded-xl bg-primary-50 text-primary-700 font-bold flex items-center justify-center text-sm">
                              {client.name.charAt(0)}
                            </div>
                            <span className={cn("absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-white", tierBadge.dot)} />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-gray-900 leading-snug line-clamp-2">{client.name}</p>
                            <p className="text-[11px] text-gray-500 mt-0.5">
                              {client.counts.students} students · {client.counts.classes} classes{client.city ? ` · ${client.city}` : ""}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-col items-end gap-1 shrink-0">
                          <div className="flex items-center gap-1.5">
                            <span className={cn("text-lg font-extrabold tabular-nums leading-none", getScoreColor(client.scoring.overallScore))}>
                              {client.scoring.overallScore}
                            </span>
                            <TrendPill trend={client.scoring.trend} compact showStable />
                          </div>
                          <span className={cn("text-[10px] font-bold px-2 py-0.5 rounded-full border", tierBadge.bg)}>
                            {tierBadge.label}
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3 pt-1">
                        <MiniPillarBar
                          pct={attendance.score}
                          primary={`${attendance.avgClassesPerDay} / ${attendance.totalClasses}`}
                          secondary="Attendance (cls/d)"
                          trend={attendance.trend}
                        />
                        <MiniPillarBar
                          pct={ibadah.score}
                          primary={`${ibadah.avgStudentsPerDay} / ${ibadah.totalStudents}`}
                          secondary="Ibadah (stu/d)"
                          trend={ibadah.trend}
                        />
                        <MiniPillarBar
                          pct={logins.score}
                          primary={`${logins.avgDailyUniqueLogins} / ${logins.totalPossible}`}
                          secondary="Logins (uniq/d)"
                          trend={logins.trend}
                        />
                        <div className="space-y-1 text-[11px]">
                          <div className="flex items-center justify-between">
                            <span className="text-gray-500">HW</span>
                            <span className="font-semibold text-gray-900">{homework.classesWithHomework}/{homework.totalClasses} cls</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-gray-500">Tests</span>
                            <span className="font-semibold text-gray-900">{classTests.classesWithTests}/{classTests.totalClasses} cls</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-gray-100" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => setSelectedClientForAssign(client)}
                          className="text-[11px] font-semibold text-gray-600 bg-gray-100 px-2.5 py-1.5 rounded-lg cursor-pointer"
                        >
                          {client.assignee ? client.assignee.name : "+ Assign"}
                        </button>
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => navigate(`/admin/usage-health/${client.id}?period=${period}`)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[11px] font-semibold text-primary-700 bg-primary-50 cursor-pointer"
                          >
                            <BarChart3 className="w-3.5 h-3.5" />
                            Charts
                          </button>
                          <button
                            onClick={() => navigate(`/m/${client.slug}/admin`)}
                            className="p-1.5 rounded-lg text-gray-500 bg-gray-100 cursor-pointer"
                            title="Open Portal"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Table View */}
              <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[980px]">
                <thead>
                  <tr className="border-b border-gray-100 bg-gray-50/70 text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                    <th className="py-3 px-4 min-w-[230px]">Madrasa</th>
                    <th className="py-3 px-3 min-w-[100px] text-center">Health</th>
                    <th className="py-3 px-3 min-w-[115px]">Attendance</th>
                    <th className="py-3 px-3 min-w-[115px]">Ibadah</th>
                    <th className="py-3 px-3 min-w-[115px]">Logins</th>
                    <th className="py-3 px-3 min-w-[130px]">HW &amp; Tests</th>
                    <th className="py-3 px-4 text-right min-w-[135px]">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-xs">
                  {clientsList.map((client) => {
                    const tierBadge = getTierBadge(client.scoring.healthTier);
                    const { attendance, ibadah, homework, classTests, logins } = client.metrics;
                    return (
                      <tr
                        key={client.id}
                        className="hover:bg-gray-50/70 transition-colors cursor-pointer group"
                        onClick={() => setSelectedClientForDrawer(client)}
                      >
                        {/* Madrasa + Owner */}
                        <td className="py-4 px-4 align-top">
                          <div className="flex items-start gap-3">
                            <div className="relative shrink-0 mt-0.5">
                              <div className="w-9 h-9 rounded-xl bg-primary-50 text-primary-700 font-bold flex items-center justify-center text-sm">
                                {client.name.charAt(0)}
                              </div>
                              <span
                                className={cn("absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-white", tierBadge.dot)}
                              />
                            </div>
                            <div className="min-w-0 space-y-1">
                              <p className="font-semibold text-gray-900 group-hover:text-primary-700 leading-snug line-clamp-2">
                                {client.name}
                              </p>
                              <p className="text-[11px] text-gray-500">
                                {client.counts.students} students · {client.counts.classes} classes{client.city ? ` · ${client.city}` : ""}
                              </p>
                              <div className="flex items-center gap-1.5 flex-wrap pt-0.5" onClick={(e) => e.stopPropagation()}>
                                {client.assignee ? (
                                  <button
                                    onClick={() => setSelectedClientForAssign(client)}
                                    className="inline-flex items-center gap-1 text-[10px] font-medium text-gray-600 bg-gray-100 hover:bg-gray-200 px-2 py-0.5 rounded-md transition-colors cursor-pointer"
                                  >
                                    <UserCheck className="w-2.5 h-2.5 text-gray-500" />
                                    {client.assignee.name}
                                  </button>
                                ) : (
                                  <button
                                    onClick={() => setSelectedClientForAssign(client)}
                                    className="text-[10px] font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 px-2 py-0.5 rounded-md transition-colors cursor-pointer"
                                  >
                                    + Assign owner
                                  </button>
                                )}
                                {client.scoring.trend.alertLevel !== "NONE" && (
                                  <span className="text-[10px] font-semibold text-rose-700 bg-rose-50 border border-rose-200 px-1.5 py-0.5 rounded-md">
                                    {client.scoring.recommendation}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Health & Trend */}
                        <td className="py-4 px-3 text-center align-middle">
                          <div className="inline-flex flex-col items-center gap-1">
                            <div className="flex items-center gap-1">
                              <span className={cn("text-lg font-extrabold tabular-nums leading-none", getScoreColor(client.scoring.overallScore))}>
                                {client.scoring.overallScore}
                              </span>
                              <TrendPill trend={client.scoring.trend} compact showStable />
                            </div>
                            <span className={cn("text-[10px] font-bold px-2 py-0.5 rounded-full border", tierBadge.bg)}>
                              {tierBadge.label}
                            </span>
                            <span className="text-[9px] text-gray-400">{data?.period.comparisonLabel || "vs prev"}</span>
                          </div>
                        </td>

                        {/* Attendance */}
                        <td className="py-4 px-3 align-middle">
                          <MiniPillarBar
                            pct={attendance.score}
                            primary={`${attendance.avgClassesPerDay} / ${attendance.totalClasses}`}
                            secondary="classes / day"
                            trend={attendance.trend}
                          />
                        </td>

                        {/* Ibadah */}
                        <td className="py-4 px-3 align-middle">
                          <MiniPillarBar
                            pct={ibadah.score}
                            primary={`${ibadah.avgStudentsPerDay} / ${ibadah.totalStudents}`}
                            secondary="students / day"
                            trend={ibadah.trend}
                          />
                        </td>

                        {/* Logins */}
                        <td className="py-4 px-3 align-middle">
                          <MiniPillarBar
                            pct={logins.score}
                            primary={`${logins.avgDailyUniqueLogins} / ${logins.totalPossible}`}
                            secondary="unique / day"
                            trend={logins.trend}
                          />
                        </td>

                        {/* HW & Class Tests */}
                        <td className="py-4 px-3 align-middle">
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2 text-[11px]">
                              <span className="text-gray-500">Homework</span>
                              <span
                                className={cn(
                                  "font-semibold px-1.5 py-0.5 rounded-md tabular-nums",
                                  homework.classesWithHomework > 0
                                    ? "bg-purple-50 text-purple-700"
                                    : "bg-gray-100 text-gray-500"
                                )}
                              >
                                {homework.classesWithHomework} / {homework.totalClasses} cls
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-2 text-[11px]">
                              <span className="text-gray-500">Class Tests</span>
                              <span
                                className={cn(
                                  "font-semibold px-1.5 py-0.5 rounded-md tabular-nums",
                                  classTests.classesWithTests > 0
                                    ? "bg-indigo-50 text-indigo-700"
                                    : "bg-gray-100 text-gray-500"
                                )}
                              >
                                {classTests.classesWithTests} / {classTests.totalClasses} cls
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Actions */}
                        <td className="py-4 px-4 text-right align-middle" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => navigate(`/admin/usage-health/${client.id}?period=${period}`)}
                              title="Open Global & Class-wise Charts"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-primary-700 bg-primary-50 hover:bg-primary-100 transition-colors cursor-pointer"
                            >
                              <BarChart3 className="w-3.5 h-3.5" />
                              Charts
                            </button>
                            <button
                              onClick={() => setSelectedClientForDrawer(client)}
                              title="Quick Detail View"
                              className="p-1.5 rounded-lg text-gray-500 hover:text-gray-800 hover:bg-gray-100 transition-colors cursor-pointer"
                            >
                              <Info className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => navigate(`/m/${client.slug}/admin`)}
                              title="Open Madrasa Portal"
                              className="p-1.5 rounded-lg text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 transition-colors cursor-pointer"
                            >
                              <ExternalLink className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            </>
          )}

          {/* Pagination */}
          {pagination && pagination.total > 0 && (
            <div className="p-3.5 border-t border-gray-100 flex items-center justify-between flex-wrap gap-3 text-xs bg-gray-50/50">
              <div className="flex items-center gap-2 text-gray-500 font-medium">
                <span>
                  Showing {(pagination.page - 1) * pagination.limit + 1}–{Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total}
                </span>
                <select
                  value={limit}
                  onChange={(e) => { setLimit(parseInt(e.target.value, 10)); setPage(1); }}
                  className="border border-gray-200 rounded-lg px-2 py-0.5 bg-white text-gray-700 font-medium"
                >
                  <option value={10}>10 / page</option>
                  <option value={20}>20 / page</option>
                  <option value={50}>50 / page</option>
                </select>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  disabled={pagination.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-2.5 py-1.5 border border-gray-200 rounded-lg bg-white text-gray-700 hover:bg-gray-100 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="px-3 py-1 font-semibold text-gray-700">
                  Page {pagination.page} / {pagination.totalPages || 1}
                </span>
                <button
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="px-2.5 py-1.5 border border-gray-200 rounded-lg bg-white text-gray-700 hover:bg-gray-100 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {selectedClientForAssign && (
        <AssignModal
          client={selectedClientForAssign}
          users={superUsers}
          token={accessToken!}
          onClose={() => setSelectedClientForAssign(null)}
          onUpdated={handleAssignmentUpdated}
        />
      )}

      {selectedClientForDrawer && (
        <DetailDrawer
          client={selectedClientForDrawer}
          periodLabel={activePeriodLabel}
          period={period}
          onClose={() => setSelectedClientForDrawer(null)}
          onOpenAssign={() => setSelectedClientForAssign(selectedClientForDrawer)}
        />
      )}
    </DashboardLayout>
  );
}
