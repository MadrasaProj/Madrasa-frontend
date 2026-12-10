import { useState, useEffect, useRef } from "react";
import {
  MessageSquare,
  Reply,
  Send,
  Mic,
  Paperclip,
  Video,
  FileText,
  Sparkles,
  CheckCircle2,
  CheckCheck,
  AlertTriangle,
  Clock,
  RefreshCw,
  User,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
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
  markLeadWhatsAppMessagesRead,
  markLeadWhatsAppMessagesPlayed,
  sendWhatsAppMessage,
  sendWhatsAppBundle,
  analyzeWhatsAppMessageWithAi,
  approveAiSuggestedReply,
  applyAiSuggestedStatus,
  getTeamWhatsAppSessions,
  getWhatsAppTemplates,
  retryWhatsAppMessage,
  actOnWhatsAppMessage,
  uploadWhatsAppMedia,
  syncLeadWhatsAppHistory,
  getWhatsAppMediaUrl,
  getWhatsAppMediaDownloadUrl,
} from "@/lib/crm-whatsapp-api";
import { updateLead, LeadDetail } from "@/lib/crm-api";
import { useAuthStore } from "@/store/auth";
import { getCrmAiSocket } from "@/lib/crm-ai-socket";
import { formatContactPresenceLabel, useRemoteWhatsAppPresence, useWhatsAppPresence } from "./useWhatsAppPresence";
import { friendlyErrorMessage } from "@/lib/fetch";
import { WhatsAppAiInsightCard } from "./WhatsAppAiInsightCard";
import { WhatsAppVoiceNote } from "./WhatsAppVoiceNote";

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
  const [messagesLoadError, setMessagesLoadError] = useState(false);
  const [loadingOlderMessages, setLoadingOlderMessages] = useState(false);
  const [hasOlderMessages, setHasOlderMessages] = useState(false);
  const [olderCursorId, setOlderCursorId] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [retryingMessageId, setRetryingMessageId] = useState<string | null>(null);
  const [openMenuMessageId, setOpenMenuMessageId] = useState<string | null>(null);

  useEffect(() => {
    if (!openMenuMessageId) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (!(event.target instanceof Element) || !event.target.closest("[data-wa-message-menu]")) {
        setOpenMenuMessageId(null);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenMenuMessageId(null);
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [openMenuMessageId]);
  const [inputText, setInputText] = useState("");
  const [replyTo, setReplyTo] = useState<WhatsAppMessageItem | null>(null);
  const [isExpanded, setIsExpanded] = useState(true);

  // Live Voice Recording State
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<NodeJS.Timeout | null>(null);
  const recordingStartedAtRef = useRef<number | null>(null);

  // File Attachment State
  const [attachedFile, setAttachedFile] = useState<File | null>(null);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Historical Chat Sync State
  const [syncingHistory, setSyncingHistory] = useState(false);

  // Team Sessions & Sender
  const [teamSessions, setTeamSessions] = useState<TeamSessionItem[]>([]);
  const [selectedSenderId, setSelectedSenderId] = useState<string>("");
  const waPresence = useWhatsAppPresence(token, lead.id, selectedSenderId, isExpanded);
  const remotePresence = useRemoteWhatsAppPresence(token, lead.id, currentUser?.id, isExpanded);
  const [showConnectModal, setShowConnectModal] = useState(false);

  // Presets & Templates
  const [templates, setTemplates] = useState<WhatsAppTemplateItem[]>([]);
  const [showTemplates, setShowTemplates] = useState(false);
  const [templatesLoading, setTemplatesLoading] = useState(false);
  const [templatesError, setTemplatesError] = useState(false);

  // Audio Playback Preview

  // Duplicate Confirmation Dialog State
  const [duplicateWarning, setDuplicateWarning] = useState<{
    isOpen: boolean;
    title: string;
    action: (confirmDuplicate?: boolean) => void;
  } | null>(null);

  // Success / Status Banner
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [feedbackErrorMsg, setFeedbackErrorMsg] = useState<string | null>(null);
  const showFeedbackError = (error: unknown, fallback: string) => {
    setFeedbackMsg(null);
    setFeedbackErrorMsg(friendlyErrorMessage(error, fallback));
  };
  const [activeInsight, setActiveInsight] = useState<AiInsightItem | null>(null);
  const [activeInsightLeadId, setActiveInsightLeadId] = useState<string | null>(null);
  const dismissedInsightIdsRef = useRef(new Set<string>());
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);

  // Target phone calculation
  const primaryContact = lead.contacts?.find((c) => c.isPrimary) || lead.contacts?.[0];
  const targetPhone = primaryContact?.whatsapp || primaryContact?.phone || primaryContact?.secondaryPhone || "";

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesScrollRef = useRef<HTMLDivElement>(null);
  const messagesRequestInFlightRef = useRef(false);
  const refreshAfterMessagesRequestRef = useRef(false);
  const playedReceiptRequestsRef = useRef(new Set<string>());

  const requestPlayedReceipt = (message: WhatsAppMessageItem) => {
    if (message.direction !== "INBOUND" || !token || playedReceiptRequestsRef.current.has(message.id)) return;
    playedReceiptRequestsRef.current.add(message.id);
    void markLeadWhatsAppMessagesPlayed(token, lead.id, [message.id]).catch(() => {
      playedReceiptRequestsRef.current.delete(message.id);
    });
  };
  const stickToBottomRef = useRef(false);

  useEffect(() => {
    if (!stickToBottomRef.current) return;
    stickToBottomRef.current = false;
    const scroll = messagesScrollRef.current;
    if (scroll) scroll.scrollTop = scroll.scrollHeight;
  }, [messages]);

  useEffect(() => {
    setMessages([]);
    setHasOlderMessages(false);
    setOlderCursorId(null);
    setActiveInsight(null);
    setActiveInsightLeadId(null);
    dismissedInsightIdsRef.current.clear();
  }, [lead.id]);

  useEffect(() => {
    if (!token || !lead.id) return;
    loadTeamSessions();
    loadTemplates();
  }, [token, lead.id]);

  useEffect(() => {
    if (!token || !lead.id || !isExpanded) return;
    void loadMessages();
    const socket = getCrmAiSocket(token);
    let queueRefreshTimer: ReturnType<typeof setTimeout> | null = null;
    const scheduleQueueRefresh = () => {
      if (queueRefreshTimer) clearTimeout(queueRefreshTimer);
      queueRefreshTimer = setTimeout(() => {
        queueRefreshTimer = null;
        void loadMessages(true);
      }, 450);
    };
    const handleNewMessage = (message: Partial<WhatsAppMessageItem> & { leadId?: string; direction?: string }) => {
      if (message?.leadId !== lead.id) return;
      if (message.direction === "INBOUND") onRefreshLead?.();
      const needsSignedMedia = Boolean(
        (message.mediaUrl?.startsWith("/api/v2/crm/whatsapp/media/") && !message.mediaUrl.includes("signature="))
        || (message.videoThumbnailUrl?.startsWith("/api/v2/crm/whatsapp/media/") && !message.videoThumbnailUrl.includes("signature=")),
      );
      if (message.id && message.timestamp && !needsSignedMedia) {
        const scroll = messagesScrollRef.current;
        if (scroll && scroll.scrollHeight - scroll.scrollTop - scroll.clientHeight < 96) {
          stickToBottomRef.current = true;
        }
        setMessages((previous) => {
          if (previous.some((m) => m.id === message.id)) {
            return previous.map((m) => (m.id === message.id ? { ...m, ...(message as WhatsAppMessageItem) } : m));
          }
          return [...previous, message as WhatsAppMessageItem].sort((a, b) =>
            new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime() || a.id.localeCompare(b.id),
          );
        });
        return;
      }
      scheduleQueueRefresh();
    };
    const handleQueueChanged = (event: { leadId?: string }) => {
      if (event?.leadId && event.leadId !== lead.id) return;
      scheduleQueueRefresh();
    };
    const refreshStatus = (event: { leadId?: string; messageId?: string; whatsappMsgId?: string; status?: WhatsAppMessageItem["status"]; isRead?: boolean }) => {
      if (event?.leadId && event.leadId !== lead.id) return;
      if (!event?.messageId && !event?.whatsappMsgId) return;
      setMessages((current) => current.map((message) => {
        if (message.id !== event.messageId && (!event.whatsappMsgId || message.whatsappMsgId !== event.whatsappMsgId)) return message;
        return { ...message, ...(event.status ? { status: event.status } : {}), ...(event.isRead != null ? { isRead: event.isRead } : {}) };
      }));
    };
    const handleMessageUpdated = (event: { leadId?: string; messageId?: string; content?: string; editedAt?: string; deletedAt?: string; status?: WhatsAppMessageItem["status"]; videoThumbnailUrl?: string }) => {
      if (event?.leadId && event.leadId !== lead.id) return;
      if (!event?.messageId) return;
      if (event.videoThumbnailUrl?.startsWith("/api/v2/crm/whatsapp/media/") && !event.videoThumbnailUrl.includes("signature=")) {
        scheduleQueueRefresh();
        return;
      }
      setMessages((current) => current.map((message) => (
        message.id === event.messageId
          ? {
              ...message,
              ...(event.content !== undefined ? { content: event.content } : {}),
              ...(event.editedAt !== undefined ? { editedAt: event.editedAt } : {}),
              ...(event.deletedAt !== undefined ? { deletedAt: event.deletedAt } : {}),
              ...(event.status ? { status: event.status } : {}),
              ...(event.videoThumbnailUrl ? { videoThumbnailUrl: event.videoThumbnailUrl } : {}),
            }
          : message
      )));
    };
    socket.on("whatsapp.message", handleNewMessage);
    socket.on("whatsapp.message.status", refreshStatus);
    socket.on("whatsapp.message.updated", handleMessageUpdated);
    socket.on("whatsapp.queue.changed", handleQueueChanged);
    return () => {
      if (queueRefreshTimer) clearTimeout(queueRefreshTimer);
      socket.off("whatsapp.message", handleNewMessage);
      socket.off("whatsapp.message.status", refreshStatus);
      socket.off("whatsapp.message.updated", handleMessageUpdated);
      socket.off("whatsapp.queue.changed", handleQueueChanged);
    };
  }, [token, lead.id, isExpanded, onRefreshLead]);

  const loadMessages = async (silent = false) => {
    if (!token || !lead.id) return;
    if (messagesRequestInFlightRef.current) {
      if (silent) refreshAfterMessagesRequestRef.current = true;
      return;
    }
    messagesRequestInFlightRef.current = true;
    if (!silent) setLoading(true);
    try {
      const res = await getLeadWhatsAppMessages(token, { leadId: lead.id, limit: 20, order: "desc" });
      const incomingMessages = res.messages || [];
      const unreadIds = incomingMessages
        .filter((message) => message.direction === "INBOUND" && !message.isRead)
        .map((message) => message.id);
      if (unreadIds.length) {
        void markLeadWhatsAppMessagesRead(token, lead.id, unreadIds).catch(() => undefined);
      }
      const newestFirst = incomingMessages.map((message) =>
        unreadIds.includes(message.id) ? { ...message, isRead: true } : message,
      );
      const newestPage = newestFirst.slice().reverse();
      setMessagesLoadError(false);
      if (!silent) {
        setHasOlderMessages(Boolean(res.hasMore));
        stickToBottomRef.current = true;
      }
      setOlderCursorId((current) => (!silent || !current ? res.nextCursorId || null : current));
      setMessages((previous) => {
        const merged = new Map(previous.map((message) => [message.id, message]));
        for (const message of newestPage) {
          const prev = merged.get(message.id);
          const sameMedia = prev?.mediaUrl && message.mediaUrl && prev.mediaUrl.split("?")[0] === message.mediaUrl.split("?")[0];
          const sameThumb = prev?.videoThumbnailUrl && message.videoThumbnailUrl && prev.videoThumbnailUrl.split("?")[0] === message.videoThumbnailUrl.split("?")[0];
          merged.set(message.id, {
            ...message,
            ...(sameMedia ? { mediaUrl: prev!.mediaUrl } : {}),
            ...(sameThumb ? { videoThumbnailUrl: prev!.videoThumbnailUrl } : {}),
          });
        }
        if (silent && merged.size > previous.length) {
          const scroll = messagesScrollRef.current;
          if (scroll && scroll.scrollHeight - scroll.scrollTop - scroll.clientHeight < 96) {
            stickToBottomRef.current = true;
          }
        }
        return [...merged.values()].sort((a, b) =>
          new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime() || a.id.localeCompare(b.id),
        );
      });

      // Check for latest active AI insight on inbound message
      const latestInboundWithInsight = newestFirst.find((message) =>
        message.direction === "INBOUND"
        && message.aiInsight?.reviewStatus === "PENDING_REVIEW"
        && message.aiInsight.messageId === message.id
        && !dismissedInsightIdsRef.current.has(message.aiInsight.id)
        && (!message.aiInsight.leadId || message.aiInsight.leadId === lead.id),
      );
      if (!silent || !activeInsight) {
        setActiveInsight(latestInboundWithInsight?.aiInsight || null);
        setActiveInsightLeadId(latestInboundWithInsight ? lead.id : null);
      }
    } catch {
      setMessagesLoadError(true);
    } finally {
      messagesRequestInFlightRef.current = false;
      if (!silent) setLoading(false);
      if (refreshAfterMessagesRequestRef.current) {
        refreshAfterMessagesRequestRef.current = false;
        window.setTimeout(() => void loadMessages(true), 0);
      }
    }
  };

  const loadOlderMessages = async () => {
    if (!token || !lead.id || !hasOlderMessages || loadingOlderMessages || messagesRequestInFlightRef.current) return;
    const cursorId = olderCursorId || messages[0]?.id;
    const scroll = messagesScrollRef.current;
    if (!cursorId || !scroll) return;
    const previousHeight = scroll.scrollHeight;
    setLoadingOlderMessages(true);
    messagesRequestInFlightRef.current = true;
    try {
      const res = await getLeadWhatsAppMessages(token, { leadId: lead.id, limit: 50, order: "desc", cursorId });
      setHasOlderMessages(Boolean(res.hasMore));
      setOlderCursorId(res.nextCursorId || null);
      const olderFirst = res.messages.slice().reverse();
      setMessages((previous) => {
        const merged = new Map(olderFirst.map((message) => [message.id, message]));
        for (const message of previous) merged.set(message.id, message);
        return [...merged.values()].sort((a, b) =>
          new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime() || a.id.localeCompare(b.id),
        );
      });
      requestAnimationFrame(() => {
        if (messagesScrollRef.current) messagesScrollRef.current.scrollTop += messagesScrollRef.current.scrollHeight - previousHeight;
      });
    } catch {
      setFeedbackMsg("Couldn’t load earlier messages. Please try again.");
      setTimeout(() => setFeedbackMsg(null), 4000);
    } finally {
      messagesRequestInFlightRef.current = false;
      setLoadingOlderMessages(false);
      if (refreshAfterMessagesRequestRef.current) {
        refreshAfterMessagesRequestRef.current = false;
        window.setTimeout(() => void loadMessages(true), 0);
      }
    }
  };

  const loadTeamSessions = async () => {
    if (!token) return;
    try {
      const sessions = await getTeamWhatsAppSessions(token);
      setTeamSessions(sessions);

      // Primary rule: assignees chat is default sender
      const assignedUserId = [...(lead.contributors || [])]
        .sort((a, b) => Number(b.percentage) - Number(a.percentage))[0]?.userId;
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
    setTemplatesLoading(true);
    setTemplatesError(false);
    try {
      const tpls = await getWhatsAppTemplates(token);
      setTemplates(tpls);
    } catch (err) {
      setTemplatesError(true);
    } finally {
      setTemplatesLoading(false);
    }
  };

  // ── Duplicate Message Check ────────────────────────────────────

  const isDuplicateMessage = (contentOrMedia: string, mediaType?: string): boolean => {
    const oneDayAgo = Date.now() - 24 * 60 * 60 * 1000;
    return messages.some((m) => {
      const msgTime = new Date(m.timestamp).getTime();
      if (msgTime < oneDayAgo) return false;
      return m.direction === "OUTBOUND" && (
        m.content.trim().toLowerCase() === contentOrMedia.trim().toLowerCase() ||
        (m.mediaUrl && m.mediaUrl === contentOrMedia) ||
        (!!mediaType && m.messageType === mediaType && m.caption?.trim().toLowerCase() === contentOrMedia.trim().toLowerCase())
      );
    });
  };

  const executeWithDuplicateCheck = (title: string, checkContent: string, action: (confirmDuplicate?: boolean) => void, mediaType?: string, confirmDuplicate = false) => {
    if (!confirmDuplicate && isDuplicateMessage(checkContent, mediaType)) {
      setDuplicateWarning({
        isOpen: true,
        title,
        action,
      });
    } else {
      action(confirmDuplicate);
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
      showFeedbackError(err, "Failed to sync chat history");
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
      waPresence.startRecordingPresence();
      setRecordingSeconds(0);
      recordingStartedAtRef.current = performance.now();
      recordingTimerRef.current = setInterval(() => {
        const startedAt = recordingStartedAtRef.current;
        if (startedAt != null) setRecordingSeconds(Math.floor((performance.now() - startedAt) / 1000));
      }, 200);
    } catch (err: any) {
      showFeedbackError(err, "Microphone unavailable. Check browser permission and try again.");
    }
  };

  const cancelRecording = () => {
    waPresence.stopPresence();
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

    recorder.onstop = () => {
      if (recordingStartedAtRef.current != null) {
        setRecordingSeconds(Math.floor((performance.now() - recordingStartedAtRef.current) / 1000));
      }
      if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
      recorder.stream.getTracks().forEach((t) => t.stop());
      setIsRecording(false);

      const mimeType = recorder.mimeType || "audio/ogg";
      const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });
      if (audioBlob.size < 500) {
        waPresence.stopPresence();
        showFeedbackError(null, "Record a little longer before sending.");
        return;
      }

      executeWithDuplicateCheck("Voice Note", "Voice Note", async (confirmDuplicate) => {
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
            recordedLive: true,
            preferredUserId: selectedSenderId || undefined,
            quotedMessageId: replyTo?.id,
            confirmDuplicate,
          });
          setReplyTo(null);
          loadMessages(true);
          setFeedbackMsg("Voice note queued. It will send after this recording finishes processing.");
          setTimeout(() => setFeedbackMsg(null), 3000);
        } catch (err: any) {
          showFeedbackError(err, "Failed to send voice note");
        } finally {
          waPresence.stopPresence();
          setSending(false);
          setRecordingSeconds(0);
          audioChunksRef.current = [];
        }
      }, "audio");
    };

    recorder.stop();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 25 * 1024 * 1024) {
        showFeedbackError(null, "File must be 25 MB or smaller.");
        return;
      }
      setAttachedFile(file);
    }
  };

  const handleSendAttachedFile = async () => {
    if (!token || !attachedFile || sending) return;
    const file = attachedFile;
    const duplicateKey = inputText.trim() || file.name;
    executeWithDuplicateCheck(`Attachment "${file.name}"`, duplicateKey, async (confirmDuplicate) => {
      setSending(true);
      waPresence.stopPresence();
      setUploadingMedia(true);
      try {
        const uploaded = await uploadWhatsAppMedia(token, file);
        await sendWhatsAppMessage(token, {
          leadId: lead.id,
          text: inputText.trim() || uploaded.originalName,
          mediaUrl: uploaded.url,
          mediaType: uploaded.mediaType,
          fileName: uploaded.originalName,
          caption: inputText.trim() || uploaded.originalName,
          preferredUserId: selectedSenderId || undefined,
          quotedMessageId: replyTo?.id,
          confirmDuplicate,
        });
        setAttachedFile(null);
        setInputText("");
        setReplyTo(null);
        loadMessages(true);
        setFeedbackMsg(`Attachment "${uploaded.originalName}" queued for WhatsApp delivery.`);
        setTimeout(() => setFeedbackMsg(null), 3500);
      } catch (err: any) {
        showFeedbackError(err, "Failed to send attachment");
      } finally {
        setSending(false);
        setUploadingMedia(false);
      }
    });
  };

  const handleSendText = async (confirmDuplicate = false) => {
    if (!token || !inputText.trim() || sending) return;
    const textToSend = inputText.trim();

    executeWithDuplicateCheck("text message", textToSend, async (confirmDuplicate) => {
      setSending(true);
      waPresence.stopPresence();
      try {
        await sendWhatsAppMessage(token, {
          leadId: lead.id,
          text: textToSend,
          preferredUserId: selectedSenderId || undefined,
          quotedMessageId: replyTo?.id,
          confirmDuplicate,
        });
        setInputText("");
        setReplyTo(null);
        loadMessages(true);
        setFeedbackMsg("Message queued. It will send in order.");
        setTimeout(() => setFeedbackMsg(null), 3000);
      } catch (err: any) {
        if (!confirmDuplicate && err?.code === "409") {
          setDuplicateWarning({ isOpen: true, title: "text message", action: () => { void handleSendText(true); } });
          return;
        }
        showFeedbackError(err, "Failed to send message. Please ensure a WhatsApp session is connected.");
      } finally {
        setSending(false);
      }
    }, undefined, confirmDuplicate);
  };

  const handleRetryFailedMessage = async (messageId: string) => {
    if (!token || retryingMessageId) return;
    setRetryingMessageId(messageId);
    try {
      await retryWhatsAppMessage(token, messageId);
      loadMessages(true);
    } catch (err: any) {
      showFeedbackError(err, "Message couldn't be queued for retry. Refresh chat and check delivery status.");
    } finally {
      setRetryingMessageId(null);
    }
  };

  const handleWhatsAppMessageAction = async (msg: WhatsAppMessageItem, action: "EDIT" | "DELETE_EVERYONE" | "DELETE_FOR_ME") => {
    setOpenMenuMessageId(null);
    if (!token) return;
    const text = action === "EDIT" ? window.prompt("Edit message", msg.content || "") : undefined;
    if (action === "EDIT" && (!text?.trim() || text.trim() === msg.content)) return;
    if (action === "DELETE_EVERYONE" && !window.confirm("Delete this message for everyone in WhatsApp?")) return;
    try {
      await actOnWhatsAppMessage(token, msg.id, action, text || undefined);
      if (action === "DELETE_FOR_ME") {
        setMessages((current) => current.filter((m) => m.id !== msg.id));
      } else {
        await loadMessages(true);
      }
    } catch (error) {
      showFeedbackError(error, "WhatsApp could not update this message. Check account connection and message age.");
    }
  };

  const handleSendStatusBundle = async (bundle: {
    title: string;
    items: Array<{
      type: "text" | "audio" | "image" | "document" | "video";
      content: string;
      mediaUrl?: string;
      caption?: string;
      variants?: string[];
      audioMode?: "voice" | "file";
    }>;
  }, confirmDuplicate = false) => {
    if (!token) return;
    executeWithDuplicateCheck(`Bundle: "${bundle.title}"`, bundle.title, async (confirmDuplicate) => {
      setSending(true);
      waPresence.stopPresence();
      try {
        await sendWhatsAppBundle(token, {
          leadId: lead.id,
          bundleTitle: bundle.title,
          confirmDuplicate,
          items: bundle.items,
        });
        loadMessages(true);
        setFeedbackMsg(`Bundle "${bundle.title}" queued. Messages will send one at a time with safety delays.`);
        setTimeout(() => setFeedbackMsg(null), 4000);
      } catch (err: any) {
        if (!confirmDuplicate && err?.code === "409") {
          setDuplicateWarning({ isOpen: true, title: `Bundle: "${bundle.title}"`, action: () => { void handleSendStatusBundle(bundle, true); } });
          return;
        }
        showFeedbackError(err, "Failed to send bundle");
      } finally {
        setSending(false);
      }
    }, undefined, confirmDuplicate);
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
      showFeedbackError(err, "Failed to apply status");
    }
  };

  const handleApproveAiReply = async (insightId: string, replyText: string, confirmDuplicate = false) => {
    if (!token) return;
    executeWithDuplicateCheck("AI suggested reply", replyText, async (confirmDuplicate) => {
      try {
        await approveAiSuggestedReply(token, insightId, replyText, confirmDuplicate);
      setFeedbackMsg("AI suggested reply queued for WhatsApp delivery.");
        setTimeout(() => setFeedbackMsg(null), 3500);
        loadMessages(true);
        setActiveInsight(null);
      } catch (err: any) {
        if (!confirmDuplicate && err?.code === "409") {
          setDuplicateWarning({ isOpen: true, title: "AI suggested reply", action: () => { void handleApproveAiReply(insightId, replyText, true); } });
          return;
        }
        showFeedbackError(err, "Failed to approve reply");
      }
    }, undefined, confirmDuplicate);
  };

  const assignedAgentName = lead.contributors?.[0]?.user?.name || "Assigned Representative";

  const handleQueueSavedTemplate = (template: WhatsAppTemplateItem) => {
    const variables: Record<string, string> = {
      "{{leadName}}": lead.madrasaName || lead.name || "",
      "{{madrasaName}}": lead.madrasaName || lead.name || "",
      "{{district}}": lead.district || "",
      "{{place}}": lead.place || "",
      "{{contactName}}": primaryContact?.name || "Respected Usthad",
      "{{sadrName}}": primaryContact?.name || "Respected Usthad",
      "{{phone}}": primaryContact?.phone || "",
      "{{agentName}}": currentUser?.name || assignedAgentName,
    };
    const interpolate = (value?: string | null) => Object.entries(variables).reduce(
      (text, [key, replacement]) => text.split(key).join(replacement), value || "",
    );
    const groups = template.items?.length ? template.items : [{ variants: [template.mediaUrl && template.mediaType
      ? { type: template.mediaType as "audio" | "image" | "video" | "document", mediaUrl: template.mediaUrl, audioMode: template.audioMode || "voice", caption: template.body }
      : { type: "text" as const, content: template.body }] }];
    const items = groups.flatMap((group) => {
      if (!group.variants.length) return [];
      const variant = group.variants[Math.floor(Math.random() * group.variants.length)];
      return [{
        type: variant.type,
        content: interpolate(variant.content) || interpolate(variant.caption) || `[${variant.type.toUpperCase()}]`,
        mediaUrl: variant.mediaUrl || undefined,
        caption: interpolate(variant.caption) || undefined,
        fileName: variant.fileName || undefined,
        audioMode: variant.audioMode === "file" ? "file" as const : "voice" as const,
      }];
    });
    if (!items.length) return;
    setShowTemplates(false);
    void handleSendStatusBundle({ title: template.title, items });
  };

  return (
    <div className="bg-white rounded-2xl border border-emerald-200/90 shadow-2xs overflow-hidden transition-all my-4">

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
                  act(true);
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
            {(() => {
              const presenceLabel = formatContactPresenceLabel(remotePresence);
              return (
                <p className="text-[11px] text-emerald-100 flex items-center gap-1.5 mt-0.5">
                  {presenceLabel ? (
                    <span className={presenceLabel.active ? "text-emerald-300 font-semibold" : "text-emerald-100/80"}>{presenceLabel.text}</span>
                  ) : (
                    <>
                      <span>Primary Sender: <strong>{assignedAgentName}</strong></span>
                      {targetPhone && <span>• Target: <strong>+{targetPhone}</strong></span>}
                    </>
                  )}
                </p>
              );
            })()}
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
          {feedbackErrorMsg && (
            <div role="alert" className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs font-semibold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span className="flex-1">{feedbackErrorMsg}</span>
              <button type="button" onClick={() => setFeedbackErrorMsg(null)} aria-label="Dismiss error" className="p-1 rounded hover:bg-rose-100"><X className="w-3.5 h-3.5" /></button>
            </div>
          )}

          {/* 4. Live WhatsApp Message Thread for this Lead */}
          <div className="border border-gray-200 rounded-2xl overflow-hidden shadow-2xs">
            <div className="p-3 bg-gray-50 border-b border-gray-200 flex items-center justify-between text-xs flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <span className="font-bold text-gray-700">WhatsApp Conversation</span>
                <span className="text-gray-400 font-medium">
                  {targetPhone ? `CRM contact: +${targetPhone}` : "No contact phone configured"}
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

            <div
              ref={messagesScrollRef}
              onScroll={(event) => {
                if (event.currentTarget.scrollTop < 80) void loadOlderMessages();
              }}
              className="p-3.5 max-h-80 overflow-y-auto space-y-3 bg-[#efeae2]"
            >
              {loadingOlderMessages && <p className="text-center text-[11px] text-gray-500">Loading earlier messages…</p>}
              {messagesLoadError && (
                <div role="alert" className="flex items-center justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                  <span>Couldn’t load messages. Check your connection and try again.</span>
                  <button type="button" onClick={() => void loadMessages()} className="font-bold underline">Retry</button>
                </div>
              )}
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
                messages.map((msg, index) => {
                  const isOutbound = msg.direction === "OUTBOUND";
                  const isAudio = msg.messageType === "audio" || (msg.mediaUrl && /\.(ogg|mp3|wav|m4a|aac)($|\?)/i.test(msg.mediaUrl));
                  const isImage = msg.messageType === "image" || (msg.mediaUrl && /\.(jpg|jpeg|png|webp|gif)($|\?)/i.test(msg.mediaUrl));
                  const isVideo = msg.messageType === "video" || (msg.mediaUrl && /\.(mp4|mov|webm)($|\?)/i.test(msg.mediaUrl));
                  const isDoc = msg.messageType === "document" || (!isAudio && !isImage && !isVideo && !!msg.mediaUrl);
                  const msgDay = new Date(msg.timestamp).toDateString();
                  const prevDay = index > 0 ? new Date(messages[index - 1].timestamp).toDateString() : null;
                  const showDayDivider = msgDay !== prevDay;
                  const todayStr = new Date().toDateString();
                  const yesterdayStr = new Date(Date.now() - 86_400_000).toDateString();
                  const dayLabel = msgDay === todayStr ? "Today" : msgDay === yesterdayStr ? "Yesterday" : new Date(msg.timestamp).toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" });

                  return (
                    <div key={msg.id} className="space-y-2">
                      {showDayDivider && (
                        <div className="flex justify-center py-1">
                          <span className="rounded-lg bg-white/90 px-3 py-1 text-[11px] font-medium text-[#54656f] shadow-2xs">{dayLabel}</span>
                        </div>
                      )}
                    <div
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
                            ? "bg-[#d9fdd3] text-[#111b21] rounded-br-xs"
                            : "bg-white text-[#111b21] border border-black/5 rounded-bl-xs"
                        }`}
                      >
                        {!isOutbound && msg.senderName && (
                          <p className="text-[10px] font-bold text-emerald-700 tracking-wide uppercase">
                            {msg.senderName} ({msg.senderPhone})
                          </p>
                        )}

                        {msg.quotedMessage && (
                          <div className="border-l-[3px] border-emerald-500 bg-black/5 rounded-md px-2 py-1 mb-1">
                            <p className="text-[10px] font-bold opacity-80">{msg.quotedMessage.direction === "OUTBOUND" ? "You" : msg.senderName || "Contact"}</p>
                            <p className="text-[11px] line-clamp-2 opacity-90">{msg.quotedMessage.content || msg.quotedMessage.caption || `[${msg.quotedMessage.messageType}]`}</p>
                          </div>
                        )}

                        {/* Media Rendering */}
                        {msg.deletedAt ? <p className="text-xs italic text-gray-500">You deleted this message</p> : isAudio ? (
                          <div className={`p-2 rounded-xl space-y-1 ${isOutbound ? "bg-black/5 text-[#111b21]" : "bg-emerald-50 text-emerald-950 border border-emerald-100"}`}>
                            <div className="flex items-center gap-1.5 text-xs font-semibold">
                              <Mic className="w-3.5 h-3.5 text-emerald-400" />
                              <span>{msg.audioMode === "file" ? "Audio file" : "WhatsApp voice note"}</span>
                            </div>
                            {msg.mediaUrl ? (
                            <>
                              <WhatsAppVoiceNote
                                src={getWhatsAppMediaUrl(msg.mediaUrl)}
                                outbound={isOutbound}
                                label={msg.audioMode === "file" ? "Audio file" : "Voice message"}
                                durationSeconds={msg.mediaDurationSeconds}
                                onPlay={() => requestPlayedReceipt(msg)}
                                className="py-1"
                              />
                              <a href={getWhatsAppMediaDownloadUrl(msg.mediaUrl)} className="inline-flex items-center gap-1 text-[11px] font-bold underline opacity-90">
                                <Download className="w-3 h-3" /> Download voice note
                              </a>
                            </>
                            ) : (
                              <div className="space-y-1">
                                <p className="text-[11px] italic opacity-80">{msg.caption || "Voice note"}</p>
                                <p className="text-[11px] opacity-80">This attachment isn’t available in CRM yet. Try syncing chat history to restore it.</p>
                              </div>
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
                          {msg.mediaUrl && (
                            <a href={getWhatsAppMediaDownloadUrl(msg.mediaUrl)} className="inline-flex items-center gap-1 text-[11px] font-bold underline opacity-90">
                              <Download className="w-3 h-3" /> Download image
                            </a>
                          )}
                          {!msg.mediaUrl && <p className="text-[11px] opacity-80">This attachment isn’t available in CRM yet. Try syncing chat history to restore it.</p>}
                            {msg.caption && <p className="text-xs whitespace-pre-wrap">{msg.caption}</p>}
                          </div>
                        ) : isVideo ? (
                          <div className="space-y-1">
                            {msg.mediaUrl && (
                              <video
                                src={getWhatsAppMediaUrl(msg.mediaUrl)}
                                controls
                                preload="metadata"
                                playsInline
                                poster={msg.videoThumbnailUrl ? getWhatsAppMediaUrl(msg.videoThumbnailUrl) : undefined}
                                className="max-h-56 rounded-xl w-full"
                              />
                            )}
                          {msg.mediaUrl && (
                            <a href={getWhatsAppMediaDownloadUrl(msg.mediaUrl)} className="inline-flex items-center gap-1 text-[11px] font-bold underline opacity-90">
                              <Download className="w-3 h-3" /> Download video
                            </a>
                          )}
                          {!msg.mediaUrl && <p className="text-[11px] opacity-80">This attachment isn’t available in CRM yet. Try syncing chat history to restore it.</p>}
                            {msg.caption && <p className="text-xs whitespace-pre-wrap">{msg.caption}</p>}
                          </div>
                        ) : isDoc ? (
                          <div className={`p-2 rounded-xl space-y-1 text-xs ${isOutbound ? "bg-black/5 text-[#111b21]" : "bg-gray-50 text-gray-900 border border-gray-200"}`}>
                            <div className="flex items-center gap-2">
                              <Paperclip className="w-4 h-4 shrink-0" />
                              <span className="font-semibold truncate">{msg.fileName || msg.caption || "Document Attachment"}</span>
                            </div>
                            {msg.mediaUrl && (
                              <a
                                href={getWhatsAppMediaDownloadUrl(msg.mediaUrl)}
                                className="inline-flex items-center gap-1 text-[11px] font-bold underline opacity-90 hover:opacity-100"
                              >
                                <Download className="w-3 h-3" />
                                <span>Download File</span>
                              </a>
                            )}
                            {!msg.mediaUrl && <p className="text-[11px] opacity-80">This attachment isn’t available in CRM yet. Try syncing chat history to restore it.</p>}
                          </div>
                        ) : (
                          <p className={`text-xs whitespace-pre-wrap leading-relaxed ${msg.deletedAt ? "italic text-gray-500" : ""}`}>{msg.deletedAt ? "You deleted this message" : msg.content}</p>
                        )}

                        <div className="flex items-center justify-end gap-1 text-[10px] pt-0.5 text-[#667781]">
                          <span>{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                          {isOutbound && (
                            <span
                              className={`ml-0.5 inline-flex items-center gap-1 text-[10px] font-medium ${msg.status === "READ" || msg.status === "PLAYED" ? "text-[#53bdeb]" : msg.status === "FAILED" ? "text-rose-700" : msg.status === "SENDING" ? "text-emerald-700" : msg.status === "PENDING" || msg.status === "UNKNOWN" ? "text-amber-700" : "text-[#667781]"}`}
                              title={
                                msg.status === "FAILED" ? "Not sent" :
                                msg.status === "UNKNOWN" ? "Delivery is unconfirmed. Check WhatsApp before retrying." :
                                msg.status === "SENDING" ? "Preparing and sending this WhatsApp item now." :
                                msg.status === "PENDING" ? "Waiting to send" :
                                msg.status === "PLAYED" ? "Played" : msg.status === "READ" ? "Read" :
                                msg.status === "DELIVERED" ? "Delivered" : "Sent"
                              }
                              aria-label={`Message ${
                                msg.status === "FAILED" ? "not sent" :
                                msg.status === "UNKNOWN" ? "delivery unconfirmed; check WhatsApp before retrying" :
                                msg.status === "SENDING" ? "sending now" :
                                msg.status === "PENDING" ? "waiting to send" :
                                msg.status === "PLAYED" ? "played" : msg.status === "READ" ? "read" :
                                msg.status === "DELIVERED" ? "delivered" : "sent"
                              }`}
                            >
                              {msg.status === "UNKNOWN" ? <AlertTriangle className="w-3 h-3 text-amber-600" /> :
                                msg.status === "FAILED" ? <AlertTriangle className="w-3 h-3 text-rose-600" /> :
                                msg.status === "PENDING" ? <Clock className="w-3 h-3 text-amber-600" /> :
                                msg.status === "SENDING" ? <RefreshCw className="w-3 h-3 animate-spin text-emerald-700" /> :
                                msg.status === "DELIVERED" || msg.status === "READ" || msg.status === "PLAYED"
                                  ? <CheckCheck className={`w-3.5 h-3.5 ${msg.status === "READ" || msg.status === "PLAYED" ? "text-[#53bdeb]" : "text-[#667781]"}`} />
                                  : <Check className="w-3.5 h-3.5 text-[#667781]" />}
                              {["UNKNOWN", "FAILED", "SENDING", "PENDING"].includes(msg.status) && (
                                <span>{msg.status === "UNKNOWN" ? "Check WhatsApp" : msg.status === "FAILED" ? "Not sent" : msg.status === "SENDING" ? (msg.messageType === "audio" && msg.audioMode !== "file" ? "Recording…" : "Sending…") : `Queued · ${new Date(msg.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`}</span>
                              )}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="mt-0.5 flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={!msg.whatsappMsgId || !msg.userId || !["SENT", "DELIVERED", "READ", "PLAYED"].includes(msg.status)}
                          onClick={() => {
                            if (!msg.whatsappMsgId || !msg.userId || !["SENT", "DELIVERED", "READ", "PLAYED"].includes(msg.status)) return;
                            setReplyTo(msg);
                            setSelectedSenderId(msg.userId);
                          }}
                          className="px-1.5 py-0.5 text-[10px] text-gray-500 hover:text-emerald-700 disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1"
                          title={!msg.whatsappMsgId || !["SENT", "DELIVERED", "READ", "PLAYED"].includes(msg.status) ? "Reply available after WhatsApp confirms the message" : "Reply to this message"}
                        >
                          <Reply className="w-3 h-3" /> Reply
                        </button>

                        {isOutbound && msg.status === "FAILED" && (msg.retryCount || 0) < 3 && (
                          <button type="button" onClick={() => void handleRetryFailedMessage(msg.id)} disabled={retryingMessageId !== null} className="px-1.5 py-0.5 text-[10px] font-semibold text-rose-700 hover:text-rose-900 disabled:opacity-50 inline-flex items-center gap-1" aria-label="Retry sending failed message">
                            <RefreshCw className={`w-3 h-3 ${retryingMessageId === msg.id ? "animate-spin" : ""}`} />
                            {retryingMessageId === msg.id ? "Queueing…" : `Try again${msg.retryCount ? ` · ${msg.retryCount}/3` : ""}`}
                          </button>
                        )}
                        {isOutbound && msg.status === "FAILED" && (msg.retryCount || 0) >= 3 && <span className="px-1.5 py-0.5 text-[10px] text-gray-500">Retry limit reached · check WhatsApp</span>}
                        <div className="relative inline-block text-[10px] text-gray-500" data-wa-message-menu>
                          <button
                            type="button"
                            onClick={() => setOpenMenuMessageId((current) => (current === msg.id ? null : msg.id))}
                            aria-expanded={openMenuMessageId === msg.id}
                            aria-label="Message options"
                            className="px-1.5 py-0.5 cursor-pointer hover:text-emerald-700 select-none rounded hover:bg-black/5"
                          >
                            •••
                          </button>
                          {openMenuMessageId === msg.id && (
                            <div className={`absolute z-20 bottom-full ${isOutbound ? "right-0" : "left-0"} mb-1 w-56 rounded-lg border border-gray-200 bg-white p-2 text-[11px] text-gray-700 shadow-lg space-y-1.5`}>
                              <div>
                                <strong>{isOutbound ? `Sent by ${msg.user?.name || "CRM user"}` : `From ${msg.senderName || msg.senderPhone}`}</strong>
                                <div className="text-gray-500">{new Date(msg.timestamp).toLocaleString()}</div>
                                <div>Status: {msg.status}</div>
                                {msg.whatsappReadReceiptAt && <div>Read: {new Date(msg.whatsappReadReceiptAt).toLocaleString()}</div>}
                                {msg.whatsappPlayedReceiptAt && <div>Played: {new Date(msg.whatsappPlayedReceiptAt).toLocaleString()}</div>}
                                {msg.editedAt && <div>Edited: {new Date(msg.editedAt).toLocaleString()}</div>}
                              </div>
                              <div className="border-t border-gray-100 pt-1 flex flex-col items-start gap-1">
                                {isOutbound && msg.userId === currentUser?.id && msg.whatsappMsgId && !msg.deletedAt && new Date(msg.timestamp).getTime() > Date.now() - 15 * 60_000 && msg.messageType === "text" && (
                                  <button type="button" onClick={() => void handleWhatsAppMessageAction(msg, "EDIT")} className="w-full text-left px-1 py-0.5 rounded hover:bg-gray-50 text-gray-700 hover:text-emerald-700">Edit</button>
                                )}
                                <button type="button" onClick={() => void handleWhatsAppMessageAction(msg, "DELETE_FOR_ME")} title="Hide this message from your CRM view only; WhatsApp message stays unchanged" className="w-full text-left px-1 py-0.5 rounded hover:bg-gray-50 text-gray-700 hover:text-rose-700">Delete for me</button>
                                {isOutbound && msg.userId === currentUser?.id && msg.whatsappMsgId && !msg.deletedAt && new Date(msg.timestamp).getTime() > Date.now() - 48 * 60 * 60_000 && (
                                  <button type="button" onClick={() => void handleWhatsAppMessageAction(msg, "DELETE_EVERYONE")} className="w-full text-left px-1 py-0.5 rounded hover:bg-gray-50 text-rose-700">Delete for everyone</button>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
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
                              if (ins.messageId !== msg.id || (ins.leadId && ins.leadId !== lead.id)) {
                                showFeedbackError(null, "Suggestion could not be matched to this conversation. Please try again.");
                                return;
                              }
                              setActiveInsight(ins);
                              setActiveInsightLeadId(lead.id);
                              dismissedInsightIdsRef.current.delete(ins.id);
                              loadMessages(true);
                            } catch (e: any) {
                              showFeedbackError(null, "Could not analyze this message. Please try again.");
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
                      {activeInsight && activeInsightLeadId === lead.id && activeInsight.messageId === msg.id && msg.leadId === lead.id && (
                        <WhatsAppAiInsightCard
                          insight={activeInsight}
                          sourceText={msg.content || msg.caption || `[${msg.messageType}]`}
                          onDismiss={() => { dismissedInsightIdsRef.current.add(activeInsight.id); setActiveInsight(null); setActiveInsightLeadId(null); }}
                          onUseReply={setInputText}
                          onApproveReply={handleApproveAiReply}
                          onApplyStatus={handleApplyAiStatus}
                        />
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
                  <span>Message templates</span>
                  <button type="button" onClick={() => setShowTemplates(false)} className="text-gray-400">Close</button>
                </div>
                {templatesLoading ? <p role="status" className="p-2 text-xs text-gray-500">Loading templates…</p> : templatesError ? <p role="alert" className="p-2 text-xs text-rose-700">Templates couldn't load. <button type="button" onClick={() => void loadTemplates()} className="font-bold underline">Try again</button></p> : templates.length === 0 ? <p className="p-2 text-xs text-gray-500">No templates yet. Add message or media templates from Presets.</p> : templates.map((t) => {
                  const templateText = t.body || t.items?.flatMap((group) => group.variants).find((variant) => variant.type === "text")?.content || "";
                  const canQueue = Boolean(t.items?.length || t.mediaUrl || templateText.trim());
                  const count = t.items?.length || (canQueue ? 1 : 0);
                  return (
                  <div key={t.id} className="group flex items-center gap-2 rounded-xl border border-gray-100 bg-gray-50/70 hover:bg-emerald-50 hover:border-emerald-200 transition-colors p-2 text-xs">
                    <button
                      type="button"
                      disabled={sending || !targetPhone || !canQueue}
                      onClick={() => handleQueueSavedTemplate(t)}
                      className="flex-1 min-w-0 text-left flex items-center justify-between gap-2 disabled:opacity-40 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-gray-900 truncate">{t.title}</span>
                          {count > 0 && (
                            <span className="shrink-0 rounded-full bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                              {count} {count === 1 ? "msg" : "msgs"}
                            </span>
                          )}
                        </div>
                        {templateText.trim() && <div className="text-[11px] text-gray-500 truncate mt-0.5">{templateText}</div>}
                      </div>
                      <span className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white group-hover:bg-emerald-700">
                        <Send className="w-3 h-3" /> Send
                      </span>
                    </button>
                    {templateText.trim() && (
                      <button
                        type="button"
                        onClick={() => {
                          let body = templateText;
                          body = body.split("{{leadName}}").join(lead.madrasaName || lead.name);
                          body = body.split("{{madrasaName}}").join(lead.madrasaName || lead.name);
                          body = body.split("{{district}}").join(lead.district || "");
                          body = body.split("{{contactName}}").join(primaryContact?.name || "Respected Usthad");
                          body = body.split("{{agentName}}").join(currentUser?.name || "Representative");
                          setInputText(body);
                          setShowTemplates(false);
                        }}
                        title="Insert text into composer"
                        className="shrink-0 rounded-lg border border-gray-200 bg-white px-2 py-1 text-[10px] font-medium text-gray-600 hover:text-emerald-700 hover:border-emerald-300"
                      >
                        Edit
                      </button>
                    )}
                  </div>
                );})}
              </div>
            )}

            {/* In-Line Composer */}
            <div className="p-3 bg-white border-t border-gray-200 space-y-2">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept="*/*"
                className="hidden"
              />

            {remotePresence.filter((p) => p.state === "composing" || p.state === "recording").length > 0 && (
              <div className="min-h-4 text-[11px] text-emerald-700 font-medium" role="status" aria-live="polite">
                {remotePresence.filter((p) => p.state === "composing" || p.state === "recording").slice(0, 2).map((presence) => (
                  <span key={presence.actorKey} className="inline-flex items-center gap-1.5 mr-3">
                    <span className="flex gap-0.5" aria-hidden="true"><i className="w-1 h-1 rounded-full bg-emerald-600 animate-bounce" /><i className="w-1 h-1 rounded-full bg-emerald-600 animate-bounce [animation-delay:120ms]" /><i className="w-1 h-1 rounded-full bg-emerald-600 animate-bounce [animation-delay:240ms]" /></span>
                    {presence.userName} {presence.state === "recording" ? "is recording a voice note" : "is typing"}
                  </span>
                ))}
              </div>
            )}

            {replyTo && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 py-2" role="status">
                <Reply className="w-4 h-4 text-emerald-700 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-bold text-emerald-800">Replying to {replyTo.direction === "OUTBOUND" ? replyTo.user?.name || "your message" : replyTo.senderName || "contact"}</p>
                  <p className="text-[11px] text-gray-700 truncate">{replyTo.content || replyTo.caption || `[${replyTo.messageType}]`}</p>
                </div>
                <button type="button" onClick={() => setReplyTo(null)} aria-label="Cancel reply" className="p-1 rounded-md text-gray-500 hover:bg-emerald-100"><X className="w-3.5 h-3.5" /></button>
              </div>
            )}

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
                        <span>Templates</span>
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
                      onChange={(e) => {
                        setInputText(e.target.value);
                        waPresence.notifyTyping(e.target.value.trim().length > 0);
                      }}
                      onBlur={waPresence.stopPresence}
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
