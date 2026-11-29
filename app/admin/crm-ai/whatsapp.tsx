import { useState, useEffect } from "react";
import {
  MessageSquare,
  Search,
  Smartphone,
  Sparkles,
  Clock,
  AlertCircle,
  FileText,
  User,
  Filter,
  CheckCircle2,
  RefreshCw,
  Send,
  Eye,
  ChevronRight,
  ShieldCheck,
  Plus,
  Zap,
} from "lucide-react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { CrmAiSubNav } from "@/components/crm-ai/CrmAiSubNav";
import { WhatsAppConnectModal } from "@/components/crm-ai/WhatsAppConnectModal";
import { WhatsAppPresetsModal } from "@/components/crm-ai/WhatsAppPresetsModal";
import { WhatsAppChatDrawer } from "@/components/crm-ai/WhatsAppChatDrawer";
import { WhatsAppInitiateChatModal } from "@/components/crm-ai/WhatsAppInitiateChatModal";
import { WhatsAppBulkCampaignModal } from "@/components/crm-ai/WhatsAppBulkCampaignModal";
import {
  ConversationThreadItem,
  UnansweredConversationItem,
  WhatsAppSessionStatus,
  getWhatsAppConversations,
  getWhatsAppSessionStatus,
  getUnansweredWhatsAppConversations,
} from "@/lib/crm-whatsapp-api";
import { useAuthStore } from "@/store/auth";

export default function CrmAiWhatsAppPage() {
  const token = useAuthStore((s) => s.accessToken);
  const currentUser = useAuthStore((s) => s.user);

  const [conversations, setConversations] = useState<ConversationThreadItem[]>([]);
  const [unanswered, setUnanswered] = useState<UnansweredConversationItem[]>([]);
  const [mySession, setMySession] = useState<WhatsAppSessionStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Modals & Active Drawer
  const [showConnectModal, setShowConnectModal] = useState(false);
  const [showPresetsModal, setShowPresetsModal] = useState(false);
  const [showInitiateModal, setShowInitiateModal] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [selectedLead, setSelectedLead] = useState<ConversationThreadItem | null>(null);

  useEffect(() => {
    if (!token) return;
    loadAllData();

    // Background live session & message polling every 8 seconds
    const interval = setInterval(() => {
      loadAllData(true);
    }, 8000);

    return () => clearInterval(interval);
  }, [token]);

  const loadAllData = async (isBackground = false) => {
    if (!token) return;
    if (!isBackground) setLoading(true);
    try {
      const [threads, session, pending] = await Promise.all([
        getWhatsAppConversations(token),
        getWhatsAppSessionStatus(token),
        getUnansweredWhatsAppConversations(token),
      ]);
      setConversations(threads || []);
      setMySession(session || null);
      setUnanswered(pending || []);
    } catch (err) {
      // Silently handle
    } finally {
      if (!isBackground) setLoading(false);
    }
  };

  const filteredConversations = conversations.filter((c) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      c.leadName.toLowerCase().includes(q) ||
      c.district.toLowerCase().includes(q) ||
      c.place.toLowerCase().includes(q) ||
      (c.lastMessage?.content && c.lastMessage.content.toLowerCase().includes(q))
    );
  });

  const isConnected = mySession?.status === "CONNECTED";

  return (
    <DashboardLayout>
      <div className="min-h-screen bg-gray-50/60 pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
          {/* Navigation */}
          <CrmAiSubNav />

          {/* Page Header & Action Bar */}
          <div className="bg-white rounded-3xl p-5 sm:p-6 border border-gray-200/80 shadow-2xs mb-6 space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2.5">
                  <div className="p-2.5 bg-emerald-100/70 text-emerald-700 rounded-2xl">
                    <MessageSquare className="w-6 h-6" />
                  </div>
                  <div>
                    <h1 className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight">
                      WhatsApp CRM & AI Hub
                    </h1>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Lead conversions, multi-agent messaging & AI assistance
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
                {/* Bulk Campaign Button */}
                <button
                  onClick={() => setShowBulkModal(true)}
                  className="px-3.5 py-2 bg-gradient-to-r from-emerald-700 to-teal-700 hover:from-emerald-800 hover:to-teal-800 active:scale-95 text-white rounded-xl text-xs font-bold transition-all shadow-2xs flex items-center gap-1.5"
                >
                  <Zap className="w-4 h-4 text-emerald-300" />
                  <span>Bulk Automations</span>
                </button>

                {/* Start New Chat Button */}
                <button
                  onClick={() => setShowInitiateModal(true)}
                  className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white rounded-xl text-xs font-bold transition-all shadow-2xs flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>Start New Chat</span>
                </button>

                {/* Presets Button */}
                <button
                  onClick={() => setShowPresetsModal(true)}
                  className="px-3.5 py-2 bg-gray-100 hover:bg-gray-200/80 active:bg-gray-300/80 text-gray-700 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
                >
                  <FileText className="w-4 h-4 text-gray-600" />
                  <span>Presets & Sequences</span>
                </button>

                {/* Connect Account Button */}
                <button
                  onClick={() => setShowConnectModal(true)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-2xs flex items-center gap-2 ${
                    isConnected
                      ? "bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100"
                      : "bg-emerald-600 hover:bg-emerald-700 text-white"
                  }`}
                >
                  <Smartphone className="w-4 h-4" />
                  <span>
                    {isConnected
                      ? `Connected: +${mySession?.phoneNumber || "Active"}`
                      : "Connect My WhatsApp"}
                  </span>
                  {isConnected ? (
                    <span className="w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-emerald-200"></span>
                  ) : (
                    <span className="w-2 h-2 rounded-full bg-rose-400"></span>
                  )}
                </button>
              </div>
            </div>

            {/* Search & Privacy Guarantee Banner */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 border-t border-gray-100">
              <div className="relative w-full sm:w-80">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search leads, madrasas, districts..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full text-xs pl-9 pr-4 py-2 rounded-xl border border-gray-200 bg-gray-50/60 focus:bg-white focus:ring-2 focus:ring-emerald-500 transition-all focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-2 text-xs text-emerald-800 bg-emerald-50/70 border border-emerald-200/60 px-3 py-1.5 rounded-xl w-full sm:w-auto">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="text-[11px] leading-tight font-medium">
                  <strong>Strict Privacy Filter:</strong> Personal chats are automatically discarded in memory; only CRM leads are tracked.
                </span>
              </div>
            </div>
          </div>

          {/* Unanswered Conversations Notification Alert */}
          {unanswered.length > 0 && (
            <div className="mb-6 p-4 bg-amber-50/90 border border-amber-200/90 rounded-3xl shadow-2xs space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
                  <h3 className="font-bold text-xs sm:text-sm text-amber-950">
                    {unanswered.length} Inbound Inquiries Awaiting Response (&gt;24 Hours)
                  </h3>
                </div>
                <span className="text-[10px] font-black uppercase tracking-wider bg-amber-200/80 text-amber-900 px-2 py-0.5 rounded-full">
                  Action Required
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {unanswered.slice(0, 3).map((item) => (
                  <div
                    key={item.leadId}
                    onClick={() => {
                      setSelectedLead({
                        leadId: item.leadId,
                        leadName: item.leadName,
                        leadStatus: item.leadStatus,
                        district: item.district,
                        place: "",
                        contacts: item.contacts as any,
                        contributors: item.contributors,
                        lastMessage: {
                          id: "unanswered-last",
                          content: item.lastInboundMessage,
                          direction: "INBOUND",
                          timestamp: item.lastInboundTimestamp,
                          isRead: false,
                        },
                      });
                    }}
                    className="p-3 bg-white/90 rounded-2xl border border-amber-200 hover:border-amber-400 cursor-pointer transition-all shadow-2xs space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-gray-900 truncate">{item.leadName}</span>
                      <span className="text-[10px] font-semibold text-amber-700 bg-amber-100 px-1.5 py-0.5 rounded-md">
                        {Math.floor(item.elapsedHours)}h ago
                      </span>
                    </div>
                    <p className="text-xs text-gray-600 line-clamp-1 italic bg-amber-50/50 p-1.5 rounded-lg border border-amber-100">
                      "{item.lastInboundMessage}"
                    </p>
                    <div className="flex items-center justify-between text-[11px] text-gray-500 pt-0.5">
                      <span>{item.contacts[0]?.phone}</span>
                      <span className="text-emerald-700 font-bold hover:underline flex items-center gap-0.5">
                        <span>Reply with AI</span>
                        <ChevronRight className="w-3 h-3" />
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Conversations List */}
          <div className="bg-white rounded-3xl border border-gray-200/80 shadow-2xs overflow-hidden">
            <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
              <h3 className="font-bold text-xs text-gray-700 uppercase tracking-wider">
                Active CRM Lead Conversations ({filteredConversations.length})
              </h3>
              <button
                onClick={() => loadAllData()}
                className="text-xs text-emerald-700 hover:text-emerald-900 font-semibold flex items-center gap-1 transition-colors"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                <span>Refresh</span>
              </button>
            </div>

            {loading ? (
              <div className="py-20 flex flex-col items-center justify-center text-gray-400 space-y-2">
                <RefreshCw className="w-8 h-8 animate-spin text-emerald-600" />
                <span className="text-xs font-semibold">Loading WhatsApp Threads...</span>
              </div>
            ) : filteredConversations.length === 0 ? (
              <div className="py-20 text-center space-y-3">
                <div className="w-16 h-16 bg-gray-100 text-gray-400 rounded-3xl mx-auto flex items-center justify-center">
                  <MessageSquare className="w-8 h-8" />
                </div>
                <div>
                  <h4 className="font-bold text-gray-800 text-sm">No WhatsApp Conversations Yet</h4>
                  <p className="text-xs text-gray-400 mt-0.5 max-w-sm mx-auto">
                    {searchQuery
                      ? "No matching leads found for your search."
                      : "Start a new conversation with any CRM contact or wait for inbound inquiries."}
                  </p>
                </div>
                <button
                  onClick={() => setShowInitiateModal(true)}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-2xs inline-flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>Initiate First Chat</span>
                </button>
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {filteredConversations.map((thread) => {
                  const hasUnread = thread.lastMessage?.direction === "INBOUND" && !thread.lastMessage.isRead;
                  const primaryContact = thread.contacts?.[0];
                  const assignedAgent = thread.contributors?.[0]?.user?.name || "Unassigned";

                  return (
                    <div
                      key={thread.leadId}
                      onClick={() => setSelectedLead(thread)}
                      className={`p-4 sm:p-5 flex items-center justify-between gap-4 hover:bg-gray-50/80 cursor-pointer transition-colors ${
                        hasUnread ? "bg-emerald-50/30" : ""
                      }`}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div
                          className={`w-11 h-11 rounded-2xl flex items-center justify-center font-bold text-sm shrink-0 shadow-2xs ${
                            hasUnread
                              ? "bg-emerald-600 text-white shadow-emerald-500/20"
                              : "bg-gray-100 text-gray-700"
                          }`}
                        >
                          {thread.leadName.charAt(0)}
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <h4 className="font-bold text-sm text-gray-900 truncate">
                              {thread.leadName}
                            </h4>
                            <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 bg-gray-100 text-gray-700 rounded-md">
                              {thread.leadStatus}
                            </span>
                            {hasUnread && (
                              <span className="w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-emerald-200"></span>
                            )}
                          </div>

                          <div className="flex items-center gap-2 text-xs text-gray-500 mt-0.5 truncate">
                            {primaryContact?.name && (
                              <span className="font-medium text-gray-700">
                                {primaryContact.name} ({primaryContact.phone})
                              </span>
                            )}
                            {thread.district && <span>• {thread.district}</span>}
                            <span>• Rep: {assignedAgent}</span>
                          </div>

                          {thread.lastMessage && (
                            <p className="text-xs text-gray-600 mt-1 truncate max-w-md">
                              <span className="font-semibold">
                                {thread.lastMessage.direction === "OUTBOUND" ? "You: " : ""}
                              </span>
                              {thread.lastMessage.content}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        {thread.lastMessage?.timestamp && (
                          <span className="text-[11px] text-gray-400 hidden sm:inline">
                            {new Date(thread.lastMessage.timestamp).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        )}
                        <ChevronRight className="w-5 h-5 text-gray-400" />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Account Link / Session Connect Modal */}
        <WhatsAppConnectModal
          isOpen={showConnectModal}
          onClose={() => setShowConnectModal(false)}
          onStatusChange={(status) => {
            setMySession(status);
            loadAllData(true);
          }}
        />

        {/* Bulk Lead Campaign Modal */}
        <WhatsAppBulkCampaignModal
          isOpen={showBulkModal}
          onClose={() => setShowBulkModal(false)}
          onCampaignLaunched={() => {
            loadAllData(true);
          }}
        />

        {/* Presets & Sequences Modal */}
        <WhatsAppPresetsModal
          isOpen={showPresetsModal}
          onClose={() => setShowPresetsModal(false)}
          leadIdForPreview={selectedLead?.leadId}
        />

        {/* Start New Chat Modal */}
        <WhatsAppInitiateChatModal
          isOpen={showInitiateModal}
          onClose={() => setShowInitiateModal(false)}
          onSelectLead={(lead) => {
            setSelectedLead({
              leadId: lead.id,
              leadName: lead.name,
              leadStatus: lead.status,
              district: lead.district,
              place: lead.place,
              contacts: (lead.contacts as any) || [],
              contributors: [],
              lastMessage: null,
            });
          }}
        />

        {/* Live Chat Drawer */}
        {selectedLead && (
          <WhatsAppChatDrawer
            isOpen={!!selectedLead}
            onClose={() => setSelectedLead(null)}
            leadId={selectedLead.leadId}
            leadName={selectedLead.leadName}
            district={selectedLead.district}
            contacts={selectedLead.contacts}
            onStatusUpdated={() => loadAllData(true)}
          />
        )}
      </div>
    </DashboardLayout>
  );
}
