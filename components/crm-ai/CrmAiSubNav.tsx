import { useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Sparkles,
  Target,
  MessageSquare,
  Zap,
  AlertCircle,
  ArrowLeft,
  Smartphone,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";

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
    label: "Leads & Pipeline (AI)",
    shortLabel: "Leads",
    icon: Target,
    badge: "WA-First",
  },
  {
    href: "/admin/crm-ai/whatsapp",
    label: "WhatsApp Inbox & Live Chat",
    shortLabel: "WhatsApp",
    icon: MessageSquare,
  },
  {
    href: "/admin/crm-ai/campaigns",
    label: "Automations & Campaigns",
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

  useEffect(() => {
    if (activeTabRef.current && containerRef.current) {
      activeTabRef.current.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
        inline: "center",
      });
    }
  }, [currentPath]);

  return (
    <div className={cn("space-y-2 mb-4 sm:mb-5 select-none", className)}>
      {/* Beta Header Ribbon */}
      {/* <div className="bg-gradient-to-r from-emerald-800 via-teal-800 to-emerald-900 text-white rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 shadow-sm border border-emerald-700/50">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 bg-white/15 rounded-xl">
            <Sparkles className="w-4 h-4 text-emerald-300" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-sm tracking-tight text-white">
                CRM-AI (Beta)
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-400/20 text-emerald-200 border border-emerald-400/30">
                WhatsApp-First Facility
              </span>
            </div>
            <p className="text-[11px] text-emerald-100/80 hidden sm:block">
              Standalone AI & WhatsApp module running alongside your Classic CRM
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 ml-auto">
          <Link
            to="/admin/crm/leads"
            className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-emerald-100 transition-colors border border-white/10"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Switch to Classic CRM</span>
          </Link>
        </div>
      </div> */}

      {/* Module Navigation Tabs */}
      <nav
        aria-label="CRM-AI Modules Navigation"
        className="relative bg-white/95 backdrop-blur-md border border-emerald-200/60 rounded-2xl p-1 sm:p-1.5 shadow-2xs"
      >
        <div
          ref={containerRef}
          className="flex items-center gap-1 sm:gap-1.5 overflow-x-auto no-scrollbar py-0.5 px-0.5 flex-nowrap scroll-smooth"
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
                  "group relative flex items-center gap-2 px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold tracking-tight transition-all duration-200 shrink-0 select-none",
                  isActive
                    ? "bg-emerald-600 text-white shadow-sm shadow-emerald-600/25 ring-1 ring-emerald-500/20"
                    : "text-gray-600 hover:text-emerald-800 hover:bg-emerald-50/70",
                )}
              >
                <Icon
                  className={cn(
                    "w-4 h-4 transition-transform duration-200 shrink-0",
                    isActive
                      ? "text-white"
                      : "text-gray-400 group-hover:text-emerald-700 group-hover:scale-110",
                  )}
                />
                <span className="hidden md:inline whitespace-nowrap">
                  {item.label}
                </span>
                <span className="md:hidden whitespace-nowrap">
                  {item.shortLabel}
                </span>

                {item.badge && (
                  <span
                    className={cn(
                      "text-[10px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-full ml-0.5 leading-none",
                      isActive
                        ? "bg-white/20 text-white"
                        : "bg-emerald-100 text-emerald-800",
                    )}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
