import { useBestPerformanceDetails } from "@/components/BestPerformanceDetails";
import { DashboardLayout } from "@/components/DashboardLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { StudentAvatar } from "@/components/teacher/StudentAvatar";
import { DatePickerDrawer } from "@/components/DatePickerDrawer";
import { Swiper, SwiperSlide } from "swiper/react";
import { EffectCards } from "swiper/modules";
import "swiper/css";
import "swiper/css/effect-cards";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { motion } from "framer-motion";
import { Icon } from "@iconify/react";
import { Skeleton, SkeletonList } from "@/components/ui/Skeleton";
import { useLanguageStore } from "@/store/language";
import { useAuthStore } from "@/store/auth";
import { useActiveClass } from "@/store/activeClass";
import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import {
  getBestPerformers,
  getOverallBestStudents,
  type BestPerformer,
  type OverallBestPerformer,
  type OverallBestPerformanceResponse,
} from "@/lib/best-performance-api";
import { getMyClasses, type ClassRecord } from "@/lib/classes-api";
import {
  Trophy,
  Star,
  BookOpen,
  Flame,
  Target,
  Sparkles,
  Download,
  Loader2,
  Calendar,
  Search,
  Users,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  GraduationCap,
  ClipboardList,
  Award,
  Check,
} from "lucide-react";
import { cn } from "@/lib/utils";

const medalEmoji = ["🥇", "🥈", "🥉", "🏅", "🌟", "⭐", "✨", "💫", "🔥", "🌙"];

const formatScore = (score: number) => {
  if (Math.abs(score) < 1000) return String(score);

  const units = ["", "k", "M", "G", "T", "P", "E"];
  let value = Math.abs(score);
  let unit = 0;
  while (value >= 1000 && unit < units.length - 1) {
    value /= 1000;
    unit += 1;
  }

  value = Math.round(value * 100) / 100;
  if (value >= 1000 && unit < units.length - 1) {
    value /= 1000;
    unit += 1;
  }

  return `${score < 0 ? "-" : ""}${value}${units[unit]}`;
};

export default function BestPerformancePage({ variant }: { variant?: "teacher" } = {}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const categoryParam = searchParams.get("category");
  const periodParam = searchParams.get("period");
  const classIdParam = searchParams.get("classId");
  const { lang } = useLanguageStore();
  const { user, accessToken, activeClientId } = useAuthStore();
  const [rankingCategory, setRankingCategory] = useState<"total" | "ibadah">(
    categoryParam === "ibadah" ? "ibadah" : "total"
  );
  const [data, setData] = useState<BestPerformer[]>([]);
  const [overallData, setOverallData] = useState<OverallBestPerformer[]>([]);
  const [highlightPerformers, setHighlightPerformers] = useState<OverallBestPerformer[]>([]);
  const [overallHighlights, setOverallHighlights] = useState<OverallBestPerformanceResponse["highlights"]>(null);
  const [customItems, setCustomItems] = useState<{ key: string; label: string; type: string }[]>([]);
  const details = useBestPerformanceDetails(lang, customItems);
  const [loading, setLoading] = useState(true);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [period, setPeriod] = useState<{ from: string; to: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [overallError, setOverallError] = useState<string | null>(null);
  const [classErrors, setClassErrors] = useState<Record<string, { ibadah?: string; total?: string }>>({});
  const [classListError, setClassListError] = useState<string | null>(null);
  const [periodType, setPeriodType] = useState<"week" | "month">(
    periodParam === "week" ? "week" : "month"
  );
  const [customRange, setCustomRange] = useState<{ from: string; to: string } | null>(null);
  const [rangeStep, setRangeStep] = useState<"from" | "to" | null>(null);
  const [rangeStart, setRangeStart] = useState("");
  const [availableClasses, setAvailableClasses] = useState<ClassRecord[]>([]);
  const [classRankingsMap, setClassRankingsMap] = useState<Record<string, BestPerformer[]>>({});
  const [overallClassRankingsMap, setOverallClassRankingsMap] = useState<Record<string, OverallBestPerformer[]>>({});
  const [classLoading, setClassLoading] = useState(false);
  const [selectedClassId, setSelectedClassId] = useState<string | null>(classIdParam);
  const [classSearch, setClassSearch] = useState<Record<string, string>>({});
  const [showAllPerClass, setShowAllPerClass] = useState<Record<string, boolean>>({});

  const printRef = useRef<HTMLDivElement>(null);
  const advancingRangeRef = useRef(false);

  const cid = activeClientId || user?.clientId || "";
  const token = accessToken ?? "";
  const { activeClassId, activeClass } = useActiveClass();

  const classRankings = useMemo(() => {
    return availableClasses.map((cls) => ({
      classId: cls.id,
      className: cls.name,
      isClassTeacher: cls.classTeacherId === user?.id,
      studentCount: cls.studentCount,
      performers: classRankingsMap[cls.id] ?? [],
    }));
  }, [availableClasses, classRankingsMap, user?.id]);

  const overallClassRankings = useMemo(() => {
    return availableClasses.map((cls) => ({
      classId: cls.id,
      className: cls.name,
      isClassTeacher: cls.classTeacherId === user?.id,
      studentCount: cls.studentCount,
      performers: overallClassRankingsMap[cls.id] ?? [],
    }));
  }, [availableClasses, overallClassRankingsMap, user?.id]);

  const roleLabel = lang === "ml"
    ? ({ admin: "അഡ്മിൻ", teacher: "അധ്യാപകൻ", parent: "രക്ഷിതാവ്", committee: "കമ്മിറ്റി" } as const)[user?.role as string] ?? "കമ്മിറ്റി"
    : ({ admin: "Admin", teacher: "Teacher", parent: "Parent", committee: "Management Committee" } as const)[user?.role as string] ?? "Management Committee";

  const isParent = user?.role === "parent";
  const isTeacher = user?.role?.toLowerCase() === "teacher" || user?.actorType === "TEACHER";
  const canViewClassRankings = isTeacher || user?.role?.toLowerCase() === "admin" || user?.actorType === "CLIENT_ADMIN" || user?.actorType === "SUPER_ADMIN" || user?.role?.toLowerCase() === "committee" || user?.actorType === "COMMITTEE";
  const accessibleIds = user?.accessibleStudentIds ?? [];

  const handleSelectCategory = (cat: "total" | "ibadah") => {
    setRankingCategory(cat);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set("category", cat);
      return next;
    }, { replace: true });
  };

  const handleSelectPeriod = (type: "week" | "month") => {
    setPeriodType(type);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set("period", type);
      return next;
    }, { replace: true });
  };

  const getPeriodDates = (type: "week" | "month") => {
    const now = new Date();
    const fmt = (d: Date) => {
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      return `${year}-${month}-${day}`;
    };
    const endStr = fmt(now);
    if (type === "week") {
      const start = new Date(now);
      start.setDate(now.getDate() - 6);
      return { from: fmt(start), to: endStr };
    }
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    return { from: fmt(start), to: endStr };
  };

  const fetchClassRankingData = useCallback(
    async (clsId: string, currentCid: string, currentToken: string, currentPeriodType: "week" | "month") => {
      if (!clsId || !currentCid || !currentToken) return;
      const dates = customRange ?? getPeriodDates(currentPeriodType);
      setClassLoading(true);
      try {
        const [ibadahRes, overallRes] = await Promise.allSettled([
          getBestPerformers(currentCid, currentToken, { ...dates, classId: clsId, limit: 100 }),
          getOverallBestStudents(currentCid, currentToken, { ...dates, classId: clsId, limit: 100 }),
        ]);
        if (ibadahRes.status === "fulfilled") setClassRankingsMap((prev) => ({ ...prev, [clsId]: ibadahRes.value.performers }));
        if (overallRes.status === "fulfilled") setOverallClassRankingsMap((prev) => ({ ...prev, [clsId]: overallRes.value.performers }));
        setClassErrors((prev) => ({
          ...prev,
          [clsId]: {
            ibadah: ibadahRes.status === "rejected" ? (ibadahRes.reason?.message ?? "Failed to load Ibadah rankings") : undefined,
            total: overallRes.status === "rejected" ? (overallRes.reason?.message ?? "Failed to load overall rankings") : undefined,
          },
        }));
      } finally {
        setClassLoading(false);
      }
    },
    [customRange]
  );

  const handleSelectClass = (clsId: string) => {
    setSelectedClassId(clsId);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set("classId", clsId);
      return next;
    }, { replace: true });

    if (!classRankingsMap[clsId] || !overallClassRankingsMap[clsId]) {
      fetchClassRankingData(clsId, cid, token, periodType);
    }
  };

  useEffect(() => {
    if (!cid || !token || (variant === "teacher" && !activeClassId)) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    setOverallError(null);
    setClassErrors({});
    setClassListError(null);
    setClassRankingsMap({});
    setOverallClassRankingsMap({});

    const dates = customRange ?? getPeriodDates(periodType);

    // 1. Fetch Ibadah performers
    const p1 = getBestPerformers(cid, token, {
      ...dates,
      ...(variant === "teacher" && activeClassId ? { classId: activeClassId } : {}),
      limit: isParent ? 100 : 20,
    })
      .then((res) => {
        if (cancelled) return;
        setData(res.performers);
        setPeriod(res.period);
        setCustomItems(res.customItems ?? []);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err?.message ?? "Failed to load data");
      });

    // 2. Fetch Overall Best Students (Attendance + Homework + Exam + Ibadah)
    const p2 = getOverallBestStudents(cid, token, {
      ...dates,
      ...(variant === "teacher" && activeClassId ? { classId: activeClassId } : {}),
      limit: 50,
    })
      .then((res) => {
        if (cancelled) return;
        setOverallData(res.performers);
        setOverallHighlights(res.highlights);
        setHighlightPerformers(res.highlightPerformers ?? []);
        setPeriod(res.period);
      })
      .catch((err) => {
        if (!cancelled) setOverallError(err?.message ?? "Failed to load overall rankings");
      });

    // 3. For Teachers & Admins, fetch available classes and ranking for active class
    const p3 = canViewClassRankings
      ? getMyClasses(cid, token)
          .then(async (allClasses) => {
            if (cancelled) return;
            const myClassTeacherClasses = allClasses.filter((c) => user?.id && c.classTeacherId === user.id);
            const targetClasses = isTeacher
              ? (myClassTeacherClasses.length > 0 ? myClassTeacherClasses : allClasses)
              : allClasses;

            setAvailableClasses(targetClasses);

            if (targetClasses.length > 0) {
              const defaultCls = (selectedClassId && targetClasses.some((c) => c.id === selectedClassId))
                ? selectedClassId
                : (classIdParam && targetClasses.some((c) => c.id === classIdParam)
                  ? classIdParam
                  : (variant === "teacher" && activeClassId && targetClasses.some((c) => c.id === activeClassId)
                    ? activeClassId
                    : targetClasses[0].id));

              setSelectedClassId(defaultCls);

              const [ibadahRes, overallRes] = await Promise.allSettled([
                getBestPerformers(cid, token, { ...dates, classId: defaultCls, limit: 100 }),
                getOverallBestStudents(cid, token, { ...dates, classId: defaultCls, limit: 100 }),
              ]);

              if (!cancelled) {
                if (ibadahRes.status === "fulfilled") setClassRankingsMap({ [defaultCls]: ibadahRes.value.performers });
                if (overallRes.status === "fulfilled") setOverallClassRankingsMap({ [defaultCls]: overallRes.value.performers });
                setClassErrors({
                  [defaultCls]: {
                    ibadah: ibadahRes.status === "rejected" ? (ibadahRes.reason?.message ?? "Failed to load Ibadah rankings") : undefined,
                    total: overallRes.status === "rejected" ? (overallRes.reason?.message ?? "Failed to load overall rankings") : undefined,
                  },
                });
              }
            }
          })
          .catch((err) => {
            if (!cancelled) {
              setAvailableClasses([]);
              setClassListError(err?.message ?? "Failed to load classes");
            }
          })
      : Promise.resolve();

    Promise.all([p1, p2, p3]).finally(() => {
      if (!cancelled) setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [cid, token, periodType, customRange, user?.role, user?.actorType, user?.id, variant, activeClassId]);

  const formatDateRange = () => {
    if (!period) return "";
    const from = new Date(period.from).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
    const to = new Date(period.to).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
    return `${from} — ${to}`;
  };

  const displayData = data;

  const rankInFull = (sid: string) => {
    const idx = data.findIndex((p) => p.studentId === sid);
    return idx === -1 ? null : idx + 1;
  };

  const topPerformer = data[0] ?? null;
  const avgScore = data.length > 0 ? Math.round(data.reduce((s, p) => s + p.score, 0)) : 0;

  const handleDownloadPDF = async () => {
    if (!printRef.current) return;
    setDownloadingPdf(true);
    try {
      const [html2canvas, { jsPDF }] = await Promise.all([
        import("html2canvas-pro").then((m) => m.default),
        import("jspdf"),
      ]);
      const canvas = await html2canvas(printRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: "#ffffff",
        logging: false,
      });
      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
      const pW = pdf.internal.pageSize.getWidth();
      const pH = pdf.internal.pageSize.getHeight();
      const imgWidth = pW - 20; // 10mm margins
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      let heightLeft = imgHeight;
      let position = 10;

      pdf.addImage(imgData, "PNG", 10, position, imgWidth, imgHeight);
      heightLeft -= (pH - 20);

      while (heightLeft > 0) {
        position = heightLeft - imgHeight + 10;
        pdf.addPage();
        pdf.addImage(imgData, "PNG", 10, position, imgWidth, imgHeight);
        heightLeft -= (pH - 20);
      }

      pdf.save("Best_Ibadah_Performance_Report.pdf");
    } catch (e) {
      console.error("Failed to generate PDF", e);
    } finally {
      setDownloadingPdf(false);
    }
  };

  const overallStudent = (studentId?: string) =>
    overallData.find((student) => student.studentId === studentId)
    ?? highlightPerformers.find((student) => student.studentId === studentId);
  const ibadahLeader = (students: BestPerformer[], metric: "score" | "totalQuranPages" | "totalPrayers" | "streak") =>
    students.reduce<BestPerformer | undefined>((leader, student) =>
      !leader || student[metric] > leader[metric] ? student : leader, undefined);

  const visibleError = rankingCategory === "total" ? overallError : error;

  if (variant === "teacher") {
    const streakLeader = ibadahLeader(data, "streak");
    const streak = streakLeader?.streak ?? 0;
    const summary = [
      { performer: data[0], metric: "score" as const, label: lang === "ml" ? "മികച്ച സ്കോർ" : "Best score", value: data[0] ? formatScore(data[0].score) : "—" },
      { performer: ibadahLeader(data, "totalQuranPages"), metric: "pages" as const, label: lang === "ml" ? "ഖുർആൻ പേജുകൾ" : "Quran pages", value: data.length ? Math.max(...data.map((item) => item.totalQuranPages)) : 0 },
      { performer: ibadahLeader(data, "totalPrayers"), metric: "prayers" as const, label: lang === "ml" ? "നമസ്കാരങ്ങൾ" : "Prayers", value: data.length ? Math.max(...data.map((item) => item.totalPrayers)) : 0 },
    ];
    const selectPeriod = (type: "week" | "month") => {
      setCustomRange(null);
      setPeriodType(type);
    };
    const selectRangeDate = (date: string) => {
      if (rangeStep === "from") {
        setRangeStart(date);
        advancingRangeRef.current = true;
        setRangeStep("to");
      } else if (rangeStep === "to") {
        setCustomRange({ from: date < rangeStart ? date : rangeStart, to: date < rangeStart ? rangeStart : date });
        setRangeStep(null);
      }
    };
    const teacherCategoryTabs = (
      <div className="sticky top-[62px] z-30 flex justify-center border-b border-gray-100 bg-white/95 !px-4 !py-2 backdrop-blur-sm">
        <Tabs value={rankingCategory} onValueChange={(value) => handleSelectCategory(value as "total" | "ibadah")}>
          <TabsList aria-label={lang === "ml" ? "റാങ്കിംഗ് വിഭാഗം" : "Ranking category"}>
            <TabsTrigger value="total">{lang === "ml" ? "ആകെ സ്കോർ" : "Overall"}</TabsTrigger>
            <TabsTrigger value="ibadah">{lang === "ml" ? "ഇബാദത്ത്" : "Ibadah"}</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>
    );
    const teacherPeriodControls = (
      <div className="fixed inset-x-0 bottom-20 z-40 flex justify-center px-4 lg:bottom-6 lg:left-64">
        <div className="flex items-center gap-1 rounded-full border border-gray-200 bg-white/95 p-1.5 shadow-lg shadow-gray-900/10 backdrop-blur">
          <button type="button" onClick={() => selectPeriod("month")} aria-pressed={!customRange && periodType === "month"} className={cn("rounded-full px-5 py-2.5 text-sm font-semibold transition-colors", !customRange && periodType === "month" ? "bg-primary text-primary-foreground" : "text-primary hover:bg-primary/5")}>{lang === "ml" ? "മാസം" : "Month"}</button>
          <button type="button" onClick={() => selectPeriod("week")} aria-pressed={!customRange && periodType === "week"} className={cn("rounded-full px-5 py-2.5 text-sm font-semibold transition-colors", !customRange && periodType === "week" ? "bg-primary text-primary-foreground" : "text-primary hover:bg-primary/5")}>{lang === "ml" ? "ആഴ്ച" : "Weekly"}</button>
          <button type="button" onClick={() => setRangeStep("from")} aria-label={lang === "ml" ? "തീയതി പരിധി തിരഞ്ഞെടുക്കുക" : "Choose date range"} aria-pressed={!!customRange} className={cn("flex size-10 items-center justify-center rounded-full transition-colors", customRange ? "bg-primary text-primary-foreground" : "text-primary hover:bg-primary/5")}><Calendar className="size-5" /></button>
        </div>
      </div>
    );
    const teacherDatePicker = (
      <DatePickerDrawer open={rangeStep !== null} onOpenChange={(open) => { if (!open) { if (advancingRangeRef.current) advancingRangeRef.current = false; else setRangeStep(null); } }} date={rangeStep === "to" ? rangeStart : (customRange?.from ?? "")} onDateChange={selectRangeDate} title={rangeStep === "to" ? (lang === "ml" ? "അവസാന തീയതി" : "Choose end date") : (lang === "ml" ? "ആരംഭ തീയതി" : "Choose start date")} />
    );
    const carousel = (performers: BestPerformer[], key: string) => (
      <Swiper
        key={key}
        modules={[EffectCards]}
        effect="cards"
        grabCursor
        cardsEffect={{ perSlideOffset: 8, perSlideRotate: 2, slideShadows: false }}
        className="!overflow-visible mt-6 mx-auto w-[min(85vw,410px)] py-15"
        aria-label={lang === "ml" ? "മികച്ച വിദ്യാർത്ഥികൾ" : "Best students"}
      >
        {performers.map((performer, index) => (
          <SwiperSlide key={performer.studentId} className="!h-auto">
            <div className="bg-white overflow-hidden rounded-[28px] border-[3px] border-primary/15    ">

            <article className="relative isolate h-full  bg-linear-to-br from-white via-primary/5 to-primary/15 px-5 pb-5 pt-6 text-center text-gray-950 shadow-xl shadow-primary/10 before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:rounded-[inherit] before:bg-white/40">
              {details.overlay(performer)}
              <div className="pointer-events-none relative mx-auto size-24">
                <StudentAvatar name={performer.name} photoUrl={performer.photoUrl} size="lg" className="size-full ring-4 ring-primary/15 [&>[data-slot=avatar-fallback]]:text-3xl" />
                {index < 3 && (
                  <span className="absolute -bottom-1 -right-1 flex size-8 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm shadow-gray-900/10 ring-4 ring-white" aria-label={`Rank ${index + 1}`}>
                    <Icon icon="lucide:badge" className="absolute size-7" aria-hidden="true" />
                    <span className="relative text-[11px] font-black">{index + 1}</span>
                  </span>
                )}
              </div>
              <p className="mt-5 truncate text-lg font-bold">{performer.name}</p>
              <p className="text-xs font-medium text-gray-500">{performer.adno}</p>
              <div className="mt-5">
                <p className="text-3xl font-extrabold text-primary">{formatScore(performer.score)}</p>
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">{lang === "ml" ? "സ്കോർ" : "Score"}</p>
              </div>
              <div className="mt-5">
                <div className="grid grid-cols-2 divide-x divide-primary/15">
                  <div className="relative z-1 flex flex-col items-center gap-1 px-2">{details.overlay(performer, "prayers")}<strong className="text-xl font-bold leading-none tabular-nums">{performer.totalPrayers}</strong><small className="text-[11px] font-medium text-gray-600">{lang === "ml" ? "നമസ്കാരം" : "Prayers"}</small></div>
                  <div className="relative z-1 flex flex-col items-center gap-1 px-2">{details.overlay(performer, "pages")}<strong className="text-xl font-bold leading-none tabular-nums">{performer.totalQuranPages}</strong><small className="text-[11px] font-medium text-gray-600">{lang === "ml" ? "പേജുകൾ" : "Pages"}</small></div>
                </div>
                <div className="mt-3 grid grid-cols-2 divide-x divide-primary/15 border-t border-primary/15 pt-3">
                  <div className="relative z-1 flex flex-col items-center gap-1 px-2">{details.overlay(performer, "streak")}<strong className="text-xl font-bold leading-none tabular-nums">{performer.streak}d</strong><small className="text-[11px] font-medium text-gray-600">{lang === "ml" ? "സ്ട്രീക്ക്" : "Streak"}</small></div>
                  <div className="relative z-1 flex flex-col items-center gap-1 px-2">{details.overlay(performer, "consistency")}<strong className="text-xl font-bold leading-none tabular-nums">{performer.consistency}%</strong><small className="text-[11px] font-medium text-gray-600">{lang === "ml" ? "സ്ഥിരത" : "Consistency"}</small></div>
                </div>
              </div>
              {Object.entries(performer.customCounts ?? {}).some(([, value]) => value > 0) && (
                <div className="mt-4 flex flex-wrap justify-center gap-x-3 gap-y-1 border-t border-primary/15 pt-3 text-xs font-medium text-gray-700">
                  {Object.entries(performer.customCounts ?? {}).filter(([, value]) => value > 0).map(([itemKey, value]) => (
                    <span key={itemKey} className="relative z-1">{details.overlay(performer, `custom:${itemKey}`)}{value} {customItems.find((item) => item.key === itemKey)?.label ?? itemKey}</span>
                  ))}
                </div>
              )}
            </article>
            </div>
          </SwiperSlide>
        ))}
      </Swiper>
    );

    if (rankingCategory === "total") return (
      <DashboardLayout>
        {details.popover}
        <PageHeader title={lang === "ml" ? "ആകെ മികച്ച വിദ്യാർത്ഥി റാങ്കിംഗ്" : "Overall Best Student Ranking"} />
        {teacherCategoryTabs}
        <div className="mx-auto max-w-4xl space-y-5 px-4 pb-28 pt-6">
          {period && <p className="text-xs text-gray-500">{formatDateRange()}</p>}
          {loading && <SkeletonList count={4} className="py-3" />}
          {overallError && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{overallError}</p>}
          {!loading && !overallError && overallData.length === 0 && <p className="rounded-2xl border border-gray-100 bg-white p-8 text-center text-sm text-gray-500">{lang === "ml" ? "ഈ കാലയളവിൽ പ്രകടന വിവരങ്ങൾ ലഭ്യമല്ല" : "No performance records found for this period"}</p>}
          {!loading && !overallError && overallData.map((performer) => (
            <article key={performer.studentId} className="relative rounded-2xl border border-gray-100 bg-white p-4 shadow-xs sm:p-5">
              {details.overlay(performer)}
              <div className="flex items-center gap-3">
                <span className="w-9 shrink-0 text-center text-xl font-bold">{performer.rank <= 3 ? medalEmoji[performer.rank - 1] : `#${performer.rank}`}</span>
                <StudentAvatar name={performer.name} photoUrl={data.find((student) => student.studentId === performer.studentId)?.photoUrl} size="lg" className="size-10" />
                <div className="min-w-0 flex-1"><h2 className="truncate text-sm font-bold text-gray-900">{performer.name}</h2><p className="text-xs text-gray-500">{performer.adno}</p></div>
                <strong className="shrink-0 text-xl tabular-nums text-primary-700">{performer.totalScore}<span className="text-xs font-medium text-gray-500">/100</span></strong>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  { key: "attendance" as const, label: lang === "ml" ? "ഹാജർ" : "Attendance", pillar: performer.attendance, color: "bg-emerald-50 text-emerald-800" },
                  { key: "homework" as const, label: lang === "ml" ? "ഹോംവർക്ക്" : "Homework", pillar: performer.homework, color: "bg-blue-50 text-blue-800" },
                  { key: "exam" as const, label: lang === "ml" ? "പരീക്ഷ" : "Exams", pillar: performer.exam, color: "bg-purple-50 text-purple-800" },
                  { key: "ibadah" as const, label: lang === "ml" ? "ഇബാദത്ത്" : "Ibadah", pillar: performer.ibadah, color: "bg-teal-50 text-teal-800" },
                ].map(({ key, label, pillar, color }) => (
                  <div key={label} className={cn("relative z-1 rounded-xl px-3 py-2", color)}>
                    {details.overlay(performer, key, label)}
                    <p className="text-xs font-medium">{label}</p>
                    <p className="mt-1 text-lg font-bold tabular-nums">{pillar.score}<span className="text-xs font-medium">/{pillar.maxScore}</span></p>
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>
        {teacherPeriodControls}
        {teacherDatePicker}
      </DashboardLayout>
    );

    return (
      <DashboardLayout>
        {details.popover}
        <PageHeader
          title={lang === "ml" ? "മികച്ച ഇബാദത്ത്" : "Best Ibadah Performance"}
        />
        {teacherCategoryTabs}
        <div ref={printRef} className="min-w-0 overflow-hidden pb-28 lg:pb-20">
          <section className="pt-13 text-center" aria-label={lang === "ml" ? "പ്രകടന സ്ഥിതിവിവരക്കണക്കുകൾ" : "Performance statistics"}>
            <div className="relative mx-auto w-fit">
              <img
                src="/icons/best-performance/streak-v2-animated.webp"
                alt=""
                className="h-auto w-[80vw] max-w-[380px] object-contain motion-reduce:hidden sm:w-64"
              />
              <img
                src="/icons/best-performance/streak-v2.webp"
                alt=""
                className="hidden h-auto w-[80vw] max-w-[380px] object-contain motion-reduce:block sm:w-64"
              />
              <div className="absolute bottom-2 left-1/2 z-10   w-max max-w-[92vw] -translate-x-1/2 translate-y-1/2 items-baseline justify-center gap-2 rounded-3xl border border-white/70 bg-white/0 px-5 py-2 shadow-xl shadow-gray-900/10 backdrop-blur-sm">
                {streakLeader && details.overlay(streakLeader, "streak")}
                <div className="bg-linear-to-b from-primary to-primary/60 bg-clip-text text-[clamp(6rem,28vw,8rem)] font-black leading-none tabular-nums text-transparent">{streak}</div>
                <div className="text-xs relative -top-2 font-semibold text-gray-600">{lang === "ml" ? "ദിവസങ്ങൾ" : "days"}</div>
              </div>
            </div>
            <p className="mt-20 text-sm font-medium text-gray-500">
              {/* {lang === "ml" ? "മികച്ച സ്ട്രീക്ക്" : "Best streak"} */}

            </p>
            {period && <p className="mt-3 text-xs text-gray-500">{formatDateRange()}</p>}
            <div className="mx-auto mt-7 grid max-w-md grid-cols-3 divide-x divide-gray-200 py-2">
              {summary.map(({ label, value, performer, metric }) => <div key={label} className="relative flex flex-col items-center justify-center gap-1 px-2 text-center">
                {performer && details.overlay(performer, metric, label)}
                <strong className="text-2xl font-bold leading-none tabular-nums text-gray-950">{value}</strong>
                <span className="text-[11px] font-medium leading-tight text-gray-600 sm:text-xs">{label}</span>
              </div>)}
            </div>
            {data.length > 0 && <div className="mt-5 flex justify-center">
              <Button size="sm" variant="outline" onClick={handleDownloadPDF} disabled={downloadingPdf}>
                {downloadingPdf ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
                <span>{downloadingPdf ? "Exporting..." : "Download PDF"}</span>
              </Button>
            </div>}
          </section>
          {loading && <div className="mx-auto mt-8 max-w-xl space-y-3">{Array.from({ length: 3 }).map((_, index) => <Skeleton key={index} className="h-64 rounded-3xl" />)}</div>}
          {error && <div role="alert" className="mx-auto mt-8 max-w-xl rounded-xl border border-gray-200 bg-gray-50 p-4 text-sm font-medium text-gray-700">{error}</div>}
          {!loading && !error && data.length === 0 && <p className="py-16 text-center text-sm font-medium text-gray-500">{lang === "ml" ? "ഇബാദത്ത് ഡാറ്റ ലഭ്യമല്ല" : "No ibadah data available yet"}</p>}
          {!loading && !error && data.length > 0 && <section className="mt-9">
            <h2 className="text-center text-lg mb-4 font-bold text-gray-900">{lang === "ml" ? "മികച്ച വിദ്യാർത്ഥികൾ" : "Best students"}</h2>

            {carousel(data, `overall-${period?.from}-${period?.to}`)}
          </section>}
          {classListError && <p role="alert" className="mx-auto mt-8 max-w-xl rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{classListError}</p>}
          {!loading && classRankings.length > 0 && <section className="mt-10 space-y-9">
            <h2 className="text-center text-lg font-bold text-gray-900">{lang === "ml" ? "ക്ലാസ് അടിസ്ഥാനത്തിൽ" : "Class performance"}</h2>
            {selectedClassId && classErrors[selectedClassId]?.ibadah && <p role="alert" className="mx-auto max-w-xl rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{classErrors[selectedClassId].ibadah}</p>}
            {classRankings.filter((cls) => cls.classId === selectedClassId).map(({ classId, className, performers }) => <div key={classId}>
              <h3 className=" text-center w-full  pb-2 text-base font-bold text-primary">{className}</h3>
              {performers.length ? carousel(performers, `${className}-${period?.from}-${period?.to}`) : <p className="py-6 text-center text-sm text-gray-500">{lang === "ml" ? "ഇബാദത്ത് ഡാറ്റ ലഭ്യമല്ല" : "No ibadah data"}</p>}
            </div>)}
          </section>}
        </div>
        {teacherPeriodControls}
        {teacherDatePicker}
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      {details.popover}
      <div className="space-y-6">
        {/* Printable Container */}
        <div ref={printRef} className="space-y-6">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-primary rounded-3xl p-5 lg:p-6 text-primary-foreground"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white/20 rounded-2xl flex items-center justify-center">
                  {rankingCategory === "total" ? (
                    <Star className="w-5 h-5 text-amber-300 fill-amber-300" />
                  ) : (
                    <Trophy className="w-5 h-5 text-primary-foreground" />
                  )}
                </div>
                <div>
                  <p className="text-primary-foreground/80 text-xs font-semibold uppercase tracking-widest">{roleLabel}</p>
                  <h1 className="text-xl font-bold">
                    {rankingCategory === "total"
                      ? (lang === "ml" ? "ആകെ മികച്ച വിദ്യാർത്ഥി റാങ്കിംഗ്" : "Overall Best Student Ranking")
                      : (lang === "ml" ? "മികച്ച ഇബാദത്ത് പ്രകടനം" : "Best Ibadah Performance")}
                  </h1>
                </div>
              </div>

              {!isParent && (rankingCategory === "total" ? overallData.length > 0 : displayData.length > 0) && (
                <button
                  onClick={handleDownloadPDF}
                  disabled={downloadingPdf}
                  className="flex items-center gap-1.5 px-3 py-2 bg-white/20 hover:bg-white/30 text-primary-foreground rounded-xl text-xs font-semibold backdrop-blur-xs transition-all disabled:opacity-50 cursor-pointer"
                >
                  {downloadingPdf ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Download className="w-3.5 h-3.5" />
                  )}
                  <span>{downloadingPdf ? "Exporting..." : "Download PDF"}</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-3 gap-3 mt-4">
              {rankingCategory === "total" ? (
                [
                  {
                    icon: Award,
                    label: lang === "ml" ? "മികച്ച ആകെ സ്കോർ" : "Top Total Score",
                    performer: overallData[0],
                    metric: undefined,
                    value: overallData[0] ? `${formatScore(overallData[0].totalScore)} / 100` : "—",
                  },
                  {
                    icon: Users,
                    label: lang === "ml" ? "ഹാജർ നിരക്ക്" : "Attendance Leader",
                    performer: overallStudent(overallHighlights?.bestAttendance?.studentId),
                    metric: "attendance" as const,
                    value: overallHighlights?.bestAttendance ? `${overallHighlights.bestAttendance.rate}%` : "—",
                  },
                  {
                    icon: GraduationCap,
                    label: lang === "ml" ? "പരീക്ഷാ ശരാശരി" : "Academic Topper",
                    performer: overallStudent(overallHighlights?.bestExam?.studentId),
                    metric: "exam" as const,
                    value: overallHighlights?.bestExam ? `${overallHighlights.bestExam.averagePercentage}%` : "—",
                  },
                ].map((s) => (
                  <div
                    key={s.label}
                    className="relative bg-white/15 rounded-xl p-3 text-center"
                  >
                    {s.performer && details.overlay(s.performer, s.metric, s.label)}
                    <s.icon className="w-4 h-4 mx-auto mb-1 text-primary-foreground/80" />
                    <p className="text-lg font-black">{s.value}</p>
                    <p className="text-[10px] text-primary-foreground/80">{s.label}</p>
                  </div>
                ))
              ) : (
                [
                  {
                    icon: Star,
                    label: lang === "ml" ? "മികച്ച സ്കോർ" : "Best Score",
                    performer: displayData[0],
                    metric: "score" as const,
                    value: displayData[0] ? formatScore(displayData[0].score) : "—",
                  },
                  {
                    icon: BookOpen,
                    label: lang === "ml" ? "ഖുർആൻ" : "Quran Pages",
                    performer: ibadahLeader(displayData, "totalQuranPages"),
                    metric: "pages" as const,
                    value: displayData.length > 0
                      ? Math.max(...displayData.map((d) => d.totalQuranPages))
                      : 0,
                  },
                  {
                    icon: Flame,
                    label: lang === "ml" ? "മികച്ച സ്ട്രീക്ക്" : "Best Streak",
                    performer: ibadahLeader(displayData, "streak"),
                    metric: "streak" as const,
                    value: displayData.length > 0
                      ? `${Math.max(...displayData.map((d) => d.streak))}d`
                      : "0d",
                  },
                ].map((s) => (
                  <div
                    key={s.label}
                    className="relative bg-white/15 rounded-xl p-3 text-center"
                  >
                    {s.performer && details.overlay(s.performer, s.metric, s.label)}
                    <s.icon className="w-4 h-4 mx-auto mb-1 text-primary-foreground/80" />
                    <p className="text-lg font-black">{s.value}</p>
                    <p className="text-[10px] text-primary-foreground/80">{s.label}</p>
                  </div>
                ))
              )}
            </div>
          </motion.div>

          {/* Category Switcher & Period Toggle */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {/* Category Toggle */}
            <div className="flex bg-gray-100 p-1 rounded-2xl w-fit">
              <button
                type="button"
                onClick={() => handleSelectCategory("total")}
                className={cn(
                  "flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer",
                  rankingCategory === "total"
                    ? "bg-white text-primary-800 shadow-xs"
                    : "text-gray-500 hover:text-gray-800",
                )}
              >
                <Star className={cn("w-4 h-4", rankingCategory === "total" ? "text-amber-500 fill-amber-500" : "text-gray-400")} />
                <span>{lang === "ml" ? "ആകെ മികച്ച വിദ്യാർത്ഥി (Total)" : "Overall Best Student (Total)"}</span>
                <span className={cn(
                  "text-[10px] font-bold px-2 py-0.5 rounded-full hidden sm:inline-block",
                  rankingCategory === "total" ? "bg-primary-100 text-primary-800" : "bg-gray-200 text-gray-600"
                )}>
                  4 Pillars
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleSelectCategory("ibadah")}
                className={cn(
                  "flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer",
                  rankingCategory === "ibadah"
                    ? "bg-white text-primary-800 shadow-xs"
                    : "text-gray-500 hover:text-gray-800",
                )}
              >
                <Trophy className={cn("w-4 h-4", rankingCategory === "ibadah" ? "text-primary-600" : "text-gray-400")} />
                <span>{lang === "ml" ? "ഇബാദത്ത് റാങ്കിംഗ്" : "Ibadah Ranking"}</span>
              </button>
            </div>

            {/* Period Toggle */}
            <div className="flex items-center gap-1.5 bg-white border border-gray-200 rounded-2xl p-1 shadow-xs w-fit">
              {(["week", "month"] as const).map((value) => (
                <button
                  key={value}
                  onClick={() => handleSelectPeriod(value)}
                  className={cn(
                    "px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer",
                    periodType === value
                      ? "bg-primary-600 text-white shadow-xs"
                      : "text-gray-600 hover:bg-gray-50",
                  )}
                >
                  {value === "week"
                    ? (lang === "ml" ? "ഈ ആഴ്ച (Weekly)" : "Weekly Best")
                    : (lang === "ml" ? "ഈ മാസം (Monthly)" : "Monthly Best")}
                </button>
              ))}
            </div>
          </div>

          {period && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.1 }}
              className="flex items-center justify-between px-4 py-3 bg-primary/5 border border-gray-100 rounded-2xl"
            >
              <div className="flex items-center gap-2">
                <Target className="w-4 h-4 text-primary" />
                <span className="text-sm font-semibold text-primary">
                  {lang === "ml" ? "കാലയളവ്" : "Period"}: {formatDateRange()}
                </span>
              </div>
              <div className="text-xs text-gray-600 font-medium flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />
                <span>Generated: {new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</span>
              </div>
            </motion.div>
          )}

          {/* Parent comparison */}
          {isParent && data.filter((p) => accessibleIds.includes(p.studentId)).map((child) => {
            const rank = rankInFull(child.studentId);
            const gap = topPerformer ? topPerformer.score - child.score : 0;
            const vsAvg = child.score - avgScore;
            return (
              <motion.div
                key={`compare-${child.studentId}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-2xl border border-gray-100 p-5 shadow-xs space-y-4"
              >
                <div className="flex items-center gap-2 pb-2 border-b border-gray-50">
                  <StudentAvatar name={child.name} photoUrl={child.photoUrl} size="sm" className="size-7" />
                  <p className="text-sm font-semibold text-gray-900 truncate">{child.name}</p>
                  <span className={cn(
                    "ml-auto text-[11px] font-semibold px-2 py-0.5 rounded-full",
                    child.score >= 80 ? "bg-primary/10 text-primary" : child.score >= 50 ? "bg-gray-100 text-gray-700" : "bg-gray-200 text-gray-700",
                  )}>
                    {child.score >= 80
                      ? (lang === "ml" ? "മികവുറ്റത്" : "Excellent")
                      : child.score >= 50
                        ? (lang === "ml" ? "നല്ലത്" : "Good")
                        : (lang === "ml" ? "മെച്ചപ്പെടുത്തണം" : "Needs Improvement")}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-gray-400 font-semibold uppercase tracking-wider">Rank</p>
                    <p className="text-3xl font-black text-primary">
                      #{rank ?? "—"}
                      <span className="text-sm font-semibold text-gray-400 ml-1">/ {data.length}</span>
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-gray-400 font-semibold uppercase tracking-wider">{lang === "ml" ? "സ്കോർ" : "Score"}</p>
                    <p className="text-3xl font-black text-gray-900">{child.score}<span className="text-sm font-semibold text-gray-400">%</span></p>
                  </div>
                </div>

                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all duration-700",
                      child.score >= 80 ? "bg-primary" : child.score >= 50 ? "bg-gray-500" : "bg-gray-300",
                    )}
                    style={{ width: `${child.score}%` }}
                  />
                </div>

                <div className="flex items-center gap-3 text-sm">
                  {topPerformer && (
                    <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary/5 text-primary text-xs font-semibold">
                      <Trophy className="w-3 h-3" />
                      {lang === "ml" ? "മികവ്" : "Top"}: {topPerformer.score}%
                    </div>
                  )}
                  <div className={cn(
                    "flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold",
                    vsAvg >= 0 ? "bg-primary/5 text-primary" : "bg-gray-100 text-gray-700",
                  )}>
                    {vsAvg >= 0 ? "▲" : "▼"} {lang === "ml" ? "ശരാശരി" : "Avg"}: {avgScore}%
                  </div>
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gray-100 text-gray-600 text-xs font-semibold">
                    {lang === "ml" ? "വിടവ്" : "Gap"}: {gap}%
                  </div>
                </div>
              </motion.div>
            );
          })}

          {/* Loading state */}
          {loading && (
            <div className="space-y-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <div
                  key={i}
                  className="bg-white rounded-2xl border border-gray-100 p-5 shadow-xs"
                >
                  <div className="flex items-center gap-4">
                    <Skeleton className="w-10 h-10 rounded-full" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-1/3" />
                      <Skeleton className="h-3 w-2/3" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Error state */}
          {visibleError && (
            <div className="bg-gray-50 border border-gray-200 rounded-2xl p-5 text-center">
              <p className="text-gray-700 font-semibold">{visibleError}</p>
            </div>
          )}

          {/* Highlights Banner for Overall Best Student */}
          {rankingCategory === "total" && overallHighlights && !loading && (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
              {overallHighlights.topPerformer && (
                <div className="relative bg-amber-50/80 border border-amber-200 rounded-2xl p-3 shadow-xs">
                  {details.overlay(overallStudent(overallHighlights.topPerformer.studentId))}
                  <div className="flex items-center gap-1.5 text-amber-800 text-[11px] font-bold mb-1">
                    <Award className="w-3.5 h-3.5 text-amber-600" />
                    <span>Top Performer</span>
                  </div>
                  <p className="font-bold text-gray-900 text-xs truncate">{overallHighlights.topPerformer.name}</p>
                  <p className="text-[10px] text-amber-700 font-semibold mt-0.5">{formatScore(overallHighlights.topPerformer.score)} pts · {overallHighlights.topPerformer.className}</p>
                </div>
              )}
              {overallHighlights.bestAttendance && (
                <div className="relative bg-emerald-50/80 border border-emerald-200 rounded-2xl p-3 shadow-xs">
                  {details.overlay(overallStudent(overallHighlights.bestAttendance.studentId), "attendance")}
                  <div className="flex items-center gap-1.5 text-emerald-800 text-[11px] font-bold mb-1">
                    <Users className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Best Attendance</span>
                  </div>
                  <p className="font-bold text-gray-900 text-xs truncate">{overallHighlights.bestAttendance.name}</p>
                  <p className="text-[10px] text-emerald-700 font-semibold mt-0.5">{overallHighlights.bestAttendance.rate}% rate · {overallHighlights.bestAttendance.className}</p>
                </div>
              )}
              {overallHighlights.bestHomework && (
                <div className="relative bg-blue-50/80 border border-blue-200 rounded-2xl p-3 shadow-xs">
                  {details.overlay(overallStudent(overallHighlights.bestHomework.studentId), "homework")}
                  <div className="flex items-center gap-1.5 text-blue-800 text-[11px] font-bold mb-1">
                    <ClipboardList className="w-3.5 h-3.5 text-blue-600" />
                    <span>Homework Champ</span>
                  </div>
                  <p className="font-bold text-gray-900 text-xs truncate">{overallHighlights.bestHomework.name}</p>
                  <p className="text-[10px] text-blue-700 font-semibold mt-0.5">{overallHighlights.bestHomework.rate}% rate · {overallHighlights.bestHomework.className}</p>
                </div>
              )}
              {overallHighlights.bestExam && (
                <div className="relative bg-purple-50/80 border border-purple-200 rounded-2xl p-3 shadow-xs">
                  {details.overlay(overallStudent(overallHighlights.bestExam.studentId), "exam")}
                  <div className="flex items-center gap-1.5 text-purple-800 text-[11px] font-bold mb-1">
                    <GraduationCap className="w-3.5 h-3.5 text-purple-600" />
                    <span>Academic Topper</span>
                  </div>
                  <p className="font-bold text-gray-900 text-xs truncate">{overallHighlights.bestExam.name}</p>
                  <p className="text-[10px] text-purple-700 font-semibold mt-0.5">{overallHighlights.bestExam.averagePercentage}% avg · {overallHighlights.bestExam.className}</p>
                </div>
              )}
              {overallHighlights.bestIbadah && (
                <div className="relative bg-teal-50/80 border border-teal-200 rounded-2xl p-3 shadow-xs">
                  {details.overlay(overallStudent(overallHighlights.bestIbadah.studentId), "ibadah")}
                  <div className="flex items-center gap-1.5 text-teal-800 text-[11px] font-bold mb-1">
                    <Flame className="w-3.5 h-3.5 text-teal-600" />
                    <span>Best Ibadah</span>
                  </div>
                  <p className="font-bold text-gray-900 text-xs truncate">{overallHighlights.bestIbadah.name}</p>
                  <p className="text-[10px] text-teal-700 font-semibold mt-0.5">{overallHighlights.bestIbadah.percentage}% score · {overallHighlights.bestIbadah.className}</p>
                </div>
              )}
            </div>
          )}

          {/* Performers list: Overall Best Students */}
          {rankingCategory === "total" && !loading && !visibleError && (
            overallData.length === 0 ? (
              <div className="bg-white rounded-2xl border border-gray-100 p-8 text-center shadow-xs">
                <Star className="w-10 h-10 mx-auto mb-3 text-gray-300" />
                <p className="text-gray-500 font-semibold">
                  {lang === "ml" ? "വിവരങ്ങൾ ലഭ്യമല്ല" : "No student performance records found for this period"}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {overallData.map((performer, i) => {
                  const isMyChild = accessibleIds.includes(performer.studentId);
                  return (
                    <motion.div
                      key={performer.studentId}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.1 + i * 0.03 }}
                      className={cn(
                        "relative bg-white rounded-3xl border p-4 sm:p-5 shadow-xs transition-all space-y-3",
                        isMyChild ? "ring-2 ring-emerald-400 bg-emerald-50/30 border-emerald-200" : "border-gray-100 hover:border-gray-200",
                      )}
                    >
                      {details.overlay(performer)}
                      {/* Top row: Rank, Name, Adno, Total Score */}
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="text-2xl shrink-0 w-9 text-center font-black">
                            {performer.rank <= 3 ? medalEmoji[performer.rank - 1] : `#${performer.rank}`}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="font-bold text-gray-900 text-sm truncate">{performer.name}</p>
                              {performer.className && (
                                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
                                  {performer.className}
                                </span>
                              )}
                              {isMyChild && (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                                  {lang === "ml" ? "എന്റെ കുട്ടി" : "Your Child"}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-gray-400 font-mono mt-0.5">{performer.adno}</p>
                          </div>
                        </div>

                        {/* Total Score Badge */}
                        <div className="text-right shrink-0">
                          <div className="flex items-baseline gap-1 justify-end">
                            <span className="text-2xl font-black text-emerald-600">{formatScore(performer.totalScore)}</span>
                            <span className="text-xs font-semibold text-gray-400">/ 100</span>
                          </div>
                          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                            {performer.totalPercentage}% {lang === "ml" ? "ആകെ സ്കോർ" : "TOTAL"}
                          </p>
                        </div>
                      </div>

                      {/* Total composite progress bar */}
                      <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden flex">
                        <div style={{ width: `${(performer.attendance.score / Math.max(1, performer.attendance.maxScore)) * 25}%` }} className="bg-emerald-500 h-full" title="Attendance" />
                        <div style={{ width: `${(performer.homework.score / Math.max(1, performer.homework.maxScore)) * 25}%` }} className="bg-blue-500 h-full" title="Homework" />
                        <div style={{ width: `${(performer.exam.score / Math.max(1, performer.exam.maxScore)) * 25}%` }} className="bg-purple-500 h-full" title="Exams" />
                        <div style={{ width: `${(performer.ibadah.score / Math.max(1, performer.ibadah.maxScore)) * 25}%` }} className="bg-teal-500 h-full" title="Ibadah" />
                      </div>

                      {/* 4 Pillars Breakdown Grid */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-xs">
                        {/* Pillar 1: Attendance */}
                        <div className="relative z-1 bg-emerald-50/70 border border-emerald-100 rounded-xl p-2.5">
                          {details.overlay(performer, "attendance")}
                          <div className="flex items-center justify-between font-bold text-emerald-800 text-[11px] mb-1">
                            <span className="flex items-center gap-1"><Users className="w-3 h-3 text-emerald-600" /> Attendance</span>
                            <span>{performer.attendance.score}/{performer.attendance.maxScore}</span>
                          </div>
                          <p className="text-[11px] font-semibold text-emerald-900">{performer.attendance.rate}% rate</p>
                          <p className="text-[10px] text-emerald-600/90">{performer.attendance.presentDays}/{performer.attendance.totalWorkingDaytillToday ?? performer.attendance.totalDays} days present</p>
                        </div>

                        {/* Pillar 2: Homework */}
                        <div className="relative z-1 bg-blue-50/70 border border-blue-100 rounded-xl p-2.5">
                          {details.overlay(performer, "homework")}
                          <div className="flex items-center justify-between font-bold text-blue-800 text-[11px] mb-1">
                            <span className="flex items-center gap-1"><ClipboardList className="w-3 h-3 text-blue-600" /> Homework</span>
                            <span>{performer.homework.score}/{performer.homework.maxScore}</span>
                          </div>
                          <p className="text-[11px] font-semibold text-blue-900">{performer.homework.rate}% completed</p>
                          <p className="text-[10px] text-blue-600/90">{performer.homework.completed}/{performer.homework.assigned} assignments</p>
                        </div>

                        {/* Pillar 3: Exam Marks */}
                        <div className="relative z-1 bg-purple-50/70 border border-purple-100 rounded-xl p-2.5">
                          {details.overlay(performer, "exam")}
                          <div className="flex items-center justify-between font-bold text-purple-800 text-[11px] mb-1">
                            <span className="flex items-center gap-1"><GraduationCap className="w-3 h-3 text-purple-600" /> Exam Marks</span>
                            <span>{performer.exam.score}/{performer.exam.maxScore}</span>
                          </div>
                          <p className="text-[11px] font-semibold text-purple-900">{performer.exam.averagePercentage}% avg</p>
                          <p className="text-[10px] text-purple-600/90">{performer.exam.examsCount} exams evaluated</p>
                        </div>

                        {/* Pillar 4: Ibadah */}
                        <div className="relative z-1 bg-teal-50/70 border border-teal-100 rounded-xl p-2.5">
                          {details.overlay(performer, "ibadah")}
                          <div className="flex items-center justify-between font-bold text-teal-800 text-[11px] mb-1">
                            <span className="flex items-center gap-1"><Flame className="w-3 h-3 text-teal-600" /> Ibadah</span>
                            <span>{performer.ibadah.score}/{performer.ibadah.maxScore}</span>
                          </div>
                          <p className="text-[11px] font-semibold text-teal-900">{performer.ibadah.percentage}% score</p>
                          <p className="text-[10px] text-teal-600/90">{performer.ibadah.totalPrayers} prayers · {performer.ibadah.totalQuranPages}p</p>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )
          )}

          {/* Performers list: Ibadah Ranking (Existing) */}
          {rankingCategory === "ibadah" && !loading && !visibleError && displayData.length === 0 && (
            <div className="bg-white rounded-2xl border border-gray-100 p-8 text-center shadow-xs">
              <BookOpen className="w-10 h-10 mx-auto mb-3 text-gray-300" />
              <p className="text-gray-500 font-semibold">
                {isParent
                  ? (lang === "ml" ? "ഇബാദത്ത് വിവരങ്ങൾ ലഭ്യമല്ല" : "No ibadah data available for your child yet")
                  : (lang === "ml" ? "ഇബാദത്ത് ഡാറ്റ ലഭ്യമല്ല" : "No ibadah data available yet")}
              </p>
            </div>
          )}

          {rankingCategory === "ibadah" && !loading && !visibleError && displayData.length > 0 && (
            <div className="space-y-3">
              {displayData.map((performer, i) => {
                const rank = rankInFull(performer.studentId) ?? i + 1;
                const isMyChild = accessibleIds.includes(performer.studentId);
                return (
                  <motion.div
                    key={performer.studentId}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.15 + i * 0.05 }}
                    className={cn(
                      "relative bg-white rounded-2xl border p-4 shadow-xs transition-all",
                      isMyChild
                        ? "ring-2 ring-primary/40 bg-primary/5 border-primary/20"
                        : "border-gray-100",
                    )}
                  >
                    {details.overlay(performer)}
                    <div className="flex items-center gap-4">
                      <div className="text-3xl shrink-0 w-10 text-center">
                        {isParent ? (
                          <span className="text-sm font-black text-primary">
                            #{rank}
                          </span>
                        ) : <span className="text-sm font-black text-primary">#{rank}</span>}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-bold text-gray-900 text-sm truncate">
                            {performer.name}
                          </p>
                          {isMyChild && (
                            <span className="shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary/15 text-primary">
                              {lang === "ml" ? "എന്റെ കുട്ടി" : "Your Child"}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-gray-500">{performer.adno}</p>
                        <div className="flex flex-wrap gap-2 mt-2">
                          <span className="relative z-1 inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 bg-primary/5 text-primary rounded-full">
                            {details.overlay(performer, "prayers")}
                            <Star className="w-3 h-3" />
                            {performer.totalPrayers}{" "}
                            {lang === "ml" ? "നമസ്കാരം" : "prayers"}
                          </span>
                          <span className="relative z-1 inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 bg-gray-100 text-gray-700 rounded-full">
                            {details.overlay(performer, "pages")}
                            <BookOpen className="w-3 h-3" />
                            {performer.totalQuranPages}{" "}
                            {lang === "ml" ? "പേജ്" : "pages"}
                          </span>
                          {Object.entries(performer.customCounts ?? {}).map(([key, val]) => {
                            if (!val) return null;
                            const itemDef = customItems.find((ci) => ci.key === key);
                            const label = itemDef?.label ?? key;
                            return (
                              <span
                                key={key}
                                className="relative z-1 inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 bg-gray-100 text-gray-700 rounded-full"
                              >
                                {details.overlay(performer, `custom:${key}`, label)}
                                <Sparkles className="w-3 h-3" />
                                {val} {label}
                              </span>
                            );
                          })}
                          <span className="relative z-1 inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 bg-gray-100 text-gray-700 rounded-full">
                            {details.overlay(performer, "streak")}
                            <Flame className="w-3 h-3" />
                            {performer.streak}d{" "}
                            {lang === "ml" ? "സ്ട്രീക്ക്" : "streak"}
                          </span>
                          <span className="relative z-1 inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 bg-gray-100 text-gray-700 rounded-full">
                            {details.overlay(performer, "consistency")}
                            {performer.consistency}%{" "}
                            {lang === "ml" ? "സ്ഥിരത" : "consistency"}
                          </span>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-2xl font-black text-primary">
                          {formatScore(performer.score)}
                        </p>
                        <p className="text-[11px] font-semibold text-gray-400">
                          {lang === "ml" ? "സ്കോർ" : "SCORE"}
                        </p>
                      </div>
                    </div>
                    <div className="mt-3 w-full bg-gray-100 rounded-full h-2 overflow-hidden">
                      <div
                        className="h-2 bg-gradient-to-r from-primary to-primary/70 rounded-full transition-all duration-700"
                        style={{ width: `${performer.scorePercentage}%` }}
                      />
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}

          {/* Class-wise Ranking for Teachers & Admins */}
          {!isParent && canViewClassRankings && !loading && (
            <section className="space-y-4 pt-2">
              {classListError && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{classListError}</p>}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-1 border-b border-gray-100">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-2xl bg-primary-100 text-primary-800 flex items-center justify-center shrink-0">
                    <GraduationCap className="w-5 h-5 text-primary-700" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-gray-900 leading-snug">
                      {rankingCategory === "total"
                        ? (lang === "ml" ? "ക്ലാസ് അടിസ്ഥാനത്തിലുള്ള ആകെ മികച്ച വിദ്യാർത്ഥി റാങ്ക് ലിസ്റ്റ്" : "Class-wise Best Student Ranking (Total)")
                        : (lang === "ml" ? "ക്ലാസ് അടിസ്ഥാനത്തിലുള്ള മികച്ച ഇബാദത്ത് റാങ്ക് ലിസ്റ്റ്" : "Best Ibada Performance Ranking — Class-wise")}
                    </h2>
                    <p className="text-xs text-gray-500">
                      {rankingCategory === "total"
                        ? (lang === "ml" ? "ഹാജർ, ഹോംവർക്ക്, പരീക്ഷ, ഇബാദത്ത് എന്നിവയുടെ സമ്പൂർണ്ണ റാങ്ക് പട്ടിക" : "Showing all students ranked by Attendance, Homework, Exams & Ibadah")
                        : (lang === "ml" ? "ക്ലാസിലെ മുഴുവൻ വിദ്യാർത്ഥികളുടെയും സമ്പൂർണ്ണ റാങ്ക് പട്ടിക" : "Showing all students ranked in your class")}
                    </p>
                  </div>
                </div>

                {/* Class tabs if teacher has multiple classes */}
                {availableClasses.length > 1 && (
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full">
                    {availableClasses.map((c) => {
                      const count = (rankingCategory === "total" ? overallClassRankingsMap[c.id] : classRankingsMap[c.id])?.length;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => handleSelectClass(c.id)}
                          className={cn(
                            "px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap border shrink-0 cursor-pointer",
                            selectedClassId === c.id
                              ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                              : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50",
                          )}
                        >
                          {c.name} {count !== undefined ? `(${count})` : (c.studentCount ? `(${c.studentCount})` : "")}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {selectedClassId && classErrors[selectedClassId]?.[rankingCategory] && (
                <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  {classErrors[selectedClassId][rankingCategory]}
                </p>
              )}

              {/* Class ranking cards: Total vs Ibadah */}
              {rankingCategory === "total" ? (
                <div className="space-y-6">
                  {(selectedClassId
                    ? overallClassRankings.filter((c) => c.classId === selectedClassId)
                    : overallClassRankings
                  ).map(({ classId, className, isClassTeacher, performers }) => {
                    const q = (classSearch[classId] || "").toLowerCase().trim();
                    const filtered = performers.filter(
                      (p) => !q || p.name.toLowerCase().includes(q) || p.adno.toLowerCase().includes(q)
                    );
                    const isExpanded = showAllPerClass[classId] ?? true;
                    const displayedList = isExpanded ? filtered : filtered.slice(0, 15);
                    const classAvg = performers.length > 0
                      ? Math.round(performers.reduce((sum, p) => sum + p.totalScore, 0) / performers.length)
                      : 0;

                    return (
                      <div
                        key={classId || className}
                        className="bg-white rounded-3xl border border-gray-100 p-5 lg:p-6 shadow-xs space-y-4"
                      >
                        {/* Class Card Top Info */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-gray-100">
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="text-base font-bold text-gray-900">{className}</h3>
                              {isClassTeacher && (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                                  Class Teacher
                                </span>
                              )}
                              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
                                {performers.length} {lang === "ml" ? "വിദ്യാർത്ഥികൾ" : "Students"}
                              </span>
                            </div>
                            <p className="text-xs text-gray-400 mt-0.5">
                              Class Average: <span className="font-semibold text-gray-700">{classAvg} / 100</span> · Top:{" "}
                              <span className="font-semibold text-emerald-700">{formatScore(performers[0]?.totalScore ?? 0)} pts</span>
                            </p>
                          </div>

                          {/* Search Input within class */}
                          <div className="relative w-full sm:w-64">
                            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                            <input
                              type="text"
                              value={classSearch[classId] || ""}
                              onChange={(e) =>
                                setClassSearch((prev) => ({ ...prev, [classId]: e.target.value }))
                              }
                              placeholder={lang === "ml" ? "വിദ്യാർത്ഥിയെ തിരയുക..." : `Search in ${className}...`}
                              className="w-full pl-9 pr-3 py-1.5 text-xs bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                            />
                          </div>
                        </div>

                        {/* Students List */}
                        {classLoading ? (
                          <SkeletonList count={4} className="py-3" />
                        ) : performers.length === 0 ? (
                          <div className="text-center py-10 text-gray-400 text-xs">
                            {lang === "ml" ? "ഈ ക്ലാസിൽ വിദ്യാർത്ഥികളില്ല" : "No students found in this class."}
                          </div>
                        ) : filtered.length === 0 ? (
                          <div className="text-center py-8 text-gray-400 text-xs">
                            {lang === "ml" ? "തിരഞ്ഞെടുത്ത ഫലങ്ങളൊന്നുമില്ല" : "No students match your search."}
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {displayedList.map((performer) => (
                              <div
                                key={performer.studentId}
                                className={cn(
                                  "relative p-3.5 sm:p-4 rounded-2xl border transition-all space-y-2.5",
                                  performer.rank === 1
                                    ? "bg-amber-50/50 border-amber-200/80 shadow-xs"
                                    : performer.rank === 2
                                    ? "bg-slate-50/70 border-slate-200"
                                    : performer.rank === 3
                                    ? "bg-amber-50/30 border-amber-100"
                                    : "bg-white border-gray-100 hover:border-gray-200",
                                )}
                              >
                                {details.overlay(performer)}
                                <div className="flex items-center justify-between gap-3">
                                  <div className="flex items-center gap-3 min-w-0">
                                    <div
                                      className={cn(
                                        "w-8 h-8 rounded-xl flex items-center justify-center font-black text-xs shrink-0 border",
                                        performer.rank === 1
                                          ? "bg-amber-100 text-amber-800 border-amber-300 text-sm"
                                          : performer.rank === 2
                                          ? "bg-slate-200 text-slate-800 border-slate-300 text-sm"
                                          : performer.rank === 3
                                          ? "bg-amber-100/60 text-amber-900 border-amber-200 text-sm"
                                          : "bg-gray-50 text-gray-500 border-gray-200",
                                      )}
                                    >
                                      {performer.rank <= 3 ? medalEmoji[performer.rank - 1] : `#${performer.rank}`}
                                    </div>
                                    <div className="min-w-0">
                                      <p className="font-bold text-gray-900 text-sm truncate">{performer.name}</p>
                                      <p className="text-[11px] text-gray-400 font-mono">{performer.adno}</p>
                                    </div>
                                  </div>

                                  <div className="text-right shrink-0">
                                    <div className="flex items-baseline gap-1 justify-end">
                                      <span className="text-xl font-black text-emerald-600">{formatScore(performer.totalScore)}</span>
                                      <span className="text-xs font-semibold text-gray-400">/ 100</span>
                                    </div>
                                  </div>
                                </div>

                                {/* 4 pillars micro-badges */}
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 pt-1 text-[11px]">
                                  <div className="relative z-1 bg-emerald-50 text-emerald-800 rounded-lg px-2 py-1 flex items-center justify-between">
                                    {details.overlay(performer, "attendance")}
                                    <span className="font-semibold">Attendance</span>
                                    <span className="font-bold">{performer.attendance.score}/{performer.attendance.maxScore}</span>
                                  </div>
                                  <div className="relative z-1 bg-blue-50 text-blue-800 rounded-lg px-2 py-1 flex items-center justify-between">
                                    {details.overlay(performer, "homework")}
                                    <span className="font-semibold">Homework</span>
                                    <span className="font-bold">{performer.homework.score}/{performer.homework.maxScore}</span>
                                  </div>
                                  <div className="relative z-1 bg-purple-50 text-purple-800 rounded-lg px-2 py-1 flex items-center justify-between">
                                    {details.overlay(performer, "exam")}
                                    <span className="font-semibold">Exams</span>
                                    <span className="font-bold">{performer.exam.score}/{performer.exam.maxScore}</span>
                                  </div>
                                  <div className="relative z-1 bg-teal-50 text-teal-800 rounded-lg px-2 py-1 flex items-center justify-between">
                                    {details.overlay(performer, "ibadah")}
                                    <span className="font-semibold">Ibadah</span>
                                    <span className="font-bold">{performer.ibadah.score}/{performer.ibadah.maxScore}</span>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Expand/Collapse */}
                        {filtered.length > 15 && (
                          <div className="pt-2 text-center">
                            <button
                              type="button"
                              onClick={() =>
                                setShowAllPerClass((prev) => ({
                                  ...prev,
                                  [classId]: !isExpanded,
                                }))
                              }
                              className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-4 py-2 rounded-xl transition-colors cursor-pointer"
                            >
                              <span>
                                {isExpanded
                                  ? (lang === "ml" ? "ചുരുക്കുക (ആദ്യ 15 പേർ)" : "Show Top 15 Only")
                                  : (lang === "ml" ? `എല്ലാ ${filtered.length} പേരെയും കാണിക്കുക` : `Show All ${filtered.length} Students`)}
                              </span>
                              {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                /* Class ranking cards: Ibadah (Existing) */
                <div className="space-y-6">
                  {(selectedClassId
                    ? classRankings.filter((c) => c.classId === selectedClassId)
                    : classRankings
                  ).map(({ classId, className, isClassTeacher, performers }) => {
                    const q = (classSearch[classId] || "").toLowerCase().trim();
                    const filtered = performers.filter(
                      (p) => !q || p.name.toLowerCase().includes(q) || p.adno.toLowerCase().includes(q)
                    );
                    const isExpanded = showAllPerClass[classId] ?? true;
                    const displayedList = isExpanded ? filtered : filtered.slice(0, 15);
                    const classAvg = performers.length > 0
                      ? Math.round(performers.reduce((sum, p) => sum + p.score, 0) / performers.length)
                      : 0;

                    return (
                      <div
                        key={classId || className}
                        className="bg-white rounded-3xl border border-gray-100 p-5 lg:p-6 shadow-xs space-y-4"
                      >
                        {/* Class Card Top Info */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-gray-100">
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="text-base font-bold text-gray-900">{className}</h3>
                              {isClassTeacher && (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                                  Class Teacher
                                </span>
                              )}
                              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
                                {performers.length} {lang === "ml" ? "വിദ്യാർത്ഥികൾ" : "Students Ranked"}
                              </span>
                            </div>
                            <p className="text-xs text-gray-400 mt-0.5">
                              Class Average: <span className="font-semibold text-gray-700">{formatScore(classAvg)} pts</span> · Top:{" "}
                              <span className="font-semibold text-emerald-700">{formatScore(performers[0]?.score ?? 0)} pts</span>
                            </p>
                          </div>

                          {/* Search Input within class */}
                          <div className="relative w-full sm:w-64">
                            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                            <input
                              type="text"
                              value={classSearch[classId] || ""}
                              onChange={(e) =>
                                setClassSearch((prev) => ({ ...prev, [classId]: e.target.value }))
                              }
                              placeholder={lang === "ml" ? "വിദ്യാർത്ഥിയെ തിരയുക..." : `Search in ${className}...`}
                              className="w-full pl-9 pr-3 py-1.5 text-xs bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                            />
                          </div>
                        </div>

                        {/* Students List */}
                        {classLoading ? (
                          <SkeletonList count={4} className="py-3" />
                        ) : performers.length === 0 ? (
                          <div className="text-center py-10 text-gray-400 text-xs">
                            {lang === "ml" ? "ഈ ക്ലാസിൽ വിദ്യാർത്ഥികളില്ല" : "No students found in this class."}
                          </div>
                        ) : filtered.length === 0 ? (
                          <div className="text-center py-8 text-gray-400 text-xs">
                            {lang === "ml" ? "തിരഞ്ഞെടുത്ത ഫലങ്ങളൊന്നുമില്ല" : "No students match your search."}
                          </div>
                        ) : (
                          <div className="space-y-2.5">
                            {displayedList.map((performer) => {
                              const rank = performers.findIndex((p) => p.studentId === performer.studentId) + 1;
                              return (
                                <div
                                  key={performer.studentId}
                                  className={cn(
                                    "relative flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl border transition-all",
                                    rank === 1
                                      ? "bg-amber-50/50 border-amber-200/80 shadow-xs"
                                      : rank === 2
                                      ? "bg-slate-50/70 border-slate-200"
                                      : rank === 3
                                      ? "bg-amber-50/30 border-amber-100"
                                      : "bg-white border-gray-100 hover:border-gray-200",
                                  )}
                                >
                                  {details.overlay(performer)}
                                  <div className="flex items-center gap-3 min-w-0 flex-1">
                                    {/* Rank Badge */}
                                    <div
                                      className={cn(
                                        "w-8 h-8 rounded-xl flex items-center justify-center font-black text-xs shrink-0 border",
                                        rank === 1
                                          ? "bg-amber-100 text-amber-800 border-amber-300 text-sm"
                                          : rank === 2
                                          ? "bg-slate-200 text-slate-800 border-slate-300 text-sm"
                                          : rank === 3
                                          ? "bg-amber-100/60 text-amber-900 border-amber-200 text-sm"
                                          : "bg-gray-50 text-gray-500 border-gray-200",
                                      )}
                                    >
                                      {rank === 1 ? "🥇" : rank === 2 ? "🥈" : rank === 3 ? "🥉" : `#${rank}`}
                                    </div>

                                    {/* Student Name & Info */}
                                    <div className="min-w-0 flex-1">
                                      <div className="flex items-center gap-2 flex-wrap">
                                        <p className="font-bold text-gray-900 text-sm truncate">
                                          {performer.name}
                                        </p>
                                        <span className="text-[11px] text-gray-400 font-mono">
                                          {performer.adno}
                                        </span>
                                      </div>

                                      {/* Sub details: prayers, quran, streak */}
                                      <div className="flex flex-wrap items-center gap-2 mt-1">
                                        {performer.score > 0 ? (
                                          <>
                                            <span className="relative z-1 inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded-md">
                                              {details.overlay(performer, "prayers")}
                                              <Star className="w-2.5 h-2.5" />
                                              {performer.totalPrayers} {lang === "ml" ? "നമസ്കാരം" : "prayers"}
                                            </span>
                                            {performer.totalQuranPages > 0 && (
                                              <span className="relative z-1 inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 bg-amber-50 text-amber-700 rounded-md">
                                                {details.overlay(performer, "pages")}
                                                <BookOpen className="w-2.5 h-2.5" />
                                                {performer.totalQuranPages} {lang === "ml" ? "പേജ്" : "pages"}
                                              </span>
                                            )}
                                            {performer.streak > 0 && (
                                              <span className="relative z-1 inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 bg-orange-50 text-orange-700 rounded-md">
                                                {details.overlay(performer, "streak")}
                                                <Flame className="w-2.5 h-2.5" />
                                                {performer.streak}d streak
                                              </span>
                                            )}
                                            {performer.consistency > 0 && (
                                              <span className="relative z-1 inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 bg-blue-50 text-blue-700 rounded-md">
                                                {details.overlay(performer, "consistency")}
                                                {performer.consistency}% consistency
                                              </span>
                                            )}
                                          </>
                                        ) : (
                                          <span className="text-[10px] text-gray-400 bg-gray-100 px-2 py-0.5 rounded-md font-medium">
                                            {lang === "ml" ? "ഇബാദത്ത് രേഖപ്പെടുത്തിയിട്ടില്ല" : "No ibadah recorded yet"}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  </div>

                                  {/* Score & Percentage */}
                                  <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-gray-100">
                                    <div className="flex items-baseline gap-1">
                                      <span
                                        className={cn(
                                          "text-lg font-black",
                                          performer.score > 0 ? "text-emerald-600" : "text-gray-400",
                                        )}
                                      >
                                        {formatScore(performer.score)}
                                      </span>
                                      <span className="text-[10px] font-semibold text-gray-400 uppercase">
                                        pts
                                      </span>
                                    </div>
                                    <div className="w-24 bg-gray-100 rounded-full h-1.5 overflow-hidden mt-1 hidden sm:block">
                                      <div
                                        className="h-1.5 bg-emerald-500 rounded-full transition-all"
                                        style={{ width: `${Math.min(100, performer.scorePercentage)}%` }}
                                      />
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {/* Expand/Collapse Toggle if many students */}
                        {filtered.length > 15 && (
                          <div className="pt-2 text-center">
                            <button
                              type="button"
                              onClick={() =>
                                setShowAllPerClass((prev) => ({
                                  ...prev,
                                  [classId]: !isExpanded,
                                }))
                              }
                              className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-4 py-2 rounded-xl transition-colors cursor-pointer"
                            >
                              <span>
                                {isExpanded
                                  ? (lang === "ml" ? "ചുരുക്കുക (ആദ്യ 15 പേർ)" : "Show Top 15 Only")
                                  : (lang === "ml" ? `എല്ലാ ${filtered.length} പേരെയും കാണിക്കുക` : `Show All ${filtered.length} Students`)}
                              </span>
                              {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
