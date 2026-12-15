import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Send, Loader2, Clock, CheckCircle2, MessageSquare } from "lucide-react";
import {
  getWhatsAppTemplates,
  previewRangeBulkWhatsApp,
  executeRangeBulkWhatsApp,
  type WhatsAppTemplateItem,
  type RangeBulkWhatsAppPreview,
} from "@/lib/crm-whatsapp-api";
import type { DistrictItem, InternalUserItem } from "@/lib/crm-api";
import { buildCleanRangeFilters, RangeFiltersSection, type RangeFilterState } from "./RangeFiltersSection";

interface LeadRangeWhatsAppModalProps {
  isOpen: boolean;
  onClose: () => void;
  token: string | null;
  assigneeOptions?: InternalUserItem[];
  districts?: DistrictItem[];
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
}

export const LeadRangeWhatsAppModal: React.FC<LeadRangeWhatsAppModalProps> = ({
  isOpen,
  onClose,
  token,
  assigneeOptions = [],
  districts = [],
  onSuccess,
  onError,
}) => {
  const [fromId, setFromId] = useState("");
  const [toId, setToId] = useState("");
  const [prefix, setPrefix] = useState("");
  const [filters, setFilters] = useState<RangeFilterState>({ statuses: ["NEW"] });
  const [templates, setTemplates] = useState<WhatsAppTemplateItem[]>([]);
  const [templateId, setTemplateId] = useState("");
  const [preview, setPreview] = useState<RangeBulkWhatsAppPreview | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen || !token) return;
    getWhatsAppTemplates(token)
      .then((list) => {
        setTemplates(list);
        if (!templateId && list[0]?.id) setTemplateId(list[0].id);
      })
      .catch(() => undefined);
  }, [isOpen, token]);

  useEffect(() => {
    if (!isOpen || !token || !fromId.trim() || !toId.trim() || !templateId) {
      setPreview(null);
      setPreviewError(null);
      return;
    }
    const timer = window.setTimeout(async () => {
      setLoadingPreview(true);
      setPreviewError(null);
      try {
        const res = await previewRangeBulkWhatsApp(token, {
          from: fromId.trim(),
          to: toId.trim(),
          prefix: prefix.trim() || undefined,
          templateId,
          ...buildCleanRangeFilters(filters),
        });
        setPreview(res);
      } catch (err: any) {
        setPreview(null);
        setPreviewError(err?.message || "Could not preview ID range");
      } finally {
        setLoadingPreview(false);
      }
    }, 350);
    return () => window.clearTimeout(timer);
  }, [isOpen, token, fromId, toId, prefix, templateId, filters]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !fromId.trim() || !toId.trim() || !templateId || submitting) return;
    setSubmitting(true);
    try {
      const res = await executeRangeBulkWhatsApp(token, {
        from: fromId.trim(),
        to: toId.trim(),
        prefix: prefix.trim() || undefined,
        templateId,
        ...buildCleanRangeFilters(filters),
      });
      onSuccess(res.message);
      onClose();
    } catch (err: any) {
      onError(err?.message || "Failed to queue range WhatsApp campaign");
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
                <MessageSquare className="w-5 h-5 text-emerald-600" />
                <span>Bulk WhatsApp by ID Range</span>
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Sends strictly from each lead&apos;s assigned WhatsApp number to NEW leads (up to 25/24h, 5 leads every 5 min).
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

          <div>
            <label className="block text-[11px] font-bold text-gray-700 mb-1">Preset Template *</label>
            <select
              required
              value={templateId}
              onChange={(e) => setTemplateId(e.target.value)}
              className="w-full h-9 px-3 rounded-lg border border-gray-200 bg-gray-50 text-xs font-semibold"
            >
              <option value="">-- Choose Preset Template --</option>
              {templates.map((tpl) => (
                <option key={tpl.id} value={tpl.id}>
                  {tpl.title}
                </option>
              ))}
            </select>
          </div>

          <RangeFiltersSection
            filters={filters}
            onChange={setFilters}
            assigneeOptions={assigneeOptions}
            districts={districts}
          />

          <div className="rounded-2xl bg-gray-50 border border-gray-200 p-3.5 space-y-2.5 text-xs">
            {loadingPreview ? (
              <div className="flex items-center gap-2 text-gray-500">
                <Loader2 className="w-4 h-4 animate-spin" /> Checking eligible NEW leads and 24h limits…
              </div>
            ) : previewError ? (
              <p className="text-rose-600 font-semibold">{previewError}</p>
            ) : preview ? (
              <>
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <span className="font-bold text-gray-900 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    Eligible to Queue: <strong className="text-emerald-700">{preview.eligibleCount}</strong> / {preview.totalInRange} leads in range
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5 text-[11px]">
                  {preview.skipped.notNew > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-gray-200 text-gray-700">Not NEW: {preview.skipped.notNew}</span>
                  )}
                  {preview.skipped.alreadySent > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">Already sent preset: {preview.skipped.alreadySent}</span>
                  )}
                  {preview.skipped.noAssignedWhatsApp > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700">Owner WA disconnected/unassigned: {preview.skipped.noAssignedWhatsApp}</span>
                  )}
                  {preview.skipped.noPhone > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-gray-200 text-gray-700">No phone: {preview.skipped.noPhone}</span>
                  )}
                  {preview.skipped.capReached > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800">Over 25/24h cap: {preview.skipped.capReached}</span>
                  )}
                </div>

                {preview.batches.length > 0 && (
                  <div className="pt-1 border-t border-gray-200/80 space-y-1">
                    <div className="text-[11px] font-bold text-gray-700 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-emerald-600" /> Paced Delivery Schedule (5 leads / 5 min):
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {preview.batches.map((b) => (
                        <span key={b.batchNumber} className="px-2 py-0.5 rounded-lg bg-emerald-100 text-emerald-800 text-[10px] font-semibold">
                          Batch {b.batchNumber} ({b.leadCount} leads): {b.delayMinutes === 0 ? "Now" : `+${b.delayMinutes}m`}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {preview.sampleLeads.length > 0 && (
                  <div className="pt-1 border-t border-gray-200/80 text-[11px] text-gray-600">
                    <span className="font-semibold text-gray-700">First leads:</span>{" "}
                    {preview.sampleLeads.map((l) => `${l.name} (${l.assignedUserName})`).join(", ")}
                    {preview.eligibleCount > preview.sampleLeads.length ? ` +${preview.eligibleCount - preview.sampleLeads.length} more` : ""}
                  </div>
                )}
              </>
            ) : (
              <span className="text-gray-500">Enter From ID, To ID, and select a preset template to preview eligible NEW leads.</span>
            )}
          </div>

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
              disabled={submitting || !preview?.eligibleCount}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-xs font-bold text-white flex items-center gap-1.5 disabled:opacity-50"
            >
              {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
              <span>Queue WhatsApp to {preview?.eligibleCount ?? 0} Lead(s)</span>
            </button>
          </div>
        </motion.form>
      </div>
    </AnimatePresence>
  );
};
