import { useState, useEffect, useRef } from "react";
import {
  QrCode,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  LogOut,
  Smartphone,
  ShieldCheck,
  X,
  Users,
} from "lucide-react";
import {
  WhatsAppSessionStatus,
  TeamSessionItem,
  connectWhatsAppSession,
  getWhatsAppSessionStatus,
  disconnectWhatsAppSession,
  getTeamWhatsAppSessions,
} from "@/lib/crm-whatsapp-api";
import { useAuthStore } from "@/store/auth";
import { getCrmAiSocket } from "@/lib/crm-ai-socket";

interface WhatsAppConnectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStatusChange?: (status: WhatsAppSessionStatus) => void;
}

export function WhatsAppConnectModal({
  isOpen,
  onClose,
  onStatusChange,
}: WhatsAppConnectModalProps) {
  const token = useAuthStore((s) => s.accessToken);
  const currentUser = useAuthStore((s) => s.user);

  const [activeTab, setActiveTab] = useState<"my_account" | "team_accounts">("my_account");
  const [statusData, setStatusData] = useState<WhatsAppSessionStatus | null>(null);
  const [teamSessions, setTeamSessions] = useState<TeamSessionItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const hasAutoStarted = useRef(false);
  const connectFailedRef = useRef(false);
  const statusCallbackRef = useRef(onStatusChange);
  const lastNotifiedStatusRef = useRef<string | null>(null);

  useEffect(() => {
    statusCallbackRef.current = onStatusChange;
  }, [onStatusChange]);

  // Initial REST snapshot plus authenticated socket state changes; no status polling.
  useEffect(() => {
    if (!isOpen || !token) {
      hasAutoStarted.current = false;
      connectFailedRef.current = false;
      lastNotifiedStatusRef.current = null;
      return;
    }

    let stopped = false;
    const updateStatus = (data: WhatsAppSessionStatus) => {
      if (stopped) return;
      setStatusData(data);
      if (lastNotifiedStatusRef.current !== data.status) {
        lastNotifiedStatusRef.current = data.status;
        statusCallbackRef.current?.(data);
      }
    };
    const socket = getCrmAiSocket(token);
    const handleSession = (event: { userId?: string; status: WhatsAppSessionStatus["status"]; phoneNumber?: string | null; pushName?: string | null }) => {
      if (event.userId !== currentUser?.id) {
        void getTeamWhatsAppSessions(token).then(setTeamSessions).catch(() => undefined);
        return;
      }
      setStatusData((prev) => {
        const next: WhatsAppSessionStatus =
          event.status === "DISCONNECTED" || event.status === "FAILED"
            ? {
                status: event.status,
                phoneNumber: null,
                pushName: null,
                qrCode: null,
                lastConnectedAt: null,
              }
            : {
                status: event.status,
                phoneNumber: event.phoneNumber ?? prev?.phoneNumber ?? null,
                pushName: event.pushName ?? prev?.pushName ?? null,
                qrCode: event.status === "CONNECTED" ? null : prev?.qrCode ?? null,
                lastConnectedAt:
                  event.status === "CONNECTED"
                    ? prev?.lastConnectedAt ?? new Date().toISOString()
                    : prev?.lastConnectedAt ?? null,
              };
        if (lastNotifiedStatusRef.current !== next.status) {
          lastNotifiedStatusRef.current = next.status;
          statusCallbackRef.current?.(next);
        }
        return next;
      });
      void getTeamWhatsAppSessions(token).then(setTeamSessions).catch(() => undefined);
    };
    const handleQr = (event: { userId: string; qrCode: string }) => {
      if (event.userId === currentUser?.id) {
        updateStatus({
          status: "QR_READY",
          phoneNumber: null,
          pushName: null,
          qrCode: event.qrCode,
          lastConnectedAt: null,
        });
      }
    };
    socket.on("whatsapp.session", handleSession);
    socket.on("whatsapp.qr", handleQr);
    void getWhatsAppSessionStatus(token).then((data) => {
      updateStatus(data);
    }).catch(() => undefined);
    void getTeamWhatsAppSessions(token).then(setTeamSessions).catch(() => undefined);

    return () => {
      stopped = true;
      socket.off("whatsapp.session", handleSession);
      socket.off("whatsapp.qr", handleQr);
    };
  }, [isOpen, token, currentUser?.id]);

  // Fallback status/QR sync only while modal is open and waiting on CONNECTING
  useEffect(() => {
    if (!isOpen || !token || statusData?.status !== "CONNECTING") return;
    const timer = window.setInterval(() => {
      void getWhatsAppSessionStatus(token)
        .then((data) => {
          setStatusData(data);
          if (lastNotifiedStatusRef.current !== data.status) {
            lastNotifiedStatusRef.current = data.status;
            statusCallbackRef.current?.(data);
          }
        })
        .catch(() => undefined);
    }, 2500);
    return () => window.clearInterval(timer);
  }, [isOpen, token, statusData?.status]);

  const handleStartConnect = async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    connectFailedRef.current = false;
    try {
      const connectRes = await connectWhatsAppSession(token);
      if (connectRes?.status === "QR_READY" && connectRes.qrCode) {
        const qrState: WhatsAppSessionStatus = {
          status: "QR_READY",
          phoneNumber: null,
          pushName: null,
          qrCode: connectRes.qrCode,
          lastConnectedAt: null,
        };
        setStatusData(qrState);
        if (lastNotifiedStatusRef.current !== qrState.status) {
          lastNotifiedStatusRef.current = qrState.status;
          statusCallbackRef.current?.(qrState);
        }
        return;
      }
      const data = await getWhatsAppSessionStatus(token);
      setStatusData(data);
      if (lastNotifiedStatusRef.current !== data.status) {
        lastNotifiedStatusRef.current = data.status;
        statusCallbackRef.current?.(data);
      }
    } catch (err: any) {
      connectFailedRef.current = true;
      setError(err.message || "Failed to initiate WhatsApp connection");
    } finally {
      setLoading(false);
    }
  };

  const handleDisconnect = async () => {
    if (!token) return;
    setDisconnecting(true);
    setError(null);
    try {
      await disconnectWhatsAppSession(token);
      const data = await getWhatsAppSessionStatus(token);
      setStatusData(data);
      if (lastNotifiedStatusRef.current !== data.status) {
        lastNotifiedStatusRef.current = data.status;
        statusCallbackRef.current?.(data);
      }
    } catch (err: any) {
      setError(err.message || "Failed to disconnect WhatsApp session");
    } finally {
      setDisconnecting(false);
    }
  };

  if (!isOpen) return null;

  const isConnected = statusData?.status === "CONNECTED";
  const isQrReady = statusData?.status === "QR_READY" && statusData.qrCode;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="WhatsApp Accounts Manager"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150"
    >
      <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-gray-100 overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="p-5 border-b border-gray-100 flex items-center justify-between bg-primary-700 text-white">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-white/15 rounded-xl">
              <Smartphone className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base leading-tight">WhatsApp Accounts Manager</h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-white/20 text-white">
                  WA Web
                </span>
              </div>
              <p className="text-xs text-primary-100">Linked device session &amp; multi-agent routing</p>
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
        <div className="p-2.5 bg-gray-50 border-b border-gray-200 flex items-center gap-2">
          <button
            onClick={() => setActiveTab("my_account")}
            className={`flex-1 py-1.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              activeTab === "my_account"
                ? "bg-white text-primary-800 shadow-2xs border border-gray-200"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>My Account {isConnected ? "(Connected)" : ""}</span>
          </button>

          <button
            onClick={() => setActiveTab("team_accounts")}
            className={`flex-1 py-1.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              activeTab === "team_accounts"
                ? "bg-white text-primary-800 shadow-2xs border border-gray-200"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>All Connected Team ({teamSessions.filter((s) => s.status === "CONNECTED").length})</span>
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-6 overflow-y-auto flex-1">
          {error && (
            <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
              <span>{error}</span>
            </div>
          )}

          {activeTab === "my_account" ? (
            <div className="flex flex-col items-center text-center space-y-4">
              {isConnected ? (
                <div className="space-y-4 py-2 w-full">
                  <div className="w-16 h-16 bg-primary-100 text-primary-600 rounded-2xl mx-auto flex items-center justify-center shadow-inner animate-in zoom-in-95">
                    <CheckCircle2 className="w-9 h-9" />
                  </div>
                  <div>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-primary-100 text-primary-800">
                      <span>WA Web · Linked &amp; Connected</span>
                    </span>
                    <h4 className="font-bold text-gray-900 text-lg mt-2">
                      +{statusData?.phoneNumber || "Connected Number"}
                    </h4>
                    {statusData?.pushName && (
                      <p className="text-sm text-gray-500 font-medium">{statusData.pushName}</p>
                    )}
                    {statusData?.lastConnectedAt && (
                      <p className="text-xs text-gray-400 mt-1">
                        Session Active Since: {new Date(statusData.lastConnectedAt).toLocaleString()}
                      </p>
                    )}
                  </div>

                  <div className="bg-primary-50 border border-primary-200/80 rounded-2xl p-3.5 text-left text-xs text-primary-900 flex items-start gap-2.5">
                    <ShieldCheck className="w-5 h-5 text-primary-600 shrink-0 mt-0.5" />
                    <p>
                      <strong>Strict Privacy Active:</strong> Zero personal chats are saved. The system strictly ingests messages for phone numbers matching verified CRM contacts.
                    </p>
                  </div>

                  <button
                    onClick={handleDisconnect}
                    disabled={disconnecting}
                    className="w-full py-2.5 px-4 bg-rose-50 hover:bg-rose-100 active:bg-rose-200 text-rose-700 rounded-xl text-sm font-semibold transition-colors flex items-center justify-center gap-2 border border-rose-200"
                  >
                    {disconnecting ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <LogOut className="w-4 h-4" />
                    )}
                    <span>Disconnect This Account</span>
                  </button>
                </div>
              ) : isQrReady ? (
                <div className="space-y-3 w-full">
                  <p className="text-xs text-gray-600">
                    Open WhatsApp on your phone &gt; <strong>Linked Devices</strong> &gt; <strong>Link a Device</strong> and scan this QR code:
                  </p>
                  <div className="p-3 bg-white border-2 border-primary-500/40 rounded-2xl inline-block shadow-md">
                    <img
                      src={statusData.qrCode!}
                      alt="WhatsApp QR Code"
                      className="w-56 h-56 object-contain rounded-lg"
                    />
                  </div>
                  <div className="flex items-center justify-center gap-1.5 text-xs text-primary-700 font-semibold animate-pulse">
                    <RefreshCw className="w-3.5 h-3.5 animate-spin text-primary-600" />
                    <span>Live scanning active... (Auto-connects in real-time)</span>
                  </div>
                  <div className="flex items-center justify-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={handleStartConnect}
                      disabled={loading}
                      className="text-xs font-semibold text-primary-700 hover:text-primary-800 flex items-center justify-center gap-1"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                      <span>Refresh QR Code</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDisconnect}
                      disabled={disconnecting}
                      className="text-xs font-semibold text-rose-600 hover:text-rose-700"
                    >
                      {disconnecting ? "Stopping..." : "Cancel"}
                    </button>
                  </div>
                </div>
              ) : statusData?.status === "CONNECTING" || loading ? (
                <div className="space-y-4 py-6 w-full">
                  <div className="w-16 h-16 bg-amber-50 text-amber-600 rounded-2xl mx-auto flex items-center justify-center">
                    <RefreshCw className="w-8 h-8 animate-spin" />
                  </div>
                  <div>
                    <h4 className="font-bold text-gray-900 text-base">
                      {loading ? "Starting WhatsApp Pairing..." : "Connecting to WhatsApp..."}
                    </h4>
                    <p className="text-xs text-gray-500 mt-1 max-w-xs mx-auto">
                      Syncing with WhatsApp Web servers. Your QR code or live connection will appear here shortly.
                    </p>
                  </div>
                  <div className="flex items-center justify-center gap-2 pt-2">
                    <button
                      type="button"
                      onClick={handleStartConnect}
                      disabled={loading}
                      className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-xs font-bold transition-colors disabled:opacity-50"
                    >
                      Retry Connection
                    </button>
                    <button
                      type="button"
                      onClick={handleDisconnect}
                      disabled={disconnecting}
                      className="px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-xl text-xs font-semibold transition-colors border border-rose-200 disabled:opacity-50"
                    >
                      {disconnecting ? "Stopping..." : "Stop Connecting"}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4 py-4 w-full">
                  <div className="w-16 h-16 bg-gray-100 text-gray-500 rounded-2xl mx-auto flex items-center justify-center">
                    <QrCode className="w-8 h-8" />
                  </div>
                  <div>
                    <h4 className="font-bold text-gray-900 text-base">Connect Your WhatsApp</h4>
                    <p className="text-xs text-gray-500 mt-1 max-w-xs mx-auto">
                      Link your individual WhatsApp account to send and receive lead messages directly inside the CRM.
                    </p>
                  </div>

                  <div className="bg-sky-50 border border-sky-200/80 rounded-2xl p-3 text-left text-xs text-sky-900 flex items-start gap-2.5">
                    <ShieldCheck className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                    <p>
                      Personal chats with family and friends are 100% ignored. Only messages from CRM leads are captured.
                    </p>
                  </div>

                  <button
                    onClick={handleStartConnect}
                    disabled={loading}
                    className="w-full py-3 px-4 bg-primary-600 hover:bg-primary-700 active:bg-primary-800 text-white rounded-xl text-sm font-bold transition-all shadow-sm flex items-center justify-center gap-2"
                  >
                    {loading ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <QrCode className="w-4 h-4" />
                    )}
                    <span>Generate QR &amp; Connect</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            /* Tab 2: Team Accounts Overview */
            <div className="space-y-3">
              <div className="text-xs text-gray-500">
                All team members who connect their WhatsApp account can cross-message leads while preserving lead assignment continuity:
              </div>

              {teamSessions.length === 0 ? (
                <div className="py-10 text-center text-gray-400 text-xs">
                  No team sessions connected yet.
                </div>
              ) : (
                teamSessions.map((session) => {
                  const isSessConnected = session.status === "CONNECTED";
                  const isCurrent = session.userId === currentUser?.id;

                  return (
                    <div
                      key={session.id || session.userId}
                      className="p-3 bg-white border border-gray-200/90 rounded-2xl shadow-2xs flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-10 h-10 rounded-2xl flex items-center justify-center font-bold text-xs ${
                            isSessConnected
                              ? "bg-primary-100 text-primary-800 border border-primary-200"
                              : "bg-gray-100 text-gray-500"
                          }`}
                        >
                          {session.userName.charAt(0)}
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-xs text-gray-900">{session.userName}</span>
                            {isCurrent && (
                              <span className="text-[10px] bg-primary-100 text-primary-800 font-bold px-1.5 py-0.2 rounded">
                                You
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-gray-500">
                            {session.phoneNumber ? `+${session.phoneNumber}` : "No phone registered"} • {session.userRole}
                          </span>
                        </div>
                      </div>

                      <span
                        className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${
                          isSessConnected
                            ? "bg-primary-100 text-primary-800 border border-primary-200"
                            : "bg-gray-100 text-gray-500"
                        }`}
                      >
                        {isSessConnected ? "● Connected" : "○ Offline"}
                      </span>
                    </div>
                  );
                })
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
