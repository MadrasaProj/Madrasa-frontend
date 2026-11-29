import { useState, useEffect, useRef } from "react";
import {
  FileText,
  Plus,
  Trash2,
  Sparkles,
  Check,
  X,
  Layers,
  Clock,
  Send,
  Eye,
  Upload,
  Mic,
  Paperclip,
} from "lucide-react";
import {
  WhatsAppTemplateItem,
  WhatsAppSequenceItem,
  getWhatsAppTemplates,
  createWhatsAppTemplate,
  getWhatsAppSequences,
  previewWhatsAppTemplate,
  uploadWhatsAppMedia,
} from "@/lib/crm-whatsapp-api";
import { useAuthStore } from "@/store/auth";

interface WhatsAppPresetsModalProps {
  isOpen: boolean;
  onClose: () => void;
  leadIdForPreview?: string;
}

export function WhatsAppPresetsModal({
  isOpen,
  onClose,
  leadIdForPreview,
}: WhatsAppPresetsModalProps) {
  const token = useAuthStore((s) => s.accessToken);
  const [activeTab, setActiveTab] = useState<"templates" | "sequences">("templates");
  const [templates, setTemplates] = useState<WhatsAppTemplateItem[]>([]);
  const [sequences, setSequences] = useState<WhatsAppSequenceItem[]>([]);
  const [loading, setLoading] = useState(false);

  // New Template Form
  const [showCreate, setShowCreate] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newCategory, setNewCategory] = useState("lead_nurturing");
  const [newBody, setNewBody] = useState("");
  const [newMediaUrl, setNewMediaUrl] = useState("");
  const [newMediaType, setNewMediaType] = useState("text");
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [creating, setCreating] = useState(false);

  const handleMediaSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !token) return;
    setUploadingMedia(true);
    try {
      const res = await uploadWhatsAppMedia(token, file);
      setNewMediaUrl(res.url);
      setNewMediaType(res.mediaType);
    } catch (err: any) {
      alert("Failed to upload media: " + err.message);
    } finally {
      setUploadingMedia(false);
    }
  };

  // Preview state
  const [previewData, setPreviewData] = useState<{ body: string; leadName: string } | null>(null);

  useEffect(() => {
    if (!isOpen || !token) return;
    loadData();
  }, [isOpen, token, activeTab]);

  const loadData = async () => {
    if (!token) return;
    setLoading(true);
    try {
      if (activeTab === "templates") {
        const data = await getWhatsAppTemplates(token);
        setTemplates(data);
      } else {
        const seqData = await getWhatsAppSequences(token);
        setSequences(seqData);
      }
    } catch (err) {
      // Handle error
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !newTitle.trim() || !newBody.trim()) return;
    setCreating(true);
    try {
      await createWhatsAppTemplate(token, {
        title: newTitle.trim(),
        category: newCategory,
        body: newBody.trim(),
        mediaUrl: newMediaUrl.trim() || undefined,
        mediaType: newMediaType !== "text" ? newMediaType : undefined,
      });
      setNewTitle("");
      setNewBody("");
      setNewMediaUrl("");
      setNewMediaType("text");
      setShowCreate(false);
      loadData();
    } catch (err) {
      // Error handling
    } finally {
      setCreating(false);
    }
  };

  const handlePreview = async (templateId: string) => {
    if (!token || !leadIdForPreview) return;
    try {
      const res = await previewWhatsAppTemplate(token, {
        leadId: leadIdForPreview,
        templateId,
      });
      setPreviewData({ body: res.interpolatedBody, leadName: res.leadName });
    } catch (err) {
      // Handle error
    }
  };

  const insertVariable = (variable: string) => {
    setNewBody((prev) => prev + ` {{${variable}}}`);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-gray-100 overflow-hidden flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="p-5 border-b border-gray-100 flex items-center justify-between bg-slate-900 text-white">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-white/10 rounded-xl">
              <FileText className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h3 className="font-bold text-base leading-tight">Presets & Message Sequences</h3>
              <p className="text-xs text-gray-300">Templates and automated follow-up sequences</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-white/80 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="p-3 bg-gray-50 border-b border-gray-200 flex items-center justify-between">
          <div className="flex gap-2">
            <button
              onClick={() => { setActiveTab("templates"); setShowCreate(false); }}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === "templates"
                  ? "bg-white text-emerald-700 shadow-xs border border-gray-200"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              Message Templates
            </button>
            <button
              onClick={() => { setActiveTab("sequences"); setShowCreate(false); }}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === "sequences"
                  ? "bg-white text-emerald-700 shadow-xs border border-gray-200"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              Drip Sequences
            </button>
          </div>

          {activeTab === "templates" && (
            <button
              onClick={() => setShowCreate(!showCreate)}
              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{showCreate ? "Cancel" : "New Template"}</span>
            </button>
          )}
        </div>

        {/* Content Body */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          {showCreate && (
            <form onSubmit={handleCreateTemplate} className="p-4 bg-emerald-50/50 border border-emerald-200 rounded-2xl space-y-3">
              <h4 className="font-bold text-xs text-emerald-950 uppercase tracking-wider">Create Reusable Template</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Title</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Demo Booking Invite"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-xl border border-gray-300 focus:ring-2 focus:ring-emerald-500 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Category</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-xl border border-gray-300 focus:ring-2 focus:ring-emerald-500 bg-white"
                  >
                    <option value="lead_nurturing">Lead Nurturing & Demo</option>
                    <option value="follow_up">Follow Up</option>
                    <option value="pricing">Fee & Pricing</option>
                    <option value="onboarding">Onboarding & Training</option>
                  </select>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-medium text-gray-700">Message Content</label>
                  <div className="flex items-center gap-1 flex-wrap">
                    <span className="text-[10px] text-gray-500 font-medium mr-1">Insert Variable:</span>
                    {["leadName", "contactName", "district", "agentName"].map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => insertVariable(v)}
                        className="text-[10px] bg-emerald-100 hover:bg-emerald-200 text-emerald-800 font-semibold px-1.5 py-0.5 rounded-md"
                      >
                        {`{{${v}}}`}
                      </button>
                    ))}
                  </div>
                </div>
                <textarea
                  rows={4}
                  required
                  placeholder="Assalamu Alaikum {{contactName}}, we are pleased to introduce our software to {{leadName}} in {{district}}..."
                  value={newBody}
                  onChange={(e) => setNewBody(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl border border-gray-300 focus:ring-2 focus:ring-emerald-500 bg-white leading-relaxed"
                />
              </div>

              {/* Optional Preset Media Attachment (Voice Note, Video, PDF) */}
              <div className="space-y-1.5 pt-1">
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleMediaSelected}
                  accept="audio/*,application/pdf,image/*,video/*"
                  className="hidden"
                />
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-medium text-gray-700">
                    Optional Preset Media Attachment (Voice Note, PDF, Video)
                  </label>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadingMedia}
                    className="text-[11px] font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1"
                  >
                    <Upload className="w-3 h-3" />
                    <span>{uploadingMedia ? "Uploading..." : "Upload File"}</span>
                  </button>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newMediaUrl}
                    onChange={(e) => setNewMediaUrl(e.target.value)}
                    placeholder="File URL or upload from disk..."
                    className="flex-1 text-xs px-3 py-1.5 rounded-xl border border-gray-300 bg-white"
                  />
                  <select
                    value={newMediaType}
                    onChange={(e) => setNewMediaType(e.target.value)}
                    className="text-xs px-2 py-1.5 rounded-xl border border-gray-300 bg-white font-medium"
                  >
                    <option value="text">Text Only</option>
                    <option value="audio">Audio Voice Note (PTT)</option>
                    <option value="document">PDF / Document</option>
                    <option value="video">Video</option>
                    <option value="image">Image</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="px-3 py-1.5 rounded-xl text-xs font-medium text-gray-600 hover:bg-gray-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-colors"
                >
                  {creating ? "Saving..." : "Save Template"}
                </button>
              </div>
            </form>
          )}

          {previewData && (
            <div className="p-3.5 bg-sky-50 border border-sky-200 rounded-2xl space-y-1.5 text-xs text-sky-900">
              <div className="flex items-center justify-between">
                <span className="font-bold text-sky-950 flex items-center gap-1.5">
                  <Eye className="w-3.5 h-3.5 text-sky-600" />
                  Live Preview for: {previewData.leadName}
                </span>
                <button
                  onClick={() => setPreviewData(null)}
                  className="text-sky-700 hover:text-sky-950 text-xs font-bold"
                >
                  Close Preview
                </button>
              </div>
              <p className="bg-white p-3 rounded-xl border border-sky-100 whitespace-pre-wrap text-gray-800">
                {previewData.body}
              </p>
            </div>
          )}

          {activeTab === "templates" ? (
            <div className="space-y-2.5">
              {templates.length === 0 ? (
                <div className="py-10 text-center text-gray-400 text-xs">
                  No templates created yet. Click "New Template" above to add one.
                </div>
              ) : (
                templates.map((tpl) => (
                  <div
                    key={tpl.id}
                    className="p-3.5 bg-white border border-gray-200/90 rounded-2xl hover:border-emerald-300 transition-all shadow-2xs space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="font-bold text-xs text-gray-900">{tpl.title}</h4>
                        <span className="inline-block mt-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                          {tpl.category.replace("_", " ")}
                        </span>
                      </div>
                      {leadIdForPreview && (
                        <button
                          onClick={() => handlePreview(tpl.id)}
                          className="px-2.5 py-1 bg-sky-50 hover:bg-sky-100 text-sky-700 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors"
                        >
                          <Eye className="w-3 h-3" />
                          <span>Preview with Lead</span>
                        </button>
                      )}
                    </div>
                    <p className="text-xs text-gray-600 whitespace-pre-wrap leading-relaxed line-clamp-3 bg-gray-50/70 p-2.5 rounded-xl border border-gray-100 font-mono text-[11px]">
                      {tpl.body}
                    </p>
                  </div>
                ))
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {sequences.length === 0 ? (
                <div className="py-10 text-center text-gray-400 text-xs">
                  No automated sequences configured yet.
                </div>
              ) : (
                sequences.map((seq) => (
                  <div
                    key={seq.id}
                    className="p-4 bg-white border border-gray-200/90 rounded-2xl shadow-2xs space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Layers className="w-4 h-4 text-emerald-600" />
                        <h4 className="font-bold text-sm text-gray-900">{seq.title}</h4>
                      </div>
                      <span className="text-[11px] font-bold text-gray-500 bg-gray-100 px-2.5 py-0.5 rounded-full">
                        {seq.steps.length} Steps
                      </span>
                    </div>
                    {seq.description && (
                      <p className="text-xs text-gray-500">{seq.description}</p>
                    )}

                    {/* Step Timeline */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                      {seq.steps.map((st) => (
                        <div key={st.id} className="p-2.5 bg-gray-50 border border-gray-100 rounded-xl text-xs space-y-1">
                          <div className="flex items-center justify-between font-bold text-gray-700">
                            <span>Step {st.stepOrder}</span>
                            <span className="text-[10px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded font-semibold flex items-center gap-1">
                              <Clock className="w-2.5 h-2.5" />
                              +{st.delayHours}h
                            </span>
                          </div>
                          <p className="text-[11px] text-gray-500 truncate">
                            {st.customBody || "Preset Template Message"}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-gray-50 border-t border-gray-100 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-gray-600 hover:text-gray-900 hover:bg-gray-200/60 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
