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
  content: string;
  mediaUrl?: string | null;
  caption?: string | null;
  status: "PENDING" | "SENT" | "DELIVERED" | "READ" | "FAILED";
  isRead: boolean;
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
  suggestedLeadStatus?: string | null;
  suggestedAction?: string | null;
  reviewStatus: "PENDING_REVIEW" | "APPROVED" | "REJECTED" | "AUTO_APPLIED";
}

export interface ConversationThreadItem {
  leadId: string;
  leadName: string;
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
  createdAt: string;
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
  _count?: { enrollments: number };
}

export interface UnansweredConversationItem {
  leadId: string;
  leadName: string;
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
  templateVariants: string[];
  voiceNoteUrl?: string;
  documentUrl?: string;
  minDelaySeconds?: number;
  maxDelaySeconds?: number;
}

export interface BulkCampaignPreviewResponse {
  totalFound: number;
  qualifiedCount: number;
  excluded24hCount: number;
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
  params?: { search?: string; assignedUserId?: string }
): Promise<ConversationThreadItem[]> {
  const query = new URLSearchParams();
  if (params?.search) query.set("search", params.search);
  if (params?.assignedUserId) query.set("assignedUserId", params.assignedUserId);
  const qStr = query.toString();
  return getJson<ConversationThreadItem[]>(`/crm/whatsapp/conversations${qStr ? `?${qStr}` : ""}`, token);
}

export function getLeadWhatsAppMessages(
  token: string,
  params: { leadId?: string; userId?: string; direction?: string; search?: string; limit?: number; offset?: number; order?: "asc" | "desc" }
): Promise<{ messages: WhatsAppMessageItem[]; total: number; limit: number; offset: number }> {
  const query = new URLSearchParams();
  if (params.leadId) query.set("leadId", params.leadId);
  if (params.userId) query.set("userId", params.userId);
  if (params.direction) query.set("direction", params.direction);
  if (params.search) query.set("search", params.search);
  if (params.limit) query.set("limit", String(params.limit));
  if (params.offset) query.set("offset", String(params.offset));
  if (params.order) query.set("order", params.order);
  return getJson(`/crm/whatsapp/messages?${query.toString()}`, token);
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
    mediaUrl?: string;
    mediaType?: string;
    caption?: string;
  }
): Promise<WhatsAppMessageItem> {
  return mutateJson("POST", "/crm/whatsapp/send", payload, token);
}

export function sendWhatsAppBundle(
  token: string,
  payload: {
    leadId: string;
    contactId?: string;
    recipientPhone?: string;
    bundleTitle: string;
    items: Array<{
      type: "text" | "audio" | "document" | "video";
      content: string;
      mediaUrl?: string;
      caption?: string;
      variants?: string[];
    }>;
  }
): Promise<{ success: boolean; message: string; firstMessage: WhatsAppMessageItem }> {
  return mutateJson("POST", "/crm/whatsapp/send-bundle", payload, token);
}

// Templates & Presets
export function getWhatsAppTemplates(token: string, category?: string): Promise<WhatsAppTemplateItem[]> {
  const query = category ? `?category=${encodeURIComponent(category)}` : "";
  return getJson<WhatsAppTemplateItem[]>(`/crm/whatsapp/templates${query}`, token);
}

export function createWhatsAppTemplate(
  token: string,
  payload: { title: string; category?: string; body: string; mediaUrl?: string; mediaType?: string }
): Promise<WhatsAppTemplateItem> {
  return mutateJson("POST", "/crm/whatsapp/templates", payload, token);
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
  customText?: string
): Promise<{ success: boolean; sentMessage: WhatsAppMessageItem }> {
  return mutateJson("POST", `/crm/ai/insights/${insightId}/approve-reply`, { customText }, token);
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
