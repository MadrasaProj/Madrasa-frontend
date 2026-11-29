import { useState, useEffect, useRef } from "react";
import {
  Send,
  Sparkles,
  CheckCircle2,
  Clock,
  Filter,
  User,
  Smartphone,
  ChevronDown,
  X,
  FileText,
  AlertCircle,
  RefreshCw,
  ArrowRight,
  ShieldCheck,
  Mic,
  Calendar,
  Tag,
  Paperclip,
  Play,
  Pause,
  MessageSquare,
  Building2,
  FileUp,
  MapPin,
  ChevronRight,
  Download,
  Square,
  Image as ImageIcon,
} from "lucide-react";
import {
  WhatsAppMessageItem,
  AiInsightItem,
  TeamSessionItem,
  WhatsAppTemplateItem,
  getLeadWhatsAppMessages,
  sendWhatsAppMessage,
  analyzeWhatsAppMessageWithAi,
  approveAiSuggestedReply,
  applyAiSuggestedStatus,
  getTeamWhatsAppSessions,
  getWhatsAppTemplates,
  uploadWhatsAppMedia,
  syncLeadWhatsAppHistory,
  getWhatsAppMediaUrl,
} from "@/lib/crm-whatsapp-api";
import {
  getLead,
  updateLead,
  updateFollowUpDate,
  logActivity,
  LeadDetail,
} from "@/lib/crm-api";
import { LEAD_STATUSES } from "@/components/crm/crm-types";
import { useAuthStore } from "@/store/auth";

interface WhatsAppChatDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  leadId: string;
  leadName: string;
  district?: string;
  contacts?: Array<{ id: string; name: string; phone: string; whatsapp?: string }>;
  onStatusUpdated?: () => void;
}

export function WhatsAppChatDrawer({
  isOpen,
  onClose,
  leadId,
  leadName,
  district,
  contacts = [],
  onStatusUpdated,
}: WhatsAppChatDrawerProps) {
  const token = useAuthStore((s) => s.accessToken);
  const currentUser = useAuthStore((s) => s.user);

  const [messages, setMessages] = useState<WhatsAppMessageItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [inputMessage, setInputMessage] = useState("");

  // CRM Lead Quick State
  const [leadDetail, setLeadDetail] = useState<LeadDetail | null>(null);
  const [leadStatus, setLeadStatus] = useState<string>("NEW");
  const [showCrmPanel, setShowCrmPanel] = useState<boolean>(true);
  const [updatingCrm, setUpdatingCrm] = useState<boolean>(false);
  const [quickNote, setQuickNote] = useState<string>("");

  // Multi-session & team filter
  const [teamSessions, setTeamSessions] = useState<TeamSessionItem[]>([]);
  const [selectedSenderId, setSelectedSenderId] = useState<string>("");
  const [filterUserId, setFilterUserId] = useState<string>("ALL");

  // Presets & Templates
  const [templates, setTemplates] = useState<WhatsAppTemplateItem[]>([]);
  const [showTemplateDropdown, setShowTemplateDropdown] = useState(false);
  const [showMediaPresets, setShowMediaPresets] = useState(false);

  // Live Voice Recording State
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<NodeJS.Timeout | null>(null);

  // File Attachment State
  const [attachedFile, setAttachedFile] = useState<File | null>(null);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Historical Chat Sync State
  const [syncingHistory, setSyncingHistory] = useState(false);

  // Audio Playback Preview State
  const [playingAudioUrl, setPlayingAudioUrl] = useState<string | null>(null);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);

  // AI Insights
  const [activeInsight, setActiveInsight] = useState<AiInsightItem | null>(null);
  const [analyzingMessageId, setAnalyzingMessageId] = useState<string | null>(null);
  const [actionSuccessMessage, setActionSuccessMessage] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    if (!isOpen || !token || !leadId) return;
    loadMessages();
    loadTeamSessions();
    loadTemplates();
    loadLeadInfo();

    const pollInterval = setInterval(() => {
      loadMessages(true);
    }, 5000);

    return () => clearInterval(pollInterval);
  }, [isOpen, token, leadId, filterUserId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const loadLeadInfo = async () => {
    if (!token || !leadId) return;
    try {
      const data = await getLead(leadId, token);
      setLeadDetail(data);
      setLeadStatus(data.status);
    } catch (err) {
      // Handle error
    }
  };

  const loadMessages = async (silent = false) => {
    if (!token || !leadId) return;
    if (!silent) setLoading(true);
    try {
      const res = await getLeadWhatsAppMessages(token, {
        leadId,
        userId: filterUserId !== "ALL" ? filterUserId : undefined,
        limit: 100,
      });
      setMessages(res.messages || []);

      const latestInboundWithInsight = res.messages
        .slice()
        .reverse()
        .find((m) => m.direction === "INBOUND" && m.aiInsight);

      if (latestInboundWithInsight?.aiInsight) {
        setActiveInsight(latestInboundWithInsight.aiInsight);
      }
    } catch (err) {
      // Handle error
    } finally {
      if (!silent) setLoading(false);
    }
  };

  const loadTeamSessions = async () => {
    if (!token) return;
    try {
      const sessions = await getTeamWhatsAppSessions(token);
      setTeamSessions(sessions);

      if (!selectedSenderId) {
        const mySession = sessions.find((s) => s.userId === currentUser?.id && s.status === "CONNECTED");
        if (mySession) {
          setSelectedSenderId(mySession.userId);
        } else {
          const anyConnected = sessions.find((s) => s.status === "CONNECTED");
          if (anyConnected) {
            setSelectedSenderId(anyConnected.userId);
          }
        }
      }
    } catch (err) {
      // Handle error
    }
  };

  const loadTemplates = async () => {
    if (!token) return;
    try {
      const data = await getWhatsAppTemplates(token);
      setTemplates(data);
    } catch (err) {
      // Handle error
    }
  };

  // ── CRM Quick Actions ──────────────────────────────────────────

  const handleUpdateStatus = async (newStatus: string) => {
    if (!token || !leadId) return;
    setUpdatingCrm(true);
    try {
      await updateLead(leadId, { status: newStatus as any }, token);
      setLeadStatus(newStatus);
      setActionSuccessMessage(`Lead status updated to ${newStatus}`);
      setTimeout(() => setActionSuccessMessage(null), 3000);
      onStatusUpdated?.();
      loadLeadInfo();
    } catch (err: any) {
      alert(err.message || "Failed to update lead status");
    } finally {
      setUpdatingCrm(false);
    }
  };

  const handleQuickFollowUp = async (days: number) => {
    if (!token || !leadId) return;
    setUpdatingCrm(true);
    try {
      const targetDate = new Date();
      targetDate.setDate(targetDate.getDate() + days);
      const isoDate = targetDate.toISOString().split("T")[0];
      await updateFollowUpDate(leadId, isoDate, token, `Follow-up set from WhatsApp chat (${days} days)`);
      setActionSuccessMessage(`Follow-up scheduled for ${isoDate}`);
      setTimeout(() => setActionSuccessMessage(null), 3000);
      onStatusUpdated?.();
      loadLeadInfo();
    } catch (err: any) {
      alert(err.message || "Failed to set follow-up date");
    } finally {
      setUpdatingCrm(false);
    }
  };

  const handleSaveQuickNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !leadId || !quickNote.trim()) return;
    setUpdatingCrm(true);
    try {
      await logActivity(leadId, { type: "WHATSAPP", notes: quickNote.trim() }, token);
      setQuickNote("");
      setActionSuccessMessage("Note recorded to Lead Timeline!");
      setTimeout(() => setActionSuccessMessage(null), 3000);
      loadLeadInfo();
    } catch (err: any) {
      alert(err.message || "Failed to log activity");
    } finally {
      setUpdatingCrm(false);
    }
  };

  // ── Messaging & Pre-recorded Media ─────────────────────────────

  const handleSendMessage = async (customPayload?: { text: string; mediaUrl?: string; mediaType?: string; caption?: string }) => {
    if (!token) return;
    const textToSend = customPayload?.text || inputMessage.trim();
    if (!textToSend && !customPayload?.mediaUrl) return;

    setSending(true);
    try {
      await sendWhatsAppMessage(token, {
        leadId,
        text: textToSend,
        mediaUrl: customPayload?.mediaUrl,
        mediaType: customPayload?.mediaType,
        caption: customPayload?.caption,
        preferredUserId: selectedSenderId || undefined,
      });
      if (!customPayload) setInputMessage("");
      loadMessages(true);
      setShowMediaPresets(false);
    } catch (err: any) {
      alert(err.message || "Failed to send message. Please ensure a WhatsApp session is connected.");
    } finally {
      setSending(false);
    }
  };

  const handleSendVoicePreset = async (audioUrl: string, captionTitle: string) => {
    await handleSendMessage({
      text: captionTitle,
      mediaUrl: audioUrl,
      mediaType: "audio",
      caption: captionTitle,
    });
  };

  const handleSendDocumentPreset = async (docUrl: string, docName: string) => {
    await handleSendMessage({
      text: `Assalamu Alaikum. Please find attached the document for ${leadName}.`,
      mediaUrl: docUrl,
      mediaType: "document",
      caption: docName,
    });
  };

  const handleSyncChatHistory = async () => {
    if (!token || !leadId || syncingHistory) return;
    setSyncingHistory(true);
    try {
      const res = await syncLeadWhatsAppHistory(token, leadId);
      setActionSuccessMessage(res.message);
      setTimeout(() => setActionSuccessMessage(null), 5000);
      setTimeout(() => {
        loadMessages(true);
      }, 3000);
    } catch (err: any) {
      alert(err.message || "Failed to sync chat history");
    } finally {
      setSyncingHistory(false);
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];
      const mimeType = MediaRecorder.isTypeSupported("audio/webm; codecs=opus")
        ? "audio/webm; codecs=opus"
        : MediaRecorder.isTypeSupported("audio/ogg; codecs=opus")
        ? "audio/ogg; codecs=opus"
        : "";
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      recorder.start(100);
      setIsRecording(true);
      setRecordingSeconds(0);
      recordingTimerRef.current = setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    } catch (err: any) {
      alert("Microphone access denied or not available: " + err.message);
    }
  };

  const cancelRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream.getTracks().forEach((t) => t.stop());
    }
    if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
    setIsRecording(false);
    setRecordingSeconds(0);
    audioChunksRef.current = [];
  };

  const stopAndSendRecording = async () => {
    if (!mediaRecorderRef.current || !token) return;
    const recorder = mediaRecorderRef.current;

    recorder.onstop = async () => {
      if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
      recorder.stream.getTracks().forEach((t) => t.stop());
      setIsRecording(false);

      const mimeType = recorder.mimeType || "audio/ogg";
      const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });
      if (audioBlob.size < 500) {
        alert("Voice note is too short");
        return;
      }

      setSending(true);
      try {
        const ext = mimeType.includes("webm") ? "webm" : "ogg";
        const uploaded = await uploadWhatsAppMedia(token, audioBlob, `voice-${Date.now()}.${ext}`);

        await sendWhatsAppMessage(token, {
          leadId,
          text: "",
          mediaUrl: uploaded.url,
          mediaType: "audio",
          caption: "Voice Note",
          preferredUserId: selectedSenderId || undefined,
        });

        loadMessages(true);
        setActionSuccessMessage("Live voice note sent to lead!");
        setTimeout(() => setActionSuccessMessage(null), 3000);
      } catch (err: any) {
        alert(err.message || "Failed to send voice note");
      } finally {
        setSending(false);
        setRecordingSeconds(0);
        audioChunksRef.current = [];
      }
    };

    recorder.stop();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 25 * 1024 * 1024) {
        alert("File size exceeds 25 MB limit");
        return;
      }
      setAttachedFile(file);
    }
  };

  const handleSendAttachedFile = async () => {
    if (!token || !attachedFile || sending) return;
    setSending(true);
    setUploadingMedia(true);
    try {
      const uploaded = await uploadWhatsAppMedia(token, attachedFile);
      await sendWhatsAppMessage(token, {
        leadId,
        text: inputMessage.trim() || uploaded.originalName,
        mediaUrl: uploaded.url,
        mediaType: uploaded.mediaType,
        caption: inputMessage.trim() || uploaded.originalName,
        preferredUserId: selectedSenderId || undefined,
      });

      setAttachedFile(null);
      setInputMessage("");
      loadMessages(true);
      setActionSuccessMessage(`Attachment "${uploaded.originalName}" sent!`);
      setTimeout(() => setActionSuccessMessage(null), 3500);
    } catch (err: any) {
      alert(err.message || "Failed to send attachment");
    } finally {
      setSending(false);
      setUploadingMedia(false);
    }
  };

  const toggleAudioPreview = (url: string) => {
    if (playingAudioUrl === url) {
      audioPlayerRef.current?.pause();
      setPlayingAudioUrl(null);
    } else {
      if (audioPlayerRef.current) {
        audioPlayerRef.current.src = url;
        audioPlayerRef.current.play();
        setPlayingAudioUrl(url);
      }
    }
  };

  const handleSelectTemplate = (template: WhatsAppTemplateItem) => {
    let body = template.body;
    body = body.split("{{leadName}}").join(leadName);
    body = body.split("{{madrasaName}}").join(leadName);
    body = body.split("{{district}}").join(district || "");
    const primaryContact = contacts[0];
    body = body.split("{{contactName}}").join(primaryContact?.name || "Respected Usthad");
    body = body.split("{{sadrName}}").join(primaryContact?.name || "Respected Usthad");
    body = body.split("{{agentName}}").join(currentUser?.name || "Academic Representative");

    setInputMessage(body);
    setShowTemplateDropdown(false);
  };

  const handleTriggerAiAnalysis = async (messageId: string) => {
    if (!token) return;
    setAnalyzingMessageId(messageId);
    try {
      const insight = await analyzeWhatsAppMessageWithAi(token, messageId);
      setActiveInsight(insight);
      loadMessages(true);
    } catch (err: any) {
      alert(err.message || "AI Analysis failed");
    } finally {
      setAnalyzingMessageId(null);
    }
  };

  const handleApproveReply = async (insightId: string, replyText: string) => {
    if (!token) return;
    try {
      await approveAiSuggestedReply(token, insightId, replyText);
      setActionSuccessMessage("Reply approved and sent via WhatsApp!");
      setTimeout(() => setActionSuccessMessage(null), 4000);
      loadMessages(true);
      setActiveInsight(null);
    } catch (err: any) {
      alert(err.message || "Failed to approve reply");
    }
  };

  const handleApplyStatus = async (insightId: string) => {
    if (!token) return;
    try {
      const res = await applyAiSuggestedStatus(token, insightId);
      setLeadStatus(res.newStatus);
      setActionSuccessMessage(`Lead status updated to ${res.newStatus}!`);
      setTimeout(() => setActionSuccessMessage(null), 4000);
      onStatusUpdated?.();
      loadLeadInfo();
      loadMessages(true);
    } catch (err: any) {
      alert(err.message || "Failed to update lead status");
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/60 backdrop-blur-xs flex justify-end animate-in fade-in duration-150">
      <audio ref={audioPlayerRef} onEnded={() => setPlayingAudioUrl(null)} className="hidden" />

      <div className="bg-white w-full max-w-4xl h-full shadow-2xl flex flex-col sm:flex-row border-l border-gray-200 overflow-hidden">
        
        {/* Main WhatsApp Conversation Column */}
        <div className="flex-1 flex flex-col h-full min-w-0 border-r border-gray-200">
          
          {/* Header */}
          <div className="p-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-emerald-600/30 border border-emerald-500/40 flex items-center justify-center text-emerald-400 font-bold text-base shrink-0">
                {leadName.charAt(0)}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-bold text-sm text-white leading-tight truncate">{leadName}</h3>
                  <span className="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded-full font-bold">
                    {leadStatus}
                  </span>
                </div>
                <p className="text-xs text-gray-400 mt-0.5 truncate">
                  {contacts.length > 0 ? `${contacts[0].name || "Contact"} (${contacts[0].phone})` : "WhatsApp Timeline"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowCrmPanel(!showCrmPanel)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 ${
                  showCrmPanel ? "bg-emerald-600 text-white" : "bg-white/10 text-gray-300 hover:text-white"
                }`}
                title="Toggle CRM Management Panel"
              >
                <Building2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">CRM Actions</span>
              </button>
              <button
                onClick={onClose}
                className="p-1.5 rounded-xl text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Attribution & Sending Account Bar */}
          <div className="px-4 py-2 bg-gray-50 border-b border-gray-200 flex items-center justify-between gap-3 text-xs flex-wrap">
            <div className="flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5 text-gray-500" />
              <span className="font-semibold text-gray-600">View:</span>
              <select
                value={filterUserId}
                onChange={(e) => setFilterUserId(e.target.value)}
                className="text-xs bg-white border border-gray-300 rounded-lg px-2 py-1 font-medium focus:ring-1 focus:ring-emerald-500"
              >
                <option value="ALL">All Team Members (Unified Timeline)</option>
                {teamSessions.map((s) => (
                  <option key={s.userId} value={s.userId}>
                    {s.userName} {s.userId === currentUser?.id ? "(You)" : ""}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-gray-500">Send via:</span>
              <select
                value={selectedSenderId}
                onChange={(e) => setSelectedSenderId(e.target.value)}
                className="text-xs bg-white border border-gray-300 rounded-lg px-2 py-1 font-medium focus:ring-1 focus:ring-emerald-500"
              >
                {teamSessions.map((s) => (
                  <option key={s.userId} value={s.userId}>
                    {s.userName} ({s.phoneNumber ? `+${s.phoneNumber}` : "WA"}) {s.status === "CONNECTED" ? "● Connected" : "○ Disconnected"}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Success / Alert Toast */}
          {actionSuccessMessage && (
            <div className="p-2.5 bg-emerald-50 border-b border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2 px-4 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{actionSuccessMessage}</span>
            </div>
          )}

          {/* AI Insight Card */}
          {activeInsight && activeInsight.reviewStatus === "PENDING_REVIEW" && (
            <div className="p-3.5 bg-sky-50/90 border-b border-sky-200 text-xs space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-sky-600" />
                  <span className="font-bold text-sky-950 uppercase tracking-wider text-[11px]">AI Insight & Suggested Action</span>
                  {activeInsight.intent && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-sky-200/80 text-sky-800">
                      {activeInsight.intent}
                    </span>
                  )}
                </div>
                <button
                  onClick={() => setActiveInsight(null)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {activeInsight.summary && (
                <p className="text-gray-700 text-xs italic bg-white/70 p-2 rounded-lg border border-sky-100">
                  "{activeInsight.summary}"
                </p>
              )}

              {activeInsight.suggestedReply && (
                <div className="space-y-1 bg-white p-2.5 rounded-xl border border-sky-200">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[11px] text-gray-700">Suggested Response:</span>
                    <div className="flex gap-1.5">
                      <button
                        onClick={() => setInputMessage(activeInsight.suggestedReply || "")}
                        className="text-[11px] font-semibold text-sky-700 hover:text-sky-900 bg-sky-50 px-2 py-0.5 rounded"
                      >
                        Use in Composer
                      </button>
                      <button
                        onClick={() => handleApproveReply(activeInsight.id, activeInsight.suggestedReply || "")}
                        className="text-[11px] font-bold text-white bg-emerald-600 hover:bg-emerald-700 px-2.5 py-0.5 rounded flex items-center gap-1"
                      >
                        <span>Approve & Send</span>
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-gray-800 whitespace-pre-wrap">{activeInsight.suggestedReply}</p>
                </div>
              )}

              {activeInsight.suggestedLeadStatus && (
                <div className="flex items-center justify-between bg-white p-2 rounded-xl border border-sky-200">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-gray-600">Recommended Status:</span>
                    <span className="px-2 py-0.5 bg-amber-100 text-amber-900 font-bold rounded-md text-[10px]">
                      {activeInsight.suggestedLeadStatus}
                    </span>
                  </div>
                  <button
                    onClick={() => handleApplyStatus(activeInsight.id)}
                    className="text-[11px] font-bold text-sky-700 hover:text-sky-900 bg-sky-50 hover:bg-sky-100 px-2.5 py-1 rounded-lg border border-sky-200 flex items-center gap-1"
                  >
                    <ArrowRight className="w-3 h-3" />
                    <span>Apply Status</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Conversation History Stream */}
          <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-slate-50/50">
            {/* Sync Past Chat Button Banner */}
            <div className="flex justify-center pb-2 border-b border-gray-200/60">
              <button
                type="button"
                disabled={syncingHistory}
                onClick={handleSyncChatHistory}
                className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-3 py-1 rounded-xl border border-emerald-300 transition-all active:scale-95 disabled:opacity-50"
                title="Restore older chat history from WhatsApp phone"
              >
                <RefreshCw className={`w-3 h-3 ${syncingHistory ? "animate-spin text-emerald-700" : ""}`} />
                <span>{syncingHistory ? "Syncing Chat..." : "Sync Past Chat from WhatsApp"}</span>
              </button>
            </div>

            {loading ? (
              <div className="py-20 flex flex-col items-center justify-center text-gray-400 space-y-2">
                <RefreshCw className="w-5 h-5 animate-spin text-emerald-600" />
                <p className="text-xs">Loading conversation history...</p>
              </div>
            ) : messages.length === 0 ? (
              <div className="py-20 text-center space-y-2">
                <div className="w-12 h-12 bg-gray-200/60 rounded-2xl mx-auto flex items-center justify-center text-gray-400">
                  <Smartphone className="w-6 h-6" />
                </div>
                <h4 className="font-bold text-gray-700 text-sm">No WhatsApp messages yet</h4>
                <p className="text-xs text-gray-500 max-w-xs mx-auto">
                  Send a template, voice note or message using your connected WhatsApp account.
                </p>
                <button
                  type="button"
                  disabled={syncingHistory}
                  onClick={handleSyncChatHistory}
                  className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-white border border-emerald-300 px-3 py-1.5 rounded-xl shadow-2xs hover:bg-emerald-50 transition-all"
                >
                  <RefreshCw className={`w-3 h-3 ${syncingHistory ? "animate-spin" : ""}`} />
                  <span>Check for Existing WhatsApp Chat</span>
                </button>
              </div>
            ) : (
              messages.map((msg) => {
                const isOutbound = msg.direction === "OUTBOUND";
                const isAudio = msg.messageType === "audio" || (msg.mediaUrl && /\.(ogg|mp3|wav|m4a|aac)($|\?)/i.test(msg.mediaUrl));
                const isImage = msg.messageType === "image" || (msg.mediaUrl && /\.(jpg|jpeg|png|webp|gif)($|\?)/i.test(msg.mediaUrl));
                const isVideo = msg.messageType === "video" || (msg.mediaUrl && /\.(mp4|mov|webm)($|\?)/i.test(msg.mediaUrl));
                const isDoc = msg.messageType === "document" || (!isAudio && !isImage && !isVideo && !!msg.mediaUrl);

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isOutbound ? "items-end" : "items-start"}`}
                  >
                    {isOutbound && (
                      <div className="text-[10px] text-gray-500 font-medium mb-1 flex items-center gap-1 mr-1">
                        <User className="w-3 h-3 text-emerald-600" />
                        <span>Sent by {msg.user?.name || "Team Member"}</span>
                      </div>
                    )}

                    <div
                      className={`max-w-[85%] rounded-2xl p-3 shadow-2xs space-y-1.5 ${
                        isOutbound
                          ? "bg-emerald-600 text-white rounded-br-xs"
                          : "bg-white text-gray-900 border border-gray-200/80 rounded-bl-xs"
                      }`}
                    >
                      {!isOutbound && msg.senderName && (
                        <p className="text-[10px] font-bold text-emerald-700 tracking-wide uppercase">
                          {msg.senderName} ({msg.senderPhone})
                        </p>
                      )}

                      {/* Media Display */}
                      {isAudio ? (
                        <div className={`p-2 rounded-xl space-y-1 ${isOutbound ? "bg-black/15 text-white" : "bg-emerald-50 text-emerald-950 border border-emerald-100"}`}>
                          <div className="flex items-center gap-1.5 text-xs font-semibold">
                            <Mic className="w-3.5 h-3.5 text-emerald-400" />
                            <span>WhatsApp Voice Note</span>
                          </div>
                          {msg.mediaUrl ? (
                            <audio
                              controls
                              src={getWhatsAppMediaUrl(msg.mediaUrl)}
                              preload="none"
                              className="w-full h-8 mt-1 max-w-[240px]"
                            />
                          ) : (
                            <p className="text-[11px] italic opacity-80">{msg.caption || "[Voice Note]"}</p>
                          )}
                        </div>
                      ) : isImage ? (
                        <div className="space-y-1">
                          {msg.mediaUrl && (
                            <img
                              src={getWhatsAppMediaUrl(msg.mediaUrl)}
                              alt={msg.caption || "Image"}
                              className="max-h-56 rounded-xl object-cover cursor-pointer hover:opacity-95 border border-white/20"
                              onClick={() => window.open(getWhatsAppMediaUrl(msg.mediaUrl), "_blank")}
                            />
                          )}
                          {msg.caption && <p className="text-xs whitespace-pre-wrap">{msg.caption}</p>}
                        </div>
                      ) : isVideo ? (
                        <div className="space-y-1">
                          {msg.mediaUrl && (
                            <video
                              src={getWhatsAppMediaUrl(msg.mediaUrl)}
                              controls
                              className="max-h-56 rounded-xl w-full"
                            />
                          )}
                          {msg.caption && <p className="text-xs whitespace-pre-wrap">{msg.caption}</p>}
                        </div>
                      ) : isDoc ? (
                        <div className={`p-2 rounded-xl space-y-1 text-xs ${isOutbound ? "bg-black/15 text-white" : "bg-gray-50 text-gray-900 border border-gray-200"}`}>
                          <div className="flex items-center gap-2">
                            <Paperclip className="w-4 h-4 shrink-0" />
                            <span className="font-semibold truncate">{msg.caption || "Document Attachment"}</span>
                          </div>
                          {msg.mediaUrl && (
                            <a
                              href={getWhatsAppMediaUrl(msg.mediaUrl)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] font-bold underline opacity-90 hover:opacity-100"
                            >
                              <Download className="w-3 h-3" />
                              <span>Download File</span>
                            </a>
                          )}
                        </div>
                      ) : (
                        <p className="text-xs whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                      )}

                      <div
                        className={`flex items-center justify-end gap-1 text-[10px] pt-0.5 ${
                          isOutbound ? "text-emerald-100" : "text-gray-400"
                        }`}
                      >
                        <Clock className="w-2.5 h-2.5" />
                        <span>{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        {isOutbound && <CheckCircle2 className="w-3 h-3 ml-0.5 text-emerald-200" />}
                      </div>
                    </div>

                    {!isOutbound && !msg.aiInsight && (
                      <button
                        onClick={() => handleTriggerAiAnalysis(msg.id)}
                        disabled={analyzingMessageId === msg.id}
                        className="mt-1 text-[10px] text-sky-700 hover:text-sky-900 font-semibold flex items-center gap-1 ml-1"
                      >
                        {analyzingMessageId === msg.id ? (
                          <RefreshCw className="w-3 h-3 animate-spin text-sky-600" />
                        ) : (
                          <Sparkles className="w-3 h-3 text-sky-600" />
                        )}
                        <span>Analyze with AI</span>
                      </button>
                    )}
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Pre-recorded Voice Notes & Media Presets Drawer */}
          {showMediaPresets && (
            <div className="p-3 bg-white border-t border-gray-200 shadow-md space-y-2 animate-in slide-in-from-bottom-2">
              <div className="flex items-center justify-between pb-1 border-b border-gray-100">
                <span className="text-xs font-bold text-gray-800 flex items-center gap-1.5">
                  <Mic className="w-3.5 h-3.5 text-emerald-600" />
                  Pre-recorded Voice Notes & Document Presets (1-Click Send)
                </span>
                <button onClick={() => setShowMediaPresets(false)} className="text-gray-400 hover:text-gray-600 text-xs">
                  Close
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {/* Voice Preset 1 */}
                <div className="p-2.5 bg-emerald-50/60 border border-emerald-200/80 rounded-xl space-y-1">
                  <div className="flex items-center justify-between font-bold text-emerald-950">
                    <span className="flex items-center gap-1">
                      <Mic className="w-3.5 h-3.5 text-emerald-700" />
                      Malayalam Intro Voice Note
                    </span>
                    <button
                      type="button"
                      onClick={() => handleSendVoicePreset("https://actions.google.com/sounds/v1/speech/greeting.ogg", "Software Overview Voice Note")}
                      className="px-2 py-0.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[11px] font-bold"
                    >
                      Send Voice
                    </button>
                  </div>
                  <p className="text-[11px] text-emerald-800">Assalamu Alaikum intro explaining software benefits for Usthad/committee.</p>
                </div>

                {/* Document Preset 1 */}
                <div className="p-2.5 bg-sky-50/60 border border-sky-200/80 rounded-xl space-y-1">
                  <div className="flex items-center justify-between font-bold text-sky-950">
                    <span className="flex items-center gap-1">
                      <Paperclip className="w-3.5 h-3.5 text-sky-700" />
                      Madrasa Software Brochure
                    </span>
                    <button
                      type="button"
                      onClick={() => handleSendDocumentPreset("https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf", "Madrasa_Software_Brochure.pdf")}
                      className="px-2 py-0.5 bg-sky-600 hover:bg-sky-700 text-white rounded text-[11px] font-bold"
                    >
                      Send PDF
                    </button>
                  </div>
                  <p className="text-[11px] text-sky-800">Features, attendance system, fee collection and examination features brochure.</p>
                </div>
              </div>
            </div>
          )}

          {/* Preset Templates Selector Dropdown */}
          {showTemplateDropdown && (
            <div className="p-3 bg-white border-t border-gray-200 shadow-lg max-h-48 overflow-y-auto space-y-1.5 animate-in slide-in-from-bottom-2">
              <div className="flex items-center justify-between pb-1 border-b border-gray-100">
                <span className="text-xs font-bold text-gray-700">Choose a Reusable Template:</span>
                <button onClick={() => setShowTemplateDropdown(false)} className="text-gray-400 hover:text-gray-600 text-xs">
                  Close
                </button>
              </div>
              {templates.map((tpl) => (
                <button
                  key={tpl.id}
                  onClick={() => handleSelectTemplate(tpl)}
                  className="w-full text-left p-2 hover:bg-emerald-50 rounded-xl transition-colors text-xs space-y-0.5 border border-transparent hover:border-emerald-200"
                >
                  <div className="font-bold text-gray-800">{tpl.title}</div>
                  <div className="text-[11px] text-gray-500 line-clamp-1">{tpl.body}</div>
                </button>
              ))}
            </div>
          )}

          {/* Composer */}
          <div className="p-3 bg-white border-t border-gray-200 space-y-2">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept="image/*,video/*,application/pdf,.doc,.docx,.xls,.xlsx,audio/*"
              className="hidden"
            />

            {/* Attachment Preview Bar */}
            {attachedFile && (
              <div className="p-2 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between text-xs animate-in fade-in">
                <div className="flex items-center gap-2 overflow-hidden">
                  <Paperclip className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span className="font-bold text-emerald-900 truncate">{attachedFile.name}</span>
                  <span className="text-[10px] text-emerald-600 shrink-0">
                    ({(attachedFile.size / 1024).toFixed(0)} KB)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setAttachedFile(null)}
                  className="p-1 rounded-lg hover:bg-emerald-100 text-emerald-700 transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Voice Recording Active Bar */}
            {isRecording ? (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center justify-between text-xs animate-pulse">
                <div className="flex items-center gap-2 text-rose-700 font-bold">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-600 animate-ping" />
                  <span>Recording Voice Note...</span>
                  <span className="font-mono bg-rose-100 px-2 py-0.5 rounded text-rose-900">
                    00:{recordingSeconds < 10 ? `0${recordingSeconds}` : recordingSeconds}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={cancelRecording}
                    className="px-2.5 py-1 text-xs font-semibold text-gray-600 hover:bg-rose-100 rounded-lg transition-colors flex items-center gap-1"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Cancel</span>
                  </button>
                  <button
                    type="button"
                    onClick={stopAndSendRecording}
                    className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg transition-all shadow-2xs flex items-center gap-1"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Send Voice Note</span>
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setShowTemplateDropdown(!showTemplateDropdown)}
                      className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1 rounded-lg flex items-center gap-1.5 transition-colors border border-emerald-200"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Insert Template</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowMediaPresets(!showMediaPresets)}
                      className="text-xs font-semibold text-sky-700 hover:text-sky-800 bg-sky-50 hover:bg-sky-100 px-2.5 py-1 rounded-lg flex items-center gap-1.5 transition-colors border border-sky-200"
                    >
                      <Mic className="w-3.5 h-3.5" />
                      <span>Voice & PDF Presets</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="text-xs font-semibold text-gray-700 hover:text-gray-900 bg-gray-100 hover:bg-gray-200 px-2.5 py-1 rounded-lg flex items-center gap-1.5 transition-colors border border-gray-200"
                      title="Attach file (image, pdf, document, video)"
                    >
                      <Paperclip className="w-3.5 h-3.5" />
                      <span>Attach</span>
                    </button>
                  </div>

                  <span className="text-[11px] text-gray-400">
                    Privacy filter active
                  </span>
                </div>

                <div className="flex gap-2 items-end">
                  <textarea
                    rows={2}
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                    placeholder={attachedFile ? "Add optional caption for attachment..." : "Type your message or insert a template..."}
                    className="flex-1 text-xs p-2.5 rounded-xl border border-gray-300 focus:ring-2 focus:ring-emerald-500 focus:outline-none resize-none leading-relaxed"
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        if (attachedFile) handleSendAttachedFile();
                        else handleSendMessage();
                      }
                    }}
                  />

                  {/* Microphone Button */}
                  <button
                    type="button"
                    disabled={sending}
                    onClick={startRecording}
                    className="p-2.5 bg-gray-100 hover:bg-emerald-50 text-gray-700 hover:text-emerald-700 rounded-xl border border-gray-300 hover:border-emerald-300 transition-colors shrink-0"
                    title="Record Voice Note"
                  >
                    <Mic className="w-4 h-4" />
                  </button>

                  {/* Send Button */}
                  <button
                    type="button"
                    disabled={sending || (!inputMessage.trim() && !attachedFile)}
                    onClick={() => {
                      if (attachedFile) handleSendAttachedFile();
                      else handleSendMessage();
                    }}
                    className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex flex-col items-center justify-center gap-1 shrink-0"
                  >
                    {sending ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                    <span>Send</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        {/* CRM Quick Actions & Lead Details Column (WhatsApp-First CRM Panel) */}
        {showCrmPanel && (
          <div className="w-full sm:w-80 bg-gray-50 border-t sm:border-t-0 sm:border-l border-gray-200 flex flex-col h-full overflow-y-auto p-4 space-y-4">
            
            {/* Status Selector */}
            <div className="bg-white p-3.5 rounded-2xl border border-gray-200 shadow-2xs space-y-2">
              <label className="text-xs font-bold text-gray-700 uppercase tracking-wider flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-emerald-600" />
                <span>Lead Stage / Status</span>
              </label>

              <div className="grid grid-cols-2 gap-1.5">
                {LEAD_STATUSES.map((st) => (
                  <button
                    key={st}
                    type="button"
                    disabled={updatingCrm}
                    onClick={() => handleUpdateStatus(st)}
                    className={`px-2 py-1.5 rounded-xl text-[11px] font-bold text-center transition-all ${
                      leadStatus === st
                        ? "bg-emerald-600 text-white shadow-2xs ring-2 ring-emerald-300"
                        : "bg-gray-100 hover:bg-gray-200 text-gray-700"
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {/* Quick Follow-Up Setter */}
            <div className="bg-white p-3.5 rounded-2xl border border-gray-200 shadow-2xs space-y-2">
              <label className="text-xs font-bold text-gray-700 uppercase tracking-wider flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                <span>Quick Follow-Up Date</span>
              </label>

              {leadDetail?.nextFollowUpDate && (
                <div className="text-xs text-emerald-800 font-semibold bg-emerald-50 p-2 rounded-xl border border-emerald-200">
                  Current: {new Date(leadDetail.nextFollowUpDate).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" })}
                </div>
              )}

              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => handleQuickFollowUp(1)}
                  className="p-1.5 bg-gray-100 hover:bg-emerald-100 hover:text-emerald-800 rounded-lg text-[11px] font-bold text-gray-700 transition-colors"
                >
                  Tomorrow
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickFollowUp(3)}
                  className="p-1.5 bg-gray-100 hover:bg-emerald-100 hover:text-emerald-800 rounded-lg text-[11px] font-bold text-gray-700 transition-colors"
                >
                  In 3 Days
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickFollowUp(7)}
                  className="p-1.5 bg-gray-100 hover:bg-emerald-100 hover:text-emerald-800 rounded-lg text-[11px] font-bold text-gray-700 transition-colors"
                >
                  In 1 Week
                </button>
              </div>
            </div>

            {/* Quick Timeline Note Logger */}
            <form onSubmit={handleSaveQuickNote} className="bg-white p-3.5 rounded-2xl border border-gray-200 shadow-2xs space-y-2">
              <label className="text-xs font-bold text-gray-700 uppercase tracking-wider flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-emerald-600" />
                <span>Log Activity Note</span>
              </label>
              <textarea
                rows={2}
                placeholder="Log call outcome or committee remark..."
                value={quickNote}
                onChange={(e) => setQuickNote(e.target.value)}
                className="w-full text-xs p-2 rounded-xl border border-gray-300 focus:ring-1 focus:ring-emerald-500 bg-gray-50 focus:bg-white resize-none"
              />
              <button
                type="submit"
                disabled={updatingCrm || !quickNote.trim()}
                className="w-full py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-colors disabled:opacity-50"
              >
                Log to Lead Timeline
              </button>
            </form>

            {/* Lead Metadata Snapshot */}
            {leadDetail && (
              <div className="bg-white p-3.5 rounded-2xl border border-gray-200 shadow-2xs space-y-2 text-xs">
                <div className="font-bold text-gray-700 uppercase tracking-wider text-[11px]">Madrasa Info</div>
                <div className="space-y-1 text-gray-600">
                  <div className="flex justify-between">
                    <span className="text-gray-400">District:</span>
                    <span className="font-semibold text-gray-800">{leadDetail.district}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Place:</span>
                    <span className="font-semibold text-gray-800">{leadDetail.place}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Students:</span>
                    <span className="font-semibold text-gray-800">{leadDetail.studentCount}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Software:</span>
                    <span className="font-semibold text-gray-800">{leadDetail.existingSoftware || "None / Manual"}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
