import { useState, useEffect, useCallback, useMemo } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { DashboardLayout } from "@/components/DashboardLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import {
  getMadrasaUsageAnalytics,
  type MadrasaAnalyticsResponse,
  type UsagePeriodPreset,
  type UsageTrendInfo,
} from "@/lib/super-admin-api";
import { useAuthStore } from "@/store/auth";
import {
  ArrowLeft,
  RefreshCw,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Minus,
  BarChart3,
  Globe,
  GraduationCap,
  ExternalLink,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from "recharts";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const CHART_PERIODS: Array<{ key: UsagePeriodPreset; label: string }> = [
  { key: "7d", label: "Last 7d" },
  { key: "14d", label: "Last 14d" },
  { key: "30d", label: "Last 30d" },
];

function TrendBadge({ trend }: { trend?: UsageTrendInfo }) {
  if (!trend) return null;
  if (trend.direction === "UP") {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
        <TrendingUp className="w-3 h-3" />+{trend.deltaPct}%
      </span>
    );
  }
  if (trend.direction === "DOWN") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold border",
          trend.alertLevel === "CRITICAL_DROP"
            ? "bg-rose-50 text-rose-700 border-rose-200"
            : "bg-amber-50 text-amber-700 border-amber-200"
        )}
      >
        <TrendingDown className="w-3 h-3" />
        {trend.deltaPct}%
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-gray-100 text-gray-500 border border-gray-200">
      <Minus className="w-3 h-3" />
      Steady
    </span>
  );
}

function MetricChartCard({
  title,
  subtitle,
  valuePct,
  trend,
  data,
  dataKey,
  color,
  type = "area",
  height = 210,
}: {
  title: string;
  subtitle?: string;
  valuePct: number;
  trend?: UsageTrendInfo;
  data: any[];
  dataKey: string;
  color: string;
  type?: "area" | "bar";
  height?: number;
}) {
  const gradId = `grad-${dataKey}-${title.replace(/\W+/g, "")}`;
  const vals = data.map((d) => Number(d[dataKey] || 0));
  const maxVal = vals.length > 0 ? Math.max(...vals) : 0;
  const yMax =
    maxVal <= 0
      ? 10
      : maxVal <= 10
        ? Math.min(100, Math.ceil(maxVal * 1.3))
        : Math.min(100, Math.ceil((maxVal * 1.15) / 5) * 5);

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-4 sm:p-5 shadow-2xs space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-gray-900">{title}</h3>
          {subtitle && <p className="text-[11px] text-gray-500 mt-0.5">{subtitle}</p>}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[10px] font-semibold text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded">
            0–{yMax}%
          </span>
          <TrendBadge trend={trend} />
          <span className="text-lg font-extrabold text-gray-900 tabular-nums">{valuePct}%</span>
        </div>
      </div>

      {trend && trend.alertLevel !== "NONE" && (
        <div
          className={cn(
            "px-3 py-1.5 rounded-xl text-[11px] font-semibold border flex items-center gap-1.5",
            trend.alertLevel === "CRITICAL_DROP"
              ? "bg-rose-50 text-rose-800 border-rose-200"
              : "bg-amber-50 text-amber-800 border-amber-200"
          )}
        >
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          <span>{trend.message}</span>
        </div>
      )}

      <div style={{ width: "100%", height }}>
        <ResponsiveContainer>
          {type === "area" ? (
            <AreaChart data={data} margin={{ top: 6, right: 8, left: -16, bottom: 0 }}>
              <defs>
                <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={color} stopOpacity={0.25} />
                  <stop offset="95%" stopColor={color} stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="label" tick={{ fontSize: 10, fill: "#64748b" }} tickLine={false} axisLine={false} />
              <YAxis
                domain={[0, yMax]}
                tickFormatter={(v) => `${v}%`}
                tick={{ fontSize: 10, fill: "#64748b" }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                contentStyle={{ fontSize: 12, borderRadius: 12, borderColor: "#e2e8f0" }}
                formatter={(val: any) => [`${val}%`, title]}
              />
              <ReferenceLine y={valuePct} stroke="#94a3b8" strokeDasharray="4 4" />
              <Area
                type="monotone"
                dataKey={dataKey}
                stroke={color}
                strokeWidth={2.2}
                dot={{ r: 2.5, fill: color }}
                activeDot={{ r: 5 }}
                fillOpacity={1}
                fill={`url(#${gradId})`}
              />
            </AreaChart>
          ) : (
            <BarChart data={data} margin={{ top: 6, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="label" tick={{ fontSize: 10, fill: "#64748b" }} tickLine={false} axisLine={false} />
              <YAxis
                domain={[0, yMax]}
                tickFormatter={(v) => `${v}%`}
                tick={{ fontSize: 10, fill: "#64748b" }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                contentStyle={{ fontSize: 12, borderRadius: 12, borderColor: "#e2e8f0" }}
                formatter={(val: any) => [`${val}%`, title]}
              />
              <Bar dataKey={dataKey} fill={color} radius={[4, 4, 0, 0]} />
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export default function MadrasaUsageAnalyticsPage() {
  const { clientId } = useParams<{ clientId: string }>();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { accessToken } = useAuthStore();

  const initialPeriod = (searchParams.get("period") as UsagePeriodPreset) || "30d";
  const [period, setPeriod] = useState<UsagePeriodPreset>(
    ["7d", "14d", "30d"].includes(initialPeriod) ? initialPeriod : "30d"
  );
  const [scope, setScope] = useState<"GLOBAL" | "CLASS">("GLOBAL");
  const [selectedClassId, setSelectedClassId] = useState<string>("");
  const [onlyDroppingClasses, setOnlyDroppingClasses] = useState<boolean>(false);

  const [loading, setLoading] = useState(true);
  const [analytics, setAnalytics] = useState<MadrasaAnalyticsResponse | null>(null);

  const loadAnalytics = useCallback(async (forceRefresh = false) => {
    if (!accessToken || !clientId) return;
    setLoading(true);
    try {
      const res = await getMadrasaUsageAnalytics(clientId, { period, refresh: forceRefresh }, accessToken);
      setAnalytics(res);
      if (res.classes.length > 0) {
        setSelectedClassId((prev) =>
          prev && res.classes.some((c) => c.id === prev) ? prev : res.classes[0].id
        );
      }
    } catch (e: any) {
      toast.error(e?.message || "Failed to load madrasa analytics");
    } finally {
      setLoading(false);
    }
  }, [accessToken, clientId, period]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const filteredClasses = useMemo(() => {
    if (!analytics) return [];
    if (!onlyDroppingClasses) return analytics.classes;
    return analytics.classes.filter(
      (c) =>
        c.trends.overall.direction === "DOWN" ||
        c.trends.attendance.direction === "DOWN" ||
        c.trends.ibadah.direction === "DOWN"
    );
  }, [analytics, onlyDroppingClasses]);

  const activeClass = useMemo(() => {
    if (!analytics) return null;
    return analytics.classes.find((c) => c.id === selectedClassId) || analytics.classes[0] || null;
  }, [analytics, selectedClassId]);

  return (
    <DashboardLayout>
      <div className="space-y-5 max-w-7xl mx-auto pb-14 w-full min-w-0">
        <PageHeader
          title={analytics?.client.name || "Madrasa Performance Analytics"}
          subtitle={
            analytics
              ? `${analytics.client.slug} · ${analytics.client.counts.students} students · ${analytics.client.counts.classes} classes · ${analytics.period.workingDays} working days`
              : "Global & class-wise usage trends"
          }
          action={
            <div className="flex items-center gap-2">
              <button
                onClick={() => navigate("/admin/usage-health")}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-gray-700 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back
              </button>
              {analytics && (
                <button
                  onClick={() => navigate(`/m/${analytics.client.slug}/admin`)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-primary-600 rounded-xl hover:bg-primary-700 cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Portal
                </button>
              )}
            </div>
          }
        />

        {/* Controls Bar: Period & Scope */}
        <div className="bg-white rounded-2xl border border-gray-100 p-3.5 shadow-2xs flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setScope("GLOBAL")}
              className={cn(
                "inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer",
                scope === "GLOBAL" ? "bg-primary-600 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              )}
            >
              <Globe className="w-3.5 h-3.5" />
              Global (Whole Madrasa)
            </button>
            <button
              onClick={() => setScope("CLASS")}
              className={cn(
                "inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer",
                scope === "CLASS" ? "bg-primary-600 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              )}
            >
              <GraduationCap className="w-3.5 h-3.5" />
              Class-Wise ({analytics?.classes.length ?? 0})
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            {CHART_PERIODS.map((p) => (
              <button
                key={p.key}
                onClick={() => setPeriod(p.key)}
                className={cn(
                  "px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer",
                  period === p.key ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                )}
              >
                {p.label}
              </button>
            ))}
            <button
              onClick={() => loadAnalytics(true)}
              className="p-2 rounded-xl border border-gray-200 hover:bg-gray-50 text-gray-600 cursor-pointer"
              title="Refresh"
            >
              <RefreshCw className={cn("w-3.5 h-3.5", loading && "animate-spin")} />
            </button>
          </div>
        </div>

        {loading || !analytics ? (
          <div className="bg-white rounded-2xl border border-gray-100 p-16 text-center space-y-3">
            <RefreshCw className="w-8 h-8 text-primary-500 animate-spin mx-auto" />
            <p className="text-sm font-medium text-gray-600">Loading time-series &amp; class-wise analytics...</p>
          </div>
        ) : (
          <>
            {/* Drop Alert Banner */}
            {analytics.dropAlerts.length > 0 && (
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 space-y-2">
                <div className="flex items-center gap-2 text-rose-900 font-bold text-xs uppercase tracking-wider">
                  <AlertTriangle className="w-4 h-4 text-rose-600" />
                  Recent Usage Drop Alerts ({analytics.dropAlerts.length})
                </div>
                <div className="flex flex-wrap gap-2">
                  {analytics.dropAlerts.slice(0, 8).map((alert, i) => (
                    <span
                      key={i}
                      className={cn(
                        "text-xs font-semibold px-2.5 py-1 rounded-xl border",
                        alert.alertLevel === "CRITICAL_DROP"
                          ? "bg-white text-rose-800 border-rose-300"
                          : "bg-amber-50 text-amber-800 border-amber-300"
                      )}
                    >
                      {alert.scope === "CLASS" ? `${alert.targetName}: ` : "Global: "}
                      {alert.message}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {scope === "GLOBAL" ? (
              <div className="space-y-4">
                {/* Total Performance Chart */}
                <MetricChartCard
                  title="Global Total Performance Index"
                  subtitle="Composite daily health across Attendance, Ibadah, Homework, Class Tests & Logins"
                  valuePct={analytics.global.summary.overallScore}
                  trend={analytics.global.trends.overall}
                  data={analytics.global.dailySeries}
                  dataKey="overallScore"
                  color="#4f46e5"
                  height={250}
                />

                {/* Separate Chart per Criterion */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <MetricChartCard
                    title="Daily Attendance (% of Classes)"
                    subtitle="Classes taking attendance out of total active classes"
                    valuePct={analytics.global.summary.attendancePct}
                    trend={analytics.global.trends.attendance}
                    data={analytics.global.dailySeries}
                    dataKey="attendancePct"
                    color="#2563eb"
                  />
                  <MetricChartCard
                    title="Ibadah Submissions (% of Students)"
                    subtitle="Students submitting Ibadah out of total active students"
                    valuePct={analytics.global.summary.ibadahPct}
                    trend={analytics.global.trends.ibadah}
                    data={analytics.global.dailySeries}
                    dataKey="ibadahPct"
                    color="#059669"
                  />
                  <MetricChartCard
                    title="Portal Logins (% of Possible Accounts)"
                    subtitle="Unique daily logins out of teachers + parent accounts + admin"
                    valuePct={analytics.global.summary.loginPct}
                    trend={analytics.global.trends.logins}
                    data={analytics.global.dailySeries}
                    dataKey="loginPct"
                    color="#0d9488"
                  />
                  <MetricChartCard
                    title="Homework Activity (% of Classes)"
                    subtitle="Classes assigning homework per day"
                    valuePct={analytics.global.summary.homeworkPct}
                    trend={analytics.global.trends.homework}
                    data={analytics.global.dailySeries}
                    dataKey="homeworkPct"
                    color="#9333ea"
                    type="bar"
                  />
                  <MetricChartCard
                    title="Class Tests Running (% of Classes)"
                    subtitle="Classes with active class/unit tests"
                    valuePct={analytics.global.summary.classTestPct}
                    trend={analytics.global.trends.classTests}
                    data={analytics.global.dailySeries}
                    dataKey="classTestPct"
                    color="#6366f1"
                    type="bar"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Class Health Matrix */}
                <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-2xs space-y-3">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                      <BarChart3 className="w-4 h-4 text-primary-600" />
                      Class-Wise Performance Matrix
                    </h3>
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={onlyDroppingClasses}
                        onChange={(e) => setOnlyDroppingClasses(e.target.checked)}
                        className="rounded border-gray-300"
                      />
                      Show Dropping Classes Only
                    </label>
                  </div>

                  {filteredClasses.length === 0 ? (
                    <p className="text-xs text-gray-500 py-6 text-center">No classes match the current filter.</p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {filteredClasses.map((cls) => {
                        const isSelected = activeClass?.id === cls.id;
                        return (
                          <button
                            key={cls.id}
                            onClick={() => setSelectedClassId(cls.id)}
                            className={cn(
                              "text-left p-3.5 rounded-xl border transition-all cursor-pointer space-y-2",
                              isSelected
                                ? "border-primary-500 bg-primary-50/40 ring-1 ring-primary-500"
                                : "border-gray-200 hover:border-gray-300 bg-white"
                            )}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-gray-900 truncate">{cls.name}</p>
                                <p className="text-[11px] text-gray-500 truncate">
                                  {cls.studentCount} students {cls.classTeacherName ? `· ${cls.classTeacherName}` : ""}
                                </p>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <TrendBadge trend={cls.trends.overall} />
                                <span className="text-sm font-extrabold text-gray-900 tabular-nums">
                                  {cls.summary.overallScore}%
                                </span>
                              </div>
                            </div>
                            <div className="grid grid-cols-4 gap-1 text-[10px] text-gray-600 pt-1 border-t border-gray-100">
                              <span>Att: <strong>{cls.summary.attendancePct}%</strong></span>
                              <span>Iba: <strong>{cls.summary.ibadahPct}%</strong></span>
                              <span>HW: <strong>{cls.summary.totalHomeworkCount}</strong></span>
                              <span>Test: <strong>{cls.summary.hasRunningClassTest ? "Yes" : "No"}</strong></span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Selected Class Separate Charts */}
                {activeClass && (
                  <div className="space-y-4">
                    <MetricChartCard
                      title={`${activeClass.name} — Total Performance`}
                      subtitle={`${activeClass.studentCount} active students${activeClass.classTeacherName ? ` · Teacher: ${activeClass.classTeacherName}` : ""}`}
                      valuePct={activeClass.summary.overallScore}
                      trend={activeClass.trends.overall}
                      data={activeClass.dailySeries}
                      dataKey="overallScore"
                      color="#4f46e5"
                      height={240}
                    />

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      <MetricChartCard
                        title={`${activeClass.name} — Attendance`}
                        subtitle="Student attendance coverage per day"
                        valuePct={activeClass.summary.attendancePct}
                        trend={activeClass.trends.attendance}
                        data={activeClass.dailySeries}
                        dataKey="attendancePct"
                        color="#2563eb"
                      />
                      <MetricChartCard
                        title={`${activeClass.name} — Ibadah`}
                        subtitle="Students submitting Ibadah per day"
                        valuePct={activeClass.summary.ibadahPct}
                        trend={activeClass.trends.ibadah}
                        data={activeClass.dailySeries}
                        dataKey="ibadahPct"
                        color="#059669"
                      />
                      <MetricChartCard
                        title={`${activeClass.name} — Homework`}
                        subtitle={`Total ${activeClass.summary.totalHomeworkCount} assignments in period`}
                        valuePct={activeClass.summary.homeworkDaysPct}
                        trend={activeClass.trends.homework}
                        data={activeClass.dailySeries}
                        dataKey="homeworkPct"
                        color="#9333ea"
                        type="bar"
                      />
                      <MetricChartCard
                        title={`${activeClass.name} — Class Tests`}
                        subtitle={activeClass.summary.hasRunningClassTest ? "Class test active in period" : "No class test in period"}
                        valuePct={activeClass.summary.classTestDaysPct}
                        trend={activeClass.trends.classTests}
                        data={activeClass.dailySeries}
                        dataKey="classTestPct"
                        color="#6366f1"
                        type="bar"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
