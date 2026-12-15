import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Users, Sparkles, CalendarClock, Trash, AlertTriangle, Loader2, Hash } from "lucide-react";
import { LEAD_STATUSES, LEAD_STATUS_LABELS, type LeadStatus } from "./crm-types";
import { formatLocalDateForInput } from "./crm-utils";
import { bulkLeadAction, getUniqueIdRangeCount, type DistrictItem, type InternalUserItem } from "@/lib/crm-api";
import { buildCleanRangeFilters, RangeFiltersSection, type RangeFilterState } from "./RangeFiltersSection";

interface LeadRangeBulkModalProps {
  isOpen: boolean;
  onClose: () => void;
  token: string | null;
  assigneeOptions: InternalUserItem[];
  districts?: DistrictItem[];
  effectiveUserId?: string;
  canDelete: boolean;
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
}

type RangeAction = "ASSIGN" | "STATUS" | "FOLLOW_UP" | "DELETE";

export const LeadRangeBulkModal: React.FC<LeadRangeBulkModalProps> = ({
  isOpen,
  onClose,
  token,
  assigneeOptions,
  districts = [],
  effectiveUserId,
  canDelete,
  onSuccess,
  onError,
}) => {
  const [fromId, setFromId] = useState("");
  const [toId, setToId] = useState("");
  const [prefix, setPrefix] = useState("");
  const [filters, setFilters] = useState<RangeFilterState>({});
  const [action, setAction] = useState<RangeAction>("ASSIGN");
  const [selectedUserId, setSelectedUserId] = useState(effectiveUserId || assigneeOptions[0]?.id || "");
  const [selectedStatus, setSelectedStatus] = useState<LeadStatus>("FOLLOW_UP");
  const [followUpDate, setFollowUpDate] = useState(() => formatLocalDateForInput(new Date()));
  const [remarks, setRemarks] = useState("");
  const [matchedCount, setMatchedCount] = useState<number | null>(null);
  const [countError, setCountError] = useState<string | null>(null);
  const [counting, setCounting] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen && !selectedUserId) {
      setSelectedUserId(effectiveUserId || assigneeOptions[0]?.id || "");
    }
  }, [isOpen, effectiveUserId, assigneeOptions, selectedUserId]);

  useEffect(() => {
    if (!isOpen || !token || !fromId.trim() || !toId.trim()) {
      setMatchedCount(null);
      setCountError(null);
      return;
    }
    const timer = window.setTimeout(async () => {
      setCounting(true);
      setCountError(null);
      try {
        const res = await getUniqueIdRangeCount({
          from: fromId.trim(),
          to: toId.trim(),
          prefix: prefix.trim() || undefined,
          ...buildCleanRangeFilters(filters),
        }, token);
        setMatchedCount(res.count);
      } catch (err: any) {
        setMatchedCount(null);
        setCountError(err?.message || "Invalid unique ID range");
      } finally {
        setCounting(false);
      }
    }, 300);
    return () => window.clearTimeout(timer);
  }, [isOpen, token, fromId, toId, prefix, filters]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !fromId.trim() || !toId.trim() || submitting) return;
    setSubmitting(true);
    try {
      const res = await bulkLeadAction(
        {
          uniqueIdRange: {
            from: fromId.trim(),
            to: toId.trim(),
            ...(prefix.trim() ? { prefix: prefix.trim() } : {}),
            ...buildCleanRangeFilters(filters),
          },
          action,
          ...(action === "ASSIGN" ? { contributors: [{ userId: selectedUserId, percentage: 100 }] } : {}),
          ...(action === "STATUS" ? { status: selectedStatus, remarks: remarks.trim() || undefined } : {}),
          ...(action === "FOLLOW_UP" ? { followUpDate: followUpDate || null, remarks: remarks.trim() || undefined } : {}),
        },
        token,
      );
      onSuccess(`Updated ${res.count} lead(s) in range ${fromId.trim()}–${toId.trim()}.`);
      onClose();
    } catch (err: any) {
      onError(err?.message || "Failed to execute range bulk action");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.5 }}
          exit={{ opacity: 0 }}
          onClick={() => !submitting && onClose()}
          className="fixed inset-0 bg-black backdrop-blur-xs"
        />
        <motion.form
          onSubmit={handleSubmit}
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="relative bg-white w-full max-w-xl rounded-3xl p-6 shadow-2xl z-10 space-y-4 max-h-[90vh] overflow-y-auto"
        >
          <div className="flex items-center justify-between border-b border-gray-100 pb-3">
            <div>
              <h3 className="text-lg font-black text-gray-900 flex items-center gap-2">
                <Hash className="w-5 h-5 text-indigo-600" />
                <span>Bulk Action by Unique ID Range</span>
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Target all leads whose unique ID falls within a numeric range (e.g. 1000 to 1500).
              </p>
            </div>
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-xl"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-gray-700 mb-1">From ID *</label>
              <input
                type="text"
                required
                placeholder="e.g. 1000"
                value={fromId}
                onChange={(e) => setFromId(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-gray-200 bg-gray-50 text-xs font-semibold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-gray-700 mb-1">To ID *</label>
              <input
                type="text"
                required
                placeholder="e.g. 1500"
                value={toId}
                onChange={(e) => setToId(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-gray-200 bg-gray-50 text-xs font-semibold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-gray-700 mb-1">Prefix (optional)</label>
              <input
                type="text"
                placeholder="e.g. dh, kzd"
                value={prefix}
                onChange={(e) => setPrefix(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-gray-200 bg-gray-50 text-xs font-semibold"
              />
            </div>
          </div>

          <RangeFiltersSection
            filters={filters}
            onChange={setFilters}
            assigneeOptions={assigneeOptions}
            districts={districts}
          />

          <div className="rounded-xl bg-gray-50 border border-gray-200 px-3 py-2 text-xs">
            {counting ? (
              <span className="text-gray-500 flex items-center gap-1.5">
                <Loader2 className="w-3.5 h-3.5 animate-spin" /> Counting matching leads…
              </span>
            ) : countError ? (
              <span className="text-rose-600 font-semibold">{countError}</span>
            ) : matchedCount !== null ? (
              <span className="text-gray-800 font-semibold">
                Matched leads: <strong className="text-indigo-700">{matchedCount}</strong>
              </span>
            ) : (
              <span className="text-gray-500">Enter From ID and To ID to preview how many leads match.</span>
            )}
          </div>

          <div>
            <label className="block text-[11px] font-bold text-gray-700 mb-1.5">Action *</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {([
                { id: "ASSIGN", label: "Assign", icon: Users },
                { id: "STATUS", label: "Stage", icon: Sparkles },
                { id: "FOLLOW_UP", label: "Follow-up", icon: CalendarClock },
                ...(canDelete ? [{ id: "DELETE", label: "Delete", icon: Trash }] : []),
              ] as Array<{ id: RangeAction; label: string; icon: any }>).map((item) => {
                const Icon = item.icon;
                const active = action === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setAction(item.id)}
                    className={`px-2.5 py-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                      active
                        ? item.id === "DELETE"
                          ? "bg-rose-50 border-rose-500 text-rose-700"
                          : "bg-indigo-50 border-indigo-500 text-indigo-700"
                        : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {action === "ASSIGN" && (
            <div>
              <label className="block text-[11px] font-bold text-gray-700 mb-1">Assign To *</label>
              <select
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
                required
                className="w-full h-9 px-3 rounded-lg border border-gray-200 bg-gray-50 text-xs font-semibold"
              >
                <option value="">-- Choose Team Member --</option>
                {assigneeOptions.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.id === effectiveUserId ? `${u.name} (You)` : `${u.name} (${u.role?.replace(/_/g, " ")})`}
                  </option>
                ))}
              </select>
            </div>
          )}

          {action === "STATUS" && (
            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-gray-700 mb-1">New Stage *</label>
                <select
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value as LeadStatus)}
                  className="w-full h-9 px-3 rounded-lg border border-gray-200 bg-gray-50 text-xs font-semibold"
                >
                  {LEAD_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {LEAD_STATUS_LABELS[status]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-gray-700 mb-1">Remarks (optional)</label>
                <input
                  type="text"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Optional note for history"
                  className="w-full h-9 px-3 rounded-lg border border-gray-200 bg-gray-50 text-xs"
                />
              </div>
            </div>
          )}

          {action === "FOLLOW_UP" && (
            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-gray-700 mb-1">Follow-up Date</label>
                <input
                  type="datetime-local"
                  value={followUpDate}
                  onChange={(e) => setFollowUpDate(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-gray-200 bg-gray-50 text-xs font-semibold"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-gray-700 mb-1">Remarks (optional)</label>
                <input
                  type="text"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Optional follow-up note"
                  className="w-full h-9 px-3 rounded-lg border border-gray-200 bg-gray-50 text-xs"
                />
              </div>
            </div>
          )}

          {action === "DELETE" && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-800 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <span>All matching leads in this unique ID range will be marked deleted.</span>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-gray-200 text-xs font-bold text-gray-600 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !matchedCount || (action === "ASSIGN" && !selectedUserId)}
              className={`px-4 py-2 rounded-xl text-xs font-bold text-white flex items-center gap-1.5 disabled:opacity-50 ${
                action === "DELETE" ? "bg-rose-600 hover:bg-rose-700" : "bg-indigo-600 hover:bg-indigo-700"
              }`}
            >
              {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Apply to {matchedCount ?? 0} Lead(s)</span>
            </button>
          </div>
        </motion.form>
      </div>
    </AnimatePresence>
  );
};
