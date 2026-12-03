import { type ReactNode, useId, useMemo } from "react";
import { motion } from "framer-motion";
import {
  BookOpen,
  CalendarDays,
  Heart,
  History,
  Minus,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface AttendanceRecord {
  date?: string;
  status?: string;
}

export interface IbadahLog {
  date: string;
  fajr?: unknown;
  dhuhr?: unknown;
  asr?: unknown;
  maghrib?: unknown;
  isha?: unknown;
}

export interface HomeworkItem {
  createdAt?: string | null;
  dueDate?: string | null;
  submission?: {
    status?: string | null;
    submittedAt?: string | null;
  } | null;
}

export interface SaturdayWeeklyComparisonModalProps {
  studentId?: string;
  studentName?: string;
  studentClass?: string | null;
  studentAvatar?: string | null;
  attendanceRecords?: AttendanceRecord[];
  ibadahLogs?: IbadahLog[];
  homeworkItems?: HomeworkItem[];
  isLoading?: boolean;
  showCloudsBackdrop?: boolean;
  className?: string;
  footerAction?: ReactNode;
}

interface MetricComparison {
  key: string;
  label: string;
  thisWeekPct: number;
  prevWeekPct: number;
  done: number;
  total: number;
  unitLabel: string;
  icon: typeof CalendarDays;
  toneClass: string;
  strokeColor: string;
  trackColor: string;
}

function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

function inRange(dateStr: string | null | undefined, start: Date, end: Date): boolean {
  if (!dateStr) return false;
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return false;
  const day = startOfDay(parsed).getTime();
  return day >= start.getTime() && day <= end.getTime();
}

function formatShortRange(start: Date, end: Date): string {
  const fmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });
  return `${fmt.format(start)} – ${fmt.format(end)}`;
}

function resolveAvatarSrc(raw?: string | null): string {
  const trimmed = raw?.trim();
  if (!trimmed) return "/imgs/onboarding/parent_ico.webp";
  if (/^(data:|blob:|https?:|\/)/.test(trimmed)) return trimmed;
  return `data:image/png;base64,${trimmed}`;
}

export function RealisticMovingClouds({
  className,
  feathered = false,
}: {
  className?: string;
  feathered?: boolean;
}) {
  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none overflow-hidden select-none", className)}
      style={{
        maskImage: feathered
          ? "radial-gradient(ellipse 90% 78% at 50% 35%, rgba(0,0,0,0.85) 25%, rgba(0,0,0,0.35) 64%, transparent 100%)"
          : "linear-gradient(to bottom, rgba(0,0,0,0.75) 0%, rgba(0,0,0,0.48) 45%, rgba(0,0,0,0.12) 78%, transparent 100%)",
        WebkitMaskImage: feathered
          ? "radial-gradient(ellipse 90% 78% at 50% 35%, rgba(0,0,0,0.85) 25%, rgba(0,0,0,0.35) 64%, transparent 100%)"
          : "linear-gradient(to bottom, rgba(0,0,0,0.75) 0%, rgba(0,0,0,0.48) 45%, rgba(0,0,0,0.12) 78%, transparent 100%)",
      }}
    >
      <motion.div
        className="flex h-full w-max will-change-transform"
        animate={{ x: ["0%", "-25%"] }}
        transition={{ duration: 120, ease: "linear", repeat: Infinity }}
      >
        {[0, 1, 2, 3].map((idx) => (
          <img
            key={idx}
            src="/imgs/clouds-sky.webp"
            alt=""
            width={1032}
            height={680}
            className="h-full w-auto max-w-none shrink-0 opacity-40"
          />
        ))}
      </motion.div>
    </div>
  );
}

function RadialRing({
  percentage,
  strokeWidth = 8,
  strokeColor,
  trackColor = "#e5e7eb",
  gradientStops,
  className,
  children,
}: {
  percentage: number;
  strokeWidth?: number;
  strokeColor?: string;
  trackColor?: string;
  gradientStops?: readonly [string, string];
  className?: string;
  children?: ReactNode;
}) {
  const gradientId = useId().replace(/:/g, "");
  const clamped = Number.isFinite(percentage) ? Math.min(100, Math.max(0, percentage)) : 0;
  const radius = 50 - strokeWidth / 2;
  const circumference = 2 * Math.PI * radius;
  const targetOffset = circumference * (1 - clamped / 100);

  return (
    <div className={cn("relative inline-flex items-center justify-center", className)}>
      <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden="true">
        {gradientStops && (
          <defs>
            <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={gradientStops[0]} />
              <stop offset="100%" stopColor={gradientStops[1]} />
            </linearGradient>
          </defs>
        )}
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth={strokeWidth}
        />
        <motion.circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke={gradientStops ? `url(#${gradientId})` : (strokeColor ?? "var(--primary)")}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeOpacity={clamped > 0 ? 1 : 0}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: targetOffset }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      {children && (
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          {children}
        </div>
      )}
    </div>
  );
}

function DeltaBadge({
  delta,
  prevPct,
  compact = false,
}: {
  delta: number;
  prevPct: number;
  compact?: boolean;
}) {
  const isUp = delta > 0;
  const isDown = delta < 0;
  const Icon = isUp ? TrendingUp : isDown ? TrendingDown : Minus;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full font-semibold tabular-nums backdrop-blur-xs",
        compact ? "px-2 py-0.5 text-[10px]" : "px-3 py-1 text-xs",
        isUp && "bg-emerald-50/95 text-emerald-700 ring-1 ring-emerald-200/80",
        isDown && "bg-rose-50/95 text-rose-700 ring-1 ring-rose-200/80",
        !isUp && !isDown && "bg-slate-100/90 text-slate-600 ring-1 ring-slate-200/80",
      )}
    >
      <Icon className={compact ? "size-2.5 shrink-0" : "size-3.5 shrink-0"} aria-hidden="true" />
      <span>
        {isUp ? `+${delta}%` : isDown ? `${delta}%` : "0%"}
        {compact ? ` · ${prevPct}%` : ` vs last week (${prevPct}%)`}
      </span>
    </span>
  );
}

export function SaturdayWeeklyComparisonModal({
  studentName = "Student",
  studentClass,
  studentAvatar,
  attendanceRecords = [],
  ibadahLogs = [],
  homeworkItems = [],
  showCloudsBackdrop = true,
  className,
  footerAction,
}: SaturdayWeeklyComparisonModalProps) {
  const today = useMemo(() => startOfDay(new Date()), []);

  const { thisStart, thisEnd, prevStart, prevEnd } = useMemo(() => {
    const tEnd = today;
    const tStart = addDays(tEnd, -6);
    const pEnd = addDays(tStart, -1);
    const pStart = addDays(pEnd, -6);
    return { thisStart: tStart, thisEnd: tEnd, prevStart: pStart, prevEnd: pEnd };
  }, [today]);

  const metrics: MetricComparison[] = useMemo(() => {
    const thisAtt = attendanceRecords.filter((r) => inRange(r.date, thisStart, thisEnd));
    const prevAtt = attendanceRecords.filter((r) => inRange(r.date, prevStart, prevEnd));
    const thisAttPresent = thisAtt.filter((r) => r.status === "PRESENT").length;
    const prevAttPresent = prevAtt.filter((r) => r.status === "PRESENT").length;
    const thisAttPct = thisAtt.length > 0 ? Math.round((thisAttPresent / thisAtt.length) * 100) : 0;
    const prevAttPct = prevAtt.length > 0 ? Math.round((prevAttPresent / prevAtt.length) * 100) : 0;

    const prayerKeys = ["fajr", "dhuhr", "asr", "maghrib", "isha"] as const;
    const countPrayers = (logs: IbadahLog[]) =>
      logs.reduce((sum, log) => {
        const done = prayerKeys.filter((k) => log[k] !== null && log[k] !== undefined).length;
        return sum + done;
      }, 0);

    const thisIbadah = ibadahLogs.filter((l) => inRange(l.date, thisStart, thisEnd));
    const prevIbadah = ibadahLogs.filter((l) => inRange(l.date, prevStart, prevEnd));
    const thisPrayers = countPrayers(thisIbadah);
    const prevPrayers = countPrayers(prevIbadah);
    const thisIbadahPct = Math.min(100, Math.round((thisPrayers / 35) * 100));
    const prevIbadahPct = Math.min(100, Math.round((prevPrayers / 35) * 100));

    const isSubmitted = (item: HomeworkItem) =>
      item.submission?.status === "SUBMITTED" || item.submission?.status === "CHECKED";

    const thisHw = homeworkItems.filter((item) =>
      inRange(item.dueDate ?? item.createdAt, thisStart, thisEnd),
    );
    const prevHw = homeworkItems.filter((item) =>
      inRange(item.dueDate ?? item.createdAt, prevStart, prevEnd),
    );
    const thisHwDone = thisHw.filter(isSubmitted).length;
    const prevHwDone = prevHw.filter(isSubmitted).length;
    const thisHwPct = thisHw.length > 0 ? Math.round((thisHwDone / thisHw.length) * 100) : 0;
    const prevHwPct = prevHw.length > 0 ? Math.round((prevHwDone / prevHw.length) * 100) : 0;

    return [
      {
        key: "attendance",
        label: "Attendance",
        thisWeekPct: thisAttPct,
        prevWeekPct: prevAttPct,
        done: thisAttPresent,
        total: thisAtt.length,
        unitLabel: "days",
        icon: CalendarDays,
        toneClass: "bg-linear-120 from-white/90 via-white/80 to-primary-50/75 text-primary-700",
        strokeColor: "var(--primary)",
        trackColor: "#e6f2e8",
      },
      {
        key: "homework",
        label: "Homework",
        thisWeekPct: thisHwPct,
        prevWeekPct: prevHwPct,
        done: thisHwDone,
        total: thisHw.length,
        unitLabel: "tasks",
        icon: BookOpen,
        toneClass: "bg-linear-120 from-white/90 via-white/80 to-sky-50/75 text-sky-700",
        strokeColor: "#0284c7",
        trackColor: "#e0f2fe",
      },
      {
        key: "ibadah",
        label: "Ibadah",
        thisWeekPct: thisIbadahPct,
        prevWeekPct: prevIbadahPct,
        done: thisPrayers,
        total: 35,
        unitLabel: "prayers",
        icon: Heart,
        toneClass: "bg-linear-120 from-white/90 via-white/80 to-violet-50/75 text-violet-700",
        strokeColor: "#7c3aed",
        trackColor: "#ede9fe",
      },
    ];
  }, [attendanceRecords, ibadahLogs, homeworkItems, thisStart, thisEnd, prevStart, prevEnd]);

  const overallThisWeek = useMemo(
    () => Math.round(metrics.reduce((s, m) => s + m.thisWeekPct, 0) / metrics.length),
    [metrics],
  );

  const overallPrevWeek = useMemo(
    () => Math.round(metrics.reduce((s, m) => s + m.prevWeekPct, 0) / metrics.length),
    [metrics],
  );

  const overallDelta = overallThisWeek - overallPrevWeek;
  const avatarSrc = resolveAvatarSrc(studentAvatar);

  return (
    <article
      aria-label="Weekly Comparison Report"
      className={cn(
        "relative mx-auto flex w-full max-w-[520px] flex-col bg-transparent text-slate-950",
        className,
      )}
    >
      {showCloudsBackdrop && (
        <RealisticMovingClouds
          feathered
          className="absolute inset-x-0 top-0 h-72 w-full sm:h-80"
        />
      )}

      {/* Hero section — open atmospheric stage without a white rectangular box */}
      <div className="relative z-10 px-4 pt-4 pb-5 sm:px-6 sm:pt-5 sm:pb-6">
        {/* Top subtle badge row (padded right on mobile for dialog close button) */}
        <div className="flex items-center justify-between gap-2 pr-10 sm:pr-0">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/90 bg-white/75 px-3 py-1 text-[10px] font-bold tracking-[0.16em] text-slate-800 uppercase shadow-2xs backdrop-blur-md">
            <span className="size-1.5 rounded-full bg-emerald-600" aria-hidden="true" />
            Weekly Recap
          </span>
          <span className="rounded-full border border-white/80 bg-white/65 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 backdrop-blur-md">
            {formatShortRange(thisStart, thisEnd)}
          </span>
        </div>

        {/* 1. Unbounded, unrounded avatar + big gradient Name & Class */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="mt-3 flex flex-col items-center text-center"
        >
          <img
            src={avatarSrc}
            alt={studentName}
            className="h-36 w-auto max-w-[215px] object-contain object-bottom drop-shadow-[0_14px_24px_rgba(15,35,28,0.11)] sm:h-44"
          />

          <div className="relative mt-2.5 flex flex-col items-center px-4 py-1">
            <h1 className="max-w-full bg-gradient-to-r from-slate-900 via-emerald-900 to-teal-800 bg-clip-text text-[1.65rem] font-extrabold leading-tight tracking-tight text-balance text-transparent sm:text-[2rem]">
              {studentName}
            </h1>

            {studentClass && (
              <p className="mt-1 bg-gradient-to-r from-emerald-800 via-teal-700 to-emerald-600 bg-clip-text text-base font-bold tracking-tight text-transparent sm:text-lg">
                {studentClass}
              </p>
            )}
          </div>
        </motion.div>

        {/* 2. Overall Score Radial Ring */}
        <div className="mt-5 flex flex-col items-center">
          <div
            className="flex size-36 items-center justify-center rounded-full bg-white/92 p-2 shadow-[0_18px_40px_-14px_rgba(15,23,42,0.14)] ring-1 ring-slate-900/[0.06] backdrop-blur-md sm:size-40"
            role="img"
            aria-label={`Overall Score: ${overallThisWeek}%`}
          >
            <RadialRing
              percentage={overallThisWeek}
              strokeWidth={7.5}
              gradientStops={["#15803d", "#10b981"]}
              trackColor="#edf2ef"
              className="size-full"
            >
              <span className="text-3xl font-extrabold leading-none tracking-tight tabular-nums text-slate-950 sm:text-[2.2rem]">
                {overallThisWeek}%
              </span>
              <span className="mt-1.5 text-[10px] font-bold tracking-[0.14em] text-slate-500 uppercase">
                Overall
              </span>
            </RadialRing>
          </div>

          <div className="mt-3.5 flex flex-col items-center gap-1.5">
            <p className="text-sm font-semibold text-slate-800">Weekly Performance Score</p>
            <DeltaBadge delta={overallDelta} prevPct={overallPrevWeek} />
          </div>
        </div>
      </div>

      {/* 3. Radial Graphs & Scores Grid (referencing TeacherBestPerformancePage stats design) */}
      <div className="relative z-10 grid grid-cols-3 gap-2 px-3 sm:gap-3 sm:px-5">
        {metrics.map((metric) => {
          const delta = metric.thisWeekPct - metric.prevWeekPct;
          const Icon = metric.icon;
          return (
            <div
              key={metric.key}
              className={cn(
                "flex min-w-0 flex-col items-center justify-between rounded-2xl border border-white/90 px-2 py-3.5 text-center shadow-[0_8px_24px_-12px_rgba(15,23,42,0.08)] backdrop-blur-md sm:px-3.5 sm:py-4",
                metric.toneClass,
              )}
            >
              <div className="flex items-center justify-center gap-1 text-[11px] font-semibold sm:gap-1.5 sm:text-xs">
                <Icon className="size-3.5 shrink-0 sm:size-4" aria-hidden="true" />
                <span className="truncate">{metric.label}</span>
              </div>

              <div
                className="my-2.5 flex items-center justify-center sm:my-3"
                role="img"
                aria-label={`${metric.label}: ${metric.thisWeekPct}%`}
              >
                <RadialRing
                  percentage={metric.thisWeekPct}
                  strokeWidth={8}
                  strokeColor={metric.strokeColor}
                  trackColor={metric.trackColor}
                  className="size-15 sm:size-18"
                >
                  <span className="text-xs font-extrabold leading-none tabular-nums text-slate-950 sm:text-sm">
                    {metric.thisWeekPct}%
                  </span>
                </RadialRing>
              </div>

              <div>
                <p className="text-base font-bold leading-none tabular-nums text-slate-950 sm:text-xl">
                  {metric.done}
                  <span className="ml-0.5 text-[11px] font-normal text-slate-500 sm:text-xs">
                    /{metric.total}
                  </span>
                </p>
                <p className="mt-1 text-[10px] font-medium text-slate-500 sm:text-[11px]">
                  {metric.unitLabel}
                </p>
                <div className="mt-2">
                  <DeltaBadge delta={delta} prevPct={metric.prevWeekPct} compact />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* 4. Floating Footer with Week Comparison Range + Action */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 px-4 pt-4 pb-5 sm:px-6 sm:pt-5 sm:pb-6">
        <div className="inline-flex min-w-0 items-center gap-1.5 rounded-full border border-white/90 bg-white/75 px-3 py-1.5 text-[11px] text-slate-600 shadow-2xs backdrop-blur-md">
          <History className="size-3.5 shrink-0 text-emerald-700" aria-hidden="true" />
          <span className="truncate">
            Prev: <strong className="font-semibold text-slate-800">{formatShortRange(prevStart, prevEnd)}</strong>
          </span>
        </div>

        <div className="shrink-0">
          {footerAction ?? (
            <span className="inline-flex items-center rounded-full bg-emerald-800 px-4 py-2 text-[10px] font-bold tracking-wider text-white uppercase shadow-xs sm:text-[11px]">
              7-Day Report
            </span>
          )}
        </div>
      </div>
    </article>
  );
}

export { SaturdayWeeklyComparisonModal as SaturdayWeeklyComparison };
