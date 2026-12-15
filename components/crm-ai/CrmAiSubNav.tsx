import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Sparkles,
  Target,
  MessageSquare,
  Zap,
  AlertCircle,
  Smartphone,
  Wifi,
  WifiOff,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth";
import {
  getWhatsAppSessionStatus,
  getTeamWhatsAppSessions,
  type WhatsAppSessionStatus,
  type TeamSessionItem,
} from "@/lib/crm-whatsapp-api";
import { getCrmAiSocket } from "@/lib/crm-ai-socket";
import { WhatsAppConnectModal } from "./WhatsAppConnectModal";

export interface CrmAiNavItem {
  href: string;
  label: string;
  shortLabel: string;
  icon: typeof Sparkles;
  badge?: string | number;
}

const CRM_AI_NAV_ITEMS: CrmAiNavItem[] = [
  {
    href: "/admin/crm-ai/leads",
    label: "Leads & Pipeline",
    shortLabel: "Leads",
    icon: Target,
    badge: "WA-First",
  },
  {
    href: "/admin/crm-ai/whatsapp",
    label: "WhatsApp Hub",
    shortLabel: "WhatsApp",
    icon: MessageSquare,
  },
  {
    href: "/admin/crm-ai/campaigns",
    label: "Automations",
    shortLabel: "Automations",
    icon: Zap,
  },
  {
    href: "/admin/crm-ai/unanswered",
    label: "Unanswered Desk",
    shortLabel: "Unanswered",
    icon: AlertCircle,
    badge: "24h+",
  },
];

interface CrmAiSubNavProps {
  className?: string;
}

export function CrmAiSubNav({ className }: CrmAiSubNavProps) {
  const location = useLocation();
  const currentPath = location.pathname;
  const activeTabRef = useRef<HTMLAnchorElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const token = useAuthStore((s) => s.accessToken);
  const currentUser = useAuthStore((s) => s.user);

  const [sessionStatus, setSessionStatus] = useState<WhatsAppSessionStatus | null>(null);
  const [teamSessions, setTeamSessions] = useState<TeamSessionItem[]>([]);
  const [showConnectModal, setShowConnectModal] = useState(false);

  useEffect(() => {
    if (activeTabRef.current && containerRef.current) {
      activeTabRef.current.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
        inline: "center",
      });
    }
  }, [currentPath]);

  useEffect(() => {
    if (!token) return;
    let active = true;

    void getWhatsAppSessionStatus(token)
      .then((res) => {
        if (active) setSessionStatus(res);
      })
      .catch(() => undefined);

    void getTeamWhatsAppSessions(token)
      .then((res) => {
        if (active) setTeamSessions(res || []);
      })
      .catch(() => undefined);

    const socket = getCrmAiSocket(token);
    const handleSession = (event: {
      userId?: string;
      status: WhatsAppSessionStatus["status"];
      phoneNumber?: string | null;
      pushName?: string | null;
      lastConnectedAt?: string | null;
    }) => {
      if (!active) return;
      if (event.userId && currentUser?.id && event.userId === currentUser.id) {
        setSessionStatus((prev) => {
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
            phoneNumber: event.phoneNumber ?? prev?.phoneNumber ?? null,
            pushName: event.pushName ?? prev?.pushName ?? null,
            qrCode: event.status === "CONNECTED" ? null : prev?.qrCode ?? null,
            lastConnectedAt:
              event.lastConnectedAt ??
              (event.status === "CONNECTED"
                ? prev?.lastConnectedAt ?? new Date().toISOString()
                : prev?.lastConnectedAt ?? null),
          };
        });
      }
      void getTeamWhatsAppSessions(token)
        .then((res) => {
          if (active) setTeamSessions(res || []);
        })
        .catch(() => undefined);
    };

    const handleQr = (event: { userId?: string; qrCode?: string }) => {
      if (!active) return;
      if (event.userId && currentUser?.id && event.userId === currentUser.id) {
        setSessionStatus((prev) => ({
          status: "QR_READY",
          phoneNumber: prev?.phoneNumber ?? null,
          pushName: prev?.pushName ?? null,
          qrCode: event.qrCode ?? prev?.qrCode ?? null,
          lastConnectedAt: prev?.lastConnectedAt ?? null,
        }));
      }
    };

    const handleSocketConnect = () => {
      if (!active) return;
      void getWhatsAppSessionStatus(token)
        .then((res) => {
          if (active) setSessionStatus(res);
        })
        .catch(() => undefined);
    };

    socket.on("whatsapp.session", handleSession);
    socket.on("whatsapp.qr", handleQr);
    socket.on("connect", handleSocketConnect);
    return () => {
      active = false;
      socket.off("whatsapp.session", handleSession);
      socket.off("whatsapp.qr", handleQr);
      socket.off("connect", handleSocketConnect);
    };
  }, [token, currentUser?.id]);

  const isConnected = sessionStatus?.status === "CONNECTED";
  const hasLinkedDevice = Boolean(
    sessionStatus?.phoneNumber || sessionStatus?.lastConnectedAt,
  );
  const isQrReady = sessionStatus?.status === "QR_READY";
  const isReconnecting =
    sessionStatus?.status === "CONNECTING" && hasLinkedDevice;
  const connectedTeamCount = teamSessions.filter((s) => s.status === "CONNECTED").length;

  return (
    <div className={cn("space-y-2 mb-4 sm:mb-5 select-none", className)}>
      <nav
        aria-label="CRM-AI Modules Navigation"
        className="relative bg-white/95 backdrop-blur-md border border-primary-200/80 rounded-2xl p-1.5 shadow-2xs flex flex-col xl:flex-row xl:items-center xl:justify-between gap-2"
      >
        <div
          ref={containerRef}
          className="flex items-center gap-1 overflow-x-auto md:overflow-visible md:flex-wrap no-scrollbar py-0.5 px-0.5 flex-nowrap scroll-smooth min-w-0"
          style={{ WebkitOverflowScrolling: "touch" }}
        >
          {CRM_AI_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              currentPath === item.href ||
              (item.href !== "/admin/crm-ai/leads" &&
                currentPath.startsWith(item.href));

            return (
              <Link
                key={item.href}
                to={item.href}
                ref={isActive ? activeTabRef : null}
                className={cn(
                  "group relative flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold tracking-tight transition-all duration-200 shrink-0 select-none whitespace-nowrap",
                  isActive
                    ? "bg-primary-600 text-white shadow-sm shadow-primary-600/25 ring-1 ring-primary-500/20"
                    : "text-gray-600 hover:text-primary-800 hover:bg-primary-50/80",
                )}
              >
                <Icon
                  className={cn(
                    "w-3.5 h-3.5 transition-transform duration-200 shrink-0",
                    isActive
                      ? "text-white"
                      : "text-gray-400 group-hover:text-primary-700 group-hover:scale-110",
                  )}
                />
                <span className="hidden md:inline">{item.label}</span>
                <span className="md:hidden">{item.shortLabel}</span>

                {item.badge && (
                  <span
                    className={cn(
                      "text-[10px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-full leading-none",
                      isActive
                        ? "bg-white/20 text-white"
                        : "bg-primary-100 text-primary-800",
                    )}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </div>

        {/* Persistent WhatsApp Connection Status & Type Pill */}
        <div className="flex items-center justify-between xl:justify-end gap-2 px-1 xl:px-0.5 border-t xl:border-t-0 pt-1.5 xl:pt-0 border-gray-100 shrink-0">
          <button
            type="button"
            onClick={() => setShowConnectModal(true)}
            title="View or manage WhatsApp connection"
            className={cn(
              "w-full xl:w-auto flex items-center justify-between xl:justify-start gap-2 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all active:scale-[0.98] whitespace-nowrap",
              isConnected
                ? "bg-primary-50 text-primary-900 border-primary-200 hover:bg-primary-100/80"
                : isQrReady || isReconnecting
                  ? "bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100/80"
                  : "bg-rose-50/90 text-rose-900 border-rose-200 hover:bg-rose-100/80",
            )}
          >
            <span className="flex items-center gap-1.5 min-w-0">
              {isConnected ? (
                <Wifi className="w-3.5 h-3.5 text-primary-700 shrink-0" />
              ) : isQrReady || isReconnecting ? (
                <Smartphone className="w-3.5 h-3.5 text-amber-600 shrink-0 animate-pulse" />
              ) : (
                <WifiOff className="w-3.5 h-3.5 text-rose-600 shrink-0" />
              )}
              <span className="px-1.5 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider bg-white/80 border border-black/5 text-gray-700 shrink-0">
                WA Web
              </span>
              <span className="truncate">
                {isConnected
                  ? `+${sessionStatus?.phoneNumber || "Connected"}`
                  : isQrReady
                    ? "Scan QR"
                    : isReconnecting
                      ? "Reconnecting..."
                      : connectedTeamCount > 0
                        ? `Not Linked (Team: ${connectedTeamCount})`
                        : "Not Connected"}
              </span>
            </span>

            <span
              className={cn(
                "w-2 h-2 rounded-full shrink-0",
                isConnected
                  ? "bg-primary-600 ring-2 ring-primary-200"
                  : isQrReady || isReconnecting
                    ? "bg-amber-500 ring-2 ring-amber-200 animate-pulse"
                    : "bg-rose-500 ring-2 ring-rose-200",
              )}
            />
          </button>
        </div>
      </nav>

      <WhatsAppConnectModal
        isOpen={showConnectModal}
        onClose={() => setShowConnectModal(false)}
        onStatusChange={(next) => setSessionStatus(next)}
      />
    </div>
  );
}
