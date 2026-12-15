import { useState, useEffect, useMemo, useCallback } from "react";
import {
  AlertCircle,
  Sparkles,
  RotateCw,
  ChevronRight,
  CheckCircle2,
  Search,
  SlidersHorizontal,
  X,
  UserCheck,
  Users,
  UserX,
} from "lucide-react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { CrmAiSubNav } from "@/components/crm-ai/CrmAiSubNav";
import { WhatsAppChatDrawer } from "@/components/crm-ai/WhatsAppChatDrawer";
import {
  UnansweredConversationItem,
  getUnansweredWhatsAppConversations,
} from "@/lib/crm-whatsapp-api";
import { useAuthStore } from "@/store/auth";

type OwnerScope = "mine" | "all" | "unassigned";
type UrgencyFilter = "ALL" | "HIGH" | "NORMAL";
type SortMode = "oldest" | "newest" | "urgency";

export default function CrmAiUnansweredPage() {
  const token = useAuthStore((s) => s.accessToken);
  const currentUser = useAuthStore((s) => s.user);

  const [unanswered, setUnanswered] = useState<UnansweredConversationItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedLead, setSelectedLead] = useState<UnansweredConversationItem | null>(null);

  // Filters (default: Assigned to Me)
  const [ownerScope, setOwnerScope] = useState<OwnerScope>("mine");
  const [searchQuery, setSearchQuery] = useState("");
  const [urgencyFilter, setUrgencyFilter] = useState<UrgencyFilter>("ALL");
  const [statusFilter, setStatusFilter] = useState("");
  const [districtFilter, setDistrictFilter] = useState("");
  const [repFilter, setRepFilter] = useState("");
  const [sortBy, setSortBy] = useState<SortMode>("oldest");
  const [showFilters, setShowFilters] = useState(false);

  const loadData = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await getUnansweredWhatsAppConversations(token);
      setUnanswered(res || []);
    } catch {
      // Silently handle
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const myIdentitySet = useMemo(() => {
    const ids = new Set<string>();
    if (currentUser?.id) ids.add(currentUser.id);
    if (currentUser?.name) ids.add(currentUser.name.trim().toLowerCase());
    return ids;
  }, [currentUser?.id, currentUser?.name]);

  const isAssignedToMe = useCallback((item: UnansweredConversationItem) => {
    if (!item.contributors?.length) return false;
    return item.contributors.some(
      (c) =>
        (c.user?.id && myIdentitySet.has(c.user.id)) ||
        (c.user?.name && myIdentitySet.has(c.user.name.trim().toLowerCase())),
    );
  }, [myIdentitySet]);

  const ownerCounts = useMemo(() => {
    let mine = 0;
    let unassigned = 0;
    for (const item of unanswered) {
      if (isAssignedToMe(item)) mine++;
      if (!item.contributors?.length) unassigned++;
    }
    return { mine, all: unanswered.length, unassigned };
  }, [unanswered, isAssignedToMe]);

  const availableDistricts = useMemo(
    () =>
      Array.from(
        new Set(unanswered.map((item) => item.district).filter(Boolean)),
      ).sort(),
    [unanswered],
  );

  const availableStatuses = useMemo(
    () =>
      Array.from(
        new Set(unanswered.map((item) => item.leadStatus).filter(Boolean)),
      ).sort(),
    [unanswered],
  );

  const availableReps = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of unanswered) {
      for (const c of item.contributors || []) {
        if (c.user?.id && c.user?.name) map.set(c.user.id, c.user.name);
      }
    }
    return Array.from(map.entries())
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [unanswered]);

  const filteredUnanswered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = unanswered.filter((item) => {
      if (ownerScope === "mine" && !isAssignedToMe(item)) return false;
      if (ownerScope === "unassigned" && (item.contributors?.length || 0) > 0) return false;
      if (repFilter && !item.contributors?.some((c) => c.user?.id === repFilter)) return false;
      if (urgencyFilter !== "ALL" && item.urgency !== urgencyFilter) return false;
      if (statusFilter && item.leadStatus !== statusFilter) return false;
      if (districtFilter && item.district !== districtFilter) return false;

      if (q) {
        const contactMatch = item.contacts?.some(
          (c) =>
            c.name?.toLowerCase().includes(q) ||
            c.phone?.toLowerCase().includes(q),
        );
        const textMatch =
          item.madrasaName?.toLowerCase().includes(q) ||
          item.leadName.toLowerCase().includes(q) ||
          item.uniqueId?.toLowerCase().includes(q) ||
          item.district?.toLowerCase().includes(q) ||
          item.lastInboundMessage?.toLowerCase().includes(q);
        if (!contactMatch && !textMatch) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "urgency") {
        if (a.urgency !== b.urgency) return a.urgency === "HIGH" ? -1 : 1;
        return b.elapsedHours - a.elapsedHours;
      }
      if (sortBy === "newest") return a.elapsedHours - b.elapsedHours;
      return b.elapsedHours - a.elapsedHours;
    });
  }, [
    unanswered,
    ownerScope,
    repFilter,
    urgencyFilter,
    statusFilter,
    districtFilter,
    searchQuery,
    sortBy,
    isAssignedToMe,
  ]);

  const activeFilterCount = [
    urgencyFilter !== "ALL",
    Boolean(statusFilter),
    Boolean(districtFilter),
    Boolean(repFilter),
    sortBy !== "oldest",
  ].filter(Boolean).length;

  const resetFilters = () => {
    setOwnerScope("mine");
    setSearchQuery("");
    setUrgencyFilter("ALL");
    setStatusFilter("");
    setDistrictFilter("");
    setRepFilter("");
    setSortBy("oldest");
  };

  return (
    <DashboardLayout>
      <div className="space-y-4 sm:space-y-5 pb-12">
        {/* Navigation */}
        <CrmAiSubNav className="mb-0 sm:mb-0" />

        {/* Page Header & Responsive Filters */}
        <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-5 border border-gray-200/80 shadow-2xs space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-amber-100 text-amber-800 rounded-2xl">
                  <AlertCircle className="w-6 h-6" />
                </div>
                <div>
                  <h1 className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight">
                    Inbound Inquiry Desk (Unanswered &gt; 24h)
                  </h1>
                  <p className="text-xs text-gray-500 mt-0.5">
                    AI-assisted response queue for incoming messages awaiting follow-up
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={loadData}
                className="px-3.5 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0"
              >
                <RotateCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                <span>Refresh Desk</span>
              </button>
            </div>

            {/* Ownership Tabs + Search + Filter Toggle */}
            <div className="pt-3 border-t border-gray-100 space-y-3">
              <div className="flex flex-col lg:flex-row lg:items-center gap-2.5">
                <div className="grid grid-cols-3 gap-1 p-1 bg-gray-100/90 rounded-xl border border-gray-200/80 w-full lg:w-auto lg:min-w-[330px] text-xs font-bold select-none shrink-0">
                  <button
                    type="button"
                    onClick={() => setOwnerScope("mine")}
                    className={`h-8 px-2 rounded-lg transition-all flex items-center justify-center gap-1.5 text-xs truncate ${
                      ownerScope === "mine"
                        ? "bg-primary-600 text-white shadow-2xs font-bold"
                        : "text-gray-600 hover:text-gray-900"
                    }`}
                  >
                    <UserCheck className="w-3.5 h-3.5 shrink-0" />
                    <span className="sm:hidden">Mine</span>
                    <span className="hidden sm:inline">Assigned to Me</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                        ownerScope === "mine" ? "bg-white/20 text-white" : "bg-gray-200 text-gray-700"
                      }`}
                    >
                      {ownerCounts.mine}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setOwnerScope("all")}
                    className={`h-8 px-2 rounded-lg transition-all flex items-center justify-center gap-1.5 text-xs truncate ${
                      ownerScope === "all"
                        ? "bg-white text-gray-900 shadow-2xs font-bold border border-gray-200"
                        : "text-gray-600 hover:text-gray-900"
                    }`}
                  >
                    <Users className="w-3.5 h-3.5 shrink-0" />
                    <span>All</span>
                    <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-gray-200 text-gray-700 font-bold">
                      {ownerCounts.all}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setOwnerScope("unassigned")}
                    className={`h-8 px-2 rounded-lg transition-all flex items-center justify-center gap-1.5 text-xs truncate ${
                      ownerScope === "unassigned"
                        ? "bg-amber-600 text-white shadow-2xs font-bold"
                        : "text-gray-600 hover:text-gray-900"
                    }`}
                  >
                    <UserX className="w-3.5 h-3.5 shrink-0" />
                    <span className="sm:hidden">Open</span>
                    <span className="hidden sm:inline">Unassigned</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                        ownerScope === "unassigned" ? "bg-white/20 text-white" : "bg-gray-200 text-gray-700"
                      }`}
                    >
                      {ownerCounts.unassigned}
                    </span>
                  </button>
                </div>

                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <div className="relative flex-1 min-w-0">
                    <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Search madrasa, contact, phone, message..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full h-9 text-xs pl-9 pr-8 rounded-xl border border-gray-200 bg-gray-50/70 focus:bg-white focus:ring-2 focus:ring-primary-500/30 focus:border-primary-500 transition-all focus:outline-none"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery("")}
                        aria-label="Clear search"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowFilters((p) => !p)}
                    className={`h-9 px-3 rounded-xl text-xs font-semibold border transition-all flex items-center gap-1.5 shrink-0 ${
                      showFilters || activeFilterCount > 0
                        ? "bg-primary-50 text-primary-900 border-primary-300 font-bold"
                        : "bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100"
                    }`}
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5 text-primary-700" />
                    <span className="hidden sm:inline">Filters</span>
                    {activeFilterCount > 0 && (
                      <span className="px-1.5 py-0.2 rounded-full bg-primary-600 text-white text-[10px] font-black leading-tight">
                        {activeFilterCount}
                      </span>
                    )}
                  </button>
                </div>
              </div>

              {showFilters && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 rounded-2xl border border-gray-200 bg-gray-50/80 p-3.5">
                  <label className="text-[11px] font-bold text-gray-700 uppercase tracking-wider">
                    Urgency
                    <select
                      value={urgencyFilter}
                      onChange={(e) => setUrgencyFilter(e.target.value as UrgencyFilter)}
                      className="mt-1 w-full h-9 rounded-xl border border-gray-200 bg-white px-2.5 text-xs font-medium normal-case"
                    >
                      <option value="ALL">All Urgency</option>
                      <option value="HIGH">High Urgency</option>
                      <option value="NORMAL">Normal</option>
                    </select>
                  </label>

                  <label className="text-[11px] font-bold text-gray-700 uppercase tracking-wider">
                    Lead Status
                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      className="mt-1 w-full h-9 rounded-xl border border-gray-200 bg-white px-2.5 text-xs font-medium normal-case"
                    >
                      <option value="">All Statuses</option>
                      {availableStatuses.map((s) => (
                        <option key={s} value={s}>{s.replace(/_/g, " ")}</option>
                      ))}
                    </select>
                  </label>

                  <label className="text-[11px] font-bold text-gray-700 uppercase tracking-wider">
                    District
                    <select
                      value={districtFilter}
                      onChange={(e) => setDistrictFilter(e.target.value)}
                      className="mt-1 w-full h-9 rounded-xl border border-gray-200 bg-white px-2.5 text-xs font-medium normal-case"
                    >
                      <option value="">All Districts</option>
                      {availableDistricts.map((d) => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                  </label>

                  <label className="text-[11px] font-bold text-gray-700 uppercase tracking-wider">
                    Assigned Rep
                    <select
                      value={repFilter}
                      onChange={(e) => setRepFilter(e.target.value)}
                      className="mt-1 w-full h-9 rounded-xl border border-gray-200 bg-white px-2.5 text-xs font-medium normal-case"
                    >
                      <option value="">Any Rep</option>
                      {availableReps.map((r) => (
                        <option key={r.id} value={r.id}>{r.name}</option>
                      ))}
                    </select>
                  </label>

                  <div className="flex items-end gap-2">
                    <label className="flex-1 text-[11px] font-bold text-gray-700 uppercase tracking-wider">
                      Sort By
                      <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value as SortMode)}
                        className="mt-1 w-full h-9 rounded-xl border border-gray-200 bg-white px-2.5 text-xs font-medium normal-case"
                      >
                        <option value="oldest">Longest Waiting</option>
                        <option value="newest">Most Recent</option>
                        <option value="urgency">High Urgency First</option>
                      </select>
                    </label>
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="h-9 rounded-xl border border-gray-200 bg-white px-3 text-xs font-semibold text-gray-600 hover:bg-gray-100 shrink-0"
                    >
                      Reset
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Attention Queue */}
          <div className="bg-white rounded-3xl border border-gray-200/80 shadow-2xs overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
              <h3 className="font-bold text-xs sm:text-sm text-gray-800 uppercase tracking-wider">
                Pending Responses ({filteredUnanswered.length})
              </h3>
              {ownerScope === "mine" && ownerCounts.all > ownerCounts.mine && (
                <button
                  type="button"
                  onClick={() => setOwnerScope("all")}
                  className="text-xs font-semibold text-primary-700 hover:text-primary-900"
                >
                  View all {ownerCounts.all} team inquiries
                </button>
              )}
            </div>

            {loading ? (
              <div className="py-20 text-center text-gray-400">
                <RotateCw className="w-8 h-8 animate-spin mx-auto text-primary-600" />
                <p className="text-xs font-semibold mt-2">Checking unanswered inquiries...</p>
              </div>
            ) : filteredUnanswered.length === 0 ? (
              <div className="py-20 text-center space-y-3">
                <div className="w-16 h-16 bg-primary-50 text-primary-700 rounded-3xl mx-auto flex items-center justify-center">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <div>
                  <h4 className="font-bold text-gray-800 text-sm">
                    {unanswered.length === 0 ? "All Clear! Zero Backlog" : "No Matching Unanswered Inquiries"}
                  </h4>
                  <p className="text-xs text-gray-400 max-w-sm mx-auto mt-0.5">
                    {unanswered.length === 0
                      ? "Every incoming WhatsApp message received in the last 24+ hours has been answered."
                      : "Try switching from Assigned to Me to All or resetting your active filters."}
                  </p>
                </div>
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {filteredUnanswered.map((item) => {
                  const assignedAgent = item.contributors?.[0]?.user?.name || "Unassigned";
                  const primaryContact = item.contacts?.[0];

                  return (
                    <div
                      key={item.leadId}
                      onClick={() => setSelectedLead(item)}
                      className="p-4 sm:p-5 hover:bg-primary-50/30 cursor-pointer transition-colors flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5 min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="font-bold text-sm text-gray-900">{item.madrasaName || item.leadName}</h4>
                          <p className="text-[10px] text-gray-500 font-mono">
                            {item.madrasaName ? `Code ${item.leadName} · ` : ""}ID {item.uniqueId || "missing"}
                          </p>
                          <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md bg-gray-100 text-gray-700">
                            {item.leadStatus}
                          </span>
                          <span
                            className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                              item.urgency === "HIGH"
                                ? "bg-rose-100 text-rose-800"
                                : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {Math.floor(item.elapsedHours)} Hours Unanswered
                          </span>
                        </div>

                        <p className="text-xs text-gray-700 italic bg-amber-50/80 p-2.5 rounded-xl border border-amber-200/70 max-w-2xl">
                          "{item.lastInboundMessage}"
                        </p>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500 pt-0.5">
                          {primaryContact?.name && (
                            <span>{primaryContact.name} ({primaryContact.phone})</span>
                          )}
                          {item.district && <span>• {item.district}</span>}
                          <span>• Rep: {assignedAgent}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedLead(item);
                          }}
                          className="px-3.5 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-all active:scale-95"
                        >
                          <Sparkles className="w-3.5 h-3.5 text-primary-100" />
                          <span>AI Reply Drawer</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

        {/* Live Drawer */}
        {selectedLead && (
          <WhatsAppChatDrawer
            isOpen={!!selectedLead}
            onClose={() => setSelectedLead(null)}
            leadId={selectedLead.leadId}
            leadName={selectedLead.leadName}
            district={selectedLead.district}
            contacts={selectedLead.contacts as any}
            onStatusUpdated={loadData}
          />
        )}
      </div>
    </DashboardLayout>
  );
}
