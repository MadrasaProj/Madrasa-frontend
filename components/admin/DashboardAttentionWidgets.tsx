import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  getLeastPerformingAssignedMadrasas,
  type LeastPerformingMadrasaItem,
} from "@/lib/super-admin-api";
import { getUrgentLeads, type UrgentLeadItem } from "@/lib/crm-api";
import { useAuthStore } from "@/store/auth";
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  ExternalLink,
  Flame,
  MessageSquare,
  Phone,
  TrendingDown,
  ArrowRight,
} from "lucide-react";
import { Skeleton } from "@/components/ui/Skeleton";
import { cn } from "@/lib/utils";

export function DashboardAttentionWidgets() {
  const { accessToken } = useAuthStore();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [madrasas, setMadrasas] = useState<LeastPerformingMadrasaItem[]>([]);
  const [totalAssigned, setTotalAssigned] = useState(0);
  const [leads, setLeads] = useState<UrgentLeadItem[]>([]);
  const [leadScope, setLeadScope] = useState<"me" | "all">("me");

  useEffect(() => {
    if (!accessToken) return;
    let active = true;
    setLoading(true);
    Promise.all([
      getLeastPerformingAssignedMadrasas(accessToken).catch(() => ({
        data: [],
        totalAssigned: 0,
        periodDays: 3,
      })),
      getUrgentLeads(accessToken, leadScope).catch(() => ({
        data: [],
        totalEvaluated: 0,
      })),
    ])
      .then(([mRes, lRes]) => {
        if (!active) return;
        setMadrasas(mRes.data || []);
        setTotalAssigned(mRes.totalAssigned || 0);
        setLeads(lRes.data || []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [accessToken, leadScope]);

  return (
    <section
      aria-label="Immediate Attention Highlights"
      className="grid grid-cols-1 lg:grid-cols-2 gap-4"
    >
      {/* 1. Least Performing Assigned Madrasas (Last 3 Days) */}
      <div className="rounded-2xl border border-gray-100 bg-white p-4 sm:p-5 shadow-2xs flex flex-col justify-between space-y-3">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-gray-100">
          <div className="flex items-center gap-2 min-w-0">
            <span className="p-2 rounded-xl bg-rose-50 text-rose-600 shrink-0">
              <AlertTriangle className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-gray-950 truncate">
                Least Performing Madrasas (Last 3d)
              </h2>
              <p className="text-[11px] text-gray-500 truncate">
                Assigned to you · {totalAssigned} total assigned
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate("/admin/usage-health?assigneeId=me&period=7d")}
            className="text-xs font-semibold text-primary-600 hover:text-primary-700 inline-flex items-center gap-1 shrink-0 cursor-pointer"
          >
            View All <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {loading ? (
          <div className="space-y-2.5 py-2">
            <Skeleton className="h-14 w-full rounded-xl" />
            <Skeleton className="h-14 w-full rounded-xl" />
          </div>
        ) : totalAssigned === 0 ? (
          <div className="py-6 text-center text-xs text-gray-500">
            No active madrasas are currently assigned to your account.
          </div>
        ) : madrasas.length === 0 ? (
          <div className="py-6 px-4 rounded-xl bg-emerald-50/60 border border-emerald-100 flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <p className="text-xs font-medium text-emerald-900">
              All {totalAssigned} assigned madrasa{totalAssigned > 1 ? "s" : ""} are performing steadily over the last 3 days.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
            {madrasas.map((m) => (
              <div
                key={m.id}
                className="p-3 rounded-xl border border-rose-100 bg-rose-50/30 hover:bg-rose-50/60 transition-colors space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-gray-900 truncate">{m.name}</p>
                    <p className="text-[11px] text-gray-500 truncate">
                      {m.city ? `${m.city} · ` : ""}Att {m.attendance.avgClassesPerDay}/{m.attendance.totalClasses} cls · Iba {m.ibadah.avgStudentsPerDay}/{m.ibadah.totalStudents} stu
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {m.trend.direction === "DOWN" && (
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-rose-100 text-rose-700">
                        <TrendingDown className="w-3 h-3" />
                        {m.trend.deltaPct}%
                      </span>
                    )}
                    <span className="text-sm font-extrabold text-rose-700 tabular-nums">
                      {m.overallScore}%
                    </span>
                  </div>
                </div>

                {m.reasons.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {m.reasons.map((r, i) => (
                      <span
                        key={i}
                        className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-white text-rose-800 border border-rose-200"
                      >
                        {r}
                      </span>
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => navigate(`/admin/usage-health/${m.id}?period=7d`)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-primary-700 bg-white border border-primary-200 hover:bg-primary-50 cursor-pointer"
                  >
                    <BarChart3 className="w-3 h-3" />
                    Charts
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate(`/m/${m.slug}/admin`)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 cursor-pointer"
                  >
                    <ExternalLink className="w-3 h-3" />
                    Portal
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 2. Important Leads to Attend Immediately */}
      <div className="rounded-2xl border border-gray-100 bg-white p-4 sm:p-5 shadow-2xs flex flex-col justify-between space-y-3">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-gray-100">
          <div className="flex items-center gap-2 min-w-0">
            <span className="p-2 rounded-xl bg-amber-50 text-amber-600 shrink-0">
              <Flame className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-gray-950 truncate">
                Important Leads to Attend Immediately
              </h2>
              <p className="text-[11px] text-gray-500 truncate">
                {leadScope === "me" ? "Assigned to you" : "All team leads"} · Ranked by urgency
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="inline-flex rounded-lg bg-gray-100 p-0.5 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setLeadScope("me")}
                className={cn(
                  "px-2 py-0.5 rounded-md transition-colors cursor-pointer",
                  leadScope === "me" ? "bg-white text-gray-900 shadow-2xs" : "text-gray-500 hover:text-gray-800"
                )}
              >
                Mine
              </button>
              <button
                type="button"
                onClick={() => setLeadScope("all")}
                className={cn(
                  "px-2 py-0.5 rounded-md transition-colors cursor-pointer",
                  leadScope === "all" ? "bg-white text-gray-900 shadow-2xs" : "text-gray-500 hover:text-gray-800"
                )}
              >
                All
              </button>
            </div>
            <button
              type="button"
              onClick={() => navigate("/admin/crm-ai/leads")}
              className="text-xs font-semibold text-primary-600 hover:text-primary-700 inline-flex items-center gap-1 cursor-pointer"
            >
              Pipeline <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {loading ? (
          <div className="space-y-2.5 py-2">
            <Skeleton className="h-14 w-full rounded-xl" />
            <Skeleton className="h-14 w-full rounded-xl" />
          </div>
        ) : leads.length === 0 ? (
          <div className="py-6 px-4 rounded-xl bg-emerald-50/60 border border-emerald-100 flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <p className="text-xs font-medium text-emerald-900">
              No urgent leads pending right now. All high-priority follow-ups are up to date!
            </p>
          </div>
        ) : (
          <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
            {leads.map((lead) => {
              const phone = lead.contact?.phone || lead.contact?.whatsapp;
              const wa = (lead.contact?.whatsapp || lead.contact?.phone || "").replace(/\D/g, "");
              return (
                <div
                  key={lead.id}
                  className="p-3 rounded-xl border border-amber-100 bg-amber-50/25 hover:bg-amber-50/60 transition-colors space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-gray-900 truncate">{lead.name}</p>
                      <p className="text-[11px] text-gray-500 truncate">
                        {lead.place}, {lead.district}
                        {lead.studentCount > 0 ? ` · ${lead.studentCount} students` : ""}
                        {lead.assigneeName ? ` · ${lead.assigneeName}` : ""}
                      </p>
                    </div>
                    <span
                      className={cn(
                        "text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0",
                        lead.score === "READY_TO_CLOSE" || lead.score === "HOT"
                          ? "bg-rose-50 text-rose-700 border-rose-200"
                          : "bg-amber-50 text-amber-800 border-amber-200"
                      )}
                    >
                      {lead.status.replace(/_/g, " ")}
                    </span>
                  </div>

                  {lead.urgencyReasons.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {lead.urgencyReasons.map((r, i) => (
                        <span
                          key={i}
                          className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-white text-amber-900 border border-amber-200"
                        >
                          {r}
                        </span>
                      ))}
                    </div>
                  )}

                  {lead.lastNote && (
                    <p className="text-[11px] text-gray-600 line-clamp-1 italic">
                      &ldquo;{lead.lastNote}&rdquo;
                    </p>
                  )}

                  <div className="flex items-center justify-end gap-1.5 pt-0.5">
                    {phone && (
                      <a
                        href={`tel:${phone}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-gray-700 bg-white border border-gray-200 hover:bg-gray-50"
                      >
                        <Phone className="w-3 h-3" />
                        Call
                      </a>
                    )}
                    {wa && (
                      <a
                        href={`https://wa.me/${wa}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-emerald-700 bg-white border border-emerald-200 hover:bg-emerald-50"
                      >
                        <MessageSquare className="w-3 h-3" />
                        WhatsApp
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => navigate(`/admin/crm-ai/leads?search=${encodeURIComponent(lead.name)}`)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-primary-700 bg-white border border-primary-200 hover:bg-primary-50 cursor-pointer"
                    >
                      Open Lead
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
