import React, { useState } from "react";
import { ChevronDown, ChevronUp, SlidersHorizontal } from "lucide-react";
import { LEAD_STATUSES, LEAD_STATUS_LABELS } from "./crm-types";
import type { DistrictItem, InternalUserItem, UniqueIdRangeFilterPayload } from "@/lib/crm-api";

export type RangeFilterState = Omit<UniqueIdRangeFilterPayload, "from" | "to" | "prefix">;

interface RangeFiltersSectionProps {
  filters: RangeFilterState;
  onChange: (next: RangeFilterState) => void;
  assigneeOptions: InternalUserItem[];
  districts?: DistrictItem[];
  defaultExpanded?: boolean;
}

const INTEREST_OPTIONS = [
  { id: "COLD", label: "Cold" },
  { id: "WARM", label: "Warm" },
  { id: "HOT", label: "Hot" },
  { id: "READY_TO_CLOSE", label: "Ready to Close" },
];

export function buildCleanRangeFilters(filters: RangeFilterState): RangeFilterState {
  return {
    ...(filters.statuses?.length ? { statuses: filters.statuses } : {}),
    ...(filters.interestLevels?.length ? { interestLevels: filters.interestLevels } : {}),
    ...(filters.assignedUserId ? { assignedUserId: filters.assignedUserId } : {}),
    ...(filters.district ? { district: filters.district } : {}),
    ...(filters.repliedState && filters.repliedState !== "all" ? { repliedState: filters.repliedState } : {}),
    ...(filters.neverContacted ? { neverContacted: true } : {}),
    ...(!filters.neverContacted && filters.lastContactedFrom ? { lastContactedFrom: new Date(filters.lastContactedFrom).toISOString() } : {}),
    ...(!filters.neverContacted && filters.lastContactedTo ? { lastContactedTo: new Date(filters.lastContactedTo).toISOString() } : {}),
    ...(filters.followUpFrom ? { followUpFrom: new Date(filters.followUpFrom).toISOString() } : {}),
    ...(filters.followUpTo ? { followUpTo: new Date(filters.followUpTo).toISOString() } : {}),
    ...(filters.createdFrom ? { createdFrom: new Date(filters.createdFrom).toISOString() } : {}),
    ...(filters.createdTo ? { createdTo: new Date(filters.createdTo).toISOString() } : {}),
  };
}

export const RangeFiltersSection: React.FC<RangeFiltersSectionProps> = ({
  filters,
  onChange,
  assigneeOptions,
  districts = [],
  defaultExpanded = false,
}) => {
  const [expanded, setExpanded] = useState(defaultExpanded);

  const toggleInArray = (list: string[] | undefined, value: string) => {
    const current = list || [];
    return current.includes(value) ? current.filter((v) => v !== value) : [...current, value];
  };

  const activeCount = [
    filters.statuses?.length ? 1 : 0,
    filters.interestLevels?.length ? 1 : 0,
    filters.assignedUserId ? 1 : 0,
    filters.district ? 1 : 0,
    filters.repliedState && filters.repliedState !== "all" ? 1 : 0,
    filters.neverContacted || filters.lastContactedFrom || filters.lastContactedTo ? 1 : 0,
    filters.followUpFrom || filters.followUpTo ? 1 : 0,
    filters.createdFrom || filters.createdTo ? 1 : 0,
  ].reduce((a, b) => a + b, 0);

  return (
    <div className="rounded-2xl border border-gray-200 bg-gray-50/70 overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-bold text-gray-800 hover:bg-gray-100/70 transition-colors"
      >
        <span className="flex items-center gap-2">
          <SlidersHorizontal className="w-3.5 h-3.5 text-indigo-600" />
          <span>Advanced Filters (Stage, Owner, Last Contacted, Dates…)</span>
          {activeCount > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 text-[10px]">
              {activeCount} active
            </span>
          )}
        </span>
        {expanded ? <ChevronUp className="w-4 h-4 text-gray-500" /> : <ChevronDown className="w-4 h-4 text-gray-500" />}
      </button>

      {expanded && (
        <div className="p-3.5 pt-2 border-t border-gray-200/80 space-y-3 bg-white">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-[11px] font-bold text-gray-700">Pipeline Stages / Status</label>
              {filters.statuses?.length ? (
                <button
                  type="button"
                  onClick={() => onChange({ ...filters, statuses: undefined })}
                  className="text-[10px] font-semibold text-indigo-600 hover:underline"
                >
                  Clear ({filters.statuses.length})
                </button>
              ) : null}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {LEAD_STATUSES.map((status) => {
                const selected = Boolean(filters.statuses?.includes(status));
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => {
                      const next = toggleInArray(filters.statuses, status);
                      onChange({ ...filters, statuses: next.length ? next : undefined });
                    }}
                    className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition-colors ${
                      selected
                        ? "bg-indigo-600 text-white border-indigo-600"
                        : "bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100"
                    }`}
                  >
                    {LEAD_STATUS_LABELS[status]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <label className="block text-[11px] font-bold text-gray-700 mb-1">Assigned To</label>
              <select
                value={filters.assignedUserId || ""}
                onChange={(e) => onChange({ ...filters, assignedUserId: e.target.value || undefined })}
                className="w-full h-8 px-2.5 rounded-lg border border-gray-200 bg-gray-50 text-xs font-semibold"
              >
                <option value="">All Owners</option>
                <option value="unassigned">Unassigned Only</option>
                {assigneeOptions.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-gray-700 mb-1">WhatsApp Reply State</label>
              <select
                value={filters.repliedState || "all"}
                onChange={(e) => onChange({ ...filters, repliedState: e.target.value as RangeFilterState["repliedState"] })}
                className="w-full h-8 px-2.5 rounded-lg border border-gray-200 bg-gray-50 text-xs font-semibold"
              >
                <option value="all">All (Replied &amp; Unreplied)</option>
                <option value="replied">Has Replied</option>
                <option value="not_replied">Not Replied Yet</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-gray-700 mb-1">District</label>
              {districts.length > 0 ? (
                <select
                  value={filters.district || ""}
                  onChange={(e) => onChange({ ...filters, district: e.target.value || undefined })}
                  className="w-full h-8 px-2.5 rounded-lg border border-gray-200 bg-gray-50 text-xs font-semibold"
                >
                  <option value="">All Districts</option>
                  {districts.map((d) => (
                    <option key={d.id} value={d.name}>
                      {d.name}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  placeholder="Any district"
                  value={filters.district || ""}
                  onChange={(e) => onChange({ ...filters, district: e.target.value || undefined })}
                  className="w-full h-8 px-2.5 rounded-lg border border-gray-200 bg-gray-50 text-xs"
                />
              )}
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-gray-700 mb-1">Interest Level</label>
            <div className="flex flex-wrap gap-1.5">
              {INTEREST_OPTIONS.map((opt) => {
                const selected = Boolean(filters.interestLevels?.includes(opt.id));
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      const next = toggleInArray(filters.interestLevels, opt.id);
                      onChange({ ...filters, interestLevels: next.length ? next : undefined });
                    }}
                    className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition-colors ${
                      selected
                        ? "bg-amber-600 text-white border-amber-600"
                        : "bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2 pt-1 border-t border-gray-100">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="text-[11px] font-bold text-gray-700">Last Contacted Date Range</span>
              <label className="flex items-center gap-1.5 text-[11px] font-semibold text-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(filters.neverContacted)}
                  onChange={(e) => onChange({ ...filters, neverContacted: e.target.checked })}
                  className="rounded border-gray-300 text-indigo-600"
                />
                <span>Never Contacted Only</span>
              </label>
            </div>
            {!filters.neverContacted && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] text-gray-500 mb-0.5">Last Contacted From</label>
                  <input
                    type="datetime-local"
                    value={filters.lastContactedFrom || ""}
                    onChange={(e) => onChange({ ...filters, lastContactedFrom: e.target.value || undefined })}
                    className="w-full h-8 px-2 rounded-lg border border-gray-200 bg-gray-50 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 mb-0.5">Last Contacted To</label>
                  <input
                    type="datetime-local"
                    value={filters.lastContactedTo || ""}
                    onChange={(e) => onChange({ ...filters, lastContactedTo: e.target.value || undefined })}
                    className="w-full h-8 px-2 rounded-lg border border-gray-200 bg-gray-50 text-xs"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 border-t border-gray-100">
            <div>
              <label className="block text-[10px] font-bold text-gray-600 mb-0.5">Follow-up From</label>
              <input
                type="datetime-local"
                value={filters.followUpFrom || ""}
                onChange={(e) => onChange({ ...filters, followUpFrom: e.target.value || undefined })}
                className="w-full h-8 px-2 rounded-lg border border-gray-200 bg-gray-50 text-xs"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-gray-600 mb-0.5">Follow-up To</label>
              <input
                type="datetime-local"
                value={filters.followUpTo || ""}
                onChange={(e) => onChange({ ...filters, followUpTo: e.target.value || undefined })}
                className="w-full h-8 px-2 rounded-lg border border-gray-200 bg-gray-50 text-xs"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-gray-600 mb-0.5">Created From</label>
              <input
                type="datetime-local"
                value={filters.createdFrom || ""}
                onChange={(e) => onChange({ ...filters, createdFrom: e.target.value || undefined })}
                className="w-full h-8 px-2 rounded-lg border border-gray-200 bg-gray-50 text-xs"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-gray-600 mb-0.5">Created To</label>
              <input
                type="datetime-local"
                value={filters.createdTo || ""}
                onChange={(e) => onChange({ ...filters, createdTo: e.target.value || undefined })}
                className="w-full h-8 px-2 rounded-lg border border-gray-200 bg-gray-50 text-xs"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
