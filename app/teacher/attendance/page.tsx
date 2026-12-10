import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { DashboardLayout } from "@/components/DashboardLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { ApiErrorBanner } from "@/components/ui/ApiErrorBanner";
import { Skeleton } from "@/components/ui/Skeleton";
import { getStudents } from "@/lib/students-api";
import {
  getClassAttendance,
  bulkUpsertAttendance,
  bulkDeleteAttendance,
  type AttendanceStatus,
} from "@/lib/attendance-api";
import { getPendingLeaveRequests, type LeaveRequest } from "@/lib/leave-requests-api";
import { useActiveClass } from "@/store/activeClass";
import { useAuthStore } from "@/store/auth";
import { useClassAttendanceSummary, useClasses } from "@/lib/queries";
import type { ClassAttendanceSummary } from "@/lib/reports-api";
import { queryKeys } from "@/lib/queryKeys";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  School,
  UserCheck,
  X,
  FilePen,
  FileSpreadsheet,
  ClipboardList,
  Save,
  Loader2,
  Trash2,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useLanguageStore } from "@/store/language";
import { t } from "@/lib/i18n";
import { toast } from "sonner";
import { ScrollableDateNavigator } from "@/components/ScrollableDateNavigator";
import { DrawerSelector } from "@/components/DrawerSelector";
import { Button } from "@/components/ui/button";
import { AttendanceSemiCircle, StudentAttendanceRadial } from "@/components/attendance/AttendanceSummaryCharts";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import {
  AttendanceEditorContent,
  type ActiveStatus,
} from "@/components/teacher/AttendanceEditorContent";
import { StudentAttendanceDrawer } from "@/components/teacher/StudentAttendanceDrawer";
import { AttendanceImportModal } from "@/components/attendance/AttendanceImportModal";
import { TeacherAttendanceDrawer } from "@/components/teacher/TeacherAttendanceDrawer";

// ── Constants ──────────────────────────────────────────────────────────────

function todayISO() {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
}

interface LocalRecord {
  attendanceId?: string;
  status: AttendanceStatus | null;
  notes: string;
  lateComing: boolean;
  lateComingTime: string;
  dirty: boolean;
}

// ── Other-class confirmation modal ─────────────────────────────────────────

function OtherClassConfirmModal({
  className,
  onConfirm,
  onCancel,
}: {
  className: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const { lang } = useLanguageStore();
  return (
    <div className="fixed inset-0 bg-black/50 z-1050 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl"
      >
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5 text-amber-600" />
          </div>
          <div>
            <p className="font-bold text-gray-900">
              {t("teacherPages", "markingOtherClass", lang)}
            </p>
            <p className="text-sm text-gray-500 mt-0.5">{className}</p>
          </div>
        </div>
        <p className="text-sm text-gray-600 mb-5">
          {t("teacherPages", "markingOtherDesc", lang)}
        </p>
        <div className="flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm font-semibold text-gray-600 hover:bg-gray-50"
          >
            {t("common", "cancel", lang)}
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 py-2.5 rounded-xl bg-amber-500 text-white text-sm font-semibold hover:bg-amber-600"
          >
            {t("teacherPages", "yesSaveBtn", lang)}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

// ── Main component ─────────────────────────────────────────────────────────

export default function TeacherAttendancePage() {
  const { user, accessToken } = useAuthStore();
  const { lang } = useLanguageStore();
  const queryClient = useQueryClient();
  const cid = user?.clientId ?? "";
  const token = accessToken ?? "";

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerDate, setDrawerDate] = useState<string | undefined>(undefined);
  const [drawerDays, setDrawerDays] = useState<string[] | undefined>(undefined);
  const [date, setDate] = useState(todayISO());
  const [students, setStudents] = useState<
    { id: string; name: string; adno: string; gender?: string; photoUrl?: string | null }[]
  >([]);
  const [records, setRecords] = useState<Map<string, LocalRecord>>(new Map());
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmSave, setConfirmSave] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [selectedClassId, setSelectedClassId] = useState<string | null>(null);
  const [selectedStudent, setSelectedStudent] = useState<{
    classId: string;
    student: ClassAttendanceSummary["students"][number];
  } | null>(null);
  const [studentDrawerOpen, setStudentDrawerOpen] = useState(false);

  const { activeClass: defaultClass, isLoading: activeClassLoading } = useActiveClass();
  const classesQuery = useClasses({ clientId: cid, token });
  const classes = classesQuery.data ?? [];
  const classesLoading = classesQuery.isLoading || activeClassLoading;
  const activeClass = classes.find((cls) => cls.id === selectedClassId)
    ?? defaultClass
    ?? classes[0]
    ?? null;
  const activeClassId = activeClass?.id ?? "";
  const overallAttendance = useClassAttendanceSummary(
    { clientId: cid, token },
    activeClassId,
    { refetchOnMount: "always" },
  );
  const overall = overallAttendance.data;
  const overallAbsent =
    overall?.byStatus.find((entry) => entry.status === "ABSENT")?._count.id ?? 0;
  const overallRate = Math.max(0, Math.min(100, overall?.rate ?? 0));
  const overallOther = Math.max(0, (overall?.total ?? 0) - (overall?.present ?? 0) - overallAbsent);
  // Working days on which attendance has not been taken for this class yet.
  const pendingDates = useMemo(() => {
    const marked = new Set(overall?.markedDates ?? []);
    return (overall?.workingDates ?? []).filter((date) => !marked.has(date));
  }, [overall?.workingDates, overall?.markedDates]);
  const pendingDays = pendingDates.length;

  const openAttendanceDrawer = useCallback((date?: string, days?: string[]) => {
    setDrawerDays(days);
    setDrawerDate(days ? undefined : date ?? todayISO());
    setDrawerOpen(true);
  }, []);

  // Load students + existing attendance whenever class or date changes
  const loadAttendance = useCallback(
    async (classId: string, dateStr: string, signal?: AbortSignal) => {
      if (!cid || !token || !classId) return;
      setLoading(true);
      setError(null);
      setStudents([]);
      setRecords(new Map());
      try {
        const [attendanceRes, studentsRes, leaveRes] = await Promise.all([
          getClassAttendance(
            cid,
            token,
            {
              date: dateStr,
              classId,
              ...(user?.defaultAcademicYearId
                ? { academicYearId: user.defaultAcademicYearId }
                : {}),
              take: 500,
            },
            signal,
          ),
          getStudents(cid, token, {
            classId,
            status: "ACTIVE",
            limit: 500,
            signal,
          }),
          getPendingLeaveRequests(
            cid,
            token,
            { classId, date: dateStr, status: "ALL", take: 100 },
            signal,
          ).catch(() => ({ requests: [] })),
        ]);

        if (signal?.aborted) return;

        setLeaveRequests(leaveRes?.requests ?? []);

        const leaveByStudent = new Map(
          (leaveRes?.requests ?? []).filter((lr) => lr.reasonType !== "EARLY_LEAVE").map((lr) => [lr.student.id, lr]),
        );
        const map = new Map<string, LocalRecord>();
        const hasExistingRecords =
          attendanceRes.records && attendanceRes.records.length > 0;
        for (const s of studentsRes.data) {
          const studentLeave = leaveByStudent.get(s.id);
          const autoStatus: ActiveStatus | null = hasExistingRecords
            ? null
            : studentLeave?.status === "APPROVED"
              ? studentLeave.reasonType === "SICK"
                ? "SICK"
                : "LEAVE"
              : "PRESENT";

          map.set(s.id, {
            status: autoStatus,
            notes:
              !hasExistingRecords && studentLeave ? studentLeave.description : "",
            lateComing: false,
            lateComingTime: "",
            dirty: !hasExistingRecords,
          });
        }
        for (const rec of attendanceRes.records) {
          map.set(rec.student.id, {
            attendanceId: rec.id,
            status: rec.status,
            notes: rec.notes ?? "",
            lateComing: rec.lateComing ?? false,
            lateComingTime: rec.lateComingTime ?? "",
            dirty: false,
          });
        }
        setStudents(
          studentsRes.data.map((s) => ({
            id: s.id,
            name: s.name,
            adno: s.adno,
            gender: s.gender ?? undefined,
            photoUrl: s.photoUrl ?? s.photo,
          })),
        );
        setRecords(map);
      } catch (e) {
        if (signal?.aborted || (e as Error).name === "AbortError") return;
        setError((e as Error).message);
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [cid, token, user?.defaultAcademicYearId],
  );

  useEffect(() => {
    const ac = new AbortController();
    setConfirmSave(false);
    setConfirmClear(false);
    if (activeClassId) loadAttendance(activeClassId, date, ac.signal);
    else {
      setLoading(false);
      setStudents([]);
      setRecords(new Map());
    }
    return () => ac.abort();
  }, [activeClassId, date, loadAttendance]);

  const setStatus = (studentId: string, status: ActiveStatus) => {
    setRecords((prev) => {
      const next = new Map(prev);
      const existing = next.get(studentId) ?? {
        status: null,
        notes: "",
        lateComing: false,
        lateComingTime: "",
        dirty: false,
      };
      next.set(studentId, { ...existing, status, notes: status === "PRESENT" ? "" : existing.notes, lateComing: status === "PRESENT" ? existing.lateComing : false, lateComingTime: status === "PRESENT" ? existing.lateComingTime : "", dirty: true });
      return next;
    });
  };

  const setNotes = (studentId: string, notes: string) => {
    setRecords((prev) => {
      const next = new Map(prev);
      const existing = next.get(studentId) ?? {
        status: null,
        notes: "",
        lateComing: false,
        lateComingTime: "",
        dirty: false,
      };
      next.set(studentId, { ...existing, notes, dirty: true });
      return next;
    });
  };

  const setLateComing = (studentId: string, lateComing: boolean, lateComingTime?: string) => {
    setRecords((prev) => {
      const next = new Map(prev);
      const record = next.get(studentId);
      if (record) next.set(studentId, { ...record, lateComing, lateComingTime: lateComing ? (lateComingTime ?? record.lateComingTime) : "", dirty: true });
      return next;
    });
  };

  const clearAll = useCallback(async () => {
    if (!activeClassId) return;
    setSaving(true);
    try {
      await bulkDeleteAttendance(cid, token, { date, classId: activeClassId });
      toast.success("Attendance cleared successfully");
      await Promise.all([
        loadAttendance(activeClassId, date),
        queryClient.invalidateQueries({ queryKey: queryKeys.reports.attendanceSummary(cid) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.reports.classAttendanceSummary(cid, activeClassId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.attendance.all }),
      ]);
    } catch (e) {
      toast.error((e as Error).message || "Failed to clear attendance");
    } finally {
      setSaving(false);
      setConfirmClear(false);
    }
  }, [activeClassId, cid, token, date, loadAttendance, queryClient]);

  const markAll = (status: ActiveStatus) => {
    setRecords((prev) => {
      const next = new Map(prev);
      for (const [sid] of next)
        next.set(sid, { ...next.get(sid)!, status, notes: status === "PRESENT" ? "" : next.get(sid)!.notes, lateComing: false, lateComingTime: "", dirty: true });
      return next;
    });
  };

  const isOwnClass = activeClass?.classTeacherId === user?.id;

  const hasDirty = useMemo(() => {
    for (const r of records.values()) if (r.dirty) return true;
    return false;
  }, [records]);

  const hasExisting = useMemo(() => {
    for (const r of records.values()) if (r.attendanceId) return true;
    return false;
  }, [records]);

  const summary = useMemo(() => {
    const counts: Record<string, number> = {
      PRESENT: 0,
      ABSENT: 0,
      LEAVE: 0,
      SICK: 0,
      UNMARKED: 0,
    };
    for (const r of records.values()) {
      if (r.status && counts[r.status] !== undefined) counts[r.status]++;
      else if (!r.status) counts.UNMARKED++;
    }
    return counts;
  }, [records]);

  const pct =
    records.size > 0 ? Math.round((summary.PRESENT / records.size) * 100) : 0;

  const doSave = useCallback(async () => {
    if (!activeClassId || !cid || !token) return;
    setSaving(true);
    try {
      const entries: {
        studentId: string;
        status: AttendanceStatus;
        notes?: string;
        lateComing: boolean;
        lateComingTime: string | null;
      }[] = [];
      for (const [sid, rec] of records) {
        if (rec.status !== null) {
          entries.push({
            studentId: sid,
            status: rec.status,
            notes: rec.notes,
            lateComing: rec.status === "PRESENT" && rec.lateComing,
            lateComingTime: rec.status === "PRESENT" && rec.lateComing ? rec.lateComingTime || null : null,
          });
        }
      }
      if (entries.length === 0) {
        setSaving(false);
        return;
      }

      await bulkUpsertAttendance(cid, token, {
        classId: activeClassId,
        date,
        ...(user?.defaultAcademicYearId
          ? { academicYearId: user.defaultAcademicYearId }
          : {}),
        records: entries,
      });

      setRecords((prev) => {
        const next = new Map(prev);
        for (const [sid, rec] of next) next.set(sid, { ...rec, dirty: false });
        return next;
      });
      toast.success("Attendance saved successfully");
      await Promise.all([
        loadAttendance(activeClassId, date),
        queryClient.invalidateQueries({ queryKey: queryKeys.reports.attendanceSummary(cid) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.reports.classAttendanceSummary(cid, activeClassId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.attendance.all }),
      ]);
    } catch (e) {
      toast.error((e as Error).message || "Failed to save attendance");
    } finally {
      setSaving(false);
    }
  }, [
    activeClassId,
    cid,
    token,
    date,
    records,
    user?.defaultAcademicYearId,
    lang,
    loadAttendance,
    queryClient,
  ]);

  const handleSave = useCallback(async () => {
    if (!activeClassId) return;
    if (!isOwnClass) {
      setConfirmSave(true);
      return;
    }
    await doSave();
  }, [activeClassId, isOwnClass, doSave]);

  return (
    <DashboardLayout>
      <AnimatePresence>
        {confirmSave && activeClass && (
          <OtherClassConfirmModal
            className={activeClass.name}
            onConfirm={() => {
              setConfirmSave(false);
              doSave();
            }}
            onCancel={() => setConfirmSave(false)}
          />
        )}
      </AnimatePresence>

      <PageHeader
        title={t("teacherPages", "attendancePageTitle", lang)}
           
        backHref="/teacher"
        action={!drawerOpen && (
          <Button size={"xs"} className="hidden lg:inline-flex" onClick={() => openAttendanceDrawer()}>
            <UserCheck aria-hidden="true" className="size-4" />
            {t("teacherPages", "markAttendanceDesc", lang)}
          </Button>
        )}
      />

      <div className="px-4! pt-4! pb-28! lg:pb-24!">
        <section aria-labelledby="attendance-snapshot-title" className="overflow-hidden rounded-2xl bg-gradient-to-br from-white to-sky-50">
          <h2 id="attendance-snapshot-title" className="border-b border-gray-100 px-4 py-3 text-base font-semibold text-gray-900 sm:px-5">
            {t("teacherPages", "attendanceSnapshot", lang)}
          </h2>
          {classesLoading || overallAttendance.isLoading ? (
            <div className="space-y-4 bg-white/90 p-5" aria-busy="true">
              <Skeleton className="mx-auto h-24 w-full max-w-52 rounded-t-full sm:h-28 sm:max-w-56" />
              <Skeleton className="mx-auto h-3 w-48" />
              <div className="grid grid-cols-3 gap-3 border-t border-gray-100 pt-4">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            </div>
          ) : classesQuery.isError ? (
            <div className="p-4">
              <ApiErrorBanner message={classesQuery.error.message} onRetry={() => { void classesQuery.refetch(); }} />
            </div>
          ) : !activeClassId ? (
            <p className="p-5 text-sm text-gray-600">{t("teacherPages", "selectClassView", lang)}</p>
          ) : overallAttendance.isError ? (
            <div className="p-4">
              <ApiErrorBanner message={overallAttendance.error.message} onRetry={() => { void overallAttendance.refetch(); }} />
            </div>
          ) : (
            <div className="bg-white/90">
              <div className="px-4 py-4 text-center sm:py-5">
                <AttendanceSemiCircle
                  segments={[
                    { key: "present", value: overall?.present ?? 0 },
                    { key: "absent", value: overallAbsent },
                    { key: "other", value: overallOther },
                  ]}
                  value={String(overall?.total ?? 0)}
                  label={t("teacherPages", "totalRecords", lang)}
                  description={`${t("teacherPages", "attendanceSnapshot", lang)}: ${overall?.total ?? 0} ${t("teacherPages", "totalRecords", lang)}, ${overall?.present ?? 0} ${t("common", "present", lang)}, ${overallAbsent} ${t("common", "absent", lang)}, ${overallOther} ${t("teacherPages", "otherAttendance", lang)}`}
                />
                <div className="flex flex-wrap mt-2 justify-center gap-x-4 gap-y-1 text-xs text-gray-600">
                  <span><span className="mr-1 inline-block size-2 rounded-full bg-emerald-600" />{t("common", "present", lang)}</span>
                  <span><span className="mr-1 inline-block size-2 rounded-full bg-red-600" />{t("common", "absent", lang)}</span>
                  <span><span className="mr-1 inline-block size-2 rounded-full bg-amber-500" />{t("teacherPages", "otherAttendance", lang)}</span>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-px border-t border-gray-100 bg-gray-100">
                <div className="bg-white/90 p-2.5 sm:p-4">
                  <p className="text-xs sm:text-sm font-medium text-gray-600">{t("teacherPages", "attendanceTotalDays", lang)}</p>
                  <strong className="mt-0 block text-xl sm:text-2xl font-semibold tabular-nums text-gray-950">{overall?.totalWorkingDaytillToday ?? "—"}</strong>
                </div>
                <div className="bg-white/90 p-2.5 sm:p-4">
                  <p className="text-xs sm:text-sm font-medium text-gray-600">{t("teacherPages", "attendancePendingDays", lang)}</p>
                  <strong className={`mt-0 block text-xl sm:text-2xl font-semibold tabular-nums ${pendingDays > 0 ? "text-amber-600" : "text-gray-950"}`}>
                    {pendingDays}
                  </strong>
                </div>
                <div className="bg-white/90 p-2.5 sm:p-4">
                  <p className="text-xs sm:text-sm font-medium text-gray-600">{t("teacherPages", "attendanceAverage", lang)}</p>
                  <strong className="mt-0 block text-xl sm:text-2xl font-semibold tabular-nums text-gray-950">{overallRate}%</strong>
                </div>
              </div>
            </div>
          )}
        </section>
{pendingDays > 0 && (
          <section
            aria-labelledby="pending-attendance-card-heading"
            role="button"
            tabIndex={0}
            onClick={() => openAttendanceDrawer(undefined, pendingDates)}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                openAttendanceDrawer(undefined, pendingDates);
              }
            }}
            className="mt-4 flex cursor-pointer items-center gap-3 rounded-2xl bg-linear-120 from-white via-amber-50 border-2 border-white to-white p-3 shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 sm:gap-4 sm:p-4"
          >
            <img
              src="/imgs/attendance/attendance-checklist.png"
              alt=""
              className="size-14 shrink-0 object-contain sm:size-16"
              loading="lazy"
            />
            <div className="min-w-0 flex-1">
              <h2 id="pending-attendance-card-heading" className="text-sm font-bold text-gray-950 sm:text-base">
                {t("teacherPages", "attendancePendingDays", lang)}
              </h2>
              <p className="mt-0.5 text-xs text-gray-600 sm:text-sm">
                {t("teacherPages", "attendancePendingCardDesc", lang).replace("{count}", String(pendingDays))}
              </p>
            </div>
            <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-amber-600" />
          </section>
        )}
        <section aria-labelledby="student-attendance-title" className="mt-4 overflow-hidden rounded-2xl bg-white">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 px-4 py-3 sm:px-5">
            <h2 id="student-attendance-title" className="text-base font-semibold text-gray-900">
              {t("teacherPages", "studentAttendanceTitle", lang)}
            </h2>
             
          </div>
          {classesLoading || overallAttendance.isLoading ? (
            <div className="divide-y divide-gray-100" aria-busy="true">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                  <Skeleton className="h-5 min-w-0 max-w-40 flex-1" />
                  <Skeleton className="h-5 w-14" />
                  <Skeleton className="h-9 w-14 rounded-t-full" />
                </div>
              ))}
            </div>
          ) : classesQuery.isError ? (
            <div className="p-4">
              <ApiErrorBanner message={classesQuery.error.message} onRetry={() => { void classesQuery.refetch(); }} />
            </div>
          ) : !activeClassId ? (
            <p className="p-5 text-sm text-gray-600">{t("teacherPages", "selectClassView", lang)}</p>
          ) : overallAttendance.isError ? (
            <div className="p-4">
              <ApiErrorBanner message={overallAttendance.error.message} onRetry={() => { void overallAttendance.refetch(); }} />
            </div>
          ) : overall?.students.length === 0 ? (
            <p className="p-5 text-sm text-gray-600">{t("teacherPages", "noActiveStudents", lang)}</p>
          ) : (
            <div className="divide-y divide-gray-100">
              {overall?.students.map((student) => (
                <button
                  key={student.id}
                  type="button"
                  onClick={() => {
                    setSelectedStudent({ classId: activeClassId, student });
                    setStudentDrawerOpen(true);
                  }}
                  className="flex w-full min-w-0 items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary-600 sm:px-5"
                >
                  <p className="min-w-0 flex-1 truncate text-sm font-semibold text-gray-900" title={`${student.name} · ${student.adno}`}>
                    {student.name} <span className="text-xs font-normal text-gray-500">· {student.adno}</span>
                  </p>
                  <span
                    className="shrink-0 text-sm font-medium tabular-nums text-gray-600"
                    aria-label={(student.totalWorkingDaytillToday ?? student.totalDays) > 0
                      ? t("teacherPages", "attendanceDaysCount", lang)
                        .replace("{present}", String(student.presentDays))
                        .replace("{total}", String(student.totalWorkingDaytillToday ?? student.totalDays))
                      : t("teacherPages", "noAttendanceRecords", lang)}
                  >
                    {student.presentDays}/{student.totalWorkingDaytillToday ?? student.totalDays}
                    <span className="hidden sm:inline"> {t("teacherPages", "daysLabel", lang)}</span>
                  </span>
                  <StudentAttendanceRadial
                    rate={student.rate}
                    description={`${student.name}: ${student.rate === null ? t("teacherPages", "noAttendanceRecords", lang) : `${student.rate}%`}`}
                  />
                </button>
              ))}
            </div>
          )}
        </section>

        
      </div>

      {selectedStudent?.classId === activeClassId && (
        <StudentAttendanceDrawer
          key={`${selectedStudent.classId}-${selectedStudent.student.id}`}
          student={selectedStudent.student}
          open={studentDrawerOpen}
          classId={selectedStudent.classId}
          clientId={cid}
          token={token}
          onClose={() => setStudentDrawerOpen(false)}
        />
      )}

      {!drawerOpen && (
        <div className="fixed bottom-[92px] left-1/2 z-40 w-max -translate-x-1/2 p-0! lg:hidden">
          <Button type="button" size="lg" className="w-max gap-2 rounded-full shadow-lg shadow-primary-900/20" onClick={() => openAttendanceDrawer()}>
            <UserCheck aria-hidden="true" className="size-4" />
            {t("teacherPages", "markAttendanceDesc", lang)}
          </Button>
        </div>
      )}

       <TeacherAttendanceDrawer
                key={drawerDays ? "pending" : drawerDate ?? "default"}
                open={drawerOpen}
                onOpenChange={setDrawerOpen}
                initialClassId={activeClassId}
                initialDate={drawerDate}
                days={drawerDays}
              />
      {showImport && (
        <AttendanceImportModal
          clientId={cid}
          token={token}
          academicYearId={user?.defaultAcademicYearId}
          classes={classes}
          initialClassId={activeClassId}
          onClose={() => setShowImport(false)}
          onSuccess={() => {
            if (activeClassId) loadAttendance(activeClassId, date);
          }}
        />
      )}
    </DashboardLayout>
  );
}
