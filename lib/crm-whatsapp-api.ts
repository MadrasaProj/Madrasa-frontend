import { apiFetch } from "@/lib/fetch";

const API_ORIGIN = import.meta.env.VITE_API_ORIGIN ?? "http://localhost:3000";
const API_BASE_PATH = import.meta.env.VITE_API_BASE_PATH ?? "/api/v2";
const API_BASE = `${API_ORIGIN}${API_BASE_PATH}`;

export function getWhatsAppMediaUrl(pathOrUrl?: string | null): string {
  if (!pathOrUrl) return "";
  if (pathOrUrl.startsWith("http://") || pathOrUrl.startsWith("https://") || pathOrUrl.startsWith("blob:") || pathOrUrl.startsWith("data:")) {
    return pathOrUrl;
  }
  return `${API_ORIGIN}${pathOrUrl}`;
}

export function getWhatsAppMediaDownloadUrl(pathOrUrl?: string | null): string {
  if (!pathOrUrl) return "";
  if (!pathOrUrl.startsWith("/api/v2/crm/whatsapp/media/")) return getWhatsAppMediaUrl(pathOrUrl);
  const [pathname, query = ""] = pathOrUrl.split("?", 2);
  const params = new URLSearchParams(query);
  params.set("download", "1");
  return `${API_ORIGIN}${pathname}?${params.toString()}`;
}

function getJson<T>(path: string, token: string): Promise<T> {
  return apiFetch<T>(`${API_BASE}${path}`, token);
}

function mutateJson<T>(
  method: "POST" | "PATCH" | "PUT" | "DELETE",
  path: string,
  body: unknown,
  token: string,
): Promise<T> {
  return apiFetch<T>(`${API_BASE}${path}`, token, {
    method,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

// ── Types ────────────────────────────────────────────────────────

export interface WhatsAppSessionStatus {
  status: "DISCONNECTED" | "CONNECTING" | "QR_READY" | "CONNECTED" | "FAILED";
  phoneNumber: string | null;
  pushName: string | null;
  qrCode: string | null;
  lastConnectedAt: string | null;
}

export interface TeamSessionItem {
  id: string;
  userId: string;
  userName: string;
  userRole: string;
  phoneNumber: string | null;
  pushName: string | null;
  status: string;
  lastConnectedAt: string | null;
}

export interface WhatsAppMessageItem {
  id: string;
  leadId: string;
  contactId?: string | null;
  userId?: string | null;
  user?: { id: string; name: string; username: string } | null;
  contact?: { id: string; name: string; role: string; phone: string } | null;
  direction: "INBOUND" | "OUTBOUND";
  remoteJid: string;
  senderPhone: string;
  senderName?: string | null;
  messageType: string;
  audioMode?: "voice" | "file" | null;
  content: string;
  mediaUrl?: string | null;
  videoThumbnailUrl?: string | null;
  mediaDurationSeconds?: number | null;
  caption?: string | null;
  fileName?: string | null;
  whatsappMsgId?: string | null;
  status: "PENDING" | "SENDING" | "SENT" | "DELIVERED" | "READ" | "PLAYED" | "FAILED" | "UNKNOWN" | "DELETED";
  editedAt?: string | null;
  deletedAt?: string | null;
  whatsappReadReceiptAt?: string | null;
  whatsappPlayedRequestedAt?: string | null;
  whatsappPlayedReceiptAt?: string | null;
  retryCount?: number;
  isRead: boolean;
  quotedMessageId?: string | null;
  quotedMessage?: Pick<WhatsAppMessageItem, "id" | "direction" | "content" | "caption" | "messageType"> | null;
  timestamp: string;
  aiInsight?: AiInsightItem | null;
}

export interface AiInsightItem {
  id: string;
  messageId: string;
  leadId?: string | null;
  intent?: string | null;
  sentiment?: "POSITIVE" | "NEUTRAL" | "NEGATIVE" | null;
  summary?: string | null;
  suggestedReply?: string | null;
  suggestedTemplateId?: string | null;
  suggestedLeadStatus?: string | null;
  suggestedAction?: string | null;
  reviewStatus: "PENDING_REVIEW" | "APPROVED" | "REJECTED" | "AUTO_APPLIED";
}

export interface ConversationThreadItem {
  leadId: string;
  leadName: string;
  madrasaName?: string | null;
  uniqueId?: string | null;
  leadStatus: string;
  district: string;
  place: string;
  contacts: Array<{ id: string; name: string; phone: string; whatsapp?: string; role?: string }>;
  contributors: Array<{ user: { id: string; name: string }; role: string }>;
  lastMessage: {
    id: string;
    content: string;
    direction: "INBOUND" | "OUTBOUND";
    timestamp: string;
    isRead: boolean;
    user?: { id: string; name: string } | null;
  } | null;
}

export interface WhatsAppTemplateItem {
  id: string;
  title: string;
  category: string;
  body: string;
  mediaUrl?: string | null;
  mediaType?: string | null;
  audioMode?: "voice" | "file" | null;
  items?: WhatsAppTemplateMessageGroup[];
  createdAt: string;
}

export interface WhatsAppTemplateMessageVariant {
  type: "text" | "audio" | "image" | "video" | "document";
  content?: string;
  mediaUrl?: string | null;
  caption?: string | null;
  fileName?: string | null;
  audioMode?: "voice" | "file" | null;
}

export interface WhatsAppTemplateMessageGroup {
  replyToStepIndex?: number | null;
  variants: WhatsAppTemplateMessageVariant[];
}

export interface WhatsAppSequenceItem {
  id: string;
  title: string;
  description?: string | null;
  isActive: boolean;
  steps: Array<{
    id: string;
    stepOrder: number;
    delayHours: number;
    templateId?: string | null;
    customBody?: string | null;
    mediaUrl?: string | null;
  }>;
  enrollments?: Array<{ id: string; leadId: string; lead: { id: string; name: string; madrasaName?: string | null; uniqueId?: string | null } }>;
  _count?: { enrollments: number };
}

export interface UnansweredConversationItem {
  leadId: string;
  leadName: string;
  madrasaName?: string | null;
  uniqueId?: string | null;
  leadStatus: string;
  district: string;
  contributors: Array<{ user: { id: string; name: string }; role: string }>;
  contacts: Array<{ id: string; name: string; phone: string }>;
  lastInboundMessage: string;
  lastInboundTimestamp: string;
  elapsedHours: number;
  urgency: "HIGH" | "MEDIUM";
}

export interface BulkCampaignPayload {
  campaignTitle: string;
  targetStatus?: string;
  targetDistrict?: string;
  excludeInteractedLast24h?: boolean;
  templateVariants?: string[];
  templateIds?: string[];
  presetDeliveryMode?: "ALL_SELECTED" | "ONE_SELECTED";
  voiceNoteUrl?: string;
  documentUrl?: string;
  minDelaySeconds?: number;
  maxDelaySeconds?: number;
}

export interface BulkCampaignPreviewResponse {
  totalFound: number;
  qualifiedCount: number;
  excluded24hCount: number;
  coldRecipientLimit: number;
  coldRecipientsUsed: number;
  coldRecipientsRemaining: number;
  excludedColdLimitCount: number;
  responsiveCount: number;
  coldQualifiedCount: number;
  noPhoneCount: number;
  estimatedMinutes: number;
  sampleLeads: Array<{
    id: string;
    name: string;
    district: string;
    contactName?: string;
    phone: string;
    status: string;
  }>;
}

export interface BulkCampaignExecuteResponse {
  campaignId: string;
  message: string;
  totalLeads: number;
  estimatedDurationMinutes: number;
}

export interface ActiveCampaignProgress {
  id: string;
  title: string;
  totalLeads: number;
  processedCount: number;
  currentLeadName?: string;
  status: "RUNNING" | "COMPLETED" | "STOPPED";
  startedAt: string;
  completedAt?: string;
}

// ── API Methods ──────────────────────────────────────────────────

// Session Management
export function connectWhatsAppSession(token: string): Promise<{ status: string; qrCode?: string }> {
  return mutateJson("POST", "/crm/whatsapp/session/connect", {}, token);
}

export function getWhatsAppSessionStatus(token: string): Promise<WhatsAppSessionStatus> {
  return getJson<WhatsAppSessionStatus>("/crm/whatsapp/session/status", token);
}

export function disconnectWhatsAppSession(token: string): Promise<{ success: boolean; message: string }> {
  return mutateJson("POST", "/crm/whatsapp/session/disconnect", {}, token);
}

export function getTeamWhatsAppSessions(token: string): Promise<TeamSessionItem[]> {
  return getJson<TeamSessionItem[]>("/crm/whatsapp/sessions", token);
}

// Messages & Conversations
export function getWhatsAppConversations(
  token: string,
  params?: { search?: string; assignedUserId?: string; ownerScope?: "all" | "mine" | "others" | "unassigned"; responseState?: "all" | "replied" | "not_replied"; leadStatus?: string; interestLevel?: string; respondedFrom?: string; respondedTo?: string; sort?: "newest" | "oldest"; limit?: number; offset?: number }
): Promise<ConversationThreadItem[]> {
  const query = new URLSearchParams();
  const normalizeDateTime = (value: string) => value.includes("T") ? new Date(value).toISOString() : value;
  if (params?.search) query.set("search", params.search);
  if (params?.assignedUserId) query.set("assignedUserId", params.assignedUserId);
  if (params?.ownerScope && params.ownerScope !== "all") query.set("ownerScope", params.ownerScope);
  if (params?.responseState && params.responseState !== "all") query.set("responseState", params.responseState);
  if (params?.leadStatus) query.set("leadStatus", params.leadStatus);
  if (params?.interestLevel) query.set("interestLevel", params.interestLevel);
  if (params?.respondedFrom) query.set("respondedFrom", normalizeDateTime(params.respondedFrom));
  if (params?.respondedTo) query.set("respondedTo", normalizeDateTime(params.respondedTo));
  if (params?.sort) query.set("sort", params.sort);
  if (params?.limit) query.set("limit", String(params.limit));
  if (params?.offset) query.set("offset", String(params.offset));
  const qStr = query.toString();
  return getJson<ConversationThreadItem[]>(`/crm/whatsapp/conversations${qStr ? `?${qStr}` : ""}`, token);
}

export function getLeadWhatsAppMessages(
  token: string,
  params: { leadId?: string; userId?: string; direction?: string; search?: string; limit?: number; offset?: number; order?: "asc" | "desc"; cursorId?: string }
): Promise<{ messages: WhatsAppMessageItem[]; total: number; limit: number; offset: number; hasMore?: boolean; nextCursorId?: string | null }> {
  const query = new URLSearchParams();
  if (params.leadId) query.set("leadId", params.leadId);
  if (params.userId) query.set("userId", params.userId);
  if (params.direction) query.set("direction", params.direction);
  if (params.search) query.set("search", params.search);
  if (params.limit) query.set("limit", String(params.limit));
  if (params.offset) query.set("offset", String(params.offset));
  if (params.order) query.set("order", params.order);
  if (params.cursorId) query.set("cursorId", params.cursorId);
  return getJson(`/crm/whatsapp/messages?${query.toString()}`, token);
}

export function markLeadWhatsAppMessagesRead(
  token: string,
  leadId: string,
  messageIds: string[],
): Promise<{ markedRead: number; receiptsRequested: number }> {
  if (!messageIds.length) return Promise.resolve({ markedRead: 0, receiptsRequested: 0 });
  return mutateJson("POST", `/crm/whatsapp/messages/read/${encodeURIComponent(leadId)}`, { messageIds }, token);
}

export function retryWhatsAppMessage(token: string, messageId: string): Promise<{ success: boolean; status: string }> {
  return mutateJson("POST", `/crm/whatsapp/messages/${encodeURIComponent(messageId)}/retry`, {}, token);
}

export function actOnWhatsAppMessage(token: string, messageId: string, action: "EDIT" | "DELETE_EVERYONE" | "DELETE_FOR_ME", text?: string): Promise<{ success: boolean; message?: WhatsAppMessageItem }> {
  return mutateJson("POST", `/crm/whatsapp/messages/${encodeURIComponent(messageId)}/action`, { action, text }, token);
}

export function markLeadWhatsAppMessagesPlayed(
  token: string,
  leadId: string,
  messageIds: string[],
): Promise<{ receiptsRequested: number }> {
  if (!messageIds.length) return Promise.resolve({ receiptsRequested: 0 });
  return mutateJson("POST", `/crm/whatsapp/messages/played/${encodeURIComponent(leadId)}`, { messageIds }, token);
}

export async function uploadWhatsAppMedia(
  token: string,
  file: File | Blob,
  filename?: string
): Promise<{
  url: string;
  filename: string;
  mediaType: "text" | "audio" | "document" | "video" | "image";
  originalName: string;
  mimetype: string;
  size: number;
}> {
  const formData = new FormData();
  if (file instanceof File) {
    formData.append("file", file);
  } else {
    formData.append("file", file, filename || "voice-recording.ogg");
  }

  const res = await fetch(`${API_BASE}/crm/whatsapp/upload`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "Upload failed");
    throw new Error(errText || "Failed to upload WhatsApp media");
  }

  return res.json();
}

export function syncLeadWhatsAppHistory(
  token: string,
  leadId: string
): Promise<{ success: boolean; message: string }> {
  return mutateJson("POST", `/crm/whatsapp/sync-chat/${leadId}`, {}, token);
}

export function sendWhatsAppMessage(
  token: string,
  payload: {
    leadId: string;
    contactId?: string;
    recipientPhone?: string;
    text: string;
    preferredUserId?: string;
    confirmDuplicate?: boolean;
    mediaUrl?: string;
    mediaType?: string;
    audioMode?: "voice" | "file";
    recordedLive?: boolean;
    caption?: string;
      fileName?: string;
    quotedMessageId?: string;
  }
): Promise<WhatsAppMessageItem> {
  return mutateJson("POST", "/crm/whatsapp/send", payload, token);
}

export function updateWhatsAppPresence(
  token: string,
  payload: { leadId: string; preferredUserId?: string; state: "composing" | "recording" | "paused" },
): Promise<{ sent: boolean; teamNotified?: boolean; state?: string; reason?: string }> {
  return mutateJson("POST", "/crm/whatsapp/presence", payload, token);
}

export function subscribeWhatsAppPresence(
  token: string,
  payload: { leadId: string; preferredUserId?: string },
): Promise<{ subscribed: boolean; cached?: boolean; reason?: string }> {
  return mutateJson("POST", "/crm/whatsapp/presence/subscribe", payload, token);
}

export function sendWhatsAppBundle(
  token: string,
  payload: {
    leadId: string;
    contactId?: string;
    recipientPhone?: string;
    preferredUserId?: string;
    sendAt?: string;
    templateId?: string;
    bundleTitle: string;
    confirmDuplicate?: boolean;
    items: Array<{
      type: "text" | "audio" | "image" | "document" | "video";
      content: string;
      mediaUrl?: string;
      caption?: string;
      fileName?: string;
      audioMode?: "voice" | "file";
      variants?: string[];
      replyToStepIndex?: number;
    }>;
  }
): Promise<{ success: boolean; message: string; firstMessage: WhatsAppMessageItem; messageIds?: string[] }> {
  return mutateJson("POST", "/crm/whatsapp/send-bundle", payload, token);
}

// Templates & Presets
export function getWhatsAppTemplates(token: string, category?: string): Promise<WhatsAppTemplateItem[]> {
  const query = category ? `?category=${encodeURIComponent(category)}` : "";
  return getJson<WhatsAppTemplateItem[]>(`/crm/whatsapp/templates${query}`, token);
}

export function createWhatsAppTemplate(
  token: string,
  payload: { title: string; category?: string; body?: string; mediaUrl?: string; mediaType?: string; audioMode?: "voice" | "file"; items?: WhatsAppTemplateMessageGroup[] }
): Promise<WhatsAppTemplateItem> {
  return mutateJson("POST", "/crm/whatsapp/templates", payload, token);
}

export function updateWhatsAppTemplate(
  token: string,
  id: string,
  payload: { title?: string; category?: string; body?: string; mediaUrl?: string | null; mediaType?: string | null; audioMode?: "voice" | "file" | null; items?: WhatsAppTemplateMessageGroup[] }
): Promise<WhatsAppTemplateItem> {
  return mutateJson("PATCH", `/crm/whatsapp/templates/${encodeURIComponent(id)}`, payload, token);
}

export function deleteWhatsAppTemplate(token: string, id: string): Promise<void> {
  return mutateJson("DELETE", `/crm/whatsapp/templates/${encodeURIComponent(id)}`, undefined, token);
}

export function previewWhatsAppTemplate(
  token: string,
  payload: { leadId: string; templateId?: string; customBody?: string }
): Promise<{
  leadId: string;
  leadName: string;
  interpolatedBody: string;
  mediaUrl: string | null;
  recipientContact: { name?: string; phone?: string } | null;
}> {
  return mutateJson("POST", "/crm/whatsapp/templates/preview", payload, token);
}

// Sequences
export function getWhatsAppSequences(token: string): Promise<WhatsAppSequenceItem[]> {
  return getJson<WhatsAppSequenceItem[]>("/crm/whatsapp/sequences", token);
}

export function createWhatsAppSequence(
  token: string,
  payload: {
    title: string;
    description?: string;
    steps: Array<{
      stepOrder: number;
      delayHours: number;
      templateId?: string;
      customBody?: string;
      mediaUrl?: string;
    }>;
  }
): Promise<WhatsAppSequenceItem> {
  return mutateJson("POST", "/crm/whatsapp/sequences", payload, token);
}

export function updateWhatsAppSequence(
  token: string,
  id: string,
  payload: Parameters<typeof createWhatsAppSequence>[1]
): Promise<WhatsAppSequenceItem> {
  return mutateJson("PATCH", `/crm/whatsapp/sequences/${encodeURIComponent(id)}`, payload, token);
}

export function deleteWhatsAppSequence(token: string, id: string): Promise<void> {
  return mutateJson("DELETE", `/crm/whatsapp/sequences/${encodeURIComponent(id)}`, undefined, token);
}

export function cancelWhatsAppSequenceEnrollment(token: string, enrollmentId: string): Promise<void> {
  return mutateJson("POST", `/crm/whatsapp/sequences/enrollments/${encodeURIComponent(enrollmentId)}/cancel`, {}, token);
}

export function enrollLeadInSequence(
  token: string,
  payload: { sequenceId: string; leadId: string; assignedUserId?: string }
): Promise<any> {
  return mutateJson("POST", "/crm/whatsapp/sequences/enroll", payload, token);
}

// AI Insights & Approvals
export function analyzeWhatsAppMessageWithAi(token: string, messageId: string): Promise<AiInsightItem> {
  return mutateJson("POST", `/crm/ai/analyze/${messageId}`, {}, token);
}

export function approveAiSuggestedReply(
  token: string,
  insightId: string,
  customText?: string,
  confirmDuplicate?: boolean,
): Promise<{ success: boolean; sentMessage: WhatsAppMessageItem }> {
  return mutateJson("POST", `/crm/ai/insights/${insightId}/approve-reply`, { customText, confirmDuplicate }, token);
}

export function applyAiSuggestedStatus(
  token: string,
  insightId: string
): Promise<{ success: boolean; leadId: string; newStatus: string }> {
  return mutateJson("POST", `/crm/ai/insights/${insightId}/apply-status`, {}, token);
}

export function rejectAiInsight(token: string, insightId: string): Promise<any> {
  return mutateJson("POST", `/crm/ai/insights/${insightId}/reject`, {}, token);
}

// Automations & Alerts
export function getUnansweredWhatsAppConversations(token: string): Promise<UnansweredConversationItem[]> {
  return getJson<UnansweredConversationItem[]>("/crm/automations/unanswered", token);
}

export function previewBulkCampaign(
  token: string,
  payload: BulkCampaignPayload
): Promise<BulkCampaignPreviewResponse> {
  return mutateJson("POST", "/crm/automations/campaign/preview", payload, token);
}

export function executeBulkCampaign(
  token: string,
  payload: BulkCampaignPayload
): Promise<BulkCampaignExecuteResponse> {
  return mutateJson("POST", "/crm/automations/campaign/execute", payload, token);
}

export function getCampaignStatus(
  token: string,
  campaignId: string
): Promise<ActiveCampaignProgress> {
  return getJson<ActiveCampaignProgress>(`/crm/automations/campaign/${campaignId}/status`, token);
}

export function autoLinkWhatsAppContacts(token: string): Promise<{
  scannedContacts: number;
  linkedCount: number;
  details: Array<{ leadName: string; contactName: string; phone: string }>;
}> {
  return mutateJson("POST", "/crm/whatsapp/auto-link-contacts", {}, token);
}

export interface WhatsAppAutoReplyRule {
  id: string;
  name: string;
  matchType: "EXACT" | "LIKE";
  pattern: string;
  templateId: string;
  actionMode: "REPLY_ONLY" | "CREATE_LEAD_AND_REPLY";
  leadPrefix?: string | null;
  leadStartNumber?: number | null;
  assignToUserId?: string | null;
  cooldownHours: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export function getWhatsAppAutoReplies(token: string): Promise<WhatsAppAutoReplyRule[]> {
  return getJson<WhatsAppAutoReplyRule[]>("/crm/whatsapp/auto-replies", token);
}

export function createWhatsAppAutoReply(
  token: string,
  payload: {
    name: string;
    matchType: "EXACT" | "LIKE";
    pattern: string;
    templateId: string;
    actionMode: "REPLY_ONLY" | "CREATE_LEAD_AND_REPLY";
    leadPrefix?: string;
    leadStartNumber?: number;
    assignToUserId?: string;
    cooldownHours?: number;
    isActive?: boolean;
  },
): Promise<WhatsAppAutoReplyRule> {
  return mutateJson("POST", "/crm/whatsapp/auto-replies", payload, token);
}

export function updateWhatsAppAutoReply(
  token: string,
  id: string,
  payload: Partial<{
    name: string;
    matchType: "EXACT" | "LIKE";
    pattern: string;
    templateId: string;
    actionMode: "REPLY_ONLY" | "CREATE_LEAD_AND_REPLY";
    leadPrefix: string | null;
    leadStartNumber: number | null;
    assignToUserId: string | null;
    cooldownHours: number;
    isActive: boolean;
  }>,
): Promise<WhatsAppAutoReplyRule> {
  return mutateJson("PATCH", `/crm/whatsapp/auto-replies/${encodeURIComponent(id)}`, payload, token);
}

export function deleteWhatsAppAutoReply(token: string, id: string): Promise<{ success: boolean }> {
  return mutateJson("DELETE", `/crm/whatsapp/auto-replies/${encodeURIComponent(id)}`, undefined, token);
}

export function catchUpUnrepliedAutoReplies(
  token: string,
  sinceHours = 24,
): Promise<{ scanned: number; queued: number; skippedAlreadyReplied: number }> {
  return mutateJson("POST", "/crm/whatsapp/auto-replies/catch-up", { sinceHours }, token);
}

export interface RangeBulkWhatsAppPreview {
  templateTitle: string;
  totalInRange: number;
  eligibleCount: number;
  skipped: {
    notNew: number;
    alreadySent: number;
    noPhone: number;
    noAssignedWhatsApp: number;
    capReached: number;
  };
  batches: Array<{ batchNumber: number; delayMinutes: number; leadCount: number }>;
  sampleLeads: Array<{ id: string; name: string; uniqueId: string | null; assignedUserName: string }>;
}

export interface RangeBulkWhatsAppPayload {
  from: string;
  to: string;
  prefix?: string;
  templateId: string;
  statuses?: string[];
  interestLevels?: string[];
  assignedUserId?: string;
  district?: string;
  repliedState?: "all" | "replied" | "not_replied";
  neverContacted?: boolean;
  lastContactedFrom?: string;
  lastContactedTo?: string;
  followUpFrom?: string;
  followUpTo?: string;
  createdFrom?: string;
  createdTo?: string;
}

export function previewRangeBulkWhatsApp(
  token: string,
  payload: RangeBulkWhatsAppPayload,
): Promise<RangeBulkWhatsAppPreview> {
  return mutateJson("POST", "/crm/whatsapp/range-bulk-preview", payload, token);
}

export function executeRangeBulkWhatsApp(
  token: string,
  payload: RangeBulkWhatsAppPayload,
): Promise<{
  success: boolean;
  queuedCount: number;
  totalInRange: number;
  skipped: RangeBulkWhatsAppPreview["skipped"];
  failedLeads: Array<{ leadName: string; reason: string }>;
  message: string;
}> {
  return mutateJson("POST", "/crm/whatsapp/range-bulk-send", payload, token);
}
