import { useEffect, useMemo, useRef, useState } from "react";
import {
  getDashboardPartnerTrends,
  type DashboardPartnerTrendsResponse,
  type PartnerLineMeta,
  type PerformanceTabKey,
  type UsagePeriodPreset,
} from "@/lib/super-admin-api";
import { useAuthStore } from "@/store/auth";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
} from "recharts";
import { BarChart3, Clock, RefreshCw } from "lucide-react";
import { Skeleton } from "@/components/ui/Skeleton";
import { cn } from "@/lib/utils";

const PERIOD_PILLS: Array<{ key: UsagePeriodPreset; label: string }> = [
  { key: "7d", label: "1 Week" },
  { key: "14d", label: "2 Weeks" },
  { key: "30d", label: "1 Month" },
  { key: "60d", label: "2 Months" },
  { key: "90d", label: "3 Months" },
];

const PERFORMANCE_TABS: Array<{
  key: PerformanceTabKey;
  label: string;
  unitDesc: string;
}> = [
  { key: "overall", label: "Total Performance", unitDesc: "Composite score (0–100%)" },
  { key: "attendance", label: "Attendance", unitDesc: "% of active classes taking attendance" },
  { key: "ibadah", label: "Ibadah", unitDesc: "% of active students submitting Ibadah" },
  { key: "logins", label: "Logins", unitDesc: "% of possible accounts logging in" },
  { key: "homework", label: "Homework", unitDesc: "% of active classes assigning homework" },
  { key: "classTests", label: "Class Tests", unitDesc: "% of active classes with running tests" },
];

const LINE_COLORS = [
  "#4f46e5", // indigo
  "#059669", // emerald
  "#e11d48", // rose
  "#0284c7", // sky
  "#d97706", // amber
  "#9333ea", // purple
  "#0d9488", // teal
  "#ea580c", // orange
  "#2563eb", // blue
  "#65a30d", // lime
];

function computeDynamicYMax(values: number[]): number {
  const maxVal = values.length > 0 ? Math.max(...values) : 0;
  if (maxVal <= 0) return 10;
  if (maxVal <= 10) return Math.min(100, Math.ceil(maxVal * 1.3));
  return Math.min(100, Math.ceil((maxVal * 1.15) / 5) * 5);
}

function CustomPartnerTooltip({
  active,
  payload,
  partners,
  unitLabel,
}: {
  active?: boolean;
  payload?: any[];
  partners: PartnerLineMeta[];
  unitLabel: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0]?.payload;
  const sorted = [...payload].sort((a, b) => Number(b.value ?? 0) - Number(a.value ?? 0));

  return (
    <div className="bg-white/95 backdrop-blur-xs border border-gray-200 rounded-xl shadow-lg p-3 text-xs space-y-2 min-w-[210px]">
      <div className="border-b border-gray-100 pb-1.5">
        <p className="font-bold text-gray-900">{row?.date || row?.label}</p>
        <p className="text-[10px] text-gray-500">{unitLabel}</p>
      </div>
      <div className="space-y-1">
        {sorted.map((entry, idx) => {
          const partner = partners.find((p) => p.assigneeId === entry.dataKey);
          return (
            <div key={entry.dataKey} className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="text-[10px] font-bold text-gray-400 w-3">#{idx + 1}</span>
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: entry.color }}
                />
                <span className="font-medium text-gray-800 truncate max-w-[130px]">
                  {partner ? `${partner.name}${partner.isMe ? " (You)" : ""}` : entry.name}
                </span>
                {partner && (
                  <span className="text-[10px] text-gray-400">({partner.madrasaCount})</span>
                )}
              </div>
              <span className="font-extrabold text-gray-950 tabular-nums">
                {entry.value ?? 0}%
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function DashboardPartnerTrends() {
  const { accessToken } = useAuthStore();

  const [period, setPeriod] = useState<UsagePeriodPreset>("7d");
  const [activeTab, setActiveTab] = useState<PerformanceTabKey>("overall");
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<DashboardPartnerTrendsResponse | null>(null);
  const reqSeqRef = useRef(0);

  const loadTrends = (forceRefresh = false) => {
    if (!accessToken) return;
    const seq = ++reqSeqRef.current;
    setLoading(true);
    getDashboardPartnerTrends(accessToken, period, forceRefresh)
      .then((res) => {
        if (seq !== reqSeqRef.current) return;
        setData(res);
      })
      .catch(() => {
        if (seq === reqSeqRef.current) setData(null);
      })
      .finally(() => {
        if (seq === reqSeqRef.current) setLoading(false);
      });
  };

  useEffect(() => {
    loadTrends(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken, period]);

  const tabMeta = PERFORMANCE_TABS.find((t) => t.key === activeTab) || PERFORMANCE_TABS[0];
  const partners = useMemo(() => data?.partners || [], [data]);

  const { chartData, yMax, portfolioAvg } = useMemo(() => {
    if (!data) return { chartData: [], yMax: 100, portfolioAvg: 0 };
    const allValues: number[] = [];
    const rows = data.series.map((pt) => {
      const vals = pt[activeTab] || {};
      for (const v of Object.values(vals)) {
        allValues.push(Number(v || 0));
      }
      return {
        date: pt.date,
        label: pt.label,
        ...vals,
      };
    });
    const avg =
      allValues.length > 0
        ? Math.round(allValues.reduce((s, v) => s + v, 0) / allValues.length)
        : 0;
    return {
      chartData: rows,
      yMax: computeDynamicYMax(allValues),
      portfolioAvg: avg,
    };
  }, [data, activeTab]);

  return (
    <section
      aria-label="Partner-Wise Trends"
      className="rounded-2xl border border-gray-100 bg-white p-4 sm:p-5 shadow-2xs space-y-4"
    >
      {/* Header & Period Selector (1w to 3m) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-gray-100">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="p-2 rounded-xl bg-indigo-50 text-indigo-600 shrink-0">
            <BarChart3 className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-bold text-gray-950">
              Partner-Wise Trends
            </h2>
            <p className="text-[11px] text-gray-500 mt-0.5">
              All madrasas combined &amp; grouped by partner · {tabMeta.unitDesc} ({data?.period.from || "—"} → {data?.period.to || "—"})
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <div className="inline-flex items-center gap-1 bg-gray-100 p-0.5 rounded-xl overflow-x-auto">
            <Clock className="w-3 h-3 text-gray-400 ml-1.5 hidden sm:block shrink-0" />
            {PERIOD_PILLS.map((p) => (
              <button
                key={p.key}
                type="button"
                onClick={() => setPeriod(p.key)}
                className={cn(
                  "px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer",
                  period === p.key ? "bg-gray-900 text-white" : "text-gray-600 hover:text-gray-900"
                )}
              >
                {p.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => loadTrends(true)}
            title="Refresh"
            className="p-1.5 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 cursor-pointer"
          >
            <RefreshCw className={cn("w-3.5 h-3.5", loading && "animate-spin")} />
          </button>
        </div>
      </div>

      {/* Performance Area Tabs */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {PERFORMANCE_TABS.map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={cn(
                  "px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border shrink-0 cursor-pointer",
                  isActive
                    ? "bg-primary-600 text-white border-primary-600 shadow-2xs"
                    : "bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100"
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {!loading && partners.length > 0 && (
          <div className="flex items-center gap-2 text-[11px] text-gray-500">
            <span className="px-2 py-0.5 rounded-md bg-gray-100 font-semibold text-gray-700">
              Unit: % (Scale 0–{yMax}%)
            </span>
            <span className="px-2 py-0.5 rounded-md bg-indigo-50 font-semibold text-indigo-700">
              Avg: {portfolioAvg}%
            </span>
          </div>
        )}
      </div>

      {/* Single Multi-Line Chart: 1 Line per Partner */}
      {loading ? (
        <Skeleton className="h-72 w-full rounded-xl" />
      ) : partners.length === 0 ? (
        <div className="py-10 text-center text-xs text-gray-500">
          No madrasas assigned to partners yet.
        </div>
      ) : (
        <div className="space-y-3">
          <div className="w-full h-72 sm:h-80">
            <ResponsiveContainer>
              <LineChart data={chartData} margin={{ top: 12, right: 16, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 10, fill: "#64748b" }}
                  tickLine={false}
                  axisLine={false}
                  minTickGap={16}
                />
                <YAxis
                  domain={[0, yMax]}
                  tickFormatter={(v) => `${v}%`}
                  tick={{ fontSize: 10, fill: "#64748b" }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  content={<CustomPartnerTooltip partners={partners} unitLabel={tabMeta.unitDesc} />}
                />
                <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
                {portfolioAvg > 0 && (
                  <ReferenceLine
                    y={portfolioAvg}
                    stroke="#94a3b8"
                    strokeDasharray="4 4"
                    label={{
                      value: `Avg ${portfolioAvg}%`,
                      position: "insideTopRight",
                      fill: "#64748b",
                      fontSize: 10,
                    }}
                  />
                )}
                {partners.map((partner, idx) => (
                  <Line
                    key={partner.assigneeId}
                    type="monotone"
                    dataKey={partner.assigneeId}
                    name={`${partner.name}${partner.isMe ? " (You)" : ""} (${partner.madrasaCount})`}
                    stroke={LINE_COLORS[idx % LINE_COLORS.length]}
                    strokeWidth={partner.isMe ? 2.8 : 2}
                    dot={{ r: period === "7d" || period === "14d" ? 3 : 2, strokeWidth: 1.5 }}
                    activeDot={{ r: 5 }}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Compact Partner Summary Chips (Period Average) */}
          <div className="flex flex-wrap gap-2 pt-2 border-t border-gray-100">
            {partners.map((partner, idx) => (
              <div
                key={partner.assigneeId}
                className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-gray-50 border border-gray-200/80 text-xs"
              >
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: LINE_COLORS[idx % LINE_COLORS.length] }}
                />
                <span className="font-semibold text-gray-800">
                  {partner.name}
                  {partner.isMe ? " (You)" : ""}
                </span>
                <span className="text-[11px] text-gray-500">({partner.madrasaCount} madrasas)</span>
                <span className="font-bold text-gray-900 tabular-nums">
                  {partner.averages[activeTab]}% avg
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
