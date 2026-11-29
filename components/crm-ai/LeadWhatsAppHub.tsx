import { useState, useEffect, useRef } from "react";
import {
  MessageSquare,
  Send,
  Mic,
  Paperclip,
  Video,
  FileText,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Play,
  Pause,
  RefreshCw,
  User,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  Layers,
  Phone,
  ArrowRight,
  ExternalLink,
  Plus,
  Smartphone,
  Square,
  X,
  Download,
  Check,
  Image as ImageIcon,
} from "lucide-react";
import { WhatsAppConnectModal } from "./WhatsAppConnectModal";
import {
  WhatsAppMessageItem,
  AiInsightItem,
  TeamSessionItem,
  WhatsAppTemplateItem,
  getLeadWhatsAppMessages,
  sendWhatsAppMessage,
  sendWhatsAppBundle,
  analyzeWhatsAppMessageWithAi,
  approveAiSuggestedReply,
  applyAiSuggestedStatus,
  getTeamWhatsAppSessions,
  getWhatsAppTemplates,
  uploadWhatsAppMedia,
  syncLeadWhatsAppHistory,
  getWhatsAppMediaUrl,
} from "@/lib/crm-whatsapp-api";
import { updateLead, LeadDetail } from "@/lib/crm-api";
import { useAuthStore } from "@/store/auth";

interface LeadWhatsAppHubProps {
  lead: LeadDetail;
  onStatusUpdated?: () => void;
  onRefreshLead?: () => void;
}

export function LeadWhatsAppHub({
  lead,
  onStatusUpdated,
  onRefreshLead,
}: LeadWhatsAppHubProps) {
  const token = useAuthStore((s) => s.accessToken);
  const currentUser = useAuthStore((s) => s.user);

  const [messages, setMessages] = useState<WhatsAppMessageItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [inputText, setInputText] = useState("");
  const [isExpanded, setIsExpanded] = useState(true);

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

  // Team Sessions & Sender
  const [teamSessions, setTeamSessions] = useState<TeamSessionItem[]>([]);
  const [selectedSenderId, setSelectedSenderId] = useState<string>("");
  const [showConnectModal, setShowConnectModal] = useState(false);

  // Presets & Templates
  const [templates, setTemplates] = useState<WhatsAppTemplateItem[]>([]);
  const [showTemplates, setShowTemplates] = useState(false);

  // Audio Playback Preview
  const [playingAudio, setPlayingAudio] = useState<string | null>(null);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);

  // Duplicate Confirmation Dialog State
  const [duplicateWarning, setDuplicateWarning] = useState<{
    isOpen: boolean;
    title: string;
    action: () => void;
  } | null>(null);

  // Success / Status Banner
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [activeInsight, setActiveInsight] = useState<AiInsightItem | null>(null);
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);

  // Target phone calculation
  const primaryContact = lead.contacts?.find((c) => c.isPrimary) || lead.contacts?.[0];
  const targetPhone = primaryContact?.whatsapp || primaryContact?.phone || primaryContact?.secondaryPhone || "";

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!token || !lead.id) return;
    loadMessages();
    loadTeamSessions();
    loadTemplates();

    const interval = setInterval(() => {
      loadMessages(true);
      loadTeamSessions();
    }, 6000);

    return () => clearInterval(interval);
  }, [token, lead.id]);

  const loadMessages = async (silent = false) => {
    if (!token || !lead.id) return;
    if (!silent) setLoading(true);
    try {
      const res = await getLeadWhatsAppMessages(token, { leadId: lead.id, limit: 100 });
      setMessages(res.messages || []);

      // Check for latest active AI insight on inbound message
      const latestInboundWithInsight = (res.messages || [])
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

      // Primary rule: assignees chat is default sender
      const assignedUserId = lead.contributors?.[0]?.userId;
      const assignedSession = sessions.find((s) => s.userId === assignedUserId && s.status === "CONNECTED");

      if (assignedSession) {
        setSelectedSenderId(assignedSession.userId);
      } else {
        const mySession = sessions.find((s) => s.userId === currentUser?.id && s.status === "CONNECTED");
        if (mySession) {
          setSelectedSenderId(mySession.userId);
        } else {
          const anyConnected = sessions.find((s) => s.status === "CONNECTED");
          if (anyConnected) setSelectedSenderId(anyConnected.userId);
        }
      }
    } catch (err) {
      // Handle error
    }
  };

  const loadTemplates = async () => {
    if (!token) return;
    try {
      const tpls = await getWhatsAppTemplates(token);
      setTemplates(tpls);
    } catch (err) {
      // Handle error
    }
  };

  // ── Duplicate Message Check ────────────────────────────────────

  const isDuplicateMessage = (contentOrMedia: string): boolean => {
    const oneDayAgo = Date.now() - 24 * 60 * 60 * 1000;
    return messages.some((m) => {
      const msgTime = new Date(m.timestamp).getTime();
      if (msgTime < oneDayAgo) return false;
      return (
        m.content.trim().toLowerCase() === contentOrMedia.trim().toLowerCase() ||
        (m.mediaUrl && m.mediaUrl === contentOrMedia)
      );
    });
  };

  const executeWithDuplicateCheck = (title: string, checkContent: string, action: () => void) => {
    if (isDuplicateMessage(checkContent)) {
      setDuplicateWarning({
        isOpen: true,
        title,
        action,
      });
    } else {
      action();
    }
  };

  // ── Dispatch Actions ───────────────────────────────────────────

  const handleSyncChatHistory = async () => {
    if (!token || !lead.id || syncingHistory) return;
    setSyncingHistory(true);
    try {
      const res = await syncLeadWhatsAppHistory(token, lead.id);
      setFeedbackMsg(res.message);
      setTimeout(() => setFeedbackMsg(null), 5000);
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
          leadId: lead.id,
          text: "",
          mediaUrl: uploaded.url,
          mediaType: "audio",
          caption: "Voice Note",
          preferredUserId: selectedSenderId || undefined,
        });

        loadMessages(true);
        setFeedbackMsg("Live voice note sent to lead!");
        setTimeout(() => setFeedbackMsg(null), 3000);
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
        leadId: lead.id,
        text: inputText.trim() || uploaded.originalName,
        mediaUrl: uploaded.url,
        mediaType: uploaded.mediaType,
        caption: inputText.trim() || uploaded.originalName,
        preferredUserId: selectedSenderId || undefined,
      });

      setAttachedFile(null);
      setInputText("");
      loadMessages(true);
      setFeedbackMsg(`Attachment "${uploaded.originalName}" sent successfully!`);
      setTimeout(() => setFeedbackMsg(null), 3500);
    } catch (err: any) {
      alert(err.message || "Failed to send attachment");
    } finally {
      setSending(false);
      setUploadingMedia(false);
    }
  };

  const handleSendText = async () => {
    if (!token || !inputText.trim() || sending) return;
    const textToSend = inputText.trim();

    executeWithDuplicateCheck("text message", textToSend, async () => {
      setSending(true);
      try {
        await sendWhatsAppMessage(token, {
          leadId: lead.id,
          text: textToSend,
          preferredUserId: selectedSenderId || undefined,
        });
        setInputText("");
        loadMessages(true);
        setFeedbackMsg("WhatsApp message sent!");
        setTimeout(() => setFeedbackMsg(null), 3000);
      } catch (err: any) {
        alert(err.message || "Failed to send message. Please ensure a WhatsApp session is connected.");
      } finally {
        setSending(false);
      }
    });
  };

  const handleSendVoiceNote = async (audioUrl: string, title: string) => {
    if (!token) return;
    executeWithDuplicateCheck(`Voice Note: "${title}"`, audioUrl, async () => {
      setSending(true);
      try {
        await sendWhatsAppMessage(token, {
          leadId: lead.id,
          text: title,
          mediaUrl: audioUrl,
          mediaType: "audio",
          caption: title,
          preferredUserId: selectedSenderId || undefined,
        });
        loadMessages(true);
        setFeedbackMsg(`Voice Note "${title}" sent!`);
        setTimeout(() => setFeedbackMsg(null), 3000);
      } catch (err: any) {
        alert(err.message || "Failed to send voice note");
      } finally {
        setSending(false);
      }
    });
  };

  const handleSendStatusBundle = async (bundle: {
    title: string;
    items: Array<{
      type: "text" | "audio" | "document" | "video";
      content: string;
      mediaUrl?: string;
      caption?: string;
      variants?: string[];
    }>;
  }) => {
    if (!token) return;
    executeWithDuplicateCheck(`Bundle: "${bundle.title}"`, bundle.title, async () => {
      setSending(true);
      try {
        await sendWhatsAppBundle(token, {
          leadId: lead.id,
          bundleTitle: bundle.title,
          items: bundle.items,
        });
        loadMessages(true);
        setFeedbackMsg(`Bundle "${bundle.title}" initiated with background anti-spam staggering!`);
        setTimeout(() => setFeedbackMsg(null), 4000);
      } catch (err: any) {
        alert(err.message || "Failed to send bundle");
      } finally {
        setSending(false);
      }
    });
  };

  const handleApplyAiStatus = async (insightId: string) => {
    if (!token) return;
    try {
      const res = await applyAiSuggestedStatus(token, insightId);
      setFeedbackMsg(`Lead status transitioned to ${res.newStatus}!`);
      setTimeout(() => setFeedbackMsg(null), 3500);
      onStatusUpdated?.();
      onRefreshLead?.();
      loadMessages(true);
    } catch (err: any) {
      alert(err.message || "Failed to apply status");
    }
  };

  const handleApproveAiReply = async (insightId: string, replyText: string) => {
    if (!token) return;
    try {
      await approveAiSuggestedReply(token, insightId, replyText);
      setFeedbackMsg("AI suggested reply approved and sent!");
      setTimeout(() => setFeedbackMsg(null), 3500);
      loadMessages(true);
      setActiveInsight(null);
    } catch (err: any) {
      alert(err.message || "Failed to approve reply");
    }
  };

  const toggleAudio = (url: string) => {
    if (playingAudio === url) {
      audioPlayerRef.current?.pause();
      setPlayingAudio(null);
    } else {
      if (audioPlayerRef.current) {
        audioPlayerRef.current.src = url;
        audioPlayerRef.current.play();
        setPlayingAudio(url);
      }
    }
  };

  // ── Status-Related Follow-Up Bundles Definition ───────────────

  const getStatusBundles = () => {
    const contactName = primaryContact?.name || "Respected Usthad";

    return [
      {
        title: "Introduction & Madrasa Software Overview",
        subtitle: "Voice Note + Feature Video + Brochure PDF",
        tag: "FOR NEW & CONTACTED",
        items: [
          {
            type: "text" as const,
            content: `Assalamu Alaikum ${contactName}, thank you for reaching out regarding ${lead.name}. We are pleased to share our Madrasa Management Software overview below.`,
            variants: [
              `Assalamu Alaikum ${contactName}, pleased to connect regarding ${lead.name}. Sharing our complete software features below.`,
              `Assalamu Alaikum Respected Usthad, here are the details and introduction for ${lead.name}'s digital madrasa management system.`,
              `Assalamu Alaikum ${contactName}, hope you are doing well. Please find the madrasa platform details below.`,
            ],
          },
          {
            type: "audio" as const,
            content: "Malayalam Usthad Software Introduction",
            mediaUrl: "https://actions.google.com/sounds/v1/speech/greeting.ogg",
            caption: "Usthad Overview Voice Note",
          },
          {
            type: "document" as const,
            content: "Features, Exams & Fee Management System",
            mediaUrl: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf",
            caption: "Madrasa_Software_Brochure.pdf",
          },
        ],
      },
      {
        title: "Demo Confirmation & Meeting Guide",
        subtitle: "Usthad Audio Reminder + Walkthrough",
        tag: "FOR DEMO SCHEDULED",
        items: [
          {
            type: "text" as const,
            content: `Assalamu Alaikum ${contactName}. Looking forward to our scheduled software demonstration for ${lead.name}. Our academic coordinator will guide you step by step.`,
            variants: [
              `Assalamu Alaikum ${contactName}. Just confirming our upcoming software demo for ${lead.name}. Excited to demonstrate the platform.`,
              `Assalamu Alaikum Respected Usthad. Sending a gentle confirmation for our scheduled software presentation for ${lead.name}.`,
            ],
          },
          {
            type: "audio" as const,
            content: "Demo Session Preparation Audio",
            mediaUrl: "https://actions.google.com/sounds/v1/speech/greeting.ogg",
            caption: "Demo Reminder Voice Note",
          },
        ],
      },
      {
        title: "Fee Proposal & Package Guide",
        subtitle: "Fee Overview Audio + Official Proposal PDF",
        tag: "FOR PRICING INQUIRIES",
        items: [
          {
            type: "text" as const,
            content: `Assalamu Alaikum ${contactName}. Here is the complete software subscription plan tailored for ${lead.name} (${lead.studentCount || 0} students).`,
            variants: [
              `Assalamu Alaikum ${contactName}. Please find the pricing proposal and fee structure for ${lead.name} below.`,
              `Assalamu Alaikum Respected Usthad. As discussed, sharing the formal fee quote and software plan for ${lead.name}.`,
            ],
          },
          {
            type: "audio" as const,
            content: "Software Pricing Structure Explanation",
            mediaUrl: "https://actions.google.com/sounds/v1/speech/greeting.ogg",
            caption: "Fee Proposal Voice Note",
          },
          {
            type: "document" as const,
            content: "Official Software Proposal & Package Document",
            mediaUrl: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf",
            caption: "Madrasa_Software_Proposal.pdf",
          },
        ],
      },
    ];
  };

  const statusBundles = getStatusBundles();
  const assignedAgentName = lead.contributors?.[0]?.user?.name || "Assigned Representative";

  return (
    <div className="bg-white rounded-2xl border border-emerald-200/90 shadow-2xs overflow-hidden transition-all my-4">
      <audio ref={audioPlayerRef} onEnded={() => setPlayingAudio(null)} className="hidden" />

      {/* Duplicate Warning Confirmation Dialog */}
      {duplicateWarning?.isOpen && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-2xl border border-gray-100 space-y-3">
            <div className="flex items-center gap-2.5 text-amber-600 font-bold text-sm">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <span>Duplicate Message Warning</span>
            </div>
            <p className="text-xs text-gray-600 leading-relaxed">
              <strong>{duplicateWarning.title}</strong> was already sent to this lead within the last 24 hours.
              Sending repeated identical messages may be viewed as spam by the customer.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDuplicateWarning(null)}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold text-gray-600 hover:bg-gray-100 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const act = duplicateWarning.action;
                  setDuplicateWarning(null);
                  act();
                }}
                className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition-colors shadow-2xs"
              >
                Yes, Send Anyway
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Header Bar */}
      <div className="p-3.5 sm:p-4 bg-gradient-to-r from-emerald-800 to-teal-900 text-white flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-white/10 rounded-xl">
            <MessageSquare className="w-4 h-4 text-emerald-300" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-sm leading-tight text-white">
                WhatsApp Communication Hub & AI
              </h3>
              <span className="text-[10px] bg-emerald-500/30 text-emerald-200 border border-emerald-400/30 px-2 py-0.5 rounded-full font-bold">
                {messages.length} Messages
              </span>
            </div>
            <p className="text-[11px] text-emerald-100 flex items-center gap-1.5 mt-0.5">
              <span>Primary Sender: <strong>{assignedAgentName}</strong></span>
              {targetPhone && <span>• Target: <strong>+{targetPhone}</strong></span>}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Quick Connect / Accounts Indicator */}
          <button
            type="button"
            onClick={() => setShowConnectModal(true)}
            className="flex items-center gap-1.5 text-[11px] bg-white/15 hover:bg-white/25 px-2.5 py-1 rounded-xl text-white font-semibold transition-all border border-white/20 active:scale-95"
            title="Manage WhatsApp Senders & Live Connection"
          >
            <Smartphone className="w-3.5 h-3.5 text-emerald-200" />
            <span>
              {teamSessions.filter((s) => s.status === "CONNECTED").length > 0
                ? `${teamSessions.filter((s) => s.status === "CONNECTED").length} Account(s)`
                : "Connect WA"}
            </span>
            <span
              className={`w-2 h-2 rounded-full ${
                teamSessions.some((s) => s.status === "CONNECTED")
                  ? "bg-emerald-400 ring-2 ring-emerald-300/40"
                  : "bg-rose-400"
              }`}
            />
          </button>

          <div className="hidden sm:flex items-center gap-1 text-[11px] bg-white/10 px-2.5 py-1 rounded-lg text-emerald-100">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
            <span>Anti-Spam Active</span>
          </div>

          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-1 rounded-lg hover:bg-white/10 text-white transition-colors"
          >
            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="p-4 space-y-4">
          
          {/* Feedback Toast */}
          {feedbackMsg && (
            <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{feedbackMsg}</span>
            </div>
          )}

          {/* 1. AI Recommendation Banner (Status Change & Next Action) */}
          {activeInsight && activeInsight.reviewStatus === "PENDING_REVIEW" && (
            <div className="p-3 bg-sky-50 border border-sky-200 rounded-2xl text-xs space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 font-bold text-sky-950">
                  <Sparkles className="w-4 h-4 text-sky-600" />
                  <span>AI Conversation Insight:</span>
                  {activeInsight.intent && (
                    <span className="px-2 py-0.5 bg-sky-200 text-sky-900 rounded-md text-[10px] uppercase font-black">
                      {activeInsight.intent}
                    </span>
                  )}
                </div>
                <button
                  onClick={() => setActiveInsight(null)}
                  className="text-gray-400 hover:text-gray-600 text-xs"
                >
                  Dismiss
                </button>
              </div>

              {activeInsight.summary && (
                <p className="text-gray-700 italic bg-white p-2 rounded-xl border border-sky-100">
                  "{activeInsight.summary}"
                </p>
              )}

              {/* Status Update 1-Click Action */}
              {activeInsight.suggestedLeadStatus && activeInsight.suggestedLeadStatus !== lead.status && (
                <div className="flex items-center justify-between bg-white p-2.5 rounded-xl border border-sky-200 flex-wrap gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-gray-600">Suggested Stage Move:</span>
                    <span className="font-bold text-gray-500">{lead.status}</span>
                    <ArrowRight className="w-3 h-3 text-sky-600" />
                    <span className="font-bold px-2 py-0.5 bg-amber-100 text-amber-900 rounded text-[11px]">
                      {activeInsight.suggestedLeadStatus}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleApplyAiStatus(activeInsight.id)}
                    className="px-3 py-1 bg-sky-600 hover:bg-sky-700 text-white rounded-lg text-xs font-bold transition-all shadow-2xs flex items-center gap-1"
                  >
                    <span>Apply Status Update</span>
                  </button>
                </div>
              )}

              {/* Suggested Reply 1-Click Action */}
              {activeInsight.suggestedReply && (
                <div className="bg-white p-2.5 rounded-xl border border-sky-200 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-gray-700">AI Suggested Reply:</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setInputText(activeInsight.suggestedReply || "")}
                        className="text-[11px] font-semibold text-sky-700 hover:text-sky-900 bg-sky-50 px-2 py-0.5 rounded"
                      >
                        Copy to Input
                      </button>
                      <button
                        type="button"
                        onClick={() => handleApproveAiReply(activeInsight.id, activeInsight.suggestedReply || "")}
                        className="text-[11px] font-bold text-white bg-emerald-600 hover:bg-emerald-700 px-2.5 py-0.5 rounded"
                      >
                        Approve & Send
                      </button>
                    </div>
                  </div>
                  <p className="text-gray-800 text-xs whitespace-pre-wrap">{activeInsight.suggestedReply}</p>
                </div>
              )}
            </div>
          )}

          {/* 2. One-Click Status Follow-Up Bundles (Voices / Videos / Documents) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-gray-700 uppercase tracking-wider flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-emerald-600" />
                <span>Instant 1-Click Follow-Up Bundles (Deferred Anti-Spam)</span>
              </span>
              <span className="text-[10px] text-gray-400 font-medium">Automatic 6-10s background spacing</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {statusBundles.map((b) => (
                <div
                  key={b.title}
                  className="p-3 bg-gray-50 hover:bg-emerald-50/50 border border-gray-200 hover:border-emerald-300 rounded-2xl transition-all shadow-2xs space-y-2 flex flex-col justify-between"
                >
                  <div className="space-y-1">
                    <span className="text-[9px] font-black uppercase tracking-wider text-emerald-800 bg-emerald-100/80 px-2 py-0.5 rounded-full inline-block">
                      {b.tag}
                    </span>
                    <h4 className="font-bold text-xs text-gray-900 leading-snug">{b.title}</h4>
                    <p className="text-[11px] text-gray-500">{b.subtitle}</p>
                  </div>

                  <button
                    type="button"
                    disabled={sending || !targetPhone}
                    onClick={() => handleSendStatusBundle(b)}
                    className="w-full mt-2 py-1.5 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 disabled:opacity-40 text-white rounded-xl text-xs font-bold transition-all shadow-2xs flex items-center justify-center gap-1"
                  >
                    <Send className="w-3 h-3" />
                    <span>Send Bundle</span>
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* 3. Pre-Recorded Voice Notes Quick-Share */}
          <div className="p-3 bg-gray-50/80 border border-gray-200 rounded-2xl space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-gray-700 flex items-center gap-1.5">
                <Mic className="w-3.5 h-3.5 text-emerald-600" />
                <span>Pre-Recorded Voice Notes (Malayalam Overview)</span>
              </span>
              <span className="text-[10px] text-gray-400">Renders as genuine WhatsApp voice note (PTT)</span>
            </div>

            <div className="flex items-center justify-between p-2 bg-white rounded-xl border border-gray-200 flex-wrap gap-2 text-xs">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleAudio("https://actions.google.com/sounds/v1/speech/greeting.ogg")}
                  className="p-2 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-700 transition-colors"
                >
                  {playingAudio === "https://actions.google.com/sounds/v1/speech/greeting.ogg" ? (
                    <Pause className="w-3.5 h-3.5" />
                  ) : (
                    <Play className="w-3.5 h-3.5" />
                  )}
                </button>
                <div>
                  <span className="font-bold text-gray-800 block">Malayalam Sadr Usthad & Committee Intro</span>
                  <span className="text-[10px] text-gray-500">Audio overview of attendance, fee counter & exam features</span>
                </div>
              </div>

              <button
                type="button"
                disabled={sending || !targetPhone}
                onClick={() =>
                  handleSendVoiceNote(
                    "https://actions.google.com/sounds/v1/speech/greeting.ogg",
                    "Malayalam Madrasa Software Overview"
                  )
                }
                className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-colors shadow-2xs flex items-center gap-1"
              >
                <Send className="w-3 h-3" />
                <span>Send Voice Note</span>
              </button>
            </div>
          </div>

          {/* 4. Live WhatsApp Message Thread for this Lead */}
          <div className="border border-gray-200 rounded-2xl overflow-hidden shadow-2xs">
            <div className="p-3 bg-gray-50 border-b border-gray-200 flex items-center justify-between text-xs flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <span className="font-bold text-gray-700">Live WhatsApp Conversation</span>
                <span className="text-gray-400 font-medium">
                  {targetPhone ? `Connected to +${targetPhone}` : "No contact phone configured"}
                </span>
              </div>

              {/* Sync Past History Button */}
              {targetPhone && (
                <button
                  type="button"
                  disabled={syncingHistory}
                  onClick={handleSyncChatHistory}
                  className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-800 bg-emerald-100/70 hover:bg-emerald-200 px-2.5 py-1 rounded-lg border border-emerald-300 transition-all active:scale-95 disabled:opacity-50"
                  title="Request WhatsApp phone to stream earlier chat history for this contact"
                >
                  <RefreshCw className={`w-3 h-3 ${syncingHistory ? "animate-spin text-emerald-700" : ""}`} />
                  <span>{syncingHistory ? "Syncing..." : "Sync Past Chat from WhatsApp"}</span>
                </button>
              )}
            </div>

            <div className="p-3.5 max-h-80 overflow-y-auto space-y-3 bg-slate-50/50">
              {loading ? (
                <div className="py-12 text-center text-gray-400 space-y-2">
                  <RefreshCw className="w-5 h-5 animate-spin mx-auto text-emerald-600" />
                  <p className="text-xs">Loading message history...</p>
                </div>
              ) : messages.length === 0 ? (
                <div className="py-10 text-center space-y-2">
                  <div className="w-10 h-10 bg-gray-100 rounded-2xl mx-auto flex items-center justify-center text-gray-400">
                    <MessageSquare className="w-5 h-5" />
                  </div>
                  <h4 className="font-bold text-xs text-gray-700">No prior WhatsApp messages for this lead</h4>
                  <p className="text-[11px] text-gray-500 max-w-xs mx-auto">
                    {targetPhone
                      ? "Send your first message, template, or voice bundle below to initiate conversation."
                      : "Please add a contact phone number to this lead to enable WhatsApp messaging."}
                  </p>
                  {targetPhone && (
                    <button
                      type="button"
                      disabled={syncingHistory}
                      onClick={handleSyncChatHistory}
                      className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-white border border-emerald-300 px-3 py-1.5 rounded-xl shadow-2xs hover:bg-emerald-50 transition-all"
                    >
                      <RefreshCw className={`w-3 h-3 ${syncingHistory ? "animate-spin" : ""}`} />
                      <span>Check for Existing WhatsApp Chat History</span>
                    </button>
                  )}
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
                        <div className="text-[10px] text-gray-500 font-medium mb-0.5 flex items-center gap-1 mr-1">
                          <User className="w-3 h-3 text-emerald-600" />
                          <span>Sent by {msg.user?.name || "Staff"}</span>
                        </div>
                      )}

                      <div
                        className={`max-w-[85%] rounded-2xl p-2.5 shadow-2xs space-y-1.5 ${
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

                        {/* Media Rendering */}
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
                          type="button"
                          onClick={async () => {
                            if (!token) return;
                            setAnalyzingId(msg.id);
                            try {
                              const ins = await analyzeWhatsAppMessageWithAi(token, msg.id);
                              setActiveInsight(ins);
                              loadMessages(true);
                            } catch (e: any) {
                              alert("AI Analysis failed");
                            } finally {
                              setAnalyzingId(null);
                            }
                          }}
                          className="mt-1 text-[10px] text-sky-700 hover:text-sky-900 font-semibold flex items-center gap-1 ml-1"
                        >
                          {analyzingId === msg.id ? (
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

            {/* Template Dropdown */}
            {showTemplates && (
              <div className="p-2.5 bg-white border-t border-gray-200 max-h-40 overflow-y-auto space-y-1">
                <div className="flex items-center justify-between text-xs font-bold text-gray-700 pb-1">
                  <span>Select Reusable Template:</span>
                  <button onClick={() => setShowTemplates(false)} className="text-gray-400">Close</button>
                </div>
                {templates.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      let body = t.body;
                      body = body.split("{{leadName}}").join(lead.name);
                      body = body.split("{{district}}").join(lead.district || "");
                      body = body.split("{{contactName}}").join(primaryContact?.name || "Respected Usthad");
                      body = body.split("{{agentName}}").join(currentUser?.name || "Representative");
                      setInputText(body);
                      setShowTemplates(false);
                    }}
                    className="w-full text-left p-2 hover:bg-emerald-50 rounded-lg text-xs space-y-0.5 transition-colors"
                  >
                    <div className="font-bold text-gray-800">{t.title}</div>
                    <div className="text-[11px] text-gray-500 truncate">{t.body}</div>
                  </button>
                ))}
              </div>
            )}

            {/* In-Line Composer */}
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

              {/* Voice Recording Mode */}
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
                  <div className="flex items-center justify-between text-xs flex-wrap gap-2">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setShowTemplates(!showTemplates)}
                        className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded-lg text-[11px] font-bold flex items-center gap-1 border border-emerald-200"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Presets / Templates</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="px-2.5 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-[11px] font-semibold flex items-center gap-1 border border-gray-200"
                        title="Attach images, PDF, voice notes or documents"
                      >
                        <Paperclip className="w-3.5 h-3.5" />
                        <span>Attach File</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-1 text-[11px] text-gray-500">
                      <span>Sender:</span>
                      <select
                        value={selectedSenderId}
                        onChange={(e) => setSelectedSenderId(e.target.value)}
                        className="text-[11px] bg-gray-50 border border-gray-200 rounded px-1.5 py-0.5 font-medium"
                      >
                        {teamSessions.map((s) => (
                          <option key={s.userId} value={s.userId}>
                            {s.userName} ({s.phoneNumber ? `+${s.phoneNumber}` : "WA"})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="flex gap-2 items-end">
                    <textarea
                      rows={2}
                      value={inputText}
                      onChange={(e) => setInputText(e.target.value)}
                      placeholder={
                        targetPhone
                          ? attachedFile
                            ? "Add optional caption for attachment..."
                            : "Type WhatsApp message (timeline log updates automatically)..."
                          : "Add phone number to this lead first"
                      }
                      disabled={!targetPhone}
                      className="flex-1 text-xs p-2.5 rounded-xl border border-gray-300 focus:ring-1 focus:ring-emerald-500 focus:outline-none resize-none leading-relaxed"
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          if (attachedFile) {
                            handleSendAttachedFile();
                          } else {
                            handleSendText();
                          }
                        }
                      }}
                    />

                    {/* Microphone Push-to-Talk Record Button */}
                    <button
                      type="button"
                      disabled={!targetPhone || sending}
                      onClick={startRecording}
                      className="p-2.5 bg-gray-100 hover:bg-emerald-50 text-gray-700 hover:text-emerald-700 rounded-xl border border-gray-300 hover:border-emerald-300 transition-colors shrink-0"
                      title="Record Voice Note"
                    >
                      <Mic className="w-4 h-4" />
                    </button>

                    {/* Send Button */}
                    <button
                      type="button"
                      disabled={sending || (!inputText.trim() && !attachedFile) || !targetPhone}
                      onClick={() => {
                        if (attachedFile) handleSendAttachedFile();
                        else handleSendText();
                      }}
                      className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all shadow-2xs flex flex-col items-center justify-center gap-1 shrink-0"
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
        </div>
      )}

      {/* WhatsApp Connect Modal */}
      <WhatsAppConnectModal
        isOpen={showConnectModal}
        onClose={() => setShowConnectModal(false)}
        onStatusChange={() => {
          loadTeamSessions();
          loadMessages(true);
        }}
      />
    </div>
  );
}
