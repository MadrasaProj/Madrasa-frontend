import { type ReactNode, useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import {
  type AttendanceRecord,
  type HomeworkItem,
  type IbadahLog,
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
    className="bg-white border-0 shadow-none"
    footerAction={
      <button
        type="button"
        onClick={onClose}
        className="w-full rounded-2xl bg-[#1e2420] py-4 text-base font-semibold text-white shadow-sm transition hover:bg-[#141815] active:scale-[0.99]"
      >
        Done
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
          data-startup-scroller="true"
          className="fixed inset-0 z-50 flex h-dvh w-screen flex-col items-center overflow-x-hidden overflow-y-auto bg-white px-2 py-8 sm:p-12"
        >
          {/* Subtle floating close button in top-right */}
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close startup poster"
            className="fixed top-3 right-3 z-30 flex size-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-xs transition hover:bg-slate-50 hover:text-slate-950 active:scale-95 sm:top-5 sm:right-5"
          >
            <X className="size-4" />
          </button>

          {/* Fullscreen Poster Stage */}
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 my-auto w-full sm:max-w-[640px]"
          >
            {renderedScreen}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
