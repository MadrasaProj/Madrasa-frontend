import { type ReactNode, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  BookOpen,
  CalendarCheck2,
  CalendarDays,
  Heart,
  TrendingUp,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Label,
  LabelList,
  PolarAngleAxis,
  PolarRadiusAxis,
  RadialBar,
  RadialBarChart,
  XAxis,
  YAxis,
} from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { cn } from "@/lib/utils";

gsap.registerPlugin(ScrollTrigger);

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
  className?: string;
  footerAction?: ReactNode;
}

interface MetricComparison {
  key: string;
  label: string;
  subtitle: string;
  thisWeekPct: number;
  prevWeekPct: number;
  thisDone: number;
  thisTotal: number;
  prevDone: number;
  prevTotal: number;
  unitLabel: string;
  icon: typeof CalendarCheck2;
  cardGradientClass: string;
  iconBoxClass: string;
  accentColor: string;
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

function formatCompactRange(start: Date, end: Date): string {
  const sameMonth =
    start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear();
  const monthFmt = new Intl.DateTimeFormat("en-US", { month: "short" });
  if (sameMonth) {
    return `${monthFmt.format(start)} ${start.getDate()}–${end.getDate()}`;
  }
  return `${monthFmt.format(start)} ${start.getDate()} – ${monthFmt.format(end)} ${end.getDate()}`;
}

function formatPillRange(start: Date, end: Date): string {
  const monthFmt = new Intl.DateTimeFormat("en-US", { month: "short" });
  const sameMonth =
    start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear();
  if (sameMonth) {
    return `${monthFmt.format(start).toUpperCase()} ${start.getDate()} - ${end.getDate()}`;
  }
  return `${monthFmt.format(start).toUpperCase()} ${start.getDate()} - ${monthFmt.format(end).toUpperCase()} ${end.getDate()}`;
}

function resolveAvatarSrc(raw?: string | null): string {
  const trimmed = raw?.trim();
  if (!trimmed) return "/imgs/onboarding/parent_ico.webp";
  if (/^(data:|blob:|https?:|\/)/.test(trimmed)) return trimmed;
  return `data:image/png;base64,${trimmed}`;
}

function PointsDelta({
  delta,
  positiveClass = "bg-primary/10 text-primary-700",
}: {
  delta: number;
  positiveClass?: string;
}) {
  const isUp = delta > 0;
  const isDown = delta < 0;
  const text = isUp ? `+${delta} pts` : isDown ? `${delta} pts` : "0 pts";

  return (
    <span
      className={cn(
        "gsap-card-stagger mt-1 inline-flex shrink-0 items-center rounded-full px-3.5 py-1 text-[14px] font-semibold tabular-nums",
        isUp && positiveClass,
        isDown && "bg-rose-500/10 text-rose-600",
        !isUp && !isDown && "bg-neutral-500/10 text-neutral-600",
      )}
    >
      {text}
    </span>
  );
}

function OverallComparisonChart({
  prevPct,
  thisPct,
  prevLabel,
  thisLabel,
}: {
  prevPct: number;
  thisPct: number;
  prevLabel: string;
  thisLabel: string;
}) {
  const clampedPrev = Math.min(100, Math.max(0, prevPct));
  const clampedThis = Math.min(100, Math.max(0, thisPct));

  const data = [
    { label: prevLabel, score: clampedPrev },
    { label: thisLabel, score: clampedThis },
  ];

  const chartConfig = {
    score: { label: "Overall", color: "#1b7a52" },
  } satisfies ChartConfig;

  return (
    <div className="gsap-card-stagger mt-7">
      <ChartContainer
        config={chartConfig}
        className="h-52 w-full sm:h-56"
        role="img"
        aria-label={`Overall performance comparison: ${prevLabel} ${clampedPrev}%, ${thisLabel} ${clampedThis}%`}
      >
        <AreaChart
          accessibilityLayer
          data={data}
          margin={{ top: 28, right: 20, left: 0, bottom: 4 }}
        >
          <CartesianGrid vertical={false} stroke="#e2e5e3" strokeDasharray="3 3" />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tickMargin={10}
            padding={{ left: 56, right: 56 }}
            tick={{ fill: "#64748b", fontSize: 12, fontWeight: 500 }}
          />
          <YAxis
            domain={[0, 100]}
            ticks={[0, 50, 100]}
            tickLine={false}
            axisLine={false}
            width={40}
            tickFormatter={(v) => `${v}%`}
            tick={{ fill: "#94a3b8", fontSize: 11.5, fontWeight: 500 }}
          />
          <ChartTooltip content={<ChartTooltipContent className="shadow-xs" />} />
          <Area
            dataKey="score"
            type="monotone"
            stroke="#1b7a52"
            strokeWidth={3}
            fill="#1b7a52"
            fillOpacity={0.14}
            animationBegin={450}
            animationDuration={1100}
            dot={(dotProps) => {
              const { cx, cy, index } = dotProps;
              if (typeof cx !== "number" || typeof cy !== "number") {
                return <g key={index} />;
              }
              return (
                <circle
                  key={index}
                  cx={cx}
                  cy={cy}
                  r={5.5}
                  fill={index === 0 ? "#9fb1a6" : "#1b7a52"}
                  stroke="#ffffff"
                  strokeWidth={2}
                />
              );
            }}
            activeDot={{ r: 7, fill: "#1b7a52", stroke: "#ffffff", strokeWidth: 2 }}
          >
            <LabelList
              dataKey="score"
              position="top"
              offset={12}
              formatter={(v) => `${v}%`}
              style={{ fill: "#0f172a", fontSize: 14, fontWeight: 600 }}
            />
          </Area>
        </AreaChart>
      </ChartContainer>

      {/* Legend */}
      <div className="mt-5 flex items-center justify-center gap-6 text-xs font-medium text-neutral-500">
        <span className="inline-flex items-center gap-2">
          <span className="size-3 rounded-[4px] bg-[#1b7a52]" aria-hidden="true" />
          This week
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="size-3 rounded-[4px] bg-[#9fb1a6]" aria-hidden="true" />
          Last week
        </span>
      </div>
    </div>
  );
}

function ConcentricComparisonRing({
  thisWeekPct,
  prevWeekPct,
  label,
  accentColor,
  trackColor,
}: {
  thisWeekPct: number;
  prevWeekPct: number;
  label: string;
  accentColor: string;
  trackColor: string;
}) {
  const ringWrapRef = useRef<HTMLDivElement | null>(null);
  const outerPct = Math.min(100, Math.max(0, thisWeekPct));
  const innerPct = Math.min(100, Math.max(0, prevWeekPct));
  const [displayPct, setDisplayPct] = useState(outerPct);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced || !ringWrapRef.current) {
      setDisplayPct(outerPct);
      return;
    }

    setDisplayPct(0);
    const counter = { val: 0 };
    const ctx = gsap.context(() => {
      const scroller = ringWrapRef.current?.closest("[data-startup-scroller]") ?? undefined;
      gsap.to(counter, {
        val: outerPct,
        duration: 1.05,
        delay: 0.35,
        ease: "power2.out",
        scrollTrigger: {
          trigger: ringWrapRef.current,
          scroller,
          start: "top 92%",
          once: true,
        },
        onUpdate: () => setDisplayPct(Math.round(counter.val)),
      });
    }, ringWrapRef);

    return () => ctx.revert();
  }, [outerPct]);

  const chartConfig = {
    thisWeek: { label: "This week", color: accentColor },
    lastWeek: { label: "Last week", color: "#9fb1a6" },
  } satisfies ChartConfig;

  const chartData = [
    { period: "lastWeek", value: innerPct, fill: "var(--color-lastWeek)" },
    { period: "thisWeek", value: outerPct, fill: "var(--color-thisWeek)" },
  ];

  return (
    <div
      ref={ringWrapRef}
      className="gsap-card-stagger mx-auto w-full max-w-[250px] sm:max-w-[280px]"
      role="img"
      aria-label={`${label}: ${outerPct}% this week, ${innerPct}% last week`}
    >
      <ChartContainer
        config={chartConfig}
        initialDimension={{ width: 260, height: 260 }}
        className="mx-auto aspect-square w-full"
      >
        <RadialBarChart
          data={chartData}
          startAngle={90}
          endAngle={-270}
          innerRadius="52%"
          outerRadius="98%"
          barSize={18}
        >
          <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
          <ChartTooltip
            cursor={false}
            content={<ChartTooltipContent hideLabel nameKey="period" className="shadow-xs" />}
          />
          <RadialBar
            dataKey="value"
            background={{ fill: trackColor }}
            cornerRadius={12}
            animationBegin={350}
            animationDuration={1100}
          />
          <PolarRadiusAxis tick={false} tickLine={false} axisLine={false}>
            <Label
              content={({ viewBox }) => {
                if (!viewBox || !("cx" in viewBox) || !("cy" in viewBox)) return null;
                return (
                  <text
                    x={viewBox.cx}
                    y={viewBox.cy}
                    textAnchor="middle"
                    dominantBaseline="middle"
                  >
                    <tspan
                      x={viewBox.cx}
                      y={(viewBox.cy ?? 0) - 6}
                      className="fill-neutral-900 text-4xl font-semibold tabular-nums sm:text-[2.6rem]"
                    >
                      {displayPct}%
                    </tspan>
                    <tspan
                      x={viewBox.cx}
                      y={(viewBox.cy ?? 0) + 22}
                      className="fill-neutral-500 text-xs font-medium"
                    >
                      This week
                    </tspan>
                  </text>
                );
              }}
            />
          </PolarRadiusAxis>
        </RadialBarChart>
      </ChartContainer>
    </div>
  );
}

function AnimatedSectionIcon({
  icon: Icon,
  className,
  variant = "float",
}: {
  icon: typeof CalendarCheck2;
  className: string;
  variant?: "float" | "tilt" | "pulse";
}) {
  return (
    <div
      data-gsap-icon={variant}
      className={cn(
        "gsap-card-stagger mb-3 inline-flex size-12 items-center justify-center rounded-2xl sm:size-14",
        className,
      )}
      aria-hidden="true"
    >
      <Icon className="size-6 sm:size-7" />
    </div>
  );
}

export function SaturdayWeeklyComparisonModal({
  studentName = "Student",
  studentClass,
  studentAvatar,
  attendanceRecords = [],
  ibadahLogs = [],
  homeworkItems = [],
  className,
  footerAction,
}: SaturdayWeeklyComparisonModalProps) {
  const rootRef = useRef<HTMLElement | null>(null);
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
        subtitle: "Present days out of recorded days",
        thisWeekPct: thisAttPct,
        prevWeekPct: prevAttPct,
        thisDone: thisAttPresent,
        thisTotal: thisAtt.length,
        prevDone: prevAttPresent,
        prevTotal: prevAtt.length,
        unitLabel: "days",
        icon: CalendarCheck2,
        cardGradientClass: "bg-gradient-to-br from-white via-white to-primary-100/55",
        iconBoxClass: "bg-primary/10 text-primary-700",
        accentColor: "#1b7a52",
        trackColor: "#dfece4",
      },
      {
        key: "homework",
        label: "Homework",
        subtitle: "Submitted tasks out of tasks due",
        thisWeekPct: thisHwPct,
        prevWeekPct: prevHwPct,
        thisDone: thisHwDone,
        thisTotal: thisHw.length,
        prevDone: prevHwDone,
        prevTotal: prevHw.length,
        unitLabel: "tasks",
        icon: BookOpen,
        cardGradientClass: "bg-gradient-to-bl from-white via-white to-primary-100/55",
        iconBoxClass: "bg-primary/10 text-primary-700",
        accentColor: "#1b7a52",
        trackColor: "#dfece4",
      },
      {
        key: "ibadah",
        label: "Ibadah",
        subtitle: "Logged prayers out of 35",
        thisWeekPct: thisIbadahPct,
        prevWeekPct: prevIbadahPct,
        thisDone: thisPrayers,
        thisTotal: 35,
        prevDone: prevPrayers,
        prevTotal: 35,
        unitLabel: "prayers",
        icon: Heart,
        cardGradientClass: "bg-gradient-to-br from-white via-white to-primary-100/55",
        iconBoxClass: "bg-primary/10 text-primary-700",
        accentColor: "#1b7a52",
        trackColor: "#dfece4",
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

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      const scroller = root.closest("[data-startup-scroller]") ?? undefined;

      // 1. Hero Entrance Timeline (deliberate top-to-bottom cascade)
      const heroTl = gsap.timeline({ delay: 0.18, defaults: { ease: "power3.out" } });
      heroTl
        .from(".gsap-hero-heading", { opacity: 0, y: 26, scale: 0.97, duration: 0.6 })
        .from(".gsap-hero-subtitle", { opacity: 0, y: 16, duration: 0.48 }, "-=0.2")
        .from(".gsap-avatar-pedestal", { opacity: 0, y: 26, scale: 0.9, duration: 0.55 }, "-=0.15")
        .from(".gsap-avatar-img", { opacity: 0, y: 32, scale: 0.94, duration: 0.6 }, "-=0.22")
        .from(".gsap-hero-name", { opacity: 0, y: 18, duration: 0.48 }, "-=0.18")
        .from(".gsap-hero-class", { opacity: 0, y: 12, duration: 0.42 }, "-=0.18");

      // 2. Continuous Ambient Floating & Icon Motion
      gsap.to(".gsap-badge-calendar", {
        y: -3,
        rotation: 4,
        duration: 2.1,
        delay: 0.6,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });

      gsap.to(".gsap-avatar-img", {
        y: -5,
        duration: 2.8,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
        delay: 1.4,
      });

      gsap.utils.toArray<HTMLElement>("[data-gsap-icon='float']").forEach((el, idx) => {
        gsap.to(el, {
          y: -4,
          scale: 1.05,
          duration: 1.8,
          delay: idx * 0.25,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });
      });

      gsap.utils.toArray<HTMLElement>("[data-gsap-icon='tilt']").forEach((el) => {
        gsap.to(el, {
          y: -3,
          rotation: 6,
          duration: 2.0,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });
      });

      gsap.utils.toArray<HTMLElement>("[data-gsap-icon='pulse']").forEach((el) => {
        gsap.to(el, {
          scale: 1.12,
          duration: 1.15,
          repeat: -1,
          yoyo: true,
          ease: "power1.inOut",
        });
      });

      // 3. Scroll-Triggered Cards & Top-to-Bottom Staggered Inner Content
      gsap.utils.toArray<HTMLElement>(".gsap-card").forEach((card, idx) => {
        const staggerItems = card.querySelectorAll(".gsap-card-stagger");

        const cardTl = gsap.timeline({
          delay: idx === 0 ? 0.55 : 0.16,
          scrollTrigger: {
            trigger: card,
            scroller,
            start: "top 90%",
            once: true,
          },
        });

        cardTl.fromTo(
          card,
          { opacity: 0, y: 38, scale: 0.97 },
          { opacity: 1, y: 0, scale: 1, duration: 0.65, ease: "power3.out" },
        );

        if (staggerItems.length > 0) {
          cardTl.fromTo(
            staggerItems,
            { opacity: 0, y: 18 },
            { opacity: 1, y: 0, duration: 0.5, stagger: 0.12, ease: "power2.out" },
            "-=0.35",
          );
        }
      });

      // 4. Scroll-Triggered Footer Button
      gsap.fromTo(
        ".gsap-footer",
        { opacity: 0, y: 22 },
        {
          opacity: 1,
          y: 0,
          duration: 0.55,
          delay: 0.25,
          ease: "power3.out",
          scrollTrigger: {
            trigger: ".gsap-footer",
            scroller,
            start: "top 95%",
            once: true,
          },
        },
      );

      const refreshTimer = window.setTimeout(() => {
        ScrollTrigger.refresh();
      }, 150);

      return () => window.clearTimeout(refreshTimer);
    }, rootRef);

    return () => ctx.revert();
  }, [studentName, studentClass, overallThisWeek]);

  return (
    <article
      ref={rootRef}
      aria-label="Weekly Comparison Report"
      className={cn(
        "relative mx-auto flex w-full max-w-[600px] flex-col bg-white px-5 py-10 text-center text-neutral-900 sm:px-8 sm:py-14",
        className,
      )}
    >
      {/* 1. Mobbin-inspired Display Heading on top + Hero Profile below with generous breathing space */}
      <div className="relative z-10 flex flex-col items-center pt-6 pb-16 text-center sm:pt-8 sm:pb-24">
        <h1 className="gsap-hero-heading max-w-[18ch] text-[2.35rem] font-semibold leading-[1.08] tracking-[-0.035em] text-neutral-900 sm:text-[3rem]">
          Weekly{" "}
          <span
            aria-hidden="true"
            className="gsap-badge-calendar mx-0.5 inline-flex size-9 -translate-y-0.5 items-center justify-center rounded-[12px] bg-primary text-white shadow-[inset_0_1.5px_2px_rgba(255,255,255,0.45),inset_0_-3px_4px_rgba(0,0,0,0.22),0_4px_12px_-3px_color-mix(in_oklch,var(--primary)_45%,transparent)] align-middle sm:size-12 sm:rounded-[15px]"
          >
            <CalendarDays className="size-5 sm:size-6.5" />
          </span>{" "}
          recap ·{" "}
          <span className="whitespace-nowrap">{formatPillRange(thisStart, thisEnd)}</span>
        </h1>

        <p className="gsap-hero-subtitle mt-4 max-w-sm text-sm leading-relaxed text-neutral-500 sm:text-[15px]">
          7-day comparison of attendance, homework, and ibadah progress.
        </p>

        <div className="relative mt-16 flex items-end justify-center pt-4 sm:mt-20">
          <div
            aria-hidden="true"
            className="gsap-avatar-pedestal absolute inset-x-0 bottom-0 h-[68%] origin-bottom rounded-3xl bg-gradient-to-t from-primary/28 via-primary/12 to-transparent [transform:perspective(640px)_rotateX(14deg)] shadow-[inset_0_-12px_20px_-4px_color-mix(in_oklch,var(--primary)_32%,transparent),inset_0_-3px_6px_color-mix(in_oklch,var(--primary)_18%,transparent),inset_0_2px_8px_rgba(255,255,255,0.9)]"
          />
          <img
            src={avatarSrc}
            alt={studentName}
            className="gsap-avatar-img relative z-10 h-44 w-auto max-w-[240px] px-6 object-contain object-bottom drop-shadow-[0_14px_18px_color-mix(in_oklch,var(--primary)_22%,transparent)] sm:h-52 sm:max-w-[260px]"
          />
        </div>

        <h2 className="gsap-hero-name mt-8 max-w-full text-[2.1rem] font-semibold leading-none tracking-[-0.03em] text-balance text-neutral-900 sm:mt-10 sm:text-[2.5rem]">
          {studentName}
        </h2>

        {studentClass && (
          <p className="gsap-hero-class mt-2.5 text-base font-semibold leading-snug tracking-tight text-neutral-500 sm:mt-3 sm:text-lg">
            {studentClass}
          </p>
        )}
      </div>

      {/* 2. Section Cards with Animated Icons */}
      <div className="relative z-10 space-y-7 sm:space-y-9">
        {/* Overall Performance Section — Solid Light Gray Card */}
        <section className="gsap-card rounded-3xl bg-neutral-100/80 px-6 py-10 text-center sm:px-10 sm:py-12">
          <div className="flex flex-col items-center gap-2">
            <AnimatedSectionIcon
              icon={TrendingUp}
              variant="float"
              className="bg-white text-primary-700"
            />
            <h3 className="gsap-card-stagger text-2xl font-semibold tracking-[-0.025em] text-neutral-900 sm:text-[1.85rem]">
              Overall performance
            </h3>
            <p className="gsap-card-stagger text-sm text-neutral-600 sm:text-[15px]">
              Average of attendance, homework, and ibadah
            </p>
            <PointsDelta delta={overallDelta} positiveClass="bg-white text-primary-700" />
          </div>

          <OverallComparisonChart
            prevPct={overallPrevWeek}
            thisPct={overallThisWeek}
            prevLabel={formatCompactRange(prevStart, prevEnd)}
            thisLabel={formatCompactRange(thisStart, thisEnd)}
          />
        </section>

        {/* Attendance, Homework, Ibadah Cards */}
        {metrics.map((metric) => {
          const delta = metric.thisWeekPct - metric.prevWeekPct;
          const iconVariant =
            metric.key === "ibadah" ? "pulse" : metric.key === "attendance" ? "tilt" : "float";

          return (
            <section
              key={metric.key}
              className={cn(
                "gsap-card rounded-3xl px-6 py-10 text-center sm:px-10 sm:py-12",
                metric.cardGradientClass,
              )}
            >
              <div className="flex flex-col items-center gap-2">
                <AnimatedSectionIcon
                  icon={metric.icon}
                  variant={iconVariant}
                  className={metric.iconBoxClass}
                />
                <h3 className="gsap-card-stagger text-2xl font-semibold tracking-[-0.025em] text-neutral-900 sm:text-[1.85rem]">
                  {metric.label}
                </h3>
                <p className="gsap-card-stagger text-sm text-neutral-500 sm:text-[15px]">
                  {metric.subtitle}
                </p>
                <PointsDelta delta={delta} />
              </div>

              <div className="mt-8 flex flex-col items-center gap-6">
                <ConcentricComparisonRing
                  thisWeekPct={metric.thisWeekPct}
                  prevWeekPct={metric.prevWeekPct}
                  label={metric.label}
                  accentColor={metric.accentColor}
                  trackColor={metric.trackColor}
                />

                <div className="gsap-card-stagger flex flex-col items-center space-y-0 text-sm sm:text-[15px]">
                  <div className="flex items-center justify-center gap-3">
                    <span className="inline-flex items-center gap-2 text-neutral-700">
                      <span
                        className="size-3 shrink-0 rounded-[4px]"
                        style={{ backgroundColor: metric.accentColor }}
                        aria-hidden="true"
                      />
                      <span>
                        {metric.thisDone} of {metric.thisTotal} {metric.unitLabel}
                      </span>
                    </span>
                    <span className="text-base font-semibold tabular-nums text-neutral-900 sm:text-lg">
                      {metric.thisWeekPct}%
                    </span>
                  </div>

                  <div className="flex items-center justify-center gap-3">
                    <span className="inline-flex items-center gap-2 text-neutral-500">
                      <span className="size-3 shrink-0 rounded-[4px] bg-[#9fb1a6]" aria-hidden="true" />
                      <span>
                        {metric.prevDone} of {metric.prevTotal} {metric.unitLabel}
                      </span>
                    </span>
                    <span className="text-base font-semibold tabular-nums text-neutral-700 sm:text-lg">
                      {metric.prevWeekPct}%
                    </span>
                  </div>
                </div>
              </div>
            </section>
          );
        })}
      </div>

      {/* 3. Footer Full-Width Done Action */}
      <div className="gsap-footer relative z-10 pt-10 pb-4 sm:pt-12">
        {footerAction ?? (
          <span className="flex w-full items-center justify-center rounded-2xl bg-[#1e2420] py-4 text-base font-semibold text-white shadow-xs">
            Done
          </span>
        )}
      </div>
    </article>
  );
}

export { SaturdayWeeklyComparisonModal as SaturdayWeeklyComparison };
