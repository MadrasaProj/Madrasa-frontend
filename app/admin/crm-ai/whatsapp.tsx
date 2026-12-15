import { useState, useEffect, useRef } from "react";
import {
  MessageSquare,
  Search,
  Smartphone,
  AlertCircle,
  FileText,
  RefreshCw,
  ChevronRight,
  Plus,
  Zap,
  SlidersHorizontal,
  X,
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
  TeamSessionItem,
  getWhatsAppConversations,
  getTeamWhatsAppSessions,
  getWhatsAppSessionStatus,
  getUnansweredWhatsAppConversations,
} from "@/lib/crm-whatsapp-api";
import { useAuthStore } from "@/store/auth";
import { getCrmAiSocket } from "@/lib/crm-ai-socket";

export default function CrmAiWhatsAppPage() {
  const token = useAuthStore((s) => s.accessToken);
  const currentUser = useAuthStore((s) => s.user);

  const [conversations, setConversations] = useState<ConversationThreadItem[]>([]);
  const [unanswered, setUnanswered] = useState<UnansweredConversationItem[]>([]);
  const [mySession, setMySession] = useState<WhatsAppSessionStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [conversationFilters, setConversationFilters] = useState({ ownerScope: "mine" as "all" | "mine" | "others" | "unassigned", assignedUserId: "", responseState: "all" as "all" | "replied" | "not_replied", leadStatus: "", interestLevel: "", respondedFrom: "", respondedTo: "", sort: "newest" as "newest" | "oldest" });
  const [showFilters, setShowFilters] = useState(false);
  const [whatsappUsers, setWhatsappUsers] = useState<TeamSessionItem[]>([]);
  const [hasMoreConversations, setHasMoreConversations] = useState(false);
  const [loadingMoreConversations, setLoadingMoreConversations] = useState(false);

  // Modals & Active Drawer
  const [showConnectModal, setShowConnectModal] = useState(false);
  const [showPresetsModal, setShowPresetsModal] = useState(false);
  const [showInitiateModal, setShowInitiateModal] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [selectedLead, setSelectedLead] = useState<ConversationThreadItem | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const loadInFlightRef = useRef(false);
  const loadAgainRef = useRef(false);
  const searchQueryRef = useRef(searchQuery);
  searchQueryRef.current = searchQuery;

  useEffect(() => {
    if (!token) return;
    void loadAllData();
    const socket = getCrmAiSocket(token);
    const refresh = () => void loadAllData(true, searchQueryRef.current);
    const updateSession = (
      event: Partial<WhatsAppSessionStatus> & {
        userId?: string;
        status: WhatsAppSessionStatus["status"];
      },
    ) => {
      if (event.userId && currentUser?.id && event.userId !== currentUser.id) return;
      setMySession((current) => {
        if (event.status === "DISCONNECTED" || event.status === "FAILED") {
          return {
            status: event.status,
            phoneNumber: null,
            pushName: null,
            qrCode: null,
            lastConnectedAt: null,
          };
        }
        return {
          status: event.status,
          phoneNumber: event.phoneNumber ?? current?.phoneNumber ?? null,
          pushName: event.pushName ?? current?.pushName ?? null,
          qrCode: event.qrCode ?? (event.status === "CONNECTED" ? null : current?.qrCode ?? null),
          lastConnectedAt:
            event.lastConnectedAt ??
            (event.status === "CONNECTED" ? current?.lastConnectedAt ?? new Date().toISOString() : current?.lastConnectedAt ?? null),
        };
      });
    };
    socket.on("whatsapp.message", refresh);
    socket.on("whatsapp.message.status", refresh);
    socket.on("whatsapp.queue.changed", refresh);
    socket.on("whatsapp.session", updateSession);
    socket.on("connect", refresh);
    return () => {
      socket.off("whatsapp.message", refresh);
      socket.off("whatsapp.message.status", refresh);
      socket.off("whatsapp.queue.changed", refresh);
      socket.off("whatsapp.session", updateSession);
      socket.off("connect", refresh);
    };
  }, [token]);

  const lastSearchQueryRef = useRef(searchQuery);
  useEffect(() => {
    if (!token || lastSearchQueryRef.current === searchQuery) return;
    lastSearchQueryRef.current = searchQuery;
    const timer = window.setTimeout(() => void loadAllData(false, searchQuery), 250);
    return () => window.clearTimeout(timer);
  }, [searchQuery, token]);

  useEffect(() => {
    if (!token) return;
    const timer = window.setTimeout(() => void loadAllData(false), 120);
    return () => window.clearTimeout(timer);
  }, [conversationFilters, token]);

  const loadAllData = async (isBackground = false, requestedSearch?: string) => {
    if (!token) return;
    if (loadInFlightRef.current) {
      loadAgainRef.current = true;
      return;
    }
    loadInFlightRef.current = true;
    if (!isBackground) setLoading(true);
    try {
      const search = (requestedSearch ?? searchQueryRef.current).trim();
      const pageSize = search ? 100 : 12;
      const [threads, session, pending, team] = await Promise.all([
        getWhatsAppConversations(token, { search: search || undefined, ...conversationFilters, limit: pageSize, offset: 0 }),
        getWhatsAppSessionStatus(token),
        getUnansweredWhatsAppConversations(token),
        getTeamWhatsAppSessions(token).catch(() => []),
      ]);
      setConversations((threads || []).slice(0, pageSize));
      setHasMoreConversations((threads || []).length > pageSize);
      setMySession(session || null);
      setUnanswered(pending || []);
      setWhatsappUsers(team || []);
      setLoadError(null);
    } catch {
      if (!isBackground) setLoadError("WhatsApp inbox could not be loaded. Check your connection and try again.");
    } finally {
      loadInFlightRef.current = false;
      if (!isBackground) setLoading(false);
      if (loadAgainRef.current) {
        loadAgainRef.current = false;
        window.setTimeout(() => void loadAllData(true, searchQueryRef.current), 0);
      }
    }
  };

  const loadMoreConversations = async () => {
    if (!token || loadingMoreConversations || !hasMoreConversations) return;
    setLoadingMoreConversations(true);
    try {
      const search = searchQueryRef.current.trim();
      const pageSize = search ? 100 : 12;
      const page = await getWhatsAppConversations(token, {
        search: search || undefined,
        ...conversationFilters,
        limit: pageSize,
        offset: conversations.length,
      });
      setConversations((current) => {
        const known = new Set(current.map((item) => item.leadId));
        return [...current, ...page.slice(0, pageSize).filter((item) => !known.has(item.leadId))];
      });
      setHasMoreConversations(page.length > pageSize);
    } catch {
      setLoadError("Older WhatsApp chats couldn't load. Try again.");
    } finally {
      setLoadingMoreConversations(false);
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
  const formatElapsed = (hours: number) => {
    if (hours >= 24 * 365) return `${Math.floor(hours / (24 * 365))}y ago`;
    if (hours >= 24 * 30) return `${Math.floor(hours / (24 * 30))}mo ago`;
    if (hours >= 24) return `${Math.floor(hours / 24)}d ago`;
    return `${Math.floor(hours)}h ago`;
  };

  return (
    <DashboardLayout>
      <div className="space-y-4 sm:space-y-5 pb-12">
        {/* Navigation */}
        <CrmAiSubNav className="mb-0 sm:mb-0" />

        {/* Page Header & Action Bar */}
        <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-5 border border-gray-200/80 shadow-2xs space-y-4">
            <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
              <div className="w-full min-w-0 lg:flex-1">
                <div className="flex items-center gap-2.5">
                  <div className="p-2.5 bg-primary-100/70 text-primary-700 rounded-2xl">
                    <MessageSquare className="w-6 h-6" />
                  </div>
                  <div>
                    <h1 className="text-lg sm:text-2xl font-black text-gray-900 tracking-tight">
                      WhatsApp CRM & AI Hub
                    </h1>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Lead conversions, multi-agent messaging & AI assistance
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap w-full lg:w-auto lg:justify-end">
                {/* Start New Chat Button */}
                <button
                  onClick={() => setShowInitiateModal(true)}
                  className="px-3.5 py-2 bg-primary-600 hover:bg-primary-700 active:bg-primary-800 text-white rounded-xl text-xs font-bold transition-all shadow-2xs flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>Start New Chat</span>
                </button>

                <details className="relative">
                  <summary className="list-none cursor-pointer px-3 py-2 rounded-xl border border-gray-200 bg-gray-50 hover:bg-gray-100 text-xs font-bold text-gray-700">More</summary>
                  <div className="absolute right-0 top-full z-20 mt-2 w-52 rounded-xl border border-gray-200 bg-white p-1.5 shadow-lg">
                    <button type="button" onClick={() => setShowPresetsModal(true)} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-gray-700 hover:bg-gray-50">
                      <FileText className="h-4 w-4" /> Presets &amp; Sequences
                    </button>
                    <button type="button" onClick={() => setShowBulkModal(true)} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-gray-700 hover:bg-gray-50">
                      <Zap className="h-4 w-4" /> Bulk Automations
                    </button>
                  </div>
                </details>

                {/* Connect Account Button */}
                <button
                  onClick={() => setShowConnectModal(true)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-2xs flex items-center gap-2 ${
                    isConnected
                      ? "bg-primary-50 text-primary-800 border border-primary-200 hover:bg-primary-100"
                      : "bg-primary-600 hover:bg-primary-700 text-white"
                  }`}
                >
                  <Smartphone className="w-4 h-4" />
                  <span>{isConnected ? `Connected · +${mySession?.phoneNumber || "WhatsApp"}` : "Connect WhatsApp"}</span>
                  {isConnected ? (
                    <span className="w-2 h-2 rounded-full bg-primary-500 ring-2 ring-primary-200"></span>
                  ) : (
                    <span className="w-2 h-2 rounded-full bg-rose-400"></span>
                  )}
                </button>
              </div>
            </div>

            <div className="pt-3 border-t border-gray-100 space-y-3">
              {/* Responsive Ownership Tabs + Search + Filter Toggle */}
              <div className="flex flex-col lg:flex-row lg:items-center gap-2.5">
                <div className="grid grid-cols-4 gap-1 p-1 bg-gray-100/90 rounded-xl border border-gray-200/80 w-full lg:w-auto lg:min-w-[360px] text-xs font-bold select-none shrink-0">
                  {(
                    [
                      { value: "mine", label: "Assigned to Me", short: "Mine" },
                      { value: "all", label: "All Chats", short: "All" },
                      { value: "others", label: "Others", short: "Others" },
                      { value: "unassigned", label: "Unassigned", short: "Open" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() =>
                        setConversationFilters((f) => ({ ...f, ownerScope: opt.value }))
                      }
                      className={`h-8 px-2 rounded-lg transition-all text-xs truncate ${
                        conversationFilters.ownerScope === opt.value
                          ? "bg-primary-600 text-white shadow-2xs font-bold"
                          : "text-gray-600 hover:text-gray-900"
                      }`}
                    >
                      <span className="sm:hidden">{opt.short}</span>
                      <span className="hidden sm:inline">{opt.label}</span>
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <div className="relative flex-1 min-w-0">
                    <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Search leads, madrasas, districts..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full h-9 text-xs pl-9 pr-8 rounded-xl border border-gray-200 bg-gray-50/70 focus:bg-white focus:ring-2 focus:ring-primary-500/30 focus:border-primary-500 transition-all focus:outline-none"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery("")}
                        aria-label="Clear search"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {(() => {
                    const activeCount = [
                      Boolean(conversationFilters.assignedUserId),
                      conversationFilters.responseState !== "all",
                      Boolean(conversationFilters.leadStatus),
                      Boolean(conversationFilters.interestLevel),
                      Boolean(conversationFilters.respondedFrom),
                      Boolean(conversationFilters.respondedTo),
                      conversationFilters.sort !== "newest",
                    ].filter(Boolean).length;

                    return (
                      <button
                        type="button"
                        onClick={() => setShowFilters((p) => !p)}
                        className={`h-9 px-3 rounded-xl text-xs font-semibold border transition-all flex items-center gap-1.5 shrink-0 ${
                          showFilters || activeCount > 0
                            ? "bg-primary-50 text-primary-900 border-primary-300 font-bold"
                            : "bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100"
                        }`}
                      >
                        <SlidersHorizontal className="h-3.5 w-3.5 text-primary-700" />
                        <span className="hidden sm:inline">Filters</span>
                        {activeCount > 0 && (
                          <span className="px-1.5 py-0.2 rounded-full bg-primary-600 text-white text-[10px] font-black leading-tight">
                            {activeCount}
                          </span>
                        )}
                      </button>
                    );
                  })()}
                </div>
              </div>

              {showFilters && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 rounded-2xl border border-gray-200 bg-gray-50/80 p-3.5">
                  <label className="text-[11px] font-bold text-gray-700 uppercase tracking-wider">
                    Specific user
                    <select
                      aria-label="Specific WhatsApp user"
                      value={conversationFilters.assignedUserId}
                      onChange={(e) => setConversationFilters((f) => ({ ...f, assignedUserId: e.target.value }))}
                      className="mt-1 w-full h-9 rounded-xl border border-gray-200 bg-white px-2.5 text-xs font-medium normal-case"
                    >
                      <option value="">Any user</option>
                      {whatsappUsers.map((user) => (
                        <option key={user.userId} value={user.userId}>
                          {user.userName}{user.phoneNumber ? ` · ${user.phoneNumber}` : ""}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="text-[11px] font-bold text-gray-700 uppercase tracking-wider">
                    Response state
                    <select
                      aria-label="Response state"
                      value={conversationFilters.responseState}
                      onChange={(e) => setConversationFilters((f) => ({ ...f, responseState: e.target.value as typeof f.responseState }))}
                      className="mt-1 w-full h-9 rounded-xl border border-gray-200 bg-white px-2.5 text-xs font-medium normal-case"
                    >
                      <option value="all">Any response state</option>
                      <option value="replied">Replied</option>
                      <option value="not_replied">Not replied</option>
                    </select>
                  </label>

                  <label className="text-[11px] font-bold text-gray-700 uppercase tracking-wider">
                    Lead status
                    <select
                      aria-label="Lead status"
                      value={conversationFilters.leadStatus}
                      onChange={(e) => setConversationFilters((f) => ({ ...f, leadStatus: e.target.value }))}
                      className="mt-1 w-full h-9 rounded-xl border border-gray-200 bg-white px-2.5 text-xs font-medium normal-case"
                    >
                      <option value="">All statuses</option>
                      {["NEW","CONTACTED","INTERESTED","FOLLOW_UP","QUALITY_LEAD","DATA_COLLECTION","LOGGED_IN","ADVANCE","FULL_PAID","WON","LOST","ON_HOLD"].map((status) => (
                        <option key={status} value={status}>{status.replace(/_/g, " ")}</option>
                      ))}
                    </select>
                  </label>

                  <label className="text-[11px] font-bold text-gray-700 uppercase tracking-wider">
                    Interest level
                    <select
                      aria-label="Interest level"
                      value={conversationFilters.interestLevel}
                      onChange={(e) => setConversationFilters((f) => ({ ...f, interestLevel: e.target.value }))}
                      className="mt-1 w-full h-9 rounded-xl border border-gray-200 bg-white px-2.5 text-xs font-medium normal-case"
                    >
                      <option value="">All interest levels</option>
                      <option value="COLD">Cold</option>
                      <option value="WARM">Warm</option>
                      <option value="HOT">Hot</option>
                      <option value="READY_TO_CLOSE">Ready to close</option>
                    </select>
                  </label>

                  <div className="space-y-1">
                    <span className="block text-[11px] font-bold text-gray-700 uppercase tracking-wider">
                      Responded range
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        aria-label="Responded from"
                        type="datetime-local"
                        value={conversationFilters.respondedFrom}
                        onChange={(e) => setConversationFilters((f) => ({ ...f, respondedFrom: e.target.value }))}
                        className="w-full h-9 rounded-xl border border-gray-200 bg-white px-2 text-[11px]"
                      />
                      <input
                        aria-label="Responded through"
                        type="datetime-local"
                        value={conversationFilters.respondedTo}
                        onChange={(e) => setConversationFilters((f) => ({ ...f, respondedTo: e.target.value }))}
                        className="w-full h-9 rounded-xl border border-gray-200 bg-white px-2 text-[11px]"
                      />
                    </div>
                  </div>

                  <div className="flex items-end gap-2">
                    <label className="flex-1 text-[11px] font-bold text-gray-700 uppercase tracking-wider">
                      Order by
                      <select
                        aria-label="Order conversations"
                        value={conversationFilters.sort}
                        onChange={(e) => setConversationFilters((f) => ({ ...f, sort: e.target.value as typeof f.sort }))}
                        className="mt-1 w-full h-9 rounded-xl border border-gray-200 bg-white px-2.5 text-xs font-medium normal-case"
                      >
                        <option value="newest">Most recent first</option>
                        <option value="oldest">Oldest first</option>
                      </select>
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setConversationFilters({
                          ownerScope: "mine",
                          assignedUserId: "",
                          responseState: "all",
                          leadStatus: "",
                          interestLevel: "",
                          respondedFrom: "",
                          respondedTo: "",
                          sort: "newest",
                        })
                      }
                      className="h-9 rounded-xl border border-gray-200 bg-white px-3 text-xs font-semibold text-gray-600 hover:bg-gray-100 shrink-0"
                    >
                      Reset
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Unanswered Conversations Notification Alert */}
          {unanswered.length > 0 && (
            <details className="group mb-4 rounded-2xl border border-amber-200 bg-amber-50/80 shadow-2xs">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-3">
                <span className="flex min-w-0 items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" />
                  <span className="truncate text-xs font-bold text-amber-950">{unanswered.length} unanswered chats</span>
                  <span className="shrink-0 text-[10px] font-semibold text-amber-800">24h+</span>
                </span>
                <span className="text-[10px] font-bold text-amber-800 group-open:hidden">Review</span>
                <span className="hidden text-[10px] font-bold text-amber-800 group-open:inline">Hide</span>
              </summary>
              <div className="space-y-3 border-t border-amber-200 p-3">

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
                        {formatElapsed(item.elapsedHours)}
                      </span>
                    </div>
                    <p className="text-xs text-gray-600 line-clamp-1 italic bg-amber-50/50 p-1.5 rounded-lg border border-amber-100">
                      "{item.lastInboundMessage}"
                    </p>
                    <div className="flex items-center justify-between text-[11px] text-gray-500 pt-0.5">
                      <span>{item.contacts[0]?.phone}</span>
                      <span className="text-primary-700 font-bold hover:underline flex items-center gap-0.5">
                        <span>Reply with AI</span>
                        <ChevronRight className="w-3 h-3" />
                      </span>
                    </div>
                  </div>
                ))}
              </div>
              </div>
            </details>
          )}

          {/* Conversations List */}
          <div className="bg-white rounded-3xl border border-gray-200/80 shadow-2xs overflow-hidden">
            <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
              <h3 className="font-bold text-xs text-gray-700 uppercase tracking-wider">
                Recent chats ({filteredConversations.length})
              </h3>
              <button
                onClick={() => loadAllData()}
                className="text-xs text-primary-700 hover:text-primary-900 font-semibold flex items-center gap-1 transition-colors"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                <span>Refresh</span>
              </button>
            </div>

            {loadError && (
              <div role="alert" className="m-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
                <p>{loadError}</p>
                <button onClick={() => loadAllData()} className="mt-2 font-semibold underline">Try again</button>
              </div>
            )}

            {loading ? (
              <div className="py-20 flex flex-col items-center justify-center text-gray-400 space-y-2">
                <RefreshCw className="w-8 h-8 animate-spin text-primary-600" />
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
                  className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-xs font-bold transition-all shadow-2xs inline-flex items-center gap-1.5"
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
                        hasUnread ? "bg-primary-50/30" : ""
                      }`}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div
                          className={`w-11 h-11 rounded-2xl flex items-center justify-center font-bold text-sm shrink-0 shadow-2xs ${
                            hasUnread
                              ? "bg-primary-600 text-white shadow-primary-500/20"
                              : "bg-gray-100 text-gray-700"
                          }`}
                        >
                          {thread.leadName.charAt(0)}
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <h4 className="font-bold text-sm text-gray-900 truncate">
                              {thread.madrasaName || thread.leadName}
                            </h4>
                            <span className="text-[10px] text-gray-500 font-mono truncate">{thread.madrasaName ? `Code ${thread.leadName} · ID ${thread.uniqueId || "missing"}` : `ID ${thread.uniqueId || "missing"}`}</span>
                            <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 bg-gray-100 text-gray-700 rounded-md">
                              {thread.leadStatus}
                            </span>
                            {hasUnread && (
                              <span className="w-2 h-2 rounded-full bg-primary-500 ring-2 ring-primary-200"></span>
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
            {hasMoreConversations && (
              <div className="border-t border-gray-100 p-3 text-center">
                <button type="button" onClick={() => void loadMoreConversations()} disabled={loadingMoreConversations} className="rounded-lg px-4 py-2 text-xs font-semibold text-primary-800 hover:bg-primary-50 disabled:opacity-50">
                  {loadingMoreConversations ? "Loading chats…" : "Load older chats"}
                </button>
              </div>
            )}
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
              leadName: lead.madrasaName || lead.name,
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
