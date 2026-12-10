import { useState, useEffect, useRef } from "react";
import {
  Send,
  Sparkles,
  CheckCircle2,
  CheckCheck,
  Check,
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
  Reply,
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
import {
  getLead,
  updateLead,
  updateFollowUpDate,
  logActivity,
  LeadDetail,
} from "@/lib/crm-api";
import { LEAD_STATUSES } from "@/components/crm/crm-types";
import { useAuthStore } from "@/store/auth";
import { getCrmAiSocket } from "@/lib/crm-ai-socket";
import { formatContactPresenceLabel, useRemoteWhatsAppPresence, useWhatsAppPresence } from "./useWhatsAppPresence";
import { friendlyErrorMessage } from "@/lib/fetch";
import { WhatsAppAiInsightCard } from "./WhatsAppAiInsightCard";
import { WhatsAppVoiceNote } from "./WhatsAppVoiceNote";

interface WhatsAppChatDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  leadId: string;
  leadName: string;
  district?: string;
  contacts?: Array<{ id: string; name: string; phone: string; whatsapp?: string; secondaryPhone?: string; isPrimary?: boolean }>;
  onStatusUpdated?: () => void;
  onRefreshLead?: () => void;
}

export function WhatsAppChatDrawer({
  isOpen,
  onClose,
  leadId,
  leadName,
  district,
  contacts = [],
  onStatusUpdated,
  onRefreshLead,
}: WhatsAppChatDrawerProps) {
  const token = useAuthStore((s) => s.accessToken);
  const currentUser = useAuthStore((s) => s.user);
  const primaryContact = contacts.find((contact) => contact.isPrimary) || contacts[0];
  const primaryPhone = primaryContact?.whatsapp || primaryContact?.phone || primaryContact?.secondaryPhone || "";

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
  const [inputMessage, setInputMessage] = useState("");
  const [replyTo, setReplyTo] = useState<WhatsAppMessageItem | null>(null);
  const [duplicateWarning, setDuplicateWarning] = useState<{ title: string; onConfirm: () => void } | null>(null);

  // CRM Lead Quick State
  const [leadDetail, setLeadDetail] = useState<LeadDetail | null>(null);
  const [leadStatus, setLeadStatus] = useState<string>("NEW");
  const [showCrmPanel, setShowCrmPanel] = useState<boolean>(false);
  const [updatingCrm, setUpdatingCrm] = useState<boolean>(false);
  const [quickNote, setQuickNote] = useState<string>("");

  // Multi-session & team filter
  const [teamSessions, setTeamSessions] = useState<TeamSessionItem[]>([]);
  const [selectedSenderId, setSelectedSenderId] = useState<string>("");
  const waPresence = useWhatsAppPresence(token, leadId, selectedSenderId, isOpen);
  const remotePresence = useRemoteWhatsAppPresence(token, leadId, currentUser?.id, isOpen);
  const defaultSenderForLeadRef = useRef<string>("");
  const [filterUserId, setFilterUserId] = useState<string>("ALL");

  // Presets & Templates
  const [templates, setTemplates] = useState<WhatsAppTemplateItem[]>([]);
  const [showTemplateDropdown, setShowTemplateDropdown] = useState(false);
  const [templatesLoading, setTemplatesLoading] = useState(false);
  const [templatesError, setTemplatesError] = useState(false);

  // Live Voice Recording State
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [pendingVoiceNote, setPendingVoiceNote] = useState<{
    src: string;
    blob: Blob;
    mimeType: string;
    startedAt: number;
    status: "uploading" | "queued" | "failed";
  } | null>(null);
  const pendingVoiceNoteRef = useRef<typeof pendingVoiceNote>(null);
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
  const autoHistoryRequestedRef = useRef("");

  // Audio Playback Preview State

  // AI Insights
  const [activeInsight, setActiveInsight] = useState<AiInsightItem | null>(null);
  const [activeInsightLeadId, setActiveInsightLeadId] = useState<string | null>(null);
  const dismissedInsightIdsRef = useRef(new Set<string>());
  const [analyzingMessageId, setAnalyzingMessageId] = useState<string | null>(null);
  const [actionSuccessMessage, setActionSuccessMessage] = useState<string | null>(null);
  const [actionErrorMessage, setActionErrorMessage] = useState<string | null>(null);

  const showActionError = (error: unknown, fallback: string) => {
    setActionSuccessMessage(null);
    setActionErrorMessage(friendlyErrorMessage(error, fallback));
    window.setTimeout(() => setActionErrorMessage((current) => current ? null : current), 6000);
  };

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesScrollRef = useRef<HTMLDivElement>(null);
  const messagesRequestInFlightRef = useRef(false);
  const refreshAfterMessagesRequestRef = useRef(false);
  const playedReceiptRequestsRef = useRef(new Set<string>());

  const requestPlayedReceipt = (message: WhatsAppMessageItem) => {
    if (message.direction !== "INBOUND" || !token || playedReceiptRequestsRef.current.has(message.id)) return;
    playedReceiptRequestsRef.current.add(message.id);
    void markLeadWhatsAppMessagesPlayed(token, leadId, [message.id]).catch(() => {
      playedReceiptRequestsRef.current.delete(message.id);
    });
  };
  const stickToBottomRef = useRef(false);

  const scrollToBottom = () => {
    const scroll = messagesScrollRef.current;
    if (scroll) scroll.scrollTop = scroll.scrollHeight;
  };

  useEffect(() => setShowCrmPanel(false), [leadId]);
  useEffect(() => setPendingVoiceNote(null), [leadId]);
  useEffect(() => { pendingVoiceNoteRef.current = pendingVoiceNote; }, [pendingVoiceNote]);
  useEffect(() => {
    return () => {
      if (pendingVoiceNote?.src.startsWith("blob:")) URL.revokeObjectURL(pendingVoiceNote.src);
    };
  }, [pendingVoiceNote?.src, leadId]);
  useEffect(() => {
    setActiveInsight(null);
    setActiveInsightLeadId(null);
    dismissedInsightIdsRef.current.clear();
  }, [leadId]);

  useEffect(() => {
    if (!isOpen || !token || !leadId) return;
    setMessages([]);
    setHasOlderMessages(false);
    setOlderCursorId(null);
    if (defaultSenderForLeadRef.current !== leadId) {
      defaultSenderForLeadRef.current = "";
      autoHistoryRequestedRef.current = "";
      setLeadDetail(null);
      setSelectedSenderId("");
      setTeamSessions([]);
    }
    loadMessages();
    loadTeamSessions();
    loadTemplates();
    loadLeadInfo();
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
      if (message?.leadId !== leadId) return;
      if (message.direction === "INBOUND") onRefreshLead?.();
      const needsSignedMedia = Boolean(
        (message.mediaUrl?.startsWith("/api/v2/crm/whatsapp/media/") && !message.mediaUrl.includes("signature="))
        || (message.videoThumbnailUrl?.startsWith("/api/v2/crm/whatsapp/media/") && !message.videoThumbnailUrl.includes("signature=")),
      );
      if (message.id && message.timestamp && !needsSignedMedia && filterUserId === "ALL") {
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
      if (event?.leadId && event.leadId !== leadId) return;
      scheduleQueueRefresh();
    };
    const refreshStatus = (event: { leadId?: string; messageId?: string; whatsappMsgId?: string; status?: WhatsAppMessageItem["status"]; isRead?: boolean }) => {
      if (event?.leadId && event.leadId !== leadId) return;
      if (!event?.messageId && !event?.whatsappMsgId) return;
      setMessages((current) => current.map((message) => {
        if (message.id !== event.messageId && (!event.whatsappMsgId || message.whatsappMsgId !== event.whatsappMsgId)) return message;
        return { ...message, ...(event.status ? { status: event.status } : {}), ...(event.isRead != null ? { isRead: event.isRead } : {}) };
      }));
    };
    const handleMessageUpdated = (event: { leadId?: string; messageId?: string; content?: string; editedAt?: string; deletedAt?: string; status?: WhatsAppMessageItem["status"]; videoThumbnailUrl?: string }) => {
      if (event?.leadId && event.leadId !== leadId) return;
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
  }, [isOpen, token, leadId, filterUserId, onRefreshLead]);

  useEffect(() => {
    if (!stickToBottomRef.current) return;
    stickToBottomRef.current = false;
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (!isOpen || !leadDetail || !teamSessions.length || defaultSenderForLeadRef.current === leadId) return;
    const preferredAssignee = [...(leadDetail.contributors || [])]
      .sort((a, b) => Number(b.percentage) - Number(a.percentage))[0]?.userId;
    const connected = teamSessions.filter((session) => session.status === "CONNECTED");
    const defaultSession = connected.find((session) => session.userId === preferredAssignee)
      || connected.find((session) => session.userId === currentUser?.id)
      || connected[0];
    if (defaultSession) setSelectedSenderId(defaultSession.userId);
    defaultSenderForLeadRef.current = leadId;
  }, [isOpen, leadId, leadDetail, teamSessions, currentUser?.id]);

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
    if (messagesRequestInFlightRef.current) {
      if (silent) refreshAfterMessagesRequestRef.current = true;
      return;
    }
    messagesRequestInFlightRef.current = true;
    if (!silent) setLoading(true);
    try {
      const res = await getLeadWhatsAppMessages(token, {
        leadId,
        userId: filterUserId !== "ALL" ? filterUserId : undefined,
        limit: 20,
        order: "desc",
      });
      const unreadIds = res.messages
        .filter((message) => message.direction === "INBOUND" && !message.isRead)
        .map((message) => message.id);
      if (unreadIds.length) {
        void markLeadWhatsAppMessagesRead(token, leadId, unreadIds).catch(() => undefined);
      }
      const newestFirst = res.messages.map((message) =>
        unreadIds.includes(message.id) ? { ...message, isRead: true } : message,
      );
      const pendingVoice = pendingVoiceNoteRef.current;
      if (pendingVoice && res.messages.some((message) =>
        message.direction === "OUTBOUND"
        && message.messageType === "audio"
        && message.userId === (selectedSenderId || undefined)
        && new Date(message.timestamp).getTime() >= pendingVoice.startedAt - 60_000,
      )) {
        URL.revokeObjectURL(pendingVoice.src);
        pendingVoiceNoteRef.current = null;
        setPendingVoiceNote(null);
      }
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

      const latestInboundWithInsight = newestFirst.find((message) =>
        message.direction === "INBOUND"
        && message.aiInsight?.reviewStatus === "PENDING_REVIEW"
        && message.aiInsight.messageId === message.id
        && !dismissedInsightIdsRef.current.has(message.aiInsight.id)
        && (!message.aiInsight.leadId || message.aiInsight.leadId === leadId),
      );
      if (!silent || !activeInsight) {
        setActiveInsight(latestInboundWithInsight?.aiInsight || null);
        setActiveInsightLeadId(latestInboundWithInsight ? leadId : null);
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
    if (!token || !leadId || !hasOlderMessages || loadingOlderMessages || messagesRequestInFlightRef.current) return;
    const cursorId = olderCursorId || messages[0]?.id;
    const scroll = messagesScrollRef.current;
    if (!cursorId || !scroll) return;
    const previousHeight = scroll.scrollHeight;
    setLoadingOlderMessages(true);
    messagesRequestInFlightRef.current = true;
    try {
      const res = await getLeadWhatsAppMessages(token, {
        leadId,
        userId: filterUserId !== "ALL" ? filterUserId : undefined,
        limit: 50,
        order: "desc",
        cursorId,
      });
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
      setActionSuccessMessage("Couldn’t load earlier messages. Please try again.");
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
    } catch (err) {
      // Handle error
    }
  };

  const loadTemplates = async () => {
    if (!token) return;
    setTemplatesLoading(true);
    setTemplatesError(false);
    try {
      const data = await getWhatsAppTemplates(token);
      setTemplates(data);
    } catch (err) {
      setTemplatesError(true);
    } finally {
      setTemplatesLoading(false);
    }
  };

  const toggleTemplateDropdown = () => {
    const nextOpen = !showTemplateDropdown;
    setShowTemplateDropdown(nextOpen);
    if (nextOpen) void loadTemplates();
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
      showActionError(err, "Failed to update lead status");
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
      showActionError(err, "Failed to set follow-up date");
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
      const movedToContacted = leadStatus === "NEW";
      setQuickNote("");
      setActionSuccessMessage(movedToContacted
        ? "Note recorded. Lead moved to Contacted after this WhatsApp activity."
        : "Note recorded to Lead Timeline!");
      setTimeout(() => setActionSuccessMessage(null), 3000);
      loadLeadInfo();
    } catch (err: any) {
      showActionError(err, "Failed to log activity");
    } finally {
      setUpdatingCrm(false);
    }
  };

  // ── Messaging & Pre-recorded Media ─────────────────────────────

  const isRecentlySent = (payload: { text: string; mediaUrl?: string; mediaType?: string; caption?: string }) => {
    const cutoff = Date.now() - 24 * 60 * 60 * 1000;
    const text = payload.text.trim().toLowerCase();
    const caption = payload.caption?.trim().toLowerCase();
    return messages.some((message) => {
      if (message.direction !== "OUTBOUND" || new Date(message.timestamp).getTime() < cutoff) return false;
      return (!!text && message.content.trim().toLowerCase() === text)
        || (!!payload.mediaUrl && message.mediaUrl === payload.mediaUrl)
        || (!!payload.mediaType && message.messageType === payload.mediaType && !!caption && message.caption?.trim().toLowerCase() === caption);
    });
  };

  const handleSendMessage = async (
    customPayload?: { text: string; mediaUrl?: string; mediaType?: string; audioMode?: "voice" | "file"; caption?: string },
    confirmDuplicate = false,
  ) => {
    if (!token) return;
    const textToSend = customPayload?.text || inputMessage.trim();
    if (!textToSend && !customPayload?.mediaUrl) return;
    const outgoing = { ...customPayload, text: textToSend };
    if (!confirmDuplicate && isRecentlySent(outgoing)) {
      setDuplicateWarning({ title: customPayload?.mediaType === "audio" ? "voice note" : "message", onConfirm: () => { void handleSendMessage(customPayload, true); } });
      return;
    }

    setSending(true);
    waPresence.stopPresence();
    try {
      await sendWhatsAppMessage(token, {
        leadId,
        text: textToSend,
        mediaUrl: customPayload?.mediaUrl,
        mediaType: customPayload?.mediaType,
        audioMode: customPayload?.audioMode,
        caption: customPayload?.caption,
        preferredUserId: selectedSenderId || undefined,
        quotedMessageId: replyTo?.id,
        confirmDuplicate,
      });
      if (!customPayload) setInputMessage("");
      setReplyTo(null);
      loadMessages(true);
    } catch (err: any) {
      if (!confirmDuplicate && err?.code === "409") {
        setDuplicateWarning({ title: customPayload?.mediaType === "audio" ? "voice note" : "message", onConfirm: () => { void handleSendMessage(customPayload, true); } });
        return;
      }
      showActionError(err, "Failed to send message. Please ensure a WhatsApp session is connected.");
    } finally {
      setSending(false);
    }
  };

  const handleRetryFailedMessage = async (messageId: string) => {
    if (!token || retryingMessageId) return;
    setRetryingMessageId(messageId);
    try {
      await retryWhatsAppMessage(token, messageId);
      loadMessages(true);
    } catch (err: any) {
      showActionError(err, "Message couldn't be queued for retry. Refresh chat and check delivery status.");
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
      showActionError(error, "WhatsApp could not update this message. Check account connection and message age.");
    }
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
      showActionError(err, "Failed to sync chat history");
    } finally {
      setSyncingHistory(false);
    }
  };

  useEffect(() => {
    if (!isOpen || !token || !leadId || loading || messages.length > 0) return;
    if (!teamSessions.some((session) => session.status === "CONNECTED")) return;
    if (autoHistoryRequestedRef.current === leadId) return;
    autoHistoryRequestedRef.current = leadId;
    void syncLeadWhatsAppHistory(token, leadId).then((result) => {
      setActionSuccessMessage(result.message);
      setTimeout(() => setActionSuccessMessage(null), 5000);
      if (result.success) setTimeout(() => loadMessages(true), 3000);
    }).catch(() => {
      setActionSuccessMessage("Earlier WhatsApp history could not be restored. New messages will continue syncing here.");
      setTimeout(() => setActionSuccessMessage(null), 5000);
    });
  }, [isOpen, token, leadId, loading, messages.length, teamSessions]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];
      const mimeType = MediaRecorder.isTypeSupported("audio/ogg; codecs=opus")
        ? "audio/ogg; codecs=opus"
        : MediaRecorder.isTypeSupported("audio/webm; codecs=opus")
        ? "audio/webm; codecs=opus"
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
      showActionError(err, "Microphone unavailable. Check browser permission and try again.");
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

  const deliverVoice = async (
    blob: Blob,
    mimeType: string,
    confirmDuplicate = false,
    optimistic?: { src: string; startedAt: number },
  ) => {
    if (!token) return;
    const preview = optimistic || { src: URL.createObjectURL(blob), startedAt: Date.now() };
    setPendingVoiceNote({ ...preview, blob, mimeType, status: "uploading" });
    stickToBottomRef.current = true;
    setSending(true);
    try {
      const ext = mimeType.includes("webm") ? "webm" : "ogg";
      const uploaded = await uploadWhatsAppMedia(token, blob, `voice-${Date.now()}.${ext}`);
      await sendWhatsAppMessage(token, {
        leadId,
        text: "",
        mediaUrl: uploaded.url,
        mediaType: "audio",
        audioMode: "voice",
        caption: "Voice Note",
        recordedLive: true,
        preferredUserId: selectedSenderId || undefined,
        quotedMessageId: replyTo?.id,
        confirmDuplicate,
      });
      setPendingVoiceNote((current) => current?.src === preview.src ? { ...current, status: "queued" } : current);
      setReplyTo(null);
      void loadMessages(true);
      setActionSuccessMessage("Voice note queued. Sending through your WhatsApp account.");
      setTimeout(() => setActionSuccessMessage(null), 3000);
    } catch (err: any) {
      if (!confirmDuplicate && err?.code === "409") {
        setDuplicateWarning({
          title: "voice note",
          onConfirm: () => { void deliverVoice(blob, mimeType, true, preview); },
        });
        setPendingVoiceNote((current) => current?.src === preview.src ? null : current);
        URL.revokeObjectURL(preview.src);
        return;
      }
      setPendingVoiceNote((current) => current?.src === preview.src ? { ...current, status: "failed" } : current);
      showActionError(err, "Failed to send voice note");
    } finally {
      waPresence.stopPresence();
      setSending(false);
      setRecordingSeconds(0);
      audioChunksRef.current = [];
    }
  };

  const stopAndSendRecording = async () => {
    if (!mediaRecorderRef.current || !token) return;
    const recorder = mediaRecorderRef.current;

    recorder.onstop = async () => {
      if (recordingStartedAtRef.current != null) {
        setRecordingSeconds(Math.floor((performance.now() - recordingStartedAtRef.current) / 1000));
      }
      if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
      recorder.stream.getTracks().forEach((t) => t.stop());
      setIsRecording(false);

      const mimeType = recorder.mimeType || "audio/ogg";
      const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });
      if (audioBlob.size < 500) {
        showActionError(null, "Record a little longer before sending.");
        return;
      }

      if (isRecentlySent({ text: "", mediaType: "audio", caption: "Voice Note" })) {
        setDuplicateWarning({ title: "voice note", onConfirm: () => { void deliverVoice(audioBlob, mimeType, true); } });
      } else {
        void deliverVoice(audioBlob, mimeType);
      }
    };

    recorder.stop();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 25 * 1024 * 1024) {
        showActionError(null, "File must be 25 MB or smaller.");
        return;
      }
      setAttachedFile(file);
    }
  };

  const handleSendAttachedFile = async (confirmDuplicate = false) => {
    if (!token || !attachedFile || sending) return;
    const duplicateText = inputMessage.trim() || attachedFile.name;
    const duplicateMediaType = attachedFile.type.startsWith("audio/") ? "audio"
      : attachedFile.type.startsWith("image/") ? "image"
      : attachedFile.type.startsWith("video/") ? "video" : "document";
    if (!confirmDuplicate && isRecentlySent({ text: duplicateText, mediaType: duplicateMediaType, caption: duplicateText })) {
      setDuplicateWarning({ title: "attachment", onConfirm: () => { void handleSendAttachedFile(true); } });
      return;
    }
    setSending(true);
    waPresence.stopPresence();
    setUploadingMedia(true);
    try {
      const uploaded = await uploadWhatsAppMedia(token, attachedFile);
      await sendWhatsAppMessage(token, {
        leadId,
        text: inputMessage.trim() || uploaded.originalName,
        mediaUrl: uploaded.url,
        mediaType: uploaded.mediaType,
          fileName: uploaded.originalName,
        caption: inputMessage.trim() || uploaded.originalName,
        preferredUserId: selectedSenderId || undefined,
        quotedMessageId: replyTo?.id,
        confirmDuplicate,
      });

      setAttachedFile(null);
      setInputMessage("");
      setReplyTo(null);
      loadMessages(true);
      setActionSuccessMessage(`Attachment "${uploaded.originalName}" sent!`);
      setTimeout(() => setActionSuccessMessage(null), 3500);
    } catch (err: any) {
      if (!confirmDuplicate && err?.code === "409") {
        setDuplicateWarning({ title: "attachment", onConfirm: () => { void handleSendAttachedFile(true); } });
        return;
      }
      showActionError(err, "Failed to send attachment");
    } finally {
      setSending(false);
      setUploadingMedia(false);
    }
  };

  const handleSelectTemplate = (template: WhatsAppTemplateItem) => {
    let body = template.body || template.items?.flatMap((group) => group.variants).find((variant) => variant.type === "text")?.content || "";
    if (!body.trim()) return;
    body = body.split("{{leadName}}").join(leadName);
    body = body.split("{{madrasaName}}").join(leadName);
    body = body.split("{{district}}").join(district || "");
    body = body.split("{{contactName}}").join(primaryContact?.name || "Respected Usthad");
    body = body.split("{{sadrName}}").join(primaryContact?.name || "Respected Usthad");
    body = body.split("{{agentName}}").join(currentUser?.name || "Academic Representative");

    setInputMessage(body);
    setShowTemplateDropdown(false);
  };

  const handleQueueTemplate = async (template: WhatsAppTemplateItem, confirmDuplicate = false) => {
    if (!token) return;
    const variables: Record<string, string> = {
      "{{leadName}}": leadName || "",
      "{{madrasaName}}": leadName || "",
      "{{district}}": district || "",
      "{{place}}": "",
      "{{contactName}}": primaryContact?.name || "Respected Usthad",
      "{{sadrName}}": primaryContact?.name || "Respected Usthad",
      "{{phone}}": primaryPhone,
      "{{agentName}}": currentUser?.name || "Academic Representative",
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
    try {
      await sendWhatsAppBundle(token, {
        leadId,
        preferredUserId: selectedSenderId || undefined,
        bundleTitle: template.title,
        confirmDuplicate,
        items,
      });
      setShowTemplateDropdown(false);
      setActionSuccessMessage(`“${template.title}” queued. Messages will send in order.`);
      loadMessages(true);
    } catch (err: any) {
      if (!confirmDuplicate && err?.code === "409") {
        setDuplicateWarning({ title: template.title, onConfirm: () => { void handleQueueTemplate(template, true); } });
        return;
      }
      showActionError(err, "Preset could not be queued. Check your WhatsApp connection and try again.");
    }
  };

  const handleTriggerAiAnalysis = async (messageId: string) => {
    if (!token) return;
    setAnalyzingMessageId(messageId);
    try {
      const insight = await analyzeWhatsAppMessageWithAi(token, messageId);
      if (insight.messageId !== messageId || (insight.leadId && insight.leadId !== leadId)) {
        showActionError(null, "Suggestion could not be matched to this conversation. Please try again.");
        return;
      }
      setActiveInsight(insight);
      setActiveInsightLeadId(leadId);
      dismissedInsightIdsRef.current.delete(insight.id);
      loadMessages(true);
    } catch (err: any) {
      showActionError(err, "AI Analysis failed");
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
      showActionError(err, "Failed to approve reply");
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
      showActionError(err, "Failed to update lead status");
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/60 backdrop-blur-xs flex justify-end animate-in fade-in duration-150">

      <div className="relative bg-white w-full max-w-5xl h-full shadow-2xl flex flex-col md:flex-row border-l border-gray-200 overflow-hidden">
        
        {/* Main WhatsApp Conversation Column */}
        <div className="flex-1 flex flex-col h-full min-h-0 min-w-0 border-r border-gray-200">
          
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
                {(() => {
                  const presenceLabel = formatContactPresenceLabel(remotePresence);
                  if (presenceLabel) {
                    return (
                      <p className={`text-xs mt-0.5 truncate font-medium ${presenceLabel.active ? "text-emerald-400" : "text-gray-400"}`}>
                        {presenceLabel.text}
                      </p>
                    );
                  }
                  return (
                    <p className="text-xs text-gray-400 mt-0.5 truncate">
                      {primaryContact ? `${primaryContact.name || "Contact"} (${primaryPhone || "No phone"})` : "WhatsApp Timeline"}
                    </p>
                  );
                })()}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowCrmPanel(!showCrmPanel)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 ${
                  showCrmPanel ? "bg-emerald-600 text-white" : "bg-white/10 text-gray-300 hover:text-white"
                }`}
                title="Toggle CRM Management Panel"
                aria-label="Toggle CRM management panel"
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
          {actionErrorMessage && (
            <div role="alert" className="p-2.5 bg-rose-50 border-b border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2 px-4">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span className="flex-1">{actionErrorMessage}</span>
              <button type="button" onClick={() => setActionErrorMessage(null)} aria-label="Dismiss error" className="p-1 rounded hover:bg-rose-100"><X className="w-3.5 h-3.5" /></button>
            </div>
          )}

          {/* Conversation History Stream */}
          <div
            ref={messagesScrollRef}
            onScroll={(event) => {
              if (event.currentTarget.scrollTop < 80) void loadOlderMessages();
            }}
            className="flex-1 p-4 overflow-y-auto space-y-3 bg-[#efeae2]"
          >
            {loadingOlderMessages && <p className="text-center text-[11px] text-gray-500">Loading earlier messages…</p>}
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

            {messagesLoadError && (
              <div role="alert" className="flex items-center justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                <span>Couldn’t load messages. Check your connection and try again.</span>
                <button type="button" onClick={() => void loadMessages()} className="font-bold underline">Retry</button>
              </div>
            )}

            {loading ? (
              <div className="py-20 flex flex-col items-center justify-center text-gray-400 space-y-2">
                <RefreshCw className="w-5 h-5 animate-spin text-emerald-600" />
                <p className="text-xs">Loading conversation history...</p>
              </div>
            ) : messages.length === 0 && !pendingVoiceNote ? (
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
                      <div className="text-[10px] text-gray-500 font-medium mb-1 flex items-center gap-1 mr-1">
                        <User className="w-3 h-3 text-emerald-600" />
                        <span>Sent by {msg.user?.name || "Team Member"}</span>
                      </div>
                    )}

                    <div
                      className={`max-w-[85%] rounded-2xl p-3 shadow-2xs space-y-1.5 ${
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

                      {/* Media Display */}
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
                        <p className="text-xs whitespace-pre-wrap leading-relaxed">{msg.content}</p>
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
                            {msg.status === "UNKNOWN" ? <AlertCircle className="w-3 h-3 text-amber-600" /> :
                              msg.status === "FAILED" ? <AlertCircle className="w-3 h-3 text-rose-600" /> :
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
                    {activeInsight && activeInsightLeadId === leadId && activeInsight.messageId === msg.id && msg.leadId === leadId && (
                      <WhatsAppAiInsightCard
                        insight={activeInsight}
                        sourceText={msg.content || msg.caption || `[${msg.messageType}]`}
                        onDismiss={() => { dismissedInsightIdsRef.current.add(activeInsight.id); setActiveInsight(null); setActiveInsightLeadId(null); }}
                        onUseReply={setInputMessage}
                        onApproveReply={handleApproveReply}
                        onApplyStatus={handleApplyStatus}
                      />
                    )}
                  </div>
                );
              })
            )}
            {pendingVoiceNote && (
              <div className="flex flex-col items-end" role="status" aria-live="polite">
                <div className="max-w-[85%] rounded-2xl rounded-br-xs bg-[#d9fdd3] p-3 text-[#111b21] shadow-2xs">
                  <WhatsAppVoiceNote src={pendingVoiceNote.src} outbound label="Voice message" className="py-1" />
                  <div className="mt-1 flex items-center justify-between gap-3 text-[10px] text-gray-600">
                    <span>{pendingVoiceNote.status === "uploading" ? "Uploading voice note…" : pendingVoiceNote.status === "queued" ? "Queued · sending now" : "Not sent"}</span>
                    {pendingVoiceNote.status === "failed" && (
                      <button type="button" onClick={() => void deliverVoice(pendingVoiceNote.blob, pendingVoiceNote.mimeType, true, pendingVoiceNote)} className="font-bold text-emerald-800 underline">Try again</button>
                    )}
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Preset Templates Selector Dropdown */}
          {showTemplateDropdown && (
            <div className="p-3 bg-white border-t border-gray-200 shadow-lg max-h-48 overflow-y-auto space-y-1.5 animate-in slide-in-from-bottom-2">
              <div className="flex items-center justify-between pb-1 border-b border-gray-100">
                <span className="text-xs font-bold text-gray-700">Message templates</span>
                <button onClick={() => setShowTemplateDropdown(false)} className="text-gray-400 hover:text-gray-600 text-xs">
                  Close
                </button>
              </div>
              {templatesLoading ? <p role="status" className="p-2 text-xs text-gray-500">Loading templates…</p> : templatesError ? <p role="alert" className="p-2 text-xs text-rose-700">Templates couldn't load. <button onClick={() => void loadTemplates()} className="font-bold underline">Try again</button></p> : templates.length === 0 ? <p className="p-2 text-xs text-gray-500">No reusable templates yet. Create one in Presets &amp; Message Sequences.</p> : templates.map((tpl) => {
                const canSend = Boolean(tpl.items?.length || tpl.body || tpl.mediaUrl);
                const textPreview = tpl.body || tpl.items?.flatMap((group) => group.variants).find((variant) => variant.type === "text")?.content;
                const count = tpl.items?.length || (canSend ? 1 : 0);
                return (
                <div key={tpl.id} className="group flex items-center gap-2 rounded-xl border border-gray-100 bg-gray-50/70 hover:bg-emerald-50 hover:border-emerald-200 transition-colors p-2">
                  <button
                    type="button"
                    disabled={sending || !canSend}
                    onClick={() => void handleQueueTemplate(tpl)}
                    className="flex-1 min-w-0 text-left flex items-center justify-between gap-2 disabled:opacity-40 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-xs text-gray-900 truncate">{tpl.title}</span>
                        {count > 0 && (
                          <span className="shrink-0 rounded-full bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                            {count} {count === 1 ? "msg" : "msgs"}
                          </span>
                        )}
                      </div>
                      {textPreview && <div className="text-[11px] text-gray-500 truncate mt-0.5">{textPreview}</div>}
                    </div>
                    <span className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white group-hover:bg-emerald-700">
                      <Send className="w-3 h-3" /> Send
                    </span>
                  </button>
                  {textPreview && (
                    <button
                      type="button"
                      onClick={() => handleSelectTemplate(tpl)}
                      title="Insert text into composer"
                      className="shrink-0 rounded-lg border border-gray-200 bg-white px-2 py-1 text-[10px] font-medium text-gray-600 hover:text-emerald-700 hover:border-emerald-300"
                    >
                      Edit
                    </button>
                  )}
                </div>
                );
              })}
            </div>
          )}

          {/* Composer */}
          <div className="p-3 bg-white border-t border-gray-200 space-y-2">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept="*/*"
              className="hidden"
            />

            {remotePresence.length > 0 && (
              <div className="min-h-4 text-[11px] text-emerald-700 font-medium" role="status" aria-live="polite">
                {remotePresence.slice(0, 2).map((presence) => (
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
                      onClick={toggleTemplateDropdown}
                      className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1 rounded-lg flex items-center gap-1.5 transition-colors border border-emerald-200"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Templates</span>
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
                    Cold outreach: max 25 unique contacts per 24h; recent replies exempt
                  </span>
                </div>

                <div className="flex gap-2 items-end">
                  <textarea
                    rows={2}
                    value={inputMessage}
                    onChange={(e) => {
                      setInputMessage(e.target.value);
                      waPresence.notifyTyping(e.target.value.trim().length > 0);
                    }}
                    onBlur={waPresence.stopPresence}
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
          <div className="absolute inset-x-0 bottom-0 z-20 max-h-[55vh] w-full overflow-y-auto rounded-t-2xl border border-gray-200 bg-gray-50 p-4 shadow-2xl space-y-4 md:static md:max-h-none md:h-full md:w-80 md:shrink-0 md:rounded-none md:border-l md:border-t-0 md:shadow-none">
            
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
      {duplicateWarning && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/60" role="alertdialog" aria-modal="true" aria-labelledby="duplicate-message-title">
          <div className="max-w-sm w-full rounded-2xl bg-white p-5 shadow-2xl space-y-3">
            <h3 id="duplicate-message-title" className="font-bold text-sm text-amber-800">Possible duplicate {duplicateWarning.title}</h3>
            <p className="text-xs text-gray-600">Similar content was sent to this lead within 24 hours. Review conversation before confirming, to avoid sending unwanted repeats.</p>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setDuplicateWarning(null)} className="px-3 py-1.5 rounded-lg text-xs text-gray-600 hover:bg-gray-100">Cancel</button>
              <button type="button" onClick={() => { const confirm = duplicateWarning.onConfirm; setDuplicateWarning(null); confirm(); }} className="px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-600 text-white hover:bg-amber-700">Send anyway</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
