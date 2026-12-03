import { type ReactNode, useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, X } from "lucide-react";
import {
  type AttendanceRecord,
  type HomeworkItem,
  type IbadahLog,
  RealisticMovingClouds,
  SaturdayWeeklyComparisonModal,
} from "@/components/parent/SaturdayWeeklyComparisonModal";

export type DayOfWeek =
  | "sunday"
  | "monday"
  | "tuesday"
  | "wednesday"
  | "thursday"
  | "friday"
  | "saturday";

const DAYS_OF_WEEK: readonly DayOfWeek[] = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
];

export interface DailyStartupScreensProps {
  studentId: string;
  studentName?: string;
  studentClass?: string | null;
  studentAvatar?: string | null;
  attendanceRecords?: AttendanceRecord[];
  ibadahLogs?: IbadahLog[];
  homeworkItems?: HomeworkItem[];
  isLoading?: boolean;
  screens?: Partial<Record<DayOfWeek, DailyScreenEntry>>;
}

export type DailyScreenEntry =
  | ReactNode
  | ((props: DailyStartupScreensProps, onClose: () => void) => ReactNode)
  | null
  | undefined;

const renderWeeklyComparisonPoster = (
  props: DailyStartupScreensProps,
  onClose: () => void,
) => (
  <SaturdayWeeklyComparisonModal
    studentId={props.studentId}
    studentName={props.studentName}
    studentClass={props.studentClass}
    studentAvatar={props.studentAvatar}
    attendanceRecords={props.attendanceRecords}
    ibadahLogs={props.ibadahLogs}
    homeworkItems={props.homeworkItems}
    showCloudsBackdrop={false}
    className="bg-transparent border-0 shadow-none"
    footerAction={
      <button
        type="button"
        onClick={onClose}
        className="inline-flex items-center gap-1.5 rounded-full bg-emerald-800 px-5 py-2.5 text-[11px] font-bold tracking-wider text-white uppercase shadow-[0_10px_22px_-6px_rgba(15,64,34,0.45)] transition hover:bg-emerald-900 active:scale-95"
      >
        <span>Continue</span>
        <ArrowRight className="size-3.5" />
      </button>
    }
  />
);

const DEFAULT_DAILY_STARTUP_SCREENS: Record<DayOfWeek, DailyScreenEntry> = {
  sunday: null,
  monday: null,
  tuesday: null,
  wednesday: null,
  thursday: renderWeeklyComparisonPoster,
  friday: null,
  saturday: renderWeeklyComparisonPoster,
};

function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function isDayOfWeek(value: string | null | undefined): value is DayOfWeek {
  return !!value && (DAYS_OF_WEEK as readonly string[]).includes(value);
}

function resolvePreviewDay(): DayOfWeek | null {
  if (typeof window === "undefined") return null;
  const params = new URLSearchParams(window.location.search);
  const queryDay = params.get("previewStartupDay")?.toLowerCase();
  if (isDayOfWeek(queryDay)) return queryDay;

  const storedDay = window.localStorage.getItem("previewStartupDay")?.toLowerCase();
  if (isDayOfWeek(storedDay)) return storedDay;

  if (
    params.get("previewSaturdayReport") === "1" ||
    window.localStorage.getItem("previewSaturdayReport") === "1"
  ) {
    return "saturday";
  }

  return null;
}

export function DailyStartupScreens(props: DailyStartupScreensProps) {
  const { studentId, isLoading = false, screens } = props;
  const [open, setOpen] = useState(false);

  const now = useMemo(() => new Date(), []);
  const todayDateKey = useMemo(() => toDateKey(now), [now]);
  const todayDayKey = DAYS_OF_WEEK[now.getDay()];

  const previewDay = useMemo(() => resolvePreviewDay(), []);
  const activeDay = previewDay ?? todayDayKey;
  const isPreview = previewDay !== null;

  const dailyScreens: Record<DayOfWeek, DailyScreenEntry> = useMemo(
    () => ({
      ...DEFAULT_DAILY_STARTUP_SCREENS,
      ...screens,
    }),
    [screens],
  );

  const activeEntry = dailyScreens[activeDay];
  const hasScreen = activeEntry !== null && activeEntry !== undefined;
  const storageKey = `madrasa_daily_startup_${activeDay}_${studentId || "default"}_${todayDateKey}`;

  useEffect(() => {
    if (!studentId || isLoading || !hasScreen) {
      setOpen(false);
      return;
    }

    if (!isPreview && typeof window !== "undefined") {
      const seen = window.localStorage.getItem(storageKey);
      if (seen === "1") {
        setOpen(false);
        return;
      }
    }

    setOpen(true);
  }, [studentId, isLoading, hasScreen, isPreview, storageKey]);

  const handleClose = useCallback(() => {
    setOpen(false);
    if (!isPreview && typeof window !== "undefined" && studentId) {
      window.localStorage.setItem(storageKey, "1");
    }
  }, [isPreview, storageKey, studentId]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        handleClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, handleClose]);

  const renderedScreen = useMemo(() => {
    if (!open || !hasScreen) return null;
    return typeof activeEntry === "function" ? activeEntry(props, handleClose) : activeEntry;
  }, [open, hasScreen, activeEntry, props, handleClose]);

  const dayLabel = activeDay.charAt(0).toUpperCase() + activeDay.slice(1);

  return (
    <AnimatePresence>
      {open && renderedScreen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          role="dialog"
          aria-modal="true"
          aria-label={`${dayLabel} startup poster`}
          className="fixed inset-0 z-50 flex h-dvh w-screen flex-col items-center justify-center overflow-x-hidden overflow-y-auto bg-gradient-to-b from-[#e4eff7] via-[#f1f6fa] to-[#fafcfc] sm:p-6"
        >
          {/* Full-bleed photorealistic thick cumulus drifting clouds backdrop */}
          <RealisticMovingClouds className="fixed inset-x-0 top-0 z-0 h-[68vh] w-screen" />

          {/* Subtle floating close button in top-right */}
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close startup poster"
            className="fixed top-3 right-3 z-30 flex size-9 items-center justify-center rounded-full border border-white/80 bg-white/80 text-slate-700 shadow-sm backdrop-blur-md transition hover:bg-white hover:text-slate-950 active:scale-95 sm:top-5 sm:right-5"
          >
            <X className="size-4" />
          </button>

          {/* Fullscreen Poster Stage */}
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 my-auto w-full sm:max-w-[560px]"
          >
            {renderedScreen}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
