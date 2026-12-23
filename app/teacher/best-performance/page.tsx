import { AdminModuleTour } from "@/components/admin/tour/AdminModuleTour";
import { adminBestPerformanceTour } from "@/components/admin/tour/moduleTours";
import { markAdminTourStep, useAdminTourScope } from "@/lib/admin-tour-progress";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useSearchParams } from "react-router-dom";
import { Icon } from "@iconify/react";
import {
  BookOpen,
  CalendarDays,
  ChevronDown,
  Download,
  Flame,
  GraduationCap,
  Heart,
  Image,
  Loader2,
  School,
  SquareChartGantt,
  Target,
} from "lucide-react";
import { toast } from "sonner";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DrawerSelector } from "@/components/DrawerSelector";
import { useBestPerformanceDetails } from "@/components/BestPerformanceDetails";
import { BestPerformanceMetric } from "@/components/BestPerformanceMetric";
import {
  ScrollableRangeNavigator,
  commonRangePreset,
} from "@/components/ScrollableRangeNavigator";
import { StudentAvatar } from "@/components/teacher/StudentAvatar";
import type { PosterStudent } from "@/components/teacher/BestPerformancePoster";
import {
  BestPerformanceFullRankSvgPoster,
  PerformanceSvgPoster,
} from "@/components/poster/SvgPoster";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/PageHeader";
import { ResponsivePopover } from "@/components/ui/responsivePopover";
import { Skeleton } from "@/components/ui/Skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { OverallBestPerformer } from "@/lib/best-performance-api";
import { downloadBestPerformanceReport } from "@/lib/best-performance-report";
import { periodDates } from "@/lib/best-performance-period";
import { formatCompactNumber } from "@/lib/format-compact-number";
import {
  useBestPerformers,
  useClasses,
  useOverallBestStudents,
  useStudentsList,
} from "@/lib/queries";
import { cn } from "@/lib/utils";
import { useActiveClass } from "@/store/activeClass";
import { useAuthStore } from "@/store/auth";
import { useLanguageStore } from "@/store/language";

async function inlinePosterImages(svg: SVGSVGElement): Promise<void> {
  const images = Array.from(svg.querySelectorAll("image"));
  await Promise.all(
    images.map(async (image) => {
      const source =
        image.getAttribute("href") ||
        image.getAttributeNS("http://www.w3.org/1999/xlink", "href");
      if (!source || /^(data:|blob:)/i.test(source)) return;

      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 8000);
      try {
        const response = await fetch(source, {
          mode: "cors",
          signal: controller.signal,
        });
        if (!response.ok)
          throw new Error(`Poster image request failed (${response.status})`);
        const blob = await response.blob();
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () =>
            reject(reader.error ?? new Error("Poster image could not be read"));
          reader.readAsDataURL(blob);
        });
        image.setAttribute("href", dataUrl);
        image.setAttributeNS(
          "http://www.w3.org/1999/xlink",
          "xlink:href",
          dataUrl,
        );
      } catch {
        // Keep export working when optional remote student photo cannot be embedded.
        image.remove();
      } finally {
        window.clearTimeout(timeout);
      }
    }),
  );
}

function waitForPosterSvg(container: HTMLElement): Promise<SVGSVGElement> {
  const existing = container.querySelector("svg");
  if (existing) return Promise.resolve(existing);

  return new Promise((resolve, reject) => {
    const observer = new MutationObserver(() => {
      const svg = container.querySelector("svg");
      if (svg) {
        window.clearTimeout(timeout);
        observer.disconnect();
        resolve(svg);
      } else if (container.querySelector('[role="alert"]')) {
        window.clearTimeout(timeout);
        observer.disconnect();
        reject(new Error("Poster design could not load"));
      }
    });
    const timeout = window.setTimeout(() => {
      observer.disconnect();
      reject(new Error("Poster design took too long to load"));
    }, 10000);
    observer.observe(container, { childList: true, subtree: true });
  });
}

async function downloadPosterPng(
  svg: SVGSVGElement,
  filename: string,
): Promise<void> {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  await inlinePosterImages(clone);

  const box = clone.viewBox.baseVal;
  const measured = svg.getBoundingClientRect();
  const width = Math.max(
    1,
    Math.ceil(box.width || Number(svg.getAttribute("width")) || measured.width),
  );
  const height = Math.max(
    1,
    Math.ceil(
      box.height || Number(svg.getAttribute("height")) || measured.height,
    ),
  );
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("width", String(width));
  clone.setAttribute("height", String(height));

  const svgUrl = URL.createObjectURL(
    new Blob([new XMLSerializer().serializeToString(clone)], {
      type: "image/svg+xml;charset=utf-8",
    }),
  );
  try {
    const image = new window.Image();
    const loaded = new Promise<void>((resolve, reject) => {
      const timeout = window.setTimeout(
        () => reject(new Error("Poster image took too long to render")),
        10000,
      );
      image.onload = () => {
        window.clearTimeout(timeout);
        resolve();
      };
      image.onerror = () => {
        window.clearTimeout(timeout);
        reject(new Error("Poster image could not be rendered"));
      };
      image.src = svgUrl;
    });
    await loaded;

    const scale = 2;
    const canvas = document.createElement("canvas");
    canvas.width = width * scale;
    canvas.height = height * scale;
    const context = canvas.getContext("2d");
    if (!context)
      throw new Error("Poster image rendering is unavailable in this browser");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const png = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) =>
          blob
            ? resolve(blob)
            : reject(
                new Error("Poster image could not be prepared for download"),
              ),
        "image/png",
      );
    });

    const pngUrl = URL.createObjectURL(png);
    const anchor = document.createElement("a");
    anchor.href = pngUrl;
    anchor.download = filename;
    anchor.style.display = "none";
    document.body.appendChild(anchor);
    anchor.click();
    window.setTimeout(() => {
      anchor.remove();
      URL.revokeObjectURL(pngUrl);
    }, 1000);
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
}

function totalMaxScore(performer: OverallBestPerformer) {
  return (
    performer.attendance.maxScore +
      performer.homework.maxScore +
      performer.exam.maxScore +
      performer.ibadah.maxScore || 100
  );
}

function ReportCard({
  category,
  lang,
  count,
  downloading,
  onDownload,
  onPosters,
  allClasses = false,
}: {
  category: "total" | "ibadah";
  lang: string;
  count: number;
  downloading: boolean;
  onDownload: () => void;
  onPosters: () => void;
  allClasses?: boolean;
}) {
  const isMalayalam = lang === "ml";
  return (
    <section
      className="relative min-h-[100px] overflow-hidden rounded-2xl border-2 border-white bg-linear-120 from-white via-primary-50 to-white p-3 shadow-xs sm:p-4"
      aria-label={
        isMalayalam
          ? "പ്രകടന റിപ്പോർട്ടും പോസ്റ്ററുകളും"
          : "Performance report and posters"
      }
    >
      <div className="relative z-10 flex h-full min-w-0 flex-col items-start justify-center pr-24 sm:pr-36">
        <h2 className="text-sm font-bold leading-5 text-gray-950 sm:text-base">
          {isMalayalam
            ? category === "total"
              ? `${allClasses ? "മദ്രസ" : "ക്ലാസ്"} പ്രകടന റിപ്പോർട്ടും മികച്ച വിദ്യാർത്ഥികളുടെ പോസ്റ്ററുകളും`
              : "ഇബാദത്ത് പ്രകടന റിപ്പോർട്ടും മികച്ച വിദ്യാർത്ഥികളുടെ പോസ്റ്ററുകളും"
            : category === "total"
              ? `${allClasses ? "Madrasa" : "Class"} performance report and top-student posters`
              : "Ibadah performance report and top-student posters"}
        </h2>
        {/* <p className="mt-1 text-xs leading-4 text-gray-600">{isMalayalam ? "ഈ കാലയളവിലെ മുഴുവൻ റാങ്കിംഗും ആദ്യ മൂന്ന് വിദ്യാർത്ഥികളുടെ വ്യക്തിഗത പോസ്റ്ററുകളും ലഭിക്കും." : "Get the full ranking for this period or a personalized poster for each of the top three students."}</p> */}
        <div
          className="mt-4 flex gap-2"
          aria-label={isMalayalam ? "പ്രകടന ഫയലുകൾ" : "Performance files"}
        >
          <Button
            type="button"
            size="xs"
            onClick={onDownload}
            disabled={count === 0 || downloading}
            data-practice-target="ranking-report"
            aria-label={isMalayalam ? "റിപ്പോർട്ട് ഡൗൺലോഡ്" : "Download report"}
            className="gap-1.5 px-3"
          >
            {downloading ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <SquareChartGantt size={16} />
            )}
            {isMalayalam ? "റിപ്പോർട്ട്" : "Report"}
          </Button>
          <Button
            type="button"
            size="xs"
            variant="outline"
            onClick={onPosters}
            data-practice-target="ranking-poster"
            disabled={count === 0}
            aria-label={
              isMalayalam ? "പോസ്റ്റർ തിരഞ്ഞെടുക്കുക" : "Choose poster"
            }
            className="bg-white px-3"
          >
            <Image /> {isMalayalam ? "പോസ്റ്റർ" : "Poster"}
          </Button>
        </div>
      </div>
      <img
        src="/imgs/teacher/best-performance-report-art.webp"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 right-0 size-28 object-contain sm:size-32"
        loading="lazy"
      />
    </section>
  );
}

function ScoreHero({
  name,
  className,
  photoUrl,
  rank,
  score,
  percentage,
  heading,
  scoreLabel,
  scoreDetails,
  children,
}: {
  name: string;
  className?: string;
  photoUrl?: string | null;
  rank: string;
  score: number;
  percentage: number;
  heading: string;
  scoreLabel: string;
  scoreDetails: React.ReactNode;
  children: React.ReactNode;
}) {
  const progress = Number.isFinite(percentage)
    ? Math.min(100, Math.max(0, percentage))
    : 0;
  return (
    <section
      className="overflow-hidden rounded-2xl bg-white"
      aria-label={heading}
    >
      <div
        className="rounded-t-2xl bg-gradient-to-br from-white via-primary-50/30 to-white px-4 pb-7 pt-5 sm:px-6"
        style={{
          backgroundImage:
            "linear-gradient(rgb(255 255 255 / 0.78), rgb(255 255 255 / 0.78)), url('/imgs/teacher/dashboard-corner-primary.png')",
          backgroundPosition: "center, right bottom",
          backgroundSize: "cover, min(80%, 30rem) auto",
          backgroundRepeat: "no-repeat",
        }}
      >
        <div className="flex items-center gap-3">
          <StudentAvatar
            name={name}
            photoUrl={photoUrl}
            size="lg"
            className="size-11 ring-2 ring-primary-100"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-base font-bold text-gray-950">{name}</p>
            {className && (
              <p className="mt-0.5 text-xs text-gray-600">{className}</p>
            )}
          </div>
          <span className="shrink-0 rounded-full bg-white/80 px-3 py-1.5 text-xs font-medium text-primary-800">
            {rank}
          </span>
        </div>
        <div className="flex flex-col items-center pt-7">
          <div className="relative rounded-full">
            {scoreDetails}
            <div
              className="flex size-40 items-center justify-center rounded-full bg-white/70 p-2"
              role="img"
              aria-label={`${scoreLabel}: ${score}`}
            >
              <div
                className="flex size-full items-center justify-center rounded-full"
                style={{
                  background: `conic-gradient(var(--primary) ${progress}%, #e5e7eb 0)`,
                }}
              >
                <div className="flex size-30 flex-col items-center justify-center rounded-full bg-white">
                  <span className="text-3xl font-bold leading-none tabular-nums text-gray-950">
                    {formatCompactNumber(score)}
                  </span>
                  <span className="mt-1 text-xs font-medium text-gray-500">
                    {scoreLabel}
                  </span>
                </div>
              </div>
            </div>
          </div>
          <p className="mt-4 text-sm font-semibold text-gray-800">{heading}</p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-px border-t border-gray-100 bg-gray-100">
        {children}
      </div>
    </section>
  );
}

export default function TeacherBestPerformancePage({
  scope = "teacher",
}: {
  scope?: "teacher" | "admin";
}) {
  const isAdmin = scope === "admin";
  const tourScope = useAdminTourScope();
  const markTour = (step: string) => { if (isAdmin) markAdminTourStep(tourScope, "best-performance/" + step); };
  const { lang } = useLanguageStore();
  const { user, accessToken, activeClientId } = useAuthStore();
  const {
    activeClass,
    activeClassId,
    isLoading: classLoading,
    error: classError,
  } = useActiveClass();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedClassParam = searchParams.get("classId");
  const rankingCategory =
    searchParams.get("category") === "ibadah" ? "ibadah" : "total";
  const genderParam = searchParams.get("gender");
  const gender = genderParam === "MALE" || genderParam === "FEMALE"
    ? genderParam
    : isAdmin ? undefined : "MALE";
  const [dates, setDates] = useState(() =>
    periodDates(searchParams.get("period") === "week" ? "week" : "month"),
  );
  const [downloading, setDownloading] = useState(false);
  const [posterOpen, setPosterOpen] = useState(false);
  const [downloadingPoster, setDownloadingPoster] = useState<string | null>(
    null,
  );
  const [selectedPoster, setSelectedPoster] = useState<
    { type: "single"; student: PosterStudent } | { type: "full" } | null
  >(null);
  const posterRef = useRef<HTMLDivElement>(null);
  const cid = activeClientId || user?.clientId || "";
  const token = accessToken ?? "";
  const {
    data: classes = [],
    isLoading: adminClassesLoading,
    error: adminClassesError,
  } = useClasses({ clientId: cid, token }, undefined, {
    enabled: isAdmin && !!cid && !!token,
  });
  const selectedClass = isAdmin
    ? classes.find((item) => item.id === selectedClassParam)
    : activeClass;
  const classId = isAdmin ? selectedClass?.id : activeClassId;
  const className = selectedClass?.name || (isAdmin ? "All classes" : "Class");
  const query = { ...dates, ...(classId ? { classId } : {}), gender, limit: 100 };
  const enabled = !!cid && !!token && (isAdmin || !!activeClassId);
  const {
    data: ibadahResponse,
    isLoading: loadingIbadah,
    error: errorIbadah,
  } = useBestPerformers({ clientId: cid, token }, query, { enabled });
  const {
    data: overallResponse,
    isLoading: loadingOverall,
    error: errorOverall,
  } = useOverallBestStudents({ clientId: cid, token }, query, { enabled });
  // The best-performance endpoints omit student photos, so pull them from the
  // students list and index by id.
  const { data: studentList } = useStudentsList(
    { clientId: cid, token },
    { page: 1, limit: 500, status: "ACTIVE", ...(classId ? { classId } : {}) },
    { enabled },
  );
  const photoById = new Map(
    (studentList?.data ?? []).map((student) => {
      const raw = student.photoUrl || student.photo;
      const photo =
        raw && !/^(data:|blob:|https?:|\/)/.test(raw)
          ? `data:image/jpeg;base64,${raw}`
          : raw;
      return [student.id, photo ?? null] as const;
    }),
  );
  const genderById = new Map(
    (studentList?.data ?? []).map(
      (student) => [student.id, student.gender ?? null] as const,
    ),
  );
  const isOverall = rankingCategory === "total";
  const isLoading =
    (isAdmin ? adminClassesLoading : classLoading) ||
    (enabled && (isOverall ? loadingOverall : loadingIbadah));
  const error =
    (isAdmin ? adminClassesError : classError) ??
    (isOverall ? errorOverall : errorIbadah);
  const overallData = overallResponse?.performers ?? [];
  const details = useBestPerformanceDetails(lang, ibadahResponse?.customItems, () => markTour("student-details"));
  const ibadahData = ibadahResponse?.performers ?? [];
  const topOverall = overallData[0];
  const topIbadah = ibadahData[0];
  const performerCount = isOverall ? overallData.length : ibadahData.length;
  const presets = commonRangePreset().map((preset, index) => ({
    ...preset,
    label:
      lang === "ml"
        ? ["കഴിഞ്ഞ 7 ദിവസം", "ഈ മാസം", "കഴിഞ്ഞ മാസം", "കഴിഞ്ഞ 90 ദിവസം"][index]
        : preset.label,
  }));
  const dateRange = `${new Date(`${dates.from}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })} – ${new Date(`${dates.to}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}`;
  const rangeDays = Math.max(
    1,
    Math.round(
      (new Date(`${dates.to}T00:00:00`).getTime() -
        new Date(`${dates.from}T00:00:00`).getTime()) /
        86400000,
    ) + 1,
  );
  const durationLabel =
    rangeDays <= 8 ? "WEEKLY" : rangeDays <= 32 ? "MONTHLY" : "PERIOD";
  const listTitle = lang === "ml" ? "മികച്ച വിദ്യാർത്ഥികൾ" : "Best Students";
  const rawPosterStudents = isOverall
    ? overallData
        .slice(0, 3)
        .map((student) => ({
          studentId: student.studentId,
          name: student.name,
          photoUrl:
            photoById.get(student.studentId) ??
            ibadahData.find((entry) => entry.studentId === student.studentId)
              ?.photoUrl,
          scorePercentage: student.totalPercentage,
        }))
    : ibadahData
        .slice(0, 3)
        .map((student) => ({
          studentId: student.studentId,
          name: student.name,
          photoUrl: photoById.get(student.studentId) ?? student.photoUrl,
          scorePercentage: student.scorePercentage,
        }));
  const posterStudents: PosterStudent[] = rawPosterStudents.reduce<
    PosterStudent[]
  >((acc, student, index) => {
    const prev = acc[index - 1];
    const rank =
      prev && prev.scorePercentage === student.scorePercentage
        ? prev.rank
        : index + 1;
    acc.push({ ...student, rank });
    return acc;
  }, []);

  const selectCategory = (category: string) => {
    markTour("filters");
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        next.set("category", category);
        return next;
      },
      { replace: true },
    );
  };

  const selectGender = (value: string) => {
    markTour("filters");
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        if (value === "MALE" || value === "FEMALE") next.set("gender", value);
        else next.delete("gender");
        return next;
      },
      { replace: true },
    );
  };

  const selectClass = (value: string) => {
    markTour("filters");
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        if (value && value !== "all") next.set("classId", value);
        else next.delete("classId");
        return next;
      },
      { replace: true },
    );
  };

  const handleDownload = async () => {
    if (!performerCount || downloading) return;
    setDownloading(true);
    try {
      await downloadBestPerformanceReport({
        category: rankingCategory,
        className,
        gender,
        from: dates.from,
        to: dates.to,
        overall: overallData,
        ibadah: ibadahData,
        customItems: ibadahResponse?.customItems,
      });
      markTour("downloads");
    } catch (reportError) {
      console.error("Failed to create best performance report", reportError);
      toast.error(
        lang === "ml"
          ? "റിപ്പോർട്ട് ഡൗൺലോഡ് ചെയ്യാനായില്ല"
          : "Could not download the report",
      );
    } finally {
      setDownloading(false);
    }
  };

  const downloadRenderedPoster = async (
    key: string,
    poster: { type: "single"; student: PosterStudent } | { type: "full" },
    filename: string,
  ) => {
    if (downloadingPoster !== null) return;
    setDownloadingPoster(key);
    try {
      flushSync(() => setSelectedPoster(poster));
      const element = posterRef.current;
      if (!element) throw new Error("Poster is unavailable");
      const svg = await waitForPosterSvg(element);
      await downloadPosterPng(svg, filename);
      markTour("downloads");
    } catch (posterError) {
      console.error("Failed to create best performance poster", posterError);
      toast.error(
        lang === "ml"
          ? "പോസ്റ്റർ ഡൗൺലോഡ് ചെയ്യാനായില്ല"
          : "Could not download the poster",
      );
    } finally {
      setDownloadingPoster(null);
    }
  };

  const handlePosterDownload = async (student: PosterStudent, key: string) => {
    const safeName =
      student.name
        .normalize("NFKD")
        .replace(/[^a-z0-9]+/gi, "-")
        .replace(/^-|-$/g, "")
        .toLowerCase() || `student-${student.rank}`;
    await downloadRenderedPoster(
      key,
      { type: "single", student },
      `best-performance-${rankingCategory}-${student.rank}-${safeName}.png`,
    );
  };

  const handleFullPosterDownload = async () => {
    await downloadRenderedPoster(
      "full",
      { type: "full" },
      `best-performance-${rankingCategory}-top-3.png`,
    );
  };

  return (
    <DashboardLayout>
      {details.popover}
      <PageHeader
        title={
          isOverall
            ? lang === "ml"
              ? "ആകെ മികച്ച വിദ്യാർത്ഥി റാങ്കിംഗ്"
              : "Overall Best Student Ranking"
            : lang === "ml"
              ? "മികച്ച ഇബാദത്ത്"
              : "Best Ibadah Performance"
        }
        showActionOnMobile
        action={
          <div className="flex items-center gap-3">
            {isAdmin && <AdminModuleTour tour={adminBestPerformanceTour} onGoToStep={() => selectCategory("total")} />}
            <Tabs
              className="hidden lg:block"
              value={rankingCategory}
              onValueChange={selectCategory}
            >
              <TabsList
                aria-label={
                  lang === "ml" ? "റാങ്കിംഗ് വിഭാഗം" : "Ranking category"
                }
                className="h-auto bg-primary-50 p-1 text-primary-300 shadow-lg border-[0.5px] border-white"
              >
                <TabsTrigger
                  data-practice-target="ranking-overall" value="total"
                  className="px-5 py-2 text-sm data-[state=active]:bg-white data-[state=active]:text-gray-950 data-[state=active]:shadow-none"
                >
                  {lang === "ml" ? "ആകെ സ്കോർ" : "Overall"}
                </TabsTrigger>
                <TabsTrigger
                  data-practice-target="ranking-ibadah" value="ibadah"
                  className="px-5 py-2 text-sm data-[state=active]:bg-white data-[state=active]:text-gray-950 data-[state=active]:shadow-none"
                >
                  {lang === "ml" ? "ഇബാദത്ത്" : "Ibadah"}
                </TabsTrigger>
              </TabsList>
            </Tabs>
            {isAdmin && (
              <DrawerSelector
                title={lang === "ml" ? "ക്ലാസ് തിരഞ്ഞെടുക്കുക" : "Choose class"}
                options={[
                  {
                    value: "all",
                    label: lang === "ml" ? "എല്ലാ ക്ലാസുകളും" : "All classes",
                  },
                  ...[...classes]
                    .sort((a, b) =>
                      a.name.localeCompare(b.name, undefined, {
                        numeric: true,
                        sensitivity: "base",
                      }),
                    )
                    .map((item) => ({ value: item.id, label: item.name })),
                ]}
                renderOption={(option) => <span data-practice-target={option.value !== "all" ? "ranking-class-option" : undefined}>{option.label}</span>}
                value={classId || "all"}
                onChange={selectClass}
                disabled={adminClassesLoading}
                placeholder={
                  adminClassesLoading
                    ? lang === "ml"
                      ? "ക്ലാസുകൾ ലോഡ് ചെയ്യുന്നു…"
                      : "Loading classes…"
                    : "Class"
                }
                triggerItem={
                  <button
                    type="button"
                    className="inline-flex max-w-40 shrink-0 items-center gap-2 rounded-full border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                  >
                    <School className="size-4 shrink-0 text-primary-600" />
                    <span className="truncate">
                      {classId
                        ? className
                        : lang === "ml"
                          ? "എല്ലാ ക്ലാസുകളും"
                          : "All classes"}
                    </span>
                    <ChevronDown className="size-4 shrink-0" />
                  </button>
                }
              />
            )}
          </div>
        }
      />
      <div className="mx-auto w-full max-w-4xl space-y-8 px-4 pb-28 pt-6 sm:px-6 sm:pt-8">
        <div className="space-y-5">
          <Tabs
            className="fixed bottom-16 left-1/2 z-30 -translate-x-1/2 lg:hidden"
            value={rankingCategory}
            onValueChange={selectCategory}
          >
            <TabsList
              aria-label={
                lang === "ml" ? "റാങ്കിംഗ് വിഭാഗം" : "Ranking category"
              }
              className="h-auto bg-primary-50 p-1 text-primary-300 shadow-lg border-[0.5px] border-white"
            >
              <TabsTrigger
                data-practice-target="ranking-overall" value="total"
                className="px-5 py-2 text-sm data-[state=active]:bg-white data-[state=active]:text-gray-950 data-[state=active]:shadow-none"
              >
                {lang === "ml" ? "ആകെ സ്കോർ" : "Overall"}
              </TabsTrigger>
              <TabsTrigger
                data-practice-target="ranking-ibadah" value="ibadah"
                className="px-5 py-2 text-sm data-[state=active]:bg-white data-[state=active]:text-gray-950 data-[state=active]:shadow-none"
              >
                {lang === "ml" ? "ഇബാദത്ത്" : "Ibadah"}
              </TabsTrigger>
            </TabsList>
          </Tabs>
          <Tabs value={gender ?? "all"} onValueChange={selectGender}>
            <TabsList
              aria-label={lang === "ml" ? "ലിംഗഭേദം" : "Gender"}
              className="h-auto border-[0.5px] border-white bg-primary-50 p-1 text-primary-300"
            >
              {isAdmin && (
                <TabsTrigger
                  data-practice-target="ranking-all" value="all"
                  className="px-5 py-1.5 text-sm data-[state=active]:bg-white data-[state=active]:text-gray-950 data-[state=active]:shadow-none"
                >
                  {lang === "ml" ? "എല്ലാവരും" : "All"}
                </TabsTrigger>
              )}
              <TabsTrigger
                data-practice-target="ranking-boys" value="MALE"
                className="px-5 py-1.5 text-sm data-[state=active]:bg-white data-[state=active]:text-gray-950 data-[state=active]:shadow-none"
              >
                {lang === "ml" ? "ആൺകുട്ടികൾ" : "Boys"}
              </TabsTrigger>
              <TabsTrigger
                data-practice-target="ranking-girls" value="FEMALE"
                className="px-5 py-1.5 text-sm data-[state=active]:bg-white data-[state=active]:text-gray-950 data-[state=active]:shadow-none"
              >
                {lang === "ml" ? "പെൺകുട്ടികൾ" : "Girls"}
              </TabsTrigger>
            </TabsList>
          </Tabs>
          <div className="space-y-3">
            <ScrollableRangeNavigator
              from={dates.from}
              to={dates.to}
              onChange={(range) => {
                setDates(range);
                markTour("dates");
              }}
              presets={presets}
              title={lang === "ml" ? "കാലയളവ് തിരഞ്ഞെടുക്കുക" : "Choose period"}
            />
            <p className="text-xs text-gray-500">{dateRange}</p>
          </div>
        </div>

        {isLoading && (
          <div className="space-y-5">
            <Skeleton className="h-64 rounded-3xl" />
            <Skeleton className="h-48 rounded-3xl" />
          </div>
        )}
        {error && (
          <p
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            {error.message}
          </p>
        )}
        {!isLoading && !error && !isAdmin && !activeClassId && (
          <p className="rounded-2xl border border-gray-100 bg-white px-4 py-8 text-center text-sm text-gray-500">
            {lang === "ml" ? "ക്ലാസ് ലഭ്യമല്ല" : "No class available"}
          </p>
        )}

        {!isLoading && !error && (isAdmin || activeClassId) && (
          <>
            {isOverall
              ? topOverall && (
                  <ScoreHero
                    name={topOverall.name}
                    className={topOverall.className || className}
                    photoUrl={
                      photoById.get(topOverall.studentId) ??
                      ibadahData.find(
                        (student) => student.studentId === topOverall.studentId,
                      )?.photoUrl
                    }
                    rank={`${lang === "ml" ? "റാങ്ക്" : "Rank"} ${topOverall.rank}/${overallData.length}`}
                    score={topOverall.totalScore}
                    scoreDetails={details.overlay(topOverall)}
                    percentage={topOverall.totalPercentage}
                    scoreLabel={lang === "ml" ? "സ്കോർ" : "Score"}
                    heading={
                      lang === "ml"
                        ? isAdmin && !classId
                          ? "മദ്രസയിലെ മികച്ച വിദ്യാർത്ഥി"
                          : "ക്ലാസിലെ മികച്ച വിദ്യാർത്ഥി"
                        : isAdmin && !classId
                          ? "Top student in the madrasa"
                          : "Top student in your class"
                    }
                  >
                    {[
                      {
                        key: "attendance" as const,
                        label: lang === "ml" ? "ഹാജർ" : "Attendance",
                        score: topOverall.attendance.score,
                        maxScore: topOverall.attendance.maxScore,
                        detail: `${topOverall.attendance.rate}% · ${topOverall.attendance.presentDays}/${topOverall.attendance.totalWorkingDaytillToday ?? topOverall.attendance.totalDays}`,
                        icon: CalendarDays,
                        tone: "bg-linear-120 from-white via-white  to-primary-50 text-primary-700",
                      },
                      {
                        key: "homework" as const,
                        label: lang === "ml" ? "ഹോംവർക്ക്" : "Homework",
                        score: topOverall.homework.score,
                        maxScore: topOverall.homework.maxScore,
                        detail: `${topOverall.homework.rate}% · ${topOverall.homework.completed}/${topOverall.homework.assigned}`,
                        icon: BookOpen,
                        tone: "bg-linear-120 from-white via-white to-sky-50/40 text-sky-700",
                      },
                      {
                        key: "exam" as const,
                        label: lang === "ml" ? "പരീക്ഷ" : "Exams",
                        score: topOverall.exam.score,
                        maxScore: topOverall.exam.maxScore,
                        detail: `${topOverall.exam.averagePercentage}% · ${topOverall.exam.examsCount}`,
                        icon: GraduationCap,
                        tone: "bg-linear-120 from-white via-white to-amber-50 text-amber-700",
                      },
                      {
                        key: "ibadah" as const,
                        label: lang === "ml" ? "ഇബാദത്ത്" : "Ibadah",
                        score: topOverall.ibadah.score,
                        maxScore: topOverall.ibadah.maxScore,
                        detail: `${topOverall.ibadah.percentage}% · ${topOverall.ibadah.totalPrayers} ${lang === "ml" ? "നമസ്കാരങ്ങൾ" : "prayers"}`,
                        icon: Heart,
                        tone: "bg-linear-120 from-white via-white to-violet-50/40 text-violet-700",
                      },
                    ]
                      .filter((pillar) => pillar.maxScore > 0)
                      .map((pillar) => (
                        <div
                          key={pillar.label}
                          className={cn("relative min-w-0 p-4 sm:p-5", pillar.tone)}
                        >
                          {details.overlay(topOverall, pillar.key, pillar.label)}
                          <div className="flex items-center gap-1.5 text-xs font-medium">
                            <pillar.icon
                              className="size-4 shrink-0"
                              aria-hidden="true"
                            />
                            {pillar.label}
                          </div>
                          <p className="mt-3 text-2xl font-bold leading-none tabular-nums text-gray-950 sm:text-3xl">
                            {pillar.score}
                            <span className="ml-0.5 text-xs font-normal text-gray-500">
                              /{pillar.maxScore}
                            </span>
                          </p>
                          <p className="mt-2 break-words text-xs leading-relaxed text-gray-600">
                            {pillar.detail}
                          </p>
                        </div>
                      ))}
                  </ScoreHero>
                )
              : topIbadah && (
                  <div className="space-y-4">
                    <ScoreHero
                      name={topIbadah.name}
                      className={className}
                      photoUrl={
                        photoById.get(topIbadah.studentId) ?? topIbadah.photoUrl
                      }
                      rank={`${lang === "ml" ? "റാങ്ക്" : "Rank"} 1/${ibadahData.length}`}
                      score={topIbadah.score}
                      scoreDetails={details.overlay(topIbadah, "score")}
                      percentage={topIbadah.scorePercentage}
                      scoreLabel={lang === "ml" ? "സ്കോർ" : "Score"}
                      heading={
                        lang === "ml"
                          ? isAdmin && !classId
                            ? "മദ്രസയിലെ മികച്ച ഇബാദത്ത് പ്രകടനം"
                            : "ക്ലാസിലെ മികച്ച ഇബാദത്ത് പ്രകടനം"
                          : isAdmin && !classId
                            ? "Top Ibadah performance in the madrasa"
                            : "Top Ibadah performance in your class"
                      }
                    >
                      {[
                        {
                          key: "prayers" as const,
                          label: lang === "ml" ? "നമസ്കാരങ്ങൾ" : "Prayers",
                          value: topIbadah.totalPrayers,
                          icon: Heart,
                          tone: "bg-linear-120 from-white via-white to-primary-50/40 text-primary-700",
                        },
                        {
                          key: "pages" as const,
                          label: lang === "ml" ? "പേജുകൾ" : "Pages",
                          value: topIbadah.totalQuranPages,
                          icon: BookOpen,
                          tone: "bg-linear-120 from-white via-white to-sky-50/40 text-sky-700",
                        },
                        {
                          key: "streak" as const,
                          label: lang === "ml" ? "സ്ട്രീക്ക്" : "Streak",
                          value: `${topIbadah.streak}d`,
                          icon: Flame,
                          tone: "bg-linear-120 from-white via-white to-amber-50/40 text-amber-700",
                        },
                        {
                          key: "consistency" as const,
                          label: lang === "ml" ? "സ്ഥിരത" : "Consistency",
                          value: `${topIbadah.consistency}%`,
                          icon: Target,
                          tone: "bg-linear-120 from-white via-white to-violet-50/40 text-violet-700",
                        },
                      ].map((stat) => (
                        <div
                          key={stat.label}
                          className={cn("relative min-w-0 p-4 sm:p-5", stat.tone)}
                        >
                          {details.overlay(topIbadah, stat.key, stat.label)}
                          <div className="flex items-center gap-1.5 text-xs font-medium">
                            <stat.icon
                              className="size-4 shrink-0"
                              aria-hidden="true"
                            />
                            {stat.label}
                          </div>
                          <p className="mt-3 text-2xl font-bold leading-none tabular-nums text-gray-950 sm:text-3xl">
                            {stat.value}
                          </p>
                        </div>
                      ))}
                      {Object.entries(topIbadah.customCounts ?? {}).map(
                        ([key, value]) => {
                          const item = ibadahResponse?.customItems?.find(
                            (customItem) => customItem.key === key,
                          );
                          return (
                            <div
                              key={key}
                              className="relative min-w-0 bg-linear-120 from-white via-white to-fuchsia-50/40 p-4 text-fuchsia-700 sm:p-5"
                            >
                              {details.overlay(topIbadah, `custom:${key}`, item?.label ?? key)}
                              <div className="flex items-center gap-1.5 text-xs font-medium">
                                <Icon
                                  icon={item?.icon || "lucide:hash"}
                                  className="size-4 shrink-0"
                                  aria-hidden="true"
                                />
                                {item?.label ?? key}
                              </div>
                              <p className="mt-3 text-2xl font-bold leading-none tabular-nums text-gray-950 sm:text-3xl">
                                {value}
                              </p>
                            </div>
                          );
                        },
                      )}
                    </ScoreHero>
                  </div>
                )}

            <ReportCard
              category={rankingCategory}
              lang={lang}
              count={performerCount}
              downloading={downloading}
              onDownload={handleDownload}
              onPosters={() => setPosterOpen(true)}
              allClasses={isAdmin && !classId}
            />

            <ResponsivePopover
              open={posterOpen}
              onOpenChange={setPosterOpen}
              compact
              title={
                lang === "ml"
                  ? "വിദ്യാർത്ഥിയുടെ പോസ്റ്റർ തിരഞ്ഞെടുക്കുക"
                  : "Choose a student poster"
              }
            >
              <div className="divide-y  divide-gray-100 mb-6 border border-gray-100 mx-2 rounded-2xl bg-white ">
                {posterStudents.length > 0 && (
                  <div className="flex items-center gap-3 p-3 bg-pink-50/40">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-pink-100 text-xs font-bold text-pink-700">
                      1–3
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-gray-950">
                        {lang === "ml"
                          ? "മികച്ച 3 പേരുടെ പോസ്റ്റർ"
                          : "Top 3 Rankers Poster"}
                      </p>
                      <p className="text-xs text-gray-500">
                        {lang === "ml"
                          ? "ഒറ്റ പോസ്റ്ററിൽ മികച്ച 3 വിദ്യാർത്ഥികൾ"
                          : "All top 3 ranks in one poster"}
                      </p>
                    </div>
                    <Button
                      type="button"
                      size="xs"
                      data-practice-target="ranking-poster-download"
                      onClick={() => void handleFullPosterDownload()}
                      disabled={downloadingPoster !== null}
                      className="gap-1.5"
                    >
                      {downloadingPoster === "full" ? (
                        <Loader2
                          className="size-4 animate-spin"
                          aria-hidden="true"
                        />
                      ) : (
                        <Download className="size-4" aria-hidden="true" />
                      )}
                      {lang === "ml" ? "ഡൗൺലോഡ്" : "Download"}
                    </Button>
                  </div>
                )}
                {posterStudents.map((student, index) => {
                  const posterKey = `${rankingCategory}-${student.studentId ?? student.name}-${index}`;
                  return (
                    <div
                      key={posterKey}
                      className="flex items-center gap-3     p-3"
                    >
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-amber-100 text-sm font-bold text-amber-800">
                        {student.rank}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-gray-950">
                          {student.name}
                        </p>
                        <p className="text-xs text-gray-500">
                          {
                            (lang === "ml"
                              ? [
                                  "ഒന്നാം സ്ഥാനം",
                                  "രണ്ടാം സ്ഥാനം",
                                  "മൂന്നാം സ്ഥാനം",
                                ]
                              : ["First", "Second", "Third"])[student.rank - 1]
                          }{" "}
                          ·{" "}
                          {Number.isFinite(student.scorePercentage)
                            ? Math.round(student.scorePercentage)
                            : 0}
                          %
                        </p>
                      </div>
                      <Button
                        type="button"
                        size="xs"
                        onClick={() =>
                          void handlePosterDownload(student, posterKey)
                        }
                        disabled={downloadingPoster !== null}
                        className="gap-1.5"
                      >
                        {downloadingPoster === posterKey ? (
                          <Loader2
                            className="size-4 animate-spin"
                            aria-hidden="true"
                          />
                        ) : (
                          <Download className="size-4" aria-hidden="true" />
                        )}
                        {lang === "ml" ? "ഡൗൺലോഡ്" : "Download"}
                      </Button>
                    </div>
                  );
                })}
              </div>
            </ResponsivePopover>

            {selectedPoster && (
              <div
                className="pointer-events-none fixed left-[-10000px] top-0"
                aria-hidden="true"
                ref={posterRef}
              >
                {selectedPoster.type === "full" ? (
                  <BestPerformanceFullRankSvgPoster
                    key={`${rankingCategory}-full`}
                    madrasaName={user?.madrasaName || "Smart Madrasa"}
                    classNameLabel={
                      className ||
                      (lang === "ml" ? "എല്ലാ ക്ലാസുകളും" : "All Classes")
                    }
                    durationLabel={durationLabel}
                    durationSubLabel={dateRange}
                    toppers={posterStudents}
                  />
                ) : (
                  <PerformanceSvgPoster
                    key={`${rankingCategory}-${selectedPoster.student.rank}-${selectedPoster.student.name}`}
                    studentName={selectedPoster.student.name}
                    rank={selectedPoster.student.rank}
                    category={rankingCategory}
                    madrasaName={user?.madrasaName || "Smart Madrasa"}
                    durationLabel={durationLabel}
                    durationSubLabel={dateRange}
                    photoUrl={
                      selectedPoster.student.photoUrl ??
                      (selectedPoster.student.studentId
                        ? photoById.get(selectedPoster.student.studentId)
                        : null)
                    }
                    gender={
                      selectedPoster.student.studentId
                        ? genderById.get(selectedPoster.student.studentId)
                        : null
                    }
                  />
                )}
              </div>
            )}

            <section data-practice-target="ranking-students" aria-label={listTitle} className="mb-10">
              <div className="mb-3 flex items-center gap-3">
                <h2 className="min-w-0 flex-1 text-base font-semibold text-gray-950">
                  {listTitle}
                </h2>
                <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs text-gray-600">
                  {performerCount}
                </span>
              </div>
              <div className="divide-y divide-gray-100 overflow-hidden rounded-2xl border border-gray-100 bg-white">
                {performerCount === 0 ? (
                  <p className="p-6 text-center text-sm text-gray-500">
                    {lang === "ml"
                      ? "ഈ കാലയളവിലെ വിവരങ്ങൾ ലഭ്യമല്ല"
                      : "No performance records found for this period"}
                  </p>
                ) : isOverall ? (
                  overallData.map((performer) => (
                    <div
                      key={performer.studentId}
                      className="relative flex items-center gap-4 bg-white px-4 py-3 sm:px-6"
                    >
                      {details.overlay(performer)}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-gray-950">
                          {performer.name}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                          {performer.className} · {performer.adno}
                        </p>
                        <p className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[11px] leading-relaxed text-gray-500 sm:text-xs">
                          {performer.attendance.maxScore > 0 && (
                            <BestPerformanceMetric
                              trigger={details.trigger(performer, "attendance")}
                              icon={CalendarDays}
                              iconClassName="text-primary-700"
                              label={lang === "ml" ? "ഹാജർ" : "Attendance"}
                              value={`${performer.attendance.score}/${performer.attendance.maxScore}`}
                            />
                          )}
                          {performer.homework.maxScore > 0 && (
                            <BestPerformanceMetric
                              trigger={details.trigger(performer, "homework")}
                              icon={BookOpen}
                              iconClassName="text-sky-700"
                              label={lang === "ml" ? "ഹോംവർക്ക്" : "Homework"}
                              value={`${performer.homework.score}/${performer.homework.maxScore}`}
                            />
                          )}
                          {performer.exam.maxScore > 0 && (
                            <BestPerformanceMetric
                              trigger={details.trigger(performer, "exam")}
                              icon={GraduationCap}
                              iconClassName="text-amber-700"
                              label={lang === "ml" ? "പരീക്ഷ" : "Exams"}
                              value={`${performer.exam.score}/${performer.exam.maxScore}`}
                            />
                          )}
                          {performer.ibadah.maxScore > 0 && (
                            <BestPerformanceMetric
                              trigger={details.trigger(performer, "ibadah")}
                              icon={Heart}
                              iconClassName="text-violet-700"
                              label={lang === "ml" ? "ഇബാദത്ത്" : "Ibadah"}
                              value={`${performer.ibadah.score}/${performer.ibadah.maxScore}`}
                            />
                          )}
                        </p>
                      </div>
                      <div className="shrink-0 text-lg font-semibold tabular-nums text-gray-950">
                        {performer.totalScore}/{" "}
                        <div className="text-xs font-normal text-gray-400">
                          {totalMaxScore(performer)}
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  ibadahData.map((performer) => (
                    <div
                      key={performer.studentId}
                      className="relative flex items-center gap-4 bg-white px-4 py-3 sm:px-6"
                    >
                      {details.overlay(performer)}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-gray-950">
                          {performer.name}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                          {performer.adno}
                        </p>
                        <p className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[11px] leading-relaxed text-gray-500 sm:text-xs">
                          <BestPerformanceMetric
                            trigger={details.trigger(performer, "prayers")}
                            icon={Heart}
                            iconClassName="text-primary-700"
                            label={lang === "ml" ? "നമസ്കാരങ്ങൾ" : "Prayers"}
                            value={performer.totalPrayers}
                          />
                          <BestPerformanceMetric
                            trigger={details.trigger(performer, "pages")}
                            icon={BookOpen}
                            iconClassName="text-sky-700"
                            label={lang === "ml" ? "പേജുകൾ" : "Pages"}
                            value={performer.totalQuranPages}
                          />
                          <BestPerformanceMetric
                            trigger={details.trigger(performer, "streak")}
                            icon={Flame}
                            iconClassName="text-amber-700"
                            label={lang === "ml" ? "സ്ട്രീക്ക്" : "Streak"}
                            value={`${performer.streak}d`}
                          />
                          <BestPerformanceMetric
                            trigger={details.trigger(performer, "consistency")}
                            icon={Target}
                            iconClassName="text-violet-700"
                            label={lang === "ml" ? "സ്ഥിരത" : "Consistency"}
                            value={`${performer.consistency}%`}
                          />
                        </p>
                      </div>
                      <strong className="shrink-0 text-lg font-semibold tabular-nums text-gray-950">
                        {performer.score}
                      </strong>
                    </div>
                  ))
                )}
              </div>
            </section>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
