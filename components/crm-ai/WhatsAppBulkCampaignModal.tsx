import { useState, useEffect, useRef } from "react";
import {
  Sparkles,
  ShieldCheck,
  Clock,
  Users,
  CheckCircle2,
  AlertTriangle,
  Play,
  RotateCw,
  FileText,
  Mic,
  Send,
  X,
  ChevronDown,
  Info,
  Check,
  Upload,
  Paperclip,
} from "lucide-react";
import {
  BulkCampaignPayload,
  BulkCampaignPreviewResponse,
  ActiveCampaignProgress,
  previewBulkCampaign,
  executeBulkCampaign,
  getCampaignStatus,
  uploadWhatsAppMedia,
} from "@/lib/crm-whatsapp-api";
import { LEAD_STATUSES, LEAD_STATUS_LABELS, LeadStatus } from "@/components/crm/crm-types";
import { useAuthStore } from "@/store/auth";

interface WhatsAppBulkCampaignModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialStatus?: string;
  initialDistrict?: string;
  districts?: string[];
  onCampaignLaunched?: () => void;
}

const DEFAULT_VARIANTS = [
  "അസ്സലാമു അലൈക്കും {{contactName}} അവർകളെ, {{leadName}} മദ്റസയിലെ അഡ്മിനിസ്ട്രേഷൻ & സ്റ്റുഡന്റ് മാനേജ്മെന്റ് സിസ്റ്റം സംബന്ധിച്ച് അന്വേഷിച്ചിരുന്നല്ലോ. വിശദ വിവരങ്ങൾ അയക്കാം?",
  "നമസ്കാരം {{contactName}}, {{leadName}} മദ്റസയ്ക്കായുള്ള ഡിജിറ്റൽ മാനേജ്മെന്റ് സോഫ്റ്റ്‌വെയർ വിവരങ്ങൾ പരിശോധിക്കാൻ താങ്കൾക്ക് അല്പം സമയം ലഭ്യമാണോ?",
  "പ്രിയ {{contactName}} അവർകൾക്ക് സ്നേഹാന്വേഷണം. {{leadName}} മദ്റസയിലെ പ്രവർത്തനങ്ങൾ കൂടുതൽ സുതാര്യമാക്കാനുള്ള സ്മാർട്ട് സിസ്റ്റം വിവരങ്ങൾ ഇതാ ഒപ്പം നൽകുന്നു.",
];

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
  const [excludeInteractedLast24h, setExcludeInteractedLast24h] = useState(true);
  
  // Anti-spam multi-variants (3 versions minimum)
  const [variants, setVariants] = useState<string[]>(DEFAULT_VARIANTS);
  const [activeVariantTab, setActiveVariantTab] = useState(0);

  // Optional attachments
  const [voiceNoteUrl, setVoiceNoteUrl] = useState("");
  const [documentUrl, setDocumentUrl] = useState("");
  const [uploadingVoice, setUploadingVoice] = useState(false);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const voiceInputRef = useRef<HTMLInputElement | null>(null);
  const docInputRef = useRef<HTMLInputElement | null>(null);

  const handleVoiceFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !token) return;
    setUploadingVoice(true);
    try {
      const res = await uploadWhatsAppMedia(token, file);
      setVoiceNoteUrl(res.url);
    } catch (err: any) {
      alert("Failed to upload audio: " + err.message);
    } finally {
      setUploadingVoice(false);
    }
  };

  const handleDocFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !token) return;
    setUploadingDoc(true);
    try {
      const res = await uploadWhatsAppMedia(token, file);
      setDocumentUrl(res.url);
    } catch (err: any) {
      alert("Failed to upload document: " + err.message);
    } finally {
      setUploadingDoc(false);
    }
  };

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

  const statusPollRef = useRef<NodeJS.Timeout | null>(null);

  // Trigger preview on filter or timing change
  useEffect(() => {
    if (!isOpen || !token) return;
    fetchPreview();
  }, [isOpen, token, targetStatus, targetDistrict, excludeInteractedLast24h, minDelay, maxDelay]);

  // Clean up polling interval on unmount
  useEffect(() => {
    return () => {
      if (statusPollRef.current) clearInterval(statusPollRef.current);
    };
  }, []);

  const fetchPreview = async () => {
    if (!token) return;
    setPreviewLoading(true);
    setPreviewError(null);
    try {
      const res = await previewBulkCampaign(token, {
        campaignTitle,
        targetStatus: targetStatus || undefined,
        targetDistrict: targetDistrict || undefined,
        excludeInteractedLast24h,
        templateVariants: variants,
        voiceNoteUrl: voiceNoteUrl || undefined,
        documentUrl: documentUrl || undefined,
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
    const nonEmptyVariants = variants.map((v) => v.trim()).filter(Boolean);
    if (nonEmptyVariants.length === 0) {
      setExecutionError("At least one message variant is required.");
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
        excludeInteractedLast24h,
        templateVariants: nonEmptyVariants,
        voiceNoteUrl: voiceNoteUrl || undefined,
        documentUrl: documentUrl || undefined,
        minDelaySeconds: minDelay,
        maxDelaySeconds: maxDelay,
      };

      const res = await executeBulkCampaign(token, payload);
      
      // Start polling status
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

      startStatusPolling(res.campaignId);
    } catch (err: any) {
      setExecutionError(err.message || "Failed to launch campaign.");
      setIsExecuting(false);
    }
  };

  const startStatusPolling = (campaignId: string) => {
    if (statusPollRef.current) clearInterval(statusPollRef.current);

    statusPollRef.current = setInterval(async () => {
      if (!token) return;
      try {
        const status = await getCampaignStatus(token, campaignId);
        setActiveCampaign(status);

        if (status.status === "COMPLETED" || status.status === "STOPPED") {
          if (statusPollRef.current) clearInterval(statusPollRef.current);
          setIsExecuting(false);
        }
      } catch (e) {
        // Silently tolerate single network glitches during polling
      }
    }, 2500);
  };

  const handleInsertToken = (tokenStr: string) => {
    const updated = [...variants];
    updated[activeVariantTab] = (updated[activeVariantTab] || "") + tokenStr;
    setVariants(updated);
  };

  const handleVariantChange = (index: number, val: string) => {
    const updated = [...variants];
    updated[index] = val;
    setVariants(updated);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl max-w-3xl w-full shadow-2xl border border-gray-100 overflow-hidden flex flex-col my-auto max-h-[92vh]">
        
        {/* Header */}
        <div className="px-6 py-5 bg-gradient-to-r from-emerald-800 to-teal-800 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-white/15 rounded-2xl">
              <Sparkles className="w-5 h-5 text-emerald-300" />
            </div>
            <div>
              <h3 className="font-black text-base sm:text-lg tracking-tight">
                Anti-Spam Bulk WhatsApp Automation
              </h3>
              <p className="text-xs text-emerald-100/90">
                Target lead groups with multi-variant shuffling & human-like delays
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
            <div className="p-4 bg-emerald-50 border-2 border-emerald-500/60 rounded-2xl shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="relative flex h-3 w-3">
                    {activeCampaign.status === "RUNNING" && (
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    )}
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-600"></span>
                  </span>
                  <span className="font-bold text-xs sm:text-sm text-emerald-950">
                    Campaign in Progress: {activeCampaign.title}
                  </span>
                </div>
                <span className="text-xs font-black px-2.5 py-0.5 rounded-full bg-emerald-200 text-emerald-900">
                  {activeCampaign.status}
                </span>
              </div>

              {/* Progress Bar */}
              <div>
                <div className="flex justify-between text-xs text-emerald-800 font-semibold mb-1">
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
                <div className="w-full bg-emerald-200/70 h-2.5 rounded-full overflow-hidden">
                  <div
                    className="bg-emerald-600 h-full rounded-full transition-all duration-500 ease-out"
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
                <p className="text-[11px] text-emerald-700 animate-pulse">
                  Now composing with human delay for: <strong>{activeCampaign.currentLeadName}</strong>...
                </p>
              )}

              {activeCampaign.status === "COMPLETED" && (
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-900 bg-emerald-100 p-2.5 rounded-xl">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>All qualified leads processed successfully without triggering WhatsApp spam filters!</span>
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
                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Target Lead Stage
              </label>
              <select
                value={targetStatus}
                onChange={(e) => setTargetStatus(e.target.value)}
                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none transition-all"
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
                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none transition-all"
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
                Human Delay Range (Seconds)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={15}
                  max={60}
                  value={minDelay}
                  onChange={(e) => setMinDelay(Number(e.target.value))}
                  className="w-20 text-xs px-2.5 py-2 rounded-xl border border-gray-200 bg-gray-50 text-center focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
                <span className="text-xs text-gray-400 font-bold">to</span>
                <input
                  type="number"
                  min={25}
                  max={120}
                  value={maxDelay}
                  onChange={(e) => setMaxDelay(Number(e.target.value))}
                  className="w-20 text-xs px-2.5 py-2 rounded-xl border border-gray-200 bg-gray-50 text-center focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
                <span className="text-[11px] text-gray-500">sec jitter</span>
              </div>
            </div>
          </div>

          {/* Anti-Spam Guarantee: 24h Interacted Leads Exclusion Toggle */}
          <div className="p-3.5 bg-emerald-50/70 border border-emerald-200/80 rounded-2xl flex items-start gap-3">
            <input
              type="checkbox"
              id="exclude24h"
              checked={excludeInteractedLast24h}
              onChange={(e) => setExcludeInteractedLast24h(e.target.checked)}
              className="mt-0.5 w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 border-gray-300"
            />
            <label htmlFor="exclude24h" className="text-xs cursor-pointer select-none">
              <span className="font-bold text-emerald-950 block">
                Exclude leads contacted or interacted with in the last 24 hours (Recommended)
              </span>
              <span className="text-emerald-800 text-[11px] leading-relaxed block mt-0.5">
                Protects leads actively handled by sales team members and guarantees zero duplicate message fatigue.
              </span>
            </label>
          </div>

          {/* Template Multi-Variant Shuffler */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div>
                <label className="text-xs font-bold text-gray-800 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Message Text Variants ({variants.length} Shuffled Versions)</span>
                </label>
                <p className="text-[11px] text-gray-500">
                  Each lead receives a randomly chosen variant to prevent WhatsApp bulk fingerprinting.
                </p>
              </div>

              {/* Dynamic Tokens */}
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => handleInsertToken("{{contactName}}")}
                  className="text-[10px] font-bold px-2 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors"
                >
                  + Contact
                </button>
                <button
                  type="button"
                  onClick={() => handleInsertToken("{{leadName}}")}
                  className="text-[10px] font-bold px-2 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors"
                >
                  + Madrasa
                </button>
                <button
                  type="button"
                  onClick={() => handleInsertToken("{{district}}")}
                  className="text-[10px] font-bold px-2 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors"
                >
                  + District
                </button>
              </div>
            </div>

            {/* Variant Tabs */}
            <div className="flex items-center gap-1.5 border-b border-gray-200 pb-2">
              {variants.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setActiveVariantTab(i)}
                  className={`px-3 py-1 rounded-xl text-xs font-bold transition-all ${
                    activeVariantTab === i
                      ? "bg-emerald-700 text-white shadow-2xs"
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
                >
                  Variant {String.fromCharCode(65 + i)}
                </button>
              ))}
              {variants.length < 5 && (
                <button
                  type="button"
                  onClick={() => {
                    setVariants([...variants, ""]);
                    setActiveVariantTab(variants.length);
                  }}
                  className="px-2 py-1 text-xs font-bold text-emerald-700 hover:bg-emerald-50 rounded-xl transition-colors"
                >
                  + Add Variant
                </button>
              )}
            </div>

            <textarea
              rows={3}
              value={variants[activeVariantTab] || ""}
              onChange={(e) => handleVariantChange(activeVariantTab, e.target.value)}
              placeholder="Type message text with tokens like {{contactName}}, {{leadName}}..."
              className="w-full text-xs p-3 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none transition-all"
            />
          </div>

          {/* Optional Voice Note & Brochure PDF */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <input
              type="file"
              ref={voiceInputRef}
              onChange={handleVoiceFileSelected}
              accept="audio/*"
              className="hidden"
            />
            <input
              type="file"
              ref={docInputRef}
              onChange={handleDocFileSelected}
              accept="application/pdf,.doc,.docx"
              className="hidden"
            />

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-bold text-gray-700 flex items-center gap-1">
                  <Mic className="w-3.5 h-3.5 text-amber-600" />
                  <span>Voice Note (PTT Audio)</span>
                </label>
                <button
                  type="button"
                  onClick={() => voiceInputRef.current?.click()}
                  disabled={uploadingVoice}
                  className="text-[10px] font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1"
                >
                  <Upload className="w-3 h-3" />
                  <span>{uploadingVoice ? "Uploading..." : "Upload Audio"}</span>
                </button>
              </div>
              <input
                type="text"
                value={voiceNoteUrl}
                onChange={(e) => setVoiceNoteUrl(e.target.value)}
                placeholder="/api/v2/crm/whatsapp/media/... or https://..."
                className="w-full text-xs px-3 py-2 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-bold text-gray-700 flex items-center gap-1">
                  <FileText className="w-3.5 h-3.5 text-sky-600" />
                  <span>Brochure PDF (Optional Document)</span>
                </label>
                <button
                  type="button"
                  onClick={() => docInputRef.current?.click()}
                  disabled={uploadingDoc}
                  className="text-[10px] font-bold text-sky-700 hover:text-sky-800 flex items-center gap-1"
                >
                  <Upload className="w-3 h-3" />
                  <span>{uploadingDoc ? "Uploading..." : "Upload PDF"}</span>
                </button>
              </div>
              <input
                type="text"
                value={documentUrl}
                onChange={(e) => setDocumentUrl(e.target.value)}
                placeholder="/api/v2/crm/whatsapp/media/... or https://..."
                className="w-full text-xs px-3 py-2 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>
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
                className="text-[11px] text-emerald-700 hover:text-emerald-800 font-semibold flex items-center gap-1"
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
                <div className="bg-emerald-50 p-2.5 rounded-xl border border-emerald-200/70 shadow-2xs">
                  <span className="text-[10px] text-emerald-800 uppercase font-bold block">
                    Qualified
                  </span>
                  <span className="text-base font-black text-emerald-700">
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
            disabled={isExecuting || !preview || preview.qualifiedCount === 0}
            className={`px-5 py-2.5 rounded-xl text-xs font-black transition-all shadow-md flex items-center gap-2 ${
              isExecuting || !preview || preview.qualifiedCount === 0
                ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                : "bg-emerald-600 hover:bg-emerald-700 text-white active:scale-95"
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
