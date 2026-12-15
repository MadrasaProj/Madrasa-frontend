import { useState, useEffect } from "react";
import {
  Sparkles,
  ShieldCheck,
  Clock,
  Users,
  CheckCircle2,
  AlertTriangle,
  Play,
  RotateCw,
  Send,
  X,
} from "lucide-react";
import {
  BulkCampaignPayload,
  BulkCampaignPreviewResponse,
  ActiveCampaignProgress,
  previewBulkCampaign,
  executeBulkCampaign,
  getCampaignStatus,
  getWhatsAppTemplates,
  WhatsAppTemplateItem,
} from "@/lib/crm-whatsapp-api";
import { LEAD_STATUSES, LEAD_STATUS_LABELS } from "@/components/crm/crm-types";
import { useAuthStore } from "@/store/auth";
import { getCrmAiSocket } from "@/lib/crm-ai-socket";

interface WhatsAppBulkCampaignModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialStatus?: string;
  initialDistrict?: string;
  districts?: string[];
  onCampaignLaunched?: () => void;
}

export function WhatsAppBulkCampaignModal({
  isOpen,
  onClose,
  initialStatus,
  initialDistrict,
  districts = [],
  onCampaignLaunched,
}: WhatsAppBulkCampaignModalProps) {
  const token = useAuthStore((s) => s.accessToken);

  // Campaign Configuration State
  const [campaignTitle, setCampaignTitle] = useState("മദ്റസ ഫോളോ-അപ്പ് ക്യാമ്പയിൻ");
  const [targetStatus, setTargetStatus] = useState<string>(initialStatus || "NEW");
  const [targetDistrict, setTargetDistrict] = useState<string>(initialDistrict || "");
  
  const [templates, setTemplates] = useState<WhatsAppTemplateItem[]>([]);
  const [selectedTemplateIds, setSelectedTemplateIds] = useState<string[]>([]);
  const [presetDeliveryMode, setPresetDeliveryMode] = useState<"ALL_SELECTED" | "ONE_SELECTED">("ALL_SELECTED");

  // Optional attachments
  // Timing controls (Human-like delays)
  const [minDelay, setMinDelay] = useState(25);
  const [maxDelay, setMaxDelay] = useState(50);

  // Preview state
  const [preview, setPreview] = useState<BulkCampaignPreviewResponse | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);

  // Execution state
  const [activeCampaign, setActiveCampaign] = useState<ActiveCampaignProgress | null>(null);
  const [isExecuting, setIsExecuting] = useState(false);
  const [executionError, setExecutionError] = useState<string | null>(null);

  // Trigger preview on filter or timing change
  useEffect(() => {
    if (!isOpen || !token) return;
    fetchPreview();
  }, [isOpen, token, targetStatus, targetDistrict, minDelay, maxDelay, selectedTemplateIds.join(",")]);

  useEffect(() => {
    if (!isOpen || !token) return;
    getWhatsAppTemplates(token).then(setTemplates).catch(() => setExecutionError("Saved templates couldn't load. Reopen this campaign after checking your connection."));
  }, [isOpen, token]);

  // Campaign progress refreshes only when queue state changes over socket.
  useEffect(() => {
    if (!token || !activeCampaign?.id) return;
    const socket = getCrmAiSocket(token);
    let inFlight = false;
    const refresh = async () => {
      if (inFlight) return;
      inFlight = true;
      try {
        const status = await getCampaignStatus(token, activeCampaign.id);
        if (!status) return;
        setActiveCampaign(status);
        if (status.status === "COMPLETED" || status.status === "STOPPED") setIsExecuting(false);
      } catch { /* Keep last known progress during transient transport errors. */ }
      finally { inFlight = false; }
    };
    socket.on("whatsapp.message.status", refresh);
    socket.on("whatsapp.queue.changed", refresh);
    void refresh();
    return () => {
      socket.off("whatsapp.message.status", refresh);
      socket.off("whatsapp.queue.changed", refresh);
    };
  }, [token, activeCampaign?.id]);

  const fetchPreview = async () => {
    if (!token) return;
    setPreviewLoading(true);
    setPreviewError(null);
    try {
      const res = await previewBulkCampaign(token, {
        campaignTitle,
        targetStatus: targetStatus || undefined,
        targetDistrict: targetDistrict || undefined,
        excludeInteractedLast24h: true,
        templateIds: selectedTemplateIds,
        minDelaySeconds: minDelay,
        maxDelaySeconds: maxDelay,
      });
      setPreview(res);
    } catch (err: any) {
      setPreviewError(err.message || "Failed to load campaign preview");
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleLaunchCampaign = async () => {
    if (!token) return;
    if (selectedTemplateIds.length === 0) {
      setExecutionError("Select at least one saved preset bundle.");
      return;
    }

    if (!preview || preview.qualifiedCount === 0) {
      setExecutionError("No qualified leads match these criteria.");
      return;
    }

    setIsExecuting(true);
    setExecutionError(null);

    try {
      const payload: BulkCampaignPayload = {
        campaignTitle,
        targetStatus: targetStatus || undefined,
        targetDistrict: targetDistrict || undefined,
        excludeInteractedLast24h: true,
        templateVariants: [],
        templateIds: selectedTemplateIds,
        presetDeliveryMode,
        minDelaySeconds: minDelay,
        maxDelaySeconds: maxDelay,
      };

      const res = await executeBulkCampaign(token, payload);
      
      const initialProgress: ActiveCampaignProgress = {
        id: res.campaignId,
        title: campaignTitle,
        totalLeads: res.totalLeads,
        processedCount: 0,
        status: "RUNNING",
        startedAt: new Date().toISOString(),
      };
      setActiveCampaign(initialProgress);
      onCampaignLaunched?.();

    } catch (err: any) {
      setExecutionError(err.message || "Failed to launch campaign.");
      setIsExecuting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl max-w-3xl w-full shadow-2xl border border-gray-100 overflow-hidden flex flex-col my-auto max-h-[92vh]">
        
        {/* Header */}
        <div className="px-6 py-5 bg-gradient-to-r from-primary-800 to-primary-800 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-white/15 rounded-2xl">
              <Sparkles className="w-5 h-5 text-primary-300" />
            </div>
            <div>
              <h3 className="font-black text-base sm:text-lg tracking-tight">
                Anti-Spam Bulk WhatsApp Automation
              </h3>
              <p className="text-xs text-primary-100/90">
                Target eligible CRM leads with saved preset bundles and paced delivery
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-white/80 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body Content */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-5">
          {/* Active Campaign Progress Banner */}
          {activeCampaign && (
            <div className="p-4 bg-primary-50 border-2 border-primary-500/60 rounded-2xl shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="relative flex h-3 w-3">
                    {activeCampaign.status === "RUNNING" && (
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary-400 opacity-75"></span>
                    )}
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-primary-600"></span>
                  </span>
                  <span className="font-bold text-xs sm:text-sm text-primary-950">
                    Campaign in Progress: {activeCampaign.title}
                  </span>
                </div>
                <span className="text-xs font-black px-2.5 py-0.5 rounded-full bg-primary-200 text-primary-900">
                  {activeCampaign.status}
                </span>
              </div>

              {/* Progress Bar */}
              <div>
                <div className="flex justify-between text-xs text-primary-800 font-semibold mb-1">
                  <span>
                    Delivered: {activeCampaign.processedCount} / {activeCampaign.totalLeads} leads
                  </span>
                  <span>
                    {Math.round(
                      (activeCampaign.processedCount / (activeCampaign.totalLeads || 1)) * 100
                    )}
                    %
                  </span>
                </div>
                <div className="w-full bg-primary-200/70 h-2.5 rounded-full overflow-hidden">
                  <div
                    className="bg-primary-600 h-full rounded-full transition-all duration-500 ease-out"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.round(
                          (activeCampaign.processedCount / (activeCampaign.totalLeads || 1)) * 100
                        )
                      )}%`,
                    }}
                  />
                </div>
              </div>

              {activeCampaign.currentLeadName && activeCampaign.status === "RUNNING" && (
                <p className="text-[11px] text-primary-700 animate-pulse">
                    Queued message for: <strong>{activeCampaign.currentLeadName}</strong>...
                </p>
              )}

              {activeCampaign.status === "COMPLETED" && (
                <div className="flex items-center gap-2 text-xs font-bold text-primary-900 bg-primary-100 p-2.5 rounded-xl">
                  <CheckCircle2 className="w-4 h-4 text-primary-600" />
                  <span>Campaign queue finished. Review delivery statuses before scheduling follow-ups.</span>
                </div>
              )}
            </div>
          )}

          {/* Form Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Campaign Name
              </label>
              <input
                type="text"
                value={campaignTitle}
                onChange={(e) => setCampaignTitle(e.target.value)}
                placeholder="e.g. Malappuram Follow-Up Batch"
                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:ring-2 focus:ring-primary-500 focus:outline-none transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Target Lead Stage
              </label>
              <select
                value={targetStatus}
                onChange={(e) => setTargetStatus(e.target.value)}
                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:ring-2 focus:ring-primary-500 focus:outline-none transition-all"
              >
                <option value="">All Active Stages</option>
                {LEAD_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {LEAD_STATUS_LABELS[st]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Target District
              </label>
              <select
                value={targetDistrict}
                onChange={(e) => setTargetDistrict(e.target.value)}
                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:ring-2 focus:ring-primary-500 focus:outline-none transition-all"
              >
                <option value="">All Districts</option>
                {districts.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            {/* Delay Interval Settings */}
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Delivery Pace Range (Seconds)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={15}
                  max={60}
                  value={minDelay}
                  onChange={(e) => setMinDelay(Number(e.target.value))}
                  className="w-20 text-xs px-2.5 py-2 rounded-xl border border-gray-200 bg-gray-50 text-center focus:bg-white focus:ring-2 focus:ring-primary-500 focus:outline-none"
                />
                <span className="text-xs text-gray-400 font-bold">to</span>
                <input
                  type="number"
                  min={25}
                  max={120}
                  value={maxDelay}
                  onChange={(e) => setMaxDelay(Number(e.target.value))}
                  className="w-20 text-xs px-2.5 py-2 rounded-xl border border-gray-200 bg-gray-50 text-center focus:bg-white focus:ring-2 focus:ring-primary-500 focus:outline-none"
                />
                <span className="text-[11px] text-gray-500">sec jitter</span>
              </div>
            </div>
          </div>

          {/* Server enforces this quiet period for every campaign. */}
          <div className="p-3.5 bg-primary-50/70 border border-primary-200/80 rounded-2xl flex items-start gap-3">
            <ShieldCheck className="mt-0.5 w-4 h-4 shrink-0 text-primary-700" />
            <div className="text-xs">
              <span className="font-bold text-primary-950 block">
                24-hour contact quiet period is always enforced
              </span>
              <span className="text-primary-800 text-[11px] leading-relaxed block mt-0.5">
                Recent WhatsApp replies stay eligible. Other recent CRM activity and outbound-only contacts stay excluded.
              </span>
            </div>
          </div>

          <div className="space-y-3 rounded-2xl border border-primary-200 bg-primary-50/50 p-4">
            <div>
              <label className="text-xs font-bold text-gray-800 flex items-center gap-1.5"><ShieldCheck className="w-4 h-4 text-primary-600" />Choose saved preset bundles</label>
              <p className="mt-1 text-[11px] text-gray-600">By default, every selected preset joins one ordered bundle sent to each eligible lead. Delivery stays queued and paced per WhatsApp account.</p>
            </div>
            <label className="mt-2 flex items-start gap-2 rounded-xl border border-primary-100 bg-primary-50/60 p-2.5 text-[11px] text-primary-950"><input type="checkbox" checked={presetDeliveryMode === "ALL_SELECTED"} onChange={(e) => setPresetDeliveryMode(e.target.checked ? "ALL_SELECTED" : "ONE_SELECTED")} className="mt-0.5 accent-primary-700" /><span><strong>Send all selected presets to every lead</strong><span className="block text-primary-800">Turn off to rotate one selected preset per lead.</span></span></label>
            <div className="max-h-52 space-y-2 overflow-y-auto">
              {templates.map((template) => (
                <label key={template.id} className="flex cursor-pointer items-start gap-2 rounded-xl border border-gray-200 bg-white p-2.5">
                  <input type="checkbox" checked={selectedTemplateIds.includes(template.id)} onChange={(event) => setSelectedTemplateIds((ids) => event.target.checked ? [...ids, template.id] : ids.filter((id) => id !== template.id))} className="mt-0.5 accent-primary-700" />
                  <span><span className="block text-xs font-bold text-gray-800">{template.title}</span><span className="mt-0.5 block text-[11px] text-gray-600">{template.items?.length || 1} ordered messages · {template.items?.reduce((count, group) => count + group.variants.length, 0) || 1} variants</span><span className="mt-0.5 block whitespace-pre-wrap text-[11px] text-gray-500 line-clamp-2">{template.body || template.category}</span></span>
                </label>
              ))}
              {templates.length === 0 && <p className="text-xs text-gray-500">Create approved presets in Presets &amp; Message Sequences first.</p>}
            </div>
            {!selectedTemplateIds.length && <p className="text-[11px] font-medium text-amber-800">Select at least one saved preset bundle to continue.</p>}
          </div>
          {/* Live Preview & Qualification Stats */}
          <div className="bg-gray-50 border border-gray-200/80 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-gray-700 flex items-center gap-1.5">
                <Users className="w-4 h-4 text-gray-500" />
                <span>Targeted Audience Preview</span>
              </span>
              <button
                type="button"
                onClick={fetchPreview}
                className="text-[11px] text-primary-700 hover:text-primary-800 font-semibold flex items-center gap-1"
              >
                <RotateCw className={`w-3 h-3 ${previewLoading ? "animate-spin" : ""}`} />
                <span>Recalculate</span>
              </button>
            </div>

            {preview && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                <div className="bg-white p-2.5 rounded-xl border border-gray-200/70 shadow-2xs">
                  <span className="text-[10px] text-gray-500 uppercase font-bold block">
                    Total Matching
                  </span>
                  <span className="text-base font-black text-gray-900">
                    {preview.totalFound}
                  </span>
                </div>
                <div className="bg-primary-50 p-2.5 rounded-xl border border-primary-200/70 shadow-2xs">
                  <span className="text-[10px] text-primary-800 uppercase font-bold block">
                    Qualified
                  </span>
                  <span className="text-base font-black text-primary-700">
                    {preview.qualifiedCount}
                  </span>
                </div>
                <div className="bg-amber-50 p-2.5 rounded-xl border border-amber-200/70 shadow-2xs">
                  <span className="text-[10px] text-amber-800 uppercase font-bold block">
                    24h Interacted
                  </span>
                  <span className="text-base font-black text-amber-700">
                    {preview.excluded24hCount}
                  </span>
                </div>
                <div className="bg-purple-50 p-2.5 rounded-xl border border-purple-200/70 shadow-2xs">
                  <span className="text-[10px] text-purple-800 uppercase font-bold block">
                    Est. Duration
                  </span>
                  <span className="text-base font-black text-purple-700">
                    ~{preview.estimatedMinutes} min
                  </span>
                </div>
              </div>
            )}
            {preview && <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] leading-relaxed text-amber-900">Qualified: <strong>{preview.responsiveCount} replied in last 24h</strong> + <strong>{Math.min(preview.coldQualifiedCount, preview.coldRecipientsRemaining)} cold</strong>. Cold outreach cap: <strong>{preview.coldRecipientLimit} unique people per rolling 24h</strong>; used {preview.coldRecipientsUsed}, available {preview.coldRecipientsRemaining}, excluded by cap {preview.excludedColdLimitCount}. Every selected bundle goes to every queued person.</p>}

            {preview?.sampleLeads && preview.sampleLeads.length > 0 && (
              <div className="text-[11px] text-gray-500 pt-1">
                <span className="font-semibold text-gray-700">Sample Queue (Shuffled Randomly): </span>
                {preview.sampleLeads.map((s) => s.name).join(", ")}
                {preview.qualifiedCount > preview.sampleLeads.length && ` + ${preview.qualifiedCount - preview.sampleLeads.length} more`}
              </div>
            )}
          </div>

          {executionError && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{executionError}</span>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold text-gray-600 hover:text-gray-900 rounded-xl transition-colors"
          >
            {activeCampaign?.status === "RUNNING" ? "Close (Runs in Background)" : "Cancel"}
          </button>

          <button
            type="button"
            onClick={handleLaunchCampaign}
            disabled={isExecuting || !preview || preview.qualifiedCount === 0 || selectedTemplateIds.length === 0}
            className={`px-5 py-2.5 rounded-xl text-xs font-black transition-all shadow-md flex items-center gap-2 ${
              isExecuting || !preview || preview.qualifiedCount === 0
                ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                : "bg-primary-600 hover:bg-primary-700 text-white active:scale-95"
            }`}
          >
            {isExecuting ? (
              <RotateCw className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            <span>
              {activeCampaign?.status === "RUNNING"
                ? "Dispatching in Background..."
                : `Launch Campaign (${preview?.qualifiedCount || 0} Leads)`}
            </span>
          </button>
        </div>

      </div>
    </div>
  );
}
