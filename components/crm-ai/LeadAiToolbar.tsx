import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  X,
  SlidersHorizontal,
  RotateCcw,
  Clock,
  History,
  Flame,
  Building2,
  AlertTriangle,
  UserCheck,
  Users,
  UserX,
  MessageSquare,
} from "lucide-react";
import {
  LEAD_STATUSES,
  LEAD_STATUS_LABELS,
  type LeadSortOption,
  type LeadStatus,
} from "@/components/crm/crm-types";
import { CrmChipDropdown } from "@/components/crm/CrmChipDropdown";
import { cn } from "@/lib/utils";

interface LeadAiToolbarProps {
  search: string;
  setSearch: (s: string) => void;
  searchLoading?: boolean;
  selectedAssignee: string;
  currentUserId?: string;
  currentUserName?: string;
  setSelectedAssignee: (a: string) => void;
  assigneeOptions: Array<{ id: string; name: string; role?: string }>;
  assigneeCounts: { me: number; all: number; unassigned: number };
  activeStage: string;
  setActiveStage: (s: string) => void;
  stageCounts: Record<string, number>;
  smartPreset: string;
  setSmartPreset: (p: any) => void;
  smartCounts: {
    all: number;
    aiPriority: number;
    closingFocus: number;
    overdue: number;
    today: number;
    untreated: number;
    stale: number;
    hotWarm: number;
    quality: number;
    noFollowup: number;
  };
  selectedDistrict: string;
  setSelectedDistrict: (d: string) => void;
  availableDistricts: string[];
  sortBy: LeadSortOption;
  setSortBy: (s: LeadSortOption) => void;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
  showAdvancedFilters: boolean;
  setShowAdvancedFilters: React.Dispatch<React.SetStateAction<boolean>>;
  dueDateFilter: string;
  setDueDateFilter: (f: any) => void;
  dueDateFrom: string;
  setDueDateFrom: (d: string) => void;
  dueDateTo: string;
  setDueDateTo: (d: string) => void;
  lastContactedFilter: string;
  setLastContactedFilter: (f: any) => void;
  whatsappResponseFilter: string;
  setWhatsappResponseFilter: (f: string) => void;
  responseDateFrom: string;
  setResponseDateFrom: (date: string) => void;
  responseDateTo: string;
  setResponseDateTo: (date: string) => void;
  leadScoreFilter: string;
  setLeadScoreFilter: (f: string) => void;
  identifierQualityFilter: string;
  setIdentifierQualityFilter: (f: string) => void;
  institutionSizeFilter: string;
  setInstitutionSizeFilter: (f: any) => void;
}

export const LeadAiToolbar: React.FC<LeadAiToolbarProps> = ({
  search,
  setSearch,
  searchLoading = false,
  selectedAssignee,
  currentUserId,
  currentUserName,
  setSelectedAssignee,
  assigneeOptions,
  assigneeCounts,
  activeStage,
  setActiveStage,
  stageCounts,
  smartPreset,
  setSmartPreset,
  smartCounts,
  selectedDistrict,
  setSelectedDistrict,
  availableDistricts,
  sortBy,
  setSortBy,
  hasActiveFilters,
  onResetFilters,
  showAdvancedFilters,
  setShowAdvancedFilters,
  dueDateFilter,
  setDueDateFilter,
  dueDateFrom,
  setDueDateFrom,
  dueDateTo,
  setDueDateTo,
  lastContactedFilter,
  setLastContactedFilter,
  whatsappResponseFilter,
  setWhatsappResponseFilter,
  responseDateFrom,
  setResponseDateFrom,
  responseDateTo,
  setResponseDateTo,
  leadScoreFilter,
  setLeadScoreFilter,
  identifierQualityFilter,
  setIdentifierQualityFilter,
  institutionSizeFilter,
  setInstitutionSizeFilter,
}) => {
  const displayedAssigneeId = selectedAssignee.startsWith("USER:")
    ? selectedAssignee.slice(5)
    : "";
  const displayedAssignee = assigneeOptions.find(
    (user) => user.id === displayedAssigneeId,
  );
  const assigneeLabel = selectedAssignee.startsWith("USER:")
    ? `Rep: ${displayedAssignee?.name ?? "Unknown"}`
    : "Filter by Rep";

  const advancedFilterCount = [
    dueDateFilter !== "ALL",
    lastContactedFilter !== "ALL",
    whatsappResponseFilter !== "ALL" ||
      Boolean(responseDateFrom) ||
      Boolean(responseDateTo),
    leadScoreFilter !== "ALL",
    identifierQualityFilter !== "ALL",
    institutionSizeFilter !== "ALL",
  ].filter(Boolean).length;

  return (
    <div className="bg-white rounded-2xl p-3 sm:p-4 border border-gray-200/90 shadow-2xs space-y-3">
      {/* Row 1: Responsive Ownership Scope + Search + Filters Toggle */}
      <div className="flex flex-col lg:flex-row lg:items-center gap-2.5">
        <div className="grid grid-cols-3 gap-1 p-1 bg-gray-100/90 rounded-xl border border-gray-200/80 w-full lg:w-auto lg:min-w-[340px] text-xs font-bold select-none shrink-0">
          <button
            type="button"
            onClick={() => setSelectedAssignee("ME")}
            className={cn(
              "h-8 px-1.5 sm:px-3 rounded-lg transition-all flex items-center justify-center gap-1 sm:gap-1.5 text-[11px] sm:text-xs truncate",
              selectedAssignee === "ME"
                ? "bg-primary-600 text-white shadow-2xs font-bold"
                : "text-gray-600 hover:text-gray-900",
            )}
          >
            <UserCheck className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate sm:hidden">Mine</span>
            <span className="hidden sm:inline truncate">Assigned to Me</span>
            <span
              className={cn(
                "text-[11px] px-1.5 py-0.2 rounded-full font-bold shrink-0",
                selectedAssignee === "ME"
                  ? "bg-white/20 text-white"
                  : "bg-gray-200 text-gray-700",
              )}
            >
              {assigneeCounts.me}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSelectedAssignee("ALL")}
            className={cn(
              "h-8 px-1.5 sm:px-3 rounded-lg transition-all flex items-center justify-center gap-1 sm:gap-1.5 text-[11px] sm:text-xs truncate",
              selectedAssignee === "ALL"
                ? "bg-white text-gray-900 shadow-2xs font-bold border border-gray-200"
                : "text-gray-600 hover:text-gray-900",
            )}
          >
            <Users className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate sm:hidden">All</span>
            <span className="hidden sm:inline truncate">All Leads</span>
            <span className="text-[11px] px-1.5 py-0.2 rounded-full bg-gray-200 text-gray-700 font-bold shrink-0">
              {assigneeCounts.all}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSelectedAssignee("UNASSIGNED")}
            className={cn(
              "h-8 px-1.5 sm:px-3 rounded-lg transition-all flex items-center justify-center gap-1 sm:gap-1.5 text-[11px] sm:text-xs truncate",
              selectedAssignee === "UNASSIGNED"
                ? "bg-amber-600 text-white shadow-2xs font-bold"
                : "text-gray-600 hover:text-gray-900",
            )}
          >
            <UserX className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate sm:hidden">Open</span>
            <span className="hidden sm:inline truncate">Unassigned</span>
            <span
              className={cn(
                "text-[11px] px-1.5 py-0.2 rounded-full font-bold shrink-0",
                selectedAssignee === "UNASSIGNED"
                  ? "bg-white/20 text-white"
                  : "bg-gray-200 text-gray-700",
              )}
            >
              {assigneeCounts.unassigned}
            </span>
          </button>
        </div>

        <div className="flex items-center gap-2 flex-1 min-w-0">
          <div className="relative flex-1 min-w-0">
            {searchLoading ? (
              <span
                role="status"
                aria-label="Searching leads"
                className="absolute left-3 top-1/2 -translate-y-1/2"
              >
                <Search className="w-3.5 h-3.5 text-primary-600 animate-pulse" />
              </span>
            ) : (
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
            )}
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search madrasa, place, phone..."
              aria-label="Search CRM leads"
              aria-busy={searchLoading}
              autoComplete="off"
              maxLength={120}
              className="w-full h-9 pl-8 pr-8 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-500 font-medium text-gray-900 placeholder:text-gray-400 transition-all"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
                title="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowAdvancedFilters((p) => !p)}
            className={cn(
              "h-9 px-3 rounded-xl text-xs font-semibold border transition-all flex items-center justify-center gap-1.5 active:scale-95 shrink-0",
              showAdvancedFilters || advancedFilterCount > 0
                ? "bg-primary-50 text-primary-900 border-primary-300 font-bold shadow-2xs"
                : "bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100",
            )}
            title="Toggle more filters"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-primary-700" />
            <span className="hidden sm:inline">More Filters</span>
            {advancedFilterCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-primary-600 text-white text-[10px] font-black leading-tight">
                {advancedFilterCount}
              </span>
            )}
          </button>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="h-9 px-2.5 bg-gray-50 hover:bg-gray-100 text-gray-700 rounded-xl text-xs font-semibold transition-all flex items-center gap-1 active:scale-95 border border-gray-200 shrink-0"
              title="Reset all filters"
            >
              <RotateCcw className="w-3.5 h-3.5 text-gray-500 shrink-0" />
              <span className="hidden md:inline">Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* Row 2: Uncrowded Wrapping Quick Filters */}
      <div className="flex flex-wrap items-center gap-2 pt-0.5 select-none">
        <CrmChipDropdown
          // label={assigneeLabel}
          value={selectedAssignee}
          options={[
            {
              value: "ME",
              label: `Assigned to Me${currentUserName ? ` · ${currentUserName}` : ""} (${assigneeCounts.me})`,
            },
            { value: "ALL", label: `All Assignees (${assigneeCounts.all})` },
            {
              value: "UNASSIGNED",
              label: `Unassigned (${assigneeCounts.unassigned})`,
            },
            ...assigneeOptions
              .filter((u) => !!u.id && !!u.name)
              .filter((u) => u.id !== currentUserId)
              .sort((a, b) => a.name.localeCompare(b.name))
              .map((u) => ({
                value: `USER:${u.id}`,
                label: `${u.name}${u.role ? ` · ${u.role}` : ""}`,
              })),
          ]}
          onChange={setSelectedAssignee}
          icon={<UserCheck className="w-3 h-3" />}
          isActive={selectedAssignee !== "ALL"}
          activeClassName="bg-primary-50 text-primary-900 border-primary-300 font-bold"
          minWidth="min-w-[210px]"
        />

        <CrmChipDropdown
          label={
            activeStage === "ALL"
              ? `All Stages (${stageCounts.ALL ?? 0})`
              : `${LEAD_STATUS_LABELS[activeStage as LeadStatus] ?? activeStage} (${stageCounts[activeStage] ?? 0})`
          }
          value={activeStage}
          options={[
            { value: "ALL", label: `All Stages (${stageCounts.ALL ?? 0})` },
            ...LEAD_STATUSES.map((st, idx) => ({
              value: st,
              label: `${idx + 1}. ${LEAD_STATUS_LABELS[st] ?? st} (${stageCounts[st] ?? 0})`,
            })),
          ]}
          onChange={setActiveStage}
          isActive={activeStage !== "ALL"}
          activeClassName="bg-primary-50 text-primary-900 border-primary-300 font-bold"
          minWidth="min-w-[200px]"
        />

        <CrmChipDropdown
          label={
            smartPreset === "ALL"
              ? `All Accounts (${smartCounts.all})`
              : smartPreset === "AI_PRIORITY"
                ? `AI Priority (${smartCounts.aiPriority})`
                : smartPreset === "CLOSING_FOCUS"
                  ? `Closing Focus (${smartCounts.closingFocus})`
                  : smartPreset === "OVERDUE"
                    ? `Overdue (${smartCounts.overdue})`
                    : smartPreset === "TODAY"
                      ? `Due Today (${smartCounts.today})`
                      : smartPreset.replace(/_/g, " ")
          }
          value={smartPreset}
          options={[
            { value: "ALL", label: `All Accounts (${smartCounts.all})` },
            {
              value: "AI_PRIORITY",
              label: `AI Next Up (${smartCounts.aiPriority})`,
            },
            {
              value: "CLOSING_FOCUS",
              label: `Closing Focus (${smartCounts.closingFocus})`,
            },
            { value: "OVERDUE", label: `Overdue (${smartCounts.overdue})` },
            { value: "TODAY", label: `Due Today (${smartCounts.today})` },
            {
              value: "UNTREATED",
              label: `Never Contacted (${smartCounts.untreated})`,
            },
            { value: "STALE", label: `Stale (>7d) (${smartCounts.stale})` },
            { value: "HOT_WARM", label: `Hot & Warm (${smartCounts.hotWarm})` },
            {
              value: "QUALITY",
              label: `Quality Leads (${smartCounts.quality})`,
            },
            {
              value: "NO_FOLLOWUP",
              label: `Needs Follow-up Date (${smartCounts.noFollowup})`,
            },
          ]}
          onChange={setSmartPreset}
          isActive={smartPreset !== "ALL"}
          activeClassName="bg-amber-50 text-amber-900 border-amber-300 font-bold"
          minWidth="min-w-[200px]"
        />

        <CrmChipDropdown
          label={
            selectedDistrict === "ALL"
              ? `Districts (${availableDistricts.length})`
              : selectedDistrict
          }
          value={selectedDistrict}
          options={[
            { value: "ALL", label: `Districts (${availableDistricts.length})` },
            ...availableDistricts.map((d) => ({ value: d, label: d })),
          ]}
          onChange={setSelectedDistrict}
          isActive={selectedDistrict !== "ALL"}
          activeClassName="bg-primary-50 text-primary-900 border-primary-300 font-bold"
          minWidth="min-w-[170px]"
        />

        <CrmChipDropdown
          label={
            sortBy === "SMART_PRIORITY"
              ? "Sort: AI Priority"
              : sortBy === "URGENT"
                ? "Sort: Overdue First"
                : sortBy === "FOLLOWUP_ASC"
                  ? "Sort: Earliest Due"
                  : sortBy === "FOLLOWUP_DESC"
                    ? "Sort: Latest Due"
                    : sortBy === "LAST_FOLLOWUP_ASC"
                      ? "Sort: Oldest Contact"
                      : sortBy === "LAST_FOLLOWUP_DESC"
                        ? "Sort: Recent Contact"
                        : sortBy === "LAST_RESPONSE_ASC"
                          ? "Sort: Oldest WA Reply"
                          : sortBy === "LAST_RESPONSE_DESC"
                            ? "Sort: Newest WA Reply"
                            : sortBy === "STATUS_CHANGED_DESC"
                              ? "Sort: Status Newest"
                              : sortBy === "SCORE_DESC"
                                ? "Sort: Hot to Cold"
                                : sortBy === "STUDENTS"
                                  ? "Sort: Size"
                                  : sortBy === "NEWEST"
                                    ? "Sort: Newest"
                                    : "Sort: A-Z"
          }
          value={sortBy}
          options={[
            { value: "SMART_PRIORITY", label: "AI Priority" },
            { value: "URGENT", label: "Overdue First" },
            { value: "FOLLOWUP_ASC", label: "Earliest Due" },
            { value: "FOLLOWUP_DESC", label: "Latest Due" },
            { value: "LAST_FOLLOWUP_ASC", label: "Oldest Contact" },
            { value: "LAST_FOLLOWUP_DESC", label: "Recent Contact" },
            { value: "LAST_RESPONSE_DESC", label: "Newest WhatsApp Reply" },
            { value: "LAST_RESPONSE_ASC", label: "Oldest WhatsApp Reply" },
            { value: "STATUS_CHANGED_DESC", label: "Status Newest" },
            { value: "SCORE_DESC", label: "Hot to Cold" },
            { value: "STUDENTS", label: "Size (Highest)" },
            { value: "NEWEST", label: "Newest Added" },
            { value: "NAME", label: "Name (A-Z)" },
          ]}
          onChange={(val) => setSortBy(val as LeadSortOption)}
          isActive={sortBy !== "SMART_PRIORITY"}
          activeClassName="bg-primary-50 text-primary-900 border-primary-300 font-bold"
          minWidth="min-w-[180px]"
        />

        {smartCounts.overdue > 0 && (
          <button
            type="button"
            onClick={() =>
              setSmartPreset((p: string) =>
                p === "OVERDUE" ? "ALL" : "OVERDUE",
              )
            }
            className={cn(
              "h-7 px-2.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1 border shrink-0 active:scale-95",
              smartPreset === "OVERDUE"
                ? "bg-rose-50 text-rose-800 border-rose-300 font-bold"
                : "bg-rose-50/60 text-rose-700 border-rose-200/80 hover:bg-rose-100/60",
            )}
          >
            <AlertTriangle className="w-3 h-3 text-rose-600 shrink-0" />
            <span>{smartCounts.overdue} Overdue</span>
          </button>
        )}

        {smartCounts.today > 0 && (
          <button
            type="button"
            onClick={() =>
              setSmartPreset((p: string) => (p === "TODAY" ? "ALL" : "TODAY"))
            }
            className={cn(
              "h-7 px-2.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1 border shrink-0 active:scale-95",
              smartPreset === "TODAY"
                ? "bg-amber-50 text-amber-900 border-amber-300 font-bold"
                : "bg-amber-50/60 text-amber-800 border-amber-200/80 hover:bg-amber-100/60",
            )}
          >
            <Clock className="w-3 h-3 text-amber-600 shrink-0" />
            <span>{smartCounts.today} Due Today</span>
          </button>
        )}
      </div>

      {/* Expandable Granular Filters Panel */}
      <AnimatePresence>
        {showAdvancedFilters && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="pt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 bg-gray-50/80 p-3.5 rounded-2xl border border-gray-200/80">
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-gray-700 uppercase tracking-wider flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-amber-600" /> Follow-up Due
                </label>
                <select
                  value={dueDateFilter}
                  onChange={(e) => setDueDateFilter(e.target.value)}
                  className="w-full h-9 bg-white border border-gray-200 text-xs font-medium px-2.5 rounded-xl text-gray-800"
                >
                  <option value="ALL">All Due Dates</option>
                  <option value="OVERDUE">Overdue Only</option>
                  <option value="TODAY">Due Today</option>
                  <option value="TOMORROW">Due Tomorrow</option>
                  <option value="THIS_WEEK">Due This Week (Next 7d)</option>
                  <option value="NEXT_WEEK">Due Next Week</option>
                  <option value="CUSTOM">Custom Date Range...</option>
                </select>
                {dueDateFilter === "CUSTOM" && (
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <input
                      type="date"
                      value={dueDateFrom}
                      onChange={(e) => setDueDateFrom(e.target.value)}
                      className="bg-white border border-gray-200 text-xs h-8 px-2 rounded-xl"
                    />
                    <input
                      type="date"
                      value={dueDateTo}
                      onChange={(e) => setDueDateTo(e.target.value)}
                      className="bg-white border border-gray-200 text-xs h-8 px-2 rounded-xl"
                    />
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-gray-700 uppercase tracking-wider flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5 text-blue-600" /> Last
                  Interaction
                </label>
                <select
                  value={lastContactedFilter}
                  onChange={(e) => setLastContactedFilter(e.target.value)}
                  className="w-full h-9 bg-white border border-gray-200 text-xs font-medium px-2.5 rounded-xl text-gray-800"
                >
                  <option value="ALL">All Activity</option>
                  <option value="UNTREATED">Never Contacted</option>
                  <option value="STALE_7D">Stale: Untouched &gt; 7 Days</option>
                  <option value="STALE_3D">Untouched &gt; 3 Days</option>
                  <option value="RECENT_48H">Contacted within 48 Hours</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-gray-700 uppercase tracking-wider flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5 text-primary-700" />{" "}
                  WhatsApp Response
                </label>
                <select
                  value={whatsappResponseFilter}
                  onChange={(e) => setWhatsappResponseFilter(e.target.value)}
                  className="w-full h-9 bg-white border border-gray-200 text-xs font-medium px-2.5 rounded-xl text-gray-800"
                >
                  <option value="ALL">Any response</option>
                  <option value="REPLIED">Replied</option>
                  <option value="NOT_REPLIED">Not replied</option>
                </select>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <input
                    aria-label="WhatsApp response from"
                    type="datetime-local"
                    value={responseDateFrom}
                    onChange={(e) => setResponseDateFrom(e.target.value)}
                    className="w-full bg-white border border-gray-200 text-[11px] h-8 px-2 rounded-xl"
                  />
                  <input
                    aria-label="WhatsApp response to"
                    type="datetime-local"
                    value={responseDateTo}
                    onChange={(e) => setResponseDateTo(e.target.value)}
                    className="w-full bg-white border border-gray-200 text-[11px] h-8 px-2 rounded-xl"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-gray-700 uppercase tracking-wider flex items-center gap-1.5">
                  <Flame className="w-3.5 h-3.5 text-orange-600" /> Lead Score
                </label>
                <select
                  value={leadScoreFilter}
                  onChange={(e) => setLeadScoreFilter(e.target.value)}
                  className="w-full h-9 bg-white border border-gray-200 text-xs font-medium px-2.5 rounded-xl text-gray-800"
                >
                  <option value="ALL">All Priority Levels</option>
                  <option value="HOT">Hot Deals</option>
                  <option value="WARM">Warm Prospects</option>
                  <option value="COLD">Cold Leads</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-gray-700 uppercase tracking-wider">
                  Identifier Quality
                </label>
                <select
                  value={identifierQualityFilter}
                  onChange={(e) => setIdentifierQualityFilter(e.target.value)}
                  className="w-full h-9 bg-white border border-gray-200 text-xs font-medium px-2.5 rounded-xl text-gray-800"
                >
                  <option value="ALL">All identifier records</option>
                  <option value="VALID">Valid code and numeric ID</option>
                  <option value="MISSING_ID">
                    Valid code, missing numeric ID
                  </option>
                  <option value="MISMATCH">Invalid code or ID mismatch</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-gray-700 uppercase tracking-wider flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-primary-700" /> Madrasa
                  Size
                </label>
                <select
                  value={institutionSizeFilter}
                  onChange={(e) => setInstitutionSizeFilter(e.target.value)}
                  className="w-full h-9 bg-white border border-gray-200 text-xs font-medium px-2.5 rounded-xl text-gray-800"
                >
                  <option value="ALL">All Sizes</option>
                  <option value="LARGE">Large (300+ Students)</option>
                  <option value="MEDIUM">Medium (100 - 300 Students)</option>
                  <option value="SMALL">Small (&lt; 100 Students)</option>
                </select>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
