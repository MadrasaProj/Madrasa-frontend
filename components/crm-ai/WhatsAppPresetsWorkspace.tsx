import { useState, useEffect, useRef } from "react";
import {
  Plus,
  Trash2,
  X,
  Layers,
  Clock,
  Eye,
  Upload,
  Pencil,
  FileText,
  Bot,
  RotateCw,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import {
  WhatsAppTemplateItem,
  WhatsAppTemplateMessageGroup,
  WhatsAppTemplateMessageVariant,
  WhatsAppSequenceItem,
  WhatsAppAutoReplyRule,
  getWhatsAppTemplates,
  createWhatsAppTemplate,
  updateWhatsAppTemplate,
  deleteWhatsAppTemplate,
  getWhatsAppSequences,
  createWhatsAppSequence,
  updateWhatsAppSequence,
  deleteWhatsAppSequence,
  cancelWhatsAppSequenceEnrollment,
  enrollLeadInSequence,
  previewWhatsAppTemplate,
  uploadWhatsAppMedia,
  getWhatsAppMediaUrl,
  getWhatsAppAutoReplies,
  createWhatsAppAutoReply,
  updateWhatsAppAutoReply,
  deleteWhatsAppAutoReply,
  catchUpUnrepliedAutoReplies,
} from "@/lib/crm-whatsapp-api";
import { listLeads, type LeadListItem } from "@/lib/crm-api";
import { useAuthStore } from "@/store/auth";
import { cn } from "@/lib/utils";

export type PresetsWorkspaceTab = "templates" | "sequences" | "auto-replies";

interface WhatsAppPresetsWorkspaceProps {
  mode?: "page" | "modal";
  isActive?: boolean;
  leadIdForPreview?: string;
  initialTab?: PresetsWorkspaceTab;
  onDataChanged?: () => void;
}

export function WhatsAppPresetsWorkspace({
  mode = "page",
  isActive = true,
  leadIdForPreview,
  initialTab = "sequences",
  onDataChanged,
}: WhatsAppPresetsWorkspaceProps) {
  const token = useAuthStore((s) => s.accessToken);
  const currentUser = useAuthStore((s) => s.user);
  const canManageSequences = ["SUPER_ADMIN", "SALES_MANAGER"].includes(
    currentUser?.actorType || "",
  );

  const [activeTab, setActiveTab] = useState<PresetsWorkspaceTab>(initialTab);
  const [templates, setTemplates] = useState<WhatsAppTemplateItem[]>([]);
  const [sequences, setSequences] = useState<WhatsAppSequenceItem[]>([]);
  const [autoReplyRules, setAutoReplyRules] = useState<WhatsAppAutoReplyRule[]>([]);

  const [showCreateAutoReply, setShowCreateAutoReply] = useState(false);
  const [editingAutoReplyId, setEditingAutoReplyId] = useState<string | null>(null);
  const [arName, setArName] = useState("");
  const [arMatchType, setArMatchType] = useState<"EXACT" | "LIKE">("LIKE");
  const [arPattern, setArPattern] = useState("");
  const [arTemplateId, setArTemplateId] = useState("");
  const [arActionMode, setArActionMode] = useState<"REPLY_ONLY" | "CREATE_LEAD_AND_REPLY">(
    "REPLY_ONLY",
  );
  const [arLeadPrefix, setArLeadPrefix] = useState("kzd");
  const [arLeadStartNumber, setArLeadStartNumber] = useState("");
  const [arCooldownHours, setArCooldownHours] = useState(24);
  const [arSaving, setArSaving] = useState(false);
  const [arError, setArError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // New / Edit Template Form
  const [showCreate, setShowCreate] = useState(false);
  const [editingTemplateId, setEditingTemplateId] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState("");
  const [newCategory, setNewCategory] = useState("lead_nurturing");
  const [newItems, setNewItems] = useState<WhatsAppTemplateMessageGroup[]>([
    { variants: [{ type: "text", content: "" }] },
  ]);
  const [uploadGroupIndex, setUploadGroupIndex] = useState<number | null>(null);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [creating, setCreating] = useState(false);

  // New / Edit Sequence Form
  const [showCreateSequence, setShowCreateSequence] = useState(false);
  const [editingSequenceId, setEditingSequenceId] = useState<string | null>(null);
  const [sequenceTitle, setSequenceTitle] = useState("");
  const [sequenceDescription, setSequenceDescription] = useState("");
  const [sequenceSteps, setSequenceSteps] = useState<
    Array<{ templateId: string; customBody: string; delayHours: number }>
  >([{ templateId: "", customBody: "", delayHours: 24 }]);
  const [sequenceError, setSequenceError] = useState<string | null>(null);
  const [creatingSequence, setCreatingSequence] = useState(false);

  const [leads, setLeads] = useState<LeadListItem[]>([]);
  const [enrollingSequenceId, setEnrollingSequenceId] = useState<string | null>(null);
  const [enrollmentLeadId, setEnrollmentLeadId] = useState("");
  const [enrollmentError, setEnrollmentError] = useState<string | null>(null);
  const [enrolling, setEnrolling] = useState(false);

  const [previewData, setPreviewData] = useState<{ body: string; leadName: string } | null>(
    null,
  );

  useEffect(() => {
    setActiveTab(initialTab);
    setShowCreate(false);
    setShowCreateSequence(false);
    setShowCreateAutoReply(false);
    setEditingAutoReplyId(null);
    setSequenceError(null);
  }, [initialTab]);

  useEffect(() => {
    if (!isActive || !token) return;
    void loadData();
  }, [isActive, token, activeTab]);

  const loadData = async () => {
    if (!token) return;
    setLoading(true);
    setLoadError(null);
    try {
      if (activeTab === "templates") {
        const data = await getWhatsAppTemplates(token);
        setTemplates(data);
      } else if (activeTab === "auto-replies") {
        const [rulesData, templateData] = await Promise.all([
          getWhatsAppAutoReplies(token),
          getWhatsAppTemplates(token),
        ]);
        setAutoReplyRules(rulesData);
        setTemplates(templateData);
      } else {
        const [seqData, templateData, leadData] = await Promise.all([
          getWhatsAppSequences(token),
          getWhatsAppTemplates(token),
          listLeads(token),
        ]);
        setSequences(seqData);
        setTemplates(templateData);
        setLeads(leadData);
      }
    } catch {
      setLoadError(
        activeTab === "templates"
          ? "Templates couldn't load. Check your connection and try again."
          : activeTab === "auto-replies"
            ? "Auto-reply rules couldn't load. Check your connection and try again."
            : "Sequences couldn't load. Check your connection and try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleMediaSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length || !token) return;
    setUploadingMedia(true);
    try {
      const uploaded: WhatsAppTemplateMessageVariant[] = [];
      for (const file of files) {
        const res = await uploadWhatsAppMedia(token, file);
        uploaded.push({
          type: res.mediaType as WhatsAppTemplateMessageVariant["type"],
          mediaUrl: res.url,
          fileName: res.originalName,
          caption: "",
          ...(res.mediaType === "audio" ? { audioMode: "voice" as const } : {}),
        });
      }
      setNewItems((current) => {
        const next = current.map((group) => ({ ...group, variants: [...group.variants] }));
        const initialGroup =
          uploadGroupIndex === null ? undefined : next[uploadGroupIndex];
        const initialType = initialGroup?.variants[0]?.type;
        const matching = new Map<string, WhatsAppTemplateMessageVariant[]>();
        for (const variant of uploaded) {
          const key =
            (initialType === variant.type || (!initialType && !matching.has("target"))) &&
            uploadGroupIndex !== null
              ? "target"
              : variant.type;
          matching.set(key, [...(matching.get(key) || []), variant]);
        }
        for (const [key, variants] of matching) {
          if (key === "target" && initialGroup) next[uploadGroupIndex!].variants.push(...variants);
          else next.push({ variants });
        }
        return next;
      });
    } catch (err: any) {
      setLoadError(err?.message || "Some files couldn't upload. Try again.");
    } finally {
      setUploadingMedia(false);
      setUploadGroupIndex(null);
      e.target.value = "";
    }
  };

  const handleCreateTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !newTitle.trim()) return;
    if (
      !newItems.length ||
      newItems.some(
        (group) =>
          !group.variants.length ||
          group.variants.some((variant) =>
            variant.type === "text" ? !variant.content?.trim() : !variant.mediaUrl,
          ),
      )
    ) {
      setLoadError(
        "Finish every message first. Add text or upload a file for each media option.",
      );
      return;
    }
    setCreating(true);
    setLoadError(null);
    try {
      const body = newItems
        .flatMap((group) => {
          const primaryText = group.variants.find(
            (variant) => variant.type === "text" && variant.content?.trim(),
          );
          return primaryText ? [primaryText.content || ""] : [];
        })
        .join("\n");
      const payload = {
        title: newTitle.trim(),
        category: newCategory,
        body,
        items: newItems,
      };
      if (editingTemplateId) await updateWhatsAppTemplate(token, editingTemplateId, payload);
      else await createWhatsAppTemplate(token, payload);
      setNewTitle("");
      setNewItems([{ variants: [{ type: "text", content: "" }] }]);
      setShowCreate(false);
      setEditingTemplateId(null);
      await loadData();
      onDataChanged?.();
    } catch (err: any) {
      setLoadError(
        err?.message || "Template couldn't be saved. Check the details and try again.",
      );
    } finally {
      setCreating(false);
    }
  };

  const resetTemplateForm = () => {
    setEditingTemplateId(null);
    setNewTitle("");
    setNewCategory("lead_nurturing");
    setNewItems([{ variants: [{ type: "text", content: "" }] }]);
    setShowCreate(false);
  };

  const editTemplate = (template: WhatsAppTemplateItem) => {
    setEditingTemplateId(template.id);
    setNewTitle(template.title);
    setNewCategory(template.category);
    setNewItems(
      template.items?.length
        ? template.items
        : [
            {
              variants: [
                {
                  type:
                    template.mediaUrl && template.mediaType
                      ? (template.mediaType as WhatsAppTemplateMessageVariant["type"])
                      : "text",
                  content: template.body,
                  mediaUrl: template.mediaUrl,
                  audioMode: template.audioMode || "voice",
                },
              ],
            },
          ],
    );
    setShowCreate(true);
  };

  const removeTemplate = async (template: WhatsAppTemplateItem) => {
    if (!token || !window.confirm(`Delete template “${template.title}”?`)) return;
    try {
      await deleteWhatsAppTemplate(token, template.id);
      await loadData();
      onDataChanged?.();
    } catch {
      setLoadError("Template couldn't be deleted. It may be in use by a sequence.");
    }
  };

  const handleCreateSequence = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    if (!sequenceTitle.trim() || sequenceSteps.some((step) => !step.templateId)) {
      setSequenceError("Enter a sequence name and choose a saved template for every step.");
      return;
    }
    setCreatingSequence(true);
    setSequenceError(null);
    try {
      const payload = {
        title: sequenceTitle.trim(),
        description: sequenceDescription.trim() || undefined,
        steps: sequenceSteps.map((step, index) => ({
          stepOrder: index + 1,
          delayHours: step.delayHours,
          templateId: step.templateId || undefined,
        })),
      };
      if (editingSequenceId) await updateWhatsAppSequence(token, editingSequenceId, payload);
      else await createWhatsAppSequence(token, payload);
      setSequenceTitle("");
      setSequenceDescription("");
      setSequenceSteps([{ templateId: "", customBody: "", delayHours: 24 }]);
      setShowCreateSequence(false);
      setEditingSequenceId(null);
      await loadData();
      onDataChanged?.();
    } catch {
      setSequenceError("Sequence couldn't be saved. Check each step and try again.");
    } finally {
      setCreatingSequence(false);
    }
  };

  const editSequence = (sequence: WhatsAppSequenceItem) => {
    setEditingSequenceId(sequence.id);
    setSequenceTitle(sequence.title);
    setSequenceDescription(sequence.description || "");
    setSequenceSteps(
      sequence.steps.map((step) => ({
        templateId: step.templateId || "",
        customBody: step.customBody || "",
        delayHours: step.delayHours,
      })),
    );
    setShowCreateSequence(true);
    setSequenceError(null);
  };

  const removeSequence = async (sequence: WhatsAppSequenceItem) => {
    if (!token || !window.confirm(`Delete sequence “${sequence.title}”?`)) return;
    try {
      await deleteWhatsAppSequence(token, sequence.id);
      await loadData();
      onDataChanged?.();
    } catch {
      setSequenceError("Cancel active enrollments before deleting this sequence.");
    }
  };

  const cancelEnrollment = async (enrollmentId: string) => {
    if (!token || !window.confirm("Cancel scheduled follow-ups for this lead?")) return;
    try {
      await cancelWhatsAppSequenceEnrollment(token, enrollmentId);
      await loadData();
    } catch {
      setSequenceError("Enrollment couldn't be cancelled. Refresh and try again.");
    }
  };

  const updateSequenceStep = (
    index: number,
    update: Partial<{ templateId: string; customBody: string; delayHours: number }>,
  ) => {
    setSequenceSteps((steps) =>
      steps.map((step, stepIndex) => (stepIndex === index ? { ...step, ...update } : step)),
    );
  };

  const handleEnrollLead = async (sequenceId: string) => {
    if (!token || !enrollmentLeadId) {
      setEnrollmentError("Choose a lead to enroll.");
      return;
    }
    setEnrolling(true);
    setEnrollmentError(null);
    try {
      await enrollLeadInSequence(token, { sequenceId, leadId: enrollmentLeadId });
      setEnrollingSequenceId(null);
      setEnrollmentLeadId("");
      await loadData();
    } catch {
      setEnrollmentError(
        "Lead couldn't be enrolled. Check whether they are already in this sequence, then try again.",
      );
    } finally {
      setEnrolling(false);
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
    } catch {
      // Handle error
    }
  };

  return (
    <div
      className={cn(
        mode === "page"
          ? "bg-white rounded-3xl border border-gray-200/80 shadow-2xs overflow-hidden"
          : "flex flex-col flex-1 min-h-0",
      )}
    >
      {/* Top Tab Bar + Contextual Primary Actions */}
      <div
        className={cn(
          "p-3 sm:p-4 bg-gray-50/90 border-b border-gray-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5",
        )}
      >
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => {
              setActiveTab("sequences");
              resetTemplateForm();
            }}
            className={cn(
              "px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0",
              activeTab === "sequences"
                ? "bg-primary-600 text-white shadow-xs"
                : "text-gray-600 hover:text-primary-800 hover:bg-primary-50/70",
            )}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Drip Sequences</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab("templates");
              resetTemplateForm();
            }}
            className={cn(
              "px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0",
              activeTab === "templates"
                ? "bg-primary-600 text-white shadow-xs"
                : "text-gray-600 hover:text-primary-800 hover:bg-primary-50/70",
            )}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Message Templates</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab("auto-replies");
              resetTemplateForm();
            }}
            className={cn(
              "px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0",
              activeTab === "auto-replies"
                ? "bg-primary-600 text-white shadow-xs"
                : "text-gray-600 hover:text-primary-800 hover:bg-primary-50/70",
            )}
          >
            <Bot className="w-3.5 h-3.5" />
            <span>Auto-Replies</span>
          </button>
        </div>

        <div className="flex items-center gap-2 flex-wrap justify-end">
          <button
            type="button"
            onClick={() => void loadData()}
            className="px-2.5 py-1.5 bg-white border border-gray-200 hover:bg-gray-100 text-gray-700 rounded-xl text-xs font-semibold flex items-center gap-1"
            title="Refresh"
          >
            <RotateCw className={cn("w-3.5 h-3.5", loading && "animate-spin")} />
            <span className="hidden md:inline">Refresh</span>
          </button>

          {activeTab === "templates" && (
            <button
              type="button"
              onClick={() =>
                showCreate ? resetTemplateForm() : (resetTemplateForm(), setShowCreate(true))
              }
              className="px-3.5 py-1.5 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 shadow-2xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{showCreate ? "Cancel" : "New Template"}</span>
            </button>
          )}

          {activeTab === "sequences" && canManageSequences && (
            <button
              type="button"
              onClick={() => {
                if (showCreateSequence) {
                  setShowCreateSequence(false);
                  setEditingSequenceId(null);
                } else {
                  setEditingSequenceId(null);
                  setShowCreateSequence(true);
                }
                setSequenceError(null);
              }}
              className="px-3.5 py-1.5 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-2xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{showCreateSequence ? "Cancel" : "New Sequence"}</span>
            </button>
          )}

          {activeTab === "auto-replies" && canManageSequences && (
            <>
              <button
                type="button"
                disabled={arSaving}
                onClick={async () => {
                  if (!token) return;
                  setArSaving(true);
                  setArError(null);
                  try {
                    const res = await catchUpUnrepliedAutoReplies(token, 24);
                    setArError(
                      `Catch-up complete: scanned ${res.scanned}, queued ${res.queued}, already replied ${res.skippedAlreadyReplied}.`,
                    );
                  } catch (err: any) {
                    setArError(err?.message || "Catch-up failed.");
                  } finally {
                    setArSaving(false);
                  }
                }}
                className="px-3 py-1.5 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 rounded-xl text-xs font-bold disabled:opacity-50"
              >
                Catch-up Unreplied (24h)
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingAutoReplyId(null);
                  setArName("");
                  setArMatchType("LIKE");
                  setArPattern("");
                  setArTemplateId(templates[0]?.id || "");
                  setArActionMode("REPLY_ONLY");
                  setArLeadPrefix("kzd");
                  setArLeadStartNumber("");
                  setArCooldownHours(24);
                  setShowCreateAutoReply((v) => !v);
                  setArError(null);
                }}
                className="px-3.5 py-1.5 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-2xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{showCreateAutoReply ? "Cancel" : "New Rule"}</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Content Body */}
      <div className={cn("p-4 sm:p-5 space-y-4", mode === "modal" && "overflow-y-auto flex-1")}>
        {loadError && (
          <div
            role="alert"
            className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center justify-between"
          >
            <span>{loadError}</span>
            <button onClick={loadData} className="font-bold underline">
              Try again
            </button>
          </div>
        )}

        {loading && (
          <p role="status" className="text-xs text-gray-500">
            Loading {activeTab}…
          </p>
        )}

        {/* Inline Template Builder */}
        {showCreate && activeTab === "templates" && (
          <form
            onSubmit={handleCreateTemplate}
            className="p-4 bg-primary-50/50 border border-primary-200 rounded-2xl space-y-3"
          >
            <h4 className="font-bold text-xs text-primary-950 uppercase tracking-wider">
              {editingTemplateId ? "Edit Reusable Template" : "Create Reusable Template"}
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Demo Booking Invite"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl border border-gray-300 focus:ring-2 focus:ring-primary-500 bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Category</label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl border border-gray-300 focus:ring-2 focus:ring-primary-500 bg-white"
                >
                  <option value="lead_nurturing">Lead Nurturing &amp; Demo</option>
                  <option value="follow_up">Follow Up</option>
                  <option value="pricing">Fee &amp; Pricing</option>
                  <option value="onboarding">Onboarding &amp; Training</option>
                </select>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <label className="block text-xs font-medium text-gray-700">
                    Messages sent in order
                  </label>
                  <p className="text-[10px] text-gray-500">
                    Add text or media messages. Variants in one group send as one random choice.
                  </p>
                </div>
                <input
                  type="file"
                  multiple
                  ref={fileInputRef}
                  onChange={handleMediaSelected}
                  accept="*/*"
                  className="hidden"
                />
                <div className="flex gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setNewItems((items) => [
                        ...items,
                        { variants: [{ type: "text", content: "" }] },
                      ])
                    }
                    className="px-2.5 py-1.5 rounded-lg bg-white border text-[11px] font-bold"
                  >
                    + Text
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewItems((items) => [...items, { variants: [] }])}
                    className="px-2.5 py-1.5 rounded-lg bg-white border text-[11px] font-bold"
                  >
                    + Media
                  </button>
                </div>
              </div>

              {newItems.map((group, groupIndex) => {
                const groupType = group.variants[0]?.type;
                return (
                  <div
                    key={groupIndex}
                    className="p-3 bg-white border border-gray-200 rounded-xl space-y-2"
                  >
                    <div className="flex justify-between items-center gap-2 flex-wrap">
                      <strong className="text-xs">
                        Message {groupIndex + 1}
                        {group.variants.length > 1
                          ? ` · ${group.variants.length} variants`
                          : ""}
                      </strong>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          aria-label={`Move message ${groupIndex + 1} up`}
                          disabled={groupIndex === 0}
                          onClick={() => {
                            if (groupIndex === 0) return;
                            setNewItems((items) => {
                              const next = [...items];
                              const targetIdx = groupIndex - 1;
                              [next[targetIdx], next[groupIndex]] = [next[groupIndex], next[targetIdx]];
                              const remap = (idx: number) =>
                                idx === groupIndex ? targetIdx : idx === targetIdx ? groupIndex : idx;
                              return next.map((item, newIdx) => {
                                if (typeof item.replyToStepIndex !== "number") return item;
                                const mapped = remap(item.replyToStepIndex);
                                return {
                                  ...item,
                                  replyToStepIndex: mapped < newIdx ? mapped : undefined,
                                };
                              });
                            });
                          }}
                          className="p-1 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-100 disabled:opacity-30"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Move message ${groupIndex + 1} down`}
                          disabled={groupIndex === newItems.length - 1}
                          onClick={() => {
                            if (groupIndex >= newItems.length - 1) return;
                            setNewItems((items) => {
                              const next = [...items];
                              const targetIdx = groupIndex + 1;
                              [next[groupIndex], next[targetIdx]] = [next[targetIdx], next[groupIndex]];
                              const remap = (idx: number) =>
                                idx === groupIndex ? targetIdx : idx === targetIdx ? groupIndex : idx;
                              return next.map((item, newIdx) => {
                                if (typeof item.replyToStepIndex !== "number") return item;
                                const mapped = remap(item.replyToStepIndex);
                                return {
                                  ...item,
                                  replyToStepIndex: mapped < newIdx ? mapped : undefined,
                                };
                              });
                            });
                          }}
                          className="p-1 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-100 disabled:opacity-30"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        {groupIndex > 0 && (
                          <select
                            aria-label={`Reply target for message ${groupIndex + 1}`}
                            value={
                              typeof group.replyToStepIndex === "number"
                                ? String(group.replyToStepIndex)
                                : ""
                            }
                            onChange={(e) => {
                              const nextTarget =
                                e.target.value === "" ? undefined : Number(e.target.value);
                              setNewItems((items) =>
                                items.map((item, index) =>
                                  index === groupIndex
                                    ? { ...item, replyToStepIndex: nextTarget }
                                    : item,
                                ),
                              );
                            }}
                            className="text-[11px] px-2 py-1 rounded-lg border border-gray-200 bg-gray-50 text-gray-700"
                          >
                            <option value="">No reply / mention</option>
                            {newItems.slice(0, groupIndex).map((_, prevIdx) => (
                              <option key={prevIdx} value={String(prevIdx)}>
                                Reply to Message {prevIdx + 1}
                              </option>
                            ))}
                          </select>
                        )}
                        <button
                          type="button"
                          aria-label={`Remove message ${groupIndex + 1}`}
                          onClick={() =>
                            setNewItems((items) =>
                              items
                                .filter((_, index) => index !== groupIndex)
                                .map((item) => {
                                  if (typeof item.replyToStepIndex !== "number") return item;
                                  if (item.replyToStepIndex === groupIndex)
                                    return { ...item, replyToStepIndex: undefined };
                                  if (item.replyToStepIndex > groupIndex)
                                    return {
                                      ...item,
                                      replyToStepIndex: item.replyToStepIndex - 1,
                                    };
                                  return item;
                                }),
                            )
                          }
                          className="text-rose-700"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {group.variants.map((variant, variantIndex) => (
                      <div
                        key={variantIndex}
                        className="p-2 rounded-lg bg-gray-50 border border-gray-100 space-y-2"
                      >
                        <div className="flex justify-between items-center">
                          <span className="text-[10px] font-semibold text-gray-500">
                            {group.variants.length > 1
                              ? `Random choice ${variantIndex + 1}`
                              : variant.type === "text"
                                ? "Text message"
                                : `${variant.type} attachment`}
                          </span>
                          {group.variants.length > 1 && (
                            <button
                              type="button"
                              aria-label="Remove variant"
                              onClick={() =>
                                setNewItems((items) =>
                                  items.map((item, index) =>
                                    index === groupIndex
                                      ? {
                                          ...item,
                                          variants: item.variants.filter(
                                            (_, vi) => vi !== variantIndex,
                                          ),
                                        }
                                      : item,
                                  ),
                                )
                              }
                              className="text-rose-700"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                        {variant.type === "text" ? (
                          <>
                            <textarea
                              rows={3}
                              required
                              placeholder="Write text or insert lead variables"
                              value={variant.content || ""}
                              onChange={(e) =>
                                setNewItems((items) =>
                                  items.map((item, index) =>
                                    index === groupIndex
                                      ? {
                                          ...item,
                                          variants: item.variants.map((v, vi) =>
                                            vi === variantIndex
                                              ? { ...v, content: e.target.value }
                                              : v,
                                          ),
                                        }
                                      : item,
                                  ),
                                )
                              }
                              className="w-full text-xs p-2.5 rounded-lg border bg-white"
                            />
                            <div className="flex gap-1 flex-wrap">
                              {["leadName", "contactName", "district", "agentName"].map((v) => (
                                <button
                                  key={v}
                                  type="button"
                                  onClick={() =>
                                    setNewItems((items) =>
                                      items.map((item, index) =>
                                        index === groupIndex
                                          ? {
                                              ...item,
                                              variants: item.variants.map((entry, vi) =>
                                                vi === variantIndex
                                                  ? {
                                                      ...entry,
                                                      content: `${entry.content || ""} {{${v}}}`,
                                                    }
                                                  : entry,
                                              ),
                                            }
                                          : item,
                                      ),
                                    )
                                  }
                                  className="text-[10px] bg-primary-100 text-primary-900 px-1.5 py-0.5 rounded font-semibold"
                                >{`{{${v}}}`}</button>
                              ))}
                            </div>
                          </>
                        ) : (
                          <>
                            {variant.mediaUrl ? (
                              <a
                                href={getWhatsAppMediaUrl(variant.mediaUrl)}
                                target="_blank"
                                rel="noreferrer"
                                className="block truncate text-xs text-sky-700 underline"
                              >
                                {variant.fileName || variant.mediaUrl.split("/").pop()}
                              </a>
                            ) : (
                              <p className="text-[11px] text-amber-700">
                                Choose file to add this media message.
                              </p>
                            )}
                            {["image", "video", "document"].includes(variant.type) && (
                              <input
                                type="text"
                                value={variant.caption || ""}
                                onChange={(e) =>
                                  setNewItems((items) =>
                                    items.map((item, index) =>
                                      index === groupIndex
                                        ? {
                                            ...item,
                                            variants: item.variants.map((v, vi) =>
                                              vi === variantIndex
                                                ? { ...v, caption: e.target.value }
                                                : v,
                                            ),
                                          }
                                        : item,
                                    ),
                                  )
                                }
                                placeholder="Optional WhatsApp caption"
                                maxLength={500}
                                className="w-full text-xs p-2 rounded-lg border"
                              />
                            )}
                            {variant.type === "audio" && (
                              <select
                                value={variant.audioMode || "voice"}
                                onChange={(e) =>
                                  setNewItems((items) =>
                                    items.map((item, index) =>
                                      index === groupIndex
                                        ? {
                                            ...item,
                                            variants: item.variants.map((v, vi) =>
                                              vi === variantIndex
                                                ? {
                                                    ...v,
                                                    audioMode: e.target.value as "voice" | "file",
                                                  }
                                                : v,
                                            ),
                                          }
                                        : item,
                                    ),
                                  )
                                }
                                className="text-xs px-2 py-1.5 rounded-lg border bg-white"
                              >
                                <option value="voice">WhatsApp voice note</option>
                                <option value="file">Audio file</option>
                              </select>
                            )}
                          </>
                        )}
                      </div>
                    ))}

                    {groupType === "text" && (
                      <button
                        type="button"
                        onClick={() =>
                          setNewItems((items) =>
                            items.map((item, index) =>
                              index === groupIndex
                                ? {
                                    ...item,
                                    variants: [...item.variants, { type: "text", content: "" }],
                                  }
                                : item,
                            ),
                          )
                        }
                        className="text-[11px] font-bold text-primary-800"
                      >
                        + Add text variation
                      </button>
                    )}
                    {((groupType && groupType !== "text") || !groupType) && (
                      <button
                        type="button"
                        disabled={uploadingMedia}
                        onClick={() => {
                          setUploadGroupIndex(groupIndex);
                          fileInputRef.current?.click();
                        }}
                        className="text-[11px] font-bold text-primary-800 flex items-center gap-1 disabled:opacity-50"
                      >
                        <Upload className="w-3 h-3" />
                        {uploadingMedia
                          ? "Uploading files…"
                          : group.variants.length
                            ? "Add file variations"
                            : "Upload file(s)"}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={resetTemplateForm}
                className="px-3 py-1.5 rounded-xl text-xs font-medium text-gray-600 hover:bg-gray-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={
                  creating ||
                  uploadingMedia ||
                  !newItems.length ||
                  newItems.some((group) => !group.variants.length)
                }
                className="px-4 py-1.5 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-xs font-bold transition-colors"
              >
                {creating
                  ? "Saving..."
                  : editingTemplateId
                    ? "Update Template"
                    : "Save Template"}
              </button>
            </div>
          </form>
        )}

        {/* Inline Sequence Builder */}
        {showCreateSequence && activeTab === "sequences" && canManageSequences && (
          <form
            onSubmit={handleCreateSequence}
            className="p-4 bg-primary-50/50 border border-primary-200 rounded-2xl space-y-3"
          >
            <h4 className="font-bold text-xs text-primary-950 uppercase tracking-wider">
              {editingSequenceId ? "Edit Follow-up Sequence" : "Create Follow-up Sequence"}
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block text-xs font-medium text-gray-700">
                Sequence name
                <input
                  required
                  maxLength={120}
                  value={sequenceTitle}
                  onChange={(e) => setSequenceTitle(e.target.value)}
                  className="mt-1 w-full text-xs p-2.5 rounded-xl border border-gray-300 bg-white"
                  placeholder="e.g. New lead follow-up"
                />
              </label>
              <label className="block text-xs font-medium text-gray-700">
                Description (optional)
                <input
                  maxLength={500}
                  value={sequenceDescription}
                  onChange={(e) => setSequenceDescription(e.target.value)}
                  className="mt-1 w-full text-xs p-2.5 rounded-xl border border-gray-300 bg-white"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {sequenceSteps.map((step, index) => (
                <div
                  key={index}
                  className="p-3 bg-white border border-gray-200 rounded-xl space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <strong className="text-xs">Step {index + 1}</strong>
                    {sequenceSteps.length > 1 && (
                      <button
                        type="button"
                        aria-label={`Remove step ${index + 1}`}
                        onClick={() =>
                          setSequenceSteps((steps) => steps.filter((_, i) => i !== index))
                        }
                        className="text-rose-700"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  <label className="block text-xs text-gray-700">
                    Send after (hours)
                    <input
                      required
                      type="number"
                      min={1}
                      max={8760}
                      step={1}
                      value={step.delayHours}
                      onChange={(e) =>
                        updateSequenceStep(index, { delayHours: Number(e.target.value) })
                      }
                      className="mt-1 w-full p-2 rounded-lg border border-gray-300 text-xs"
                    />
                  </label>
                  <label className="block text-xs text-gray-700">
                    Saved template
                    <select
                      required
                      value={step.templateId}
                      onChange={(e) =>
                        updateSequenceStep(index, { templateId: e.target.value })
                      }
                      className="mt-1 w-full p-2 rounded-lg border border-gray-300 bg-white text-xs"
                    >
                      <option value="">Choose a saved template</option>
                      {templates.map((template) => (
                        <option key={template.id} value={template.id}>
                          {template.title}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              ))}
            </div>

            {sequenceSteps.length < 20 && (
              <button
                type="button"
                onClick={() =>
                  setSequenceSteps((steps) => [
                    ...steps,
                    { templateId: "", customBody: "", delayHours: 24 },
                  ])
                }
                className="text-xs font-bold text-primary-800"
              >
                + Add step
              </button>
            )}
            {sequenceError && (
              <p role="alert" className="text-xs text-rose-700">
                {sequenceError}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowCreateSequence(false);
                  setEditingSequenceId(null);
                }}
                className="px-3 py-1.5 rounded-xl text-xs font-medium text-gray-600 hover:bg-gray-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creatingSequence}
                className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-xs font-bold disabled:opacity-50"
              >
                {creatingSequence
                  ? "Saving…"
                  : editingSequenceId
                    ? "Update Sequence"
                    : "Save Sequence"}
              </button>
            </div>
          </form>
        )}

        {/* Live Preview */}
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

        {/* Tab Views */}
        {activeTab === "templates" ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {templates.length === 0 && !loading && !loadError ? (
              <div className="col-span-full py-12 text-center text-gray-400 text-xs">
                No templates created yet. Click &ldquo;New Template&rdquo; above to add one.
              </div>
            ) : (
              templates.map((tpl) => (
                <div
                  key={tpl.id}
                  className="p-4 bg-white border border-gray-200/90 rounded-2xl hover:border-primary-300 transition-all shadow-2xs space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-bold text-sm text-gray-900">{tpl.title}</h4>
                      <span className="inline-block mt-1 text-[10px] font-semibold uppercase tracking-wider text-primary-800 bg-primary-50 border border-primary-200/70 px-2 py-0.5 rounded-full">
                        {tpl.category.replace("_", " ")}
                      </span>
                    </div>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => editTemplate(tpl)}
                        className="px-2.5 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-xs font-semibold flex items-center gap-1"
                      >
                        <Pencil className="w-3 h-3" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => void removeTemplate(tpl)}
                        aria-label={`Delete ${tpl.title}`}
                        className="px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg text-xs font-semibold"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                      {leadIdForPreview && (
                        <button
                          onClick={() => handlePreview(tpl.id)}
                          className="px-2.5 py-1 bg-sky-50 hover:bg-sky-100 text-sky-700 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors"
                        >
                          <Eye className="w-3 h-3" />
                          <span>Preview</span>
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="text-[11px] text-gray-500">
                    {tpl.items?.length || 1} ordered message
                    {(tpl.items?.length || 1) === 1 ? "" : "s"} ·{" "}
                    {tpl.items?.reduce((sum, group) => sum + group.variants.length, 0) || 1}{" "}
                    selectable variant
                    {(tpl.items?.reduce((sum, group) => sum + group.variants.length, 0) || 1) === 1
                      ? ""
                      : "s"}
                  </p>
                  <div className="space-y-1.5">
                    {(
                      tpl.items || [
                        {
                          variants: [
                            {
                              type:
                                tpl.mediaUrl && tpl.mediaType
                                  ? (tpl.mediaType as WhatsAppTemplateMessageVariant["type"])
                                  : "text",
                              content: tpl.body,
                              mediaUrl: tpl.mediaUrl,
                              audioMode: tpl.audioMode,
                            },
                          ],
                        },
                      ]
                    ).map((group, index) => (
                      <div
                        key={index}
                        className="p-2.5 rounded-xl bg-gray-50 border border-gray-100 space-y-1"
                      >
                        <span className="text-[10px] font-bold uppercase text-gray-500">
                          Message {index + 1}
                          {group.variants.length > 1
                            ? ` · random ${group.variants.length}`
                            : ""}
                          {typeof group.replyToStepIndex === "number"
                            ? ` · replies to #${group.replyToStepIndex + 1}`
                            : ""}
                        </span>
                        {group.variants.map((variant, variantIndex) => (
                          <div key={variantIndex} className="text-xs text-gray-700">
                            {variant.type === "text" ? (
                              <p className="whitespace-pre-wrap line-clamp-3">
                                {variant.content}
                              </p>
                            ) : (
                              <div className="flex items-center gap-2">
                                <span className="capitalize">
                                  {variant.type}
                                  {variant.caption ? ` · ${variant.caption}` : ""}
                                </span>
                                {variant.mediaUrl && variant.type === "audio" && (
                                  <audio
                                    controls
                                    preload="none"
                                    src={getWhatsAppMediaUrl(variant.mediaUrl)}
                                    className="h-8 max-w-48"
                                  />
                                )}
                                {variant.mediaUrl && variant.type === "image" && (
                                  <img
                                    src={getWhatsAppMediaUrl(variant.mediaUrl)}
                                    alt={`${tpl.title} attachment`}
                                    loading="lazy"
                                    className="max-h-20 max-w-28 rounded object-contain"
                                  />
                                )}
                                {variant.mediaUrl &&
                                  variant.type !== "audio" &&
                                  variant.type !== "image" && (
                                    <a
                                      href={getWhatsAppMediaUrl(variant.mediaUrl)}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="text-sky-700 underline"
                                    >
                                      Open file
                                    </a>
                                  )}
                                {variant.audioMode === "file" && <span>Audio file</span>}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        ) : activeTab === "sequences" ? (
          <div className="space-y-3">
            {sequences.length === 0 && !loading && !loadError ? (
              <div className="py-12 text-center text-gray-400 text-xs">
                No automated sequences configured yet.
              </div>
            ) : (
              sequences.map((seq) => (
                <div
                  key={seq.id}
                  className="p-4 bg-white border border-gray-200/90 rounded-2xl shadow-2xs space-y-3"
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2">
                      <Layers className="w-4 h-4 text-primary-600" />
                      <h4 className="font-bold text-sm text-gray-900">{seq.title}</h4>
                      <span
                        className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                          seq.isActive
                            ? "bg-primary-100 text-primary-800"
                            : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {seq.isActive ? "Active" : "Paused"}
                      </span>
                    </div>
                    <span className="text-[11px] font-bold text-gray-500 bg-gray-100 px-2.5 py-0.5 rounded-full">
                      {seq.steps.length} Steps
                    </span>
                  </div>
                  {seq.description && (
                    <p className="text-xs text-gray-500">{seq.description}</p>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                    {seq.steps.map((st) => (
                      <div
                        key={st.id}
                        className="p-2.5 bg-gray-50 border border-gray-100 rounded-xl text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between font-bold text-gray-700">
                          <span>Step {st.stepOrder}</span>
                          <span className="text-[10px] text-primary-800 bg-primary-50 px-1.5 py-0.5 rounded font-semibold flex items-center gap-1">
                            <Clock className="w-2.5 h-2.5" />+{st.delayHours}h
                          </span>
                        </div>
                        <p className="text-[11px] text-gray-500 truncate">
                          {st.customBody || "Preset Template Message"}
                        </p>
                      </div>
                    ))}
                  </div>

                  {!!seq.enrollments?.length && (
                    <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-xl space-y-1.5">
                      <p className="text-[11px] font-bold text-amber-900">
                        Active follow-ups ({seq.enrollments.length})
                      </p>
                      {seq.enrollments.map((enrollment) => (
                        <div
                          key={enrollment.id}
                          className="flex items-center justify-between gap-2 text-[11px] text-amber-900"
                        >
                          <span className="truncate">
                            {enrollment.lead.madrasaName || enrollment.lead.name} ·{" "}
                            {enrollment.lead.name}
                          </span>
                          <button
                            type="button"
                            onClick={() => void cancelEnrollment(enrollment.id)}
                            className="shrink-0 underline font-semibold"
                          >
                            Cancel follow-ups
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex justify-end gap-2">
                    {canManageSequences && (
                      <div className="flex gap-1 mr-auto">
                        <button
                          type="button"
                          disabled={!!seq.enrollments?.length}
                          title={
                            seq.enrollments?.length
                              ? "Cancel active follow-ups before editing"
                              : "Edit sequence"
                          }
                          onClick={() => editSequence(seq)}
                          className="px-2.5 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-xs font-semibold flex items-center gap-1 disabled:opacity-40"
                        >
                          <Pencil className="w-3 h-3" />
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={!!seq.enrollments?.length}
                          title={
                            seq.enrollments?.length
                              ? "Cancel active follow-ups before deleting"
                              : "Delete sequence"
                          }
                          aria-label={`Delete ${seq.title}`}
                          onClick={() => void removeSequence(seq)}
                          className="px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg disabled:opacity-40"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setEnrollingSequenceId(
                          enrollingSequenceId === seq.id ? null : seq.id,
                        );
                        setEnrollmentError(null);
                      }}
                      className="px-3 py-1.5 bg-primary-50 hover:bg-primary-100 text-primary-900 text-xs font-bold rounded-lg"
                    >
                      {enrollingSequenceId === seq.id ? "Cancel enrollment" : "Enroll a lead"}
                    </button>
                  </div>

                  {enrollingSequenceId === seq.id && (
                    <div className="p-3 bg-gray-50 border border-gray-200 rounded-xl space-y-2">
                      <label className="block text-xs font-semibold text-gray-700">
                        Lead
                        <select
                          value={enrollmentLeadId}
                          onChange={(e) => setEnrollmentLeadId(e.target.value)}
                          className="mt-1 w-full p-2 rounded-lg border border-gray-300 bg-white text-xs"
                        >
                          <option value="">Choose a lead</option>
                          {leads.map((lead) => (
                            <option key={lead.id} value={lead.id}>
                              {lead.madrasaName || lead.name} · {lead.name} · ID{" "}
                              {lead.uniqueId || "missing"} · {lead.status}
                            </option>
                          ))}
                        </select>
                      </label>
                      {enrollmentError && (
                        <p role="alert" className="text-xs text-rose-700">
                          {enrollmentError}
                        </p>
                      )}
                      <div className="flex justify-end">
                        <button
                          type="button"
                          disabled={enrolling}
                          onClick={() => void handleEnrollLead(seq.id)}
                          className="px-3 py-1.5 bg-primary-600 text-white rounded-lg text-xs font-bold disabled:opacity-50"
                        >
                          {enrolling ? "Enrolling…" : "Enroll lead"}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {!showCreateAutoReply && arError && (
              <p
                role="status"
                className="text-xs px-3 py-2 rounded-xl bg-primary-50 border border-primary-200 text-primary-900 font-medium"
              >
                {arError}
              </p>
            )}
            {showCreateAutoReply && canManageSequences && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!token || !arName.trim() || !arPattern.trim() || !arTemplateId) {
                    setArError("Fill rule name, match text, and reply preset.");
                    return;
                  }
                  if (
                    arActionMode === "CREATE_LEAD_AND_REPLY" &&
                    !/^[A-Za-z]+$/.test(arLeadPrefix.trim())
                  ) {
                    setArError(
                      "Lead prefix must contain alphabetic letters only (e.g. kzd, ss, s).",
                    );
                    return;
                  }
                  const parsedStartNumber = Number(arLeadStartNumber);
                  if (
                    arActionMode === "CREATE_LEAD_AND_REPLY" &&
                    (!Number.isInteger(parsedStartNumber) ||
                      parsedStartNumber < 1 ||
                      parsedStartNumber > 999999999)
                  ) {
                    setArError(
                      "Start ID number threshold is required (positive whole number, e.g. 10000).",
                    );
                    return;
                  }
                  setArSaving(true);
                  setArError(null);
                  try {
                    if (editingAutoReplyId) {
                      await updateWhatsAppAutoReply(token, editingAutoReplyId, {
                        name: arName.trim(),
                        matchType: arMatchType,
                        pattern: arPattern.trim(),
                        templateId: arTemplateId,
                        actionMode: arActionMode,
                        leadPrefix:
                          arActionMode === "CREATE_LEAD_AND_REPLY"
                            ? arLeadPrefix.trim()
                            : null,
                        leadStartNumber:
                          arActionMode === "CREATE_LEAD_AND_REPLY"
                            ? parsedStartNumber
                            : null,
                        cooldownHours: arCooldownHours,
                      });
                    } else {
                      await createWhatsAppAutoReply(token, {
                        name: arName.trim(),
                        matchType: arMatchType,
                        pattern: arPattern.trim(),
                        templateId: arTemplateId,
                        actionMode: arActionMode,
                        ...(arActionMode === "CREATE_LEAD_AND_REPLY"
                          ? {
                              leadPrefix: arLeadPrefix.trim(),
                              leadStartNumber: parsedStartNumber,
                            }
                          : {}),
                        cooldownHours: arCooldownHours,
                        isActive: true,
                      });
                    }
                    setEditingAutoReplyId(null);
                    setArName("");
                    setArPattern("");
                    setArLeadStartNumber("");
                    setShowCreateAutoReply(false);
                    await loadData();
                    onDataChanged?.();
                  } catch (err: any) {
                    setArError(err?.message || "Could not save auto-reply rule.");
                  } finally {
                    setArSaving(false);
                  }
                }}
                className="p-4 rounded-2xl bg-primary-50/70 border border-primary-200 space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">
                      Rule Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={arName}
                      onChange={(e) => setArName(e.target.value)}
                      placeholder="e.g. New Inquiry Auto-Reply"
                      className="w-full p-2 rounded-lg border bg-white text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">
                      Match Mode *
                    </label>
                    <select
                      value={arMatchType}
                      onChange={(e) =>
                        setArMatchType(e.target.value as "EXACT" | "LIKE")
                      }
                      className="w-full p-2 rounded-lg border bg-white text-xs"
                    >
                      <option value="LIKE">Like / Contains (supports % wildcard)</option>
                      <option value="EXACT">Exact Match (case-insensitive)</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">
                      Trigger Text / Pattern *
                    </label>
                    <input
                      type="text"
                      required
                      value={arPattern}
                      onChange={(e) => setArPattern(e.target.value)}
                      placeholder="e.g. fees or %admission%"
                      className="w-full p-2 rounded-lg border bg-white text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">
                      Preset to Send *
                    </label>
                    <select
                      required
                      value={arTemplateId}
                      onChange={(e) => setArTemplateId(e.target.value)}
                      className="w-full p-2 rounded-lg border bg-white text-xs"
                    >
                      <option value="">Choose a template preset</option>
                      {templates.map((tpl) => (
                        <option key={tpl.id} value={tpl.id}>
                          {tpl.title}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                  <label className="sm:col-span-2 flex items-center gap-2 p-2.5 rounded-lg border bg-white text-xs font-semibold text-gray-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={arActionMode === "CREATE_LEAD_AND_REPLY"}
                      onChange={(e) =>
                        setArActionMode(
                          e.target.checked ? "CREATE_LEAD_AND_REPLY" : "REPLY_ONLY",
                        )
                      }
                      className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                    />
                    <span>Create &amp; assign new lead if number/name is not saved</span>
                  </label>
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">
                      Cooldown (hours, per rule)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={720}
                      value={arCooldownHours}
                      onChange={(e) => setArCooldownHours(Number(e.target.value) || 0)}
                      className="w-full p-2 rounded-lg border bg-white text-xs"
                    />
                  </div>
                </div>
                {arActionMode === "CREATE_LEAD_AND_REPLY" && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-gray-700 mb-1">
                        New Lead ID Prefix *
                      </label>
                      <input
                        type="text"
                        required
                        value={arLeadPrefix}
                        onChange={(e) => setArLeadPrefix(e.target.value)}
                        placeholder="e.g. kzd, ss, s"
                        className="w-full p-2 rounded-lg border bg-white text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-gray-700 mb-1">
                        Start ID From (Threshold) *
                      </label>
                      <input
                        type="number"
                        required
                        min={1}
                        max={999999999}
                        step={1}
                        value={arLeadStartNumber}
                        onChange={(e) => setArLeadStartNumber(e.target.value)}
                        placeholder="e.g. 10000"
                        className="w-full p-2 rounded-lg border bg-white text-xs"
                      />
                    </div>
                  </div>
                )}
                {arError && (
                  <p role="alert" className="text-xs text-rose-700">
                    {arError}
                  </p>
                )}
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowCreateAutoReply(false);
                      setEditingAutoReplyId(null);
                    }}
                    className="px-3 py-1.5 rounded-xl text-xs font-medium text-gray-600 hover:bg-gray-100"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={arSaving}
                    className="px-4 py-2 rounded-xl bg-primary-600 text-white text-xs font-bold disabled:opacity-50"
                  >
                    {arSaving
                      ? "Saving…"
                      : editingAutoReplyId
                        ? "Update Auto-Reply Rule"
                        : "Save Auto-Reply Rule"}
                  </button>
                </div>
              </form>
            )}

            {autoReplyRules.length === 0 && !loading && !loadError ? (
              <div className="py-12 text-center text-gray-400 text-xs">
                No auto-reply rules configured yet. Matches apply to all incoming chats
                (excluding already-sent contacts).
              </div>
            ) : (
              autoReplyRules.map((rule) => {
                const presetTitle =
                  templates.find((t) => t.id === rule.templateId)?.title || "Template";
                return (
                  <div
                    key={rule.id}
                    className="p-3.5 rounded-2xl border border-gray-200 bg-white flex items-start justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="text-xs font-bold text-gray-900">{rule.name}</h4>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            rule.isActive
                              ? "bg-primary-100 text-primary-800"
                              : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {rule.isActive ? "Active" : "Paused"}
                        </span>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
                          {rule.matchType}: &ldquo;{rule.pattern}&rdquo;
                        </span>
                      </div>
                      <p className="text-[11px] text-gray-600">
                        Preset: <strong>{presetTitle}</strong> · Mode:{" "}
                        {rule.actionMode === "CREATE_LEAD_AND_REPLY" ? (
                          <>
                            Create lead with prefix <strong>{rule.leadPrefix}</strong>
                            {rule.leadStartNumber ? ` (Start ID: ${rule.leadStartNumber}+)` : ""} +
                            auto-ID &amp; reply
                          </>
                        ) : (
                          "Reply only (do not save in DB)"
                        )}
                        {" · "}Cooldown: {rule.cooldownHours}h
                      </p>
                    </div>
                    {canManageSequences && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          aria-label={`Edit rule ${rule.name}`}
                          onClick={() => {
                            setEditingAutoReplyId(rule.id);
                            setArName(rule.name);
                            setArMatchType(rule.matchType);
                            setArPattern(rule.pattern);
                            setArTemplateId(rule.templateId);
                            setArActionMode(rule.actionMode);
                            setArLeadPrefix(rule.leadPrefix || "kzd");
                            setArLeadStartNumber(
                              rule.leadStartNumber != null
                                ? String(rule.leadStartNumber)
                                : "",
                            );
                            setArCooldownHours(rule.cooldownHours ?? 24);
                            setArError(null);
                            setShowCreateAutoReply(true);
                          }}
                          className="p-1.5 rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-50"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            if (!token) return;
                            await updateWhatsAppAutoReply(token, rule.id, {
                              isActive: !rule.isActive,
                            });
                            await loadData();
                          }}
                          className="px-2.5 py-1 rounded-lg border border-gray-200 text-[11px] font-semibold text-gray-700 hover:bg-gray-50"
                        >
                          {rule.isActive ? "Pause" : "Activate"}
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete rule ${rule.name}`}
                          onClick={async () => {
                            if (!token) return;
                            await deleteWhatsAppAutoReply(token, rule.id);
                            await loadData();
                          }}
                          className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
}
