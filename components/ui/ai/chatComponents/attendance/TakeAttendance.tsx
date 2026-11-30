import { useCallback, useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  AttendanceEditorContent,
  type ActiveStatus,
} from "@/components/teacher/AttendanceEditorContent";
import {
  bulkUpsertAttendance,
  type AttendanceEntry,
  type AttendanceStatus,
  type BulkUpsertResponse,
} from "@/lib/attendance-api";
import { t } from "@/lib/i18n";
import { queryKeys } from "@/lib/queryKeys";
import { getStudents } from "@/lib/students-api";
import { useAuthStore } from "@/store/auth";
import { useLanguageStore } from "@/store/language";

export interface TakeAttendanceProps {
  /** Class to mark attendance for. */
  classId: string;
  /** ISO date (YYYY-MM-DD) to mark. */
  date: string;
  /** Optional display name for the editor header. */
  className?: string;
  /**
   * Defaults for the date. Every student is PRESENT unless a record with a
   * matching studentId is supplied here — in which case that record wins.
   */
  defaultAttendance?: AttendanceEntry[];
  onSaved?: (result: BulkUpsertResponse) => void;
  /** Story/test override: render these students instead of calling the API. */
  students?: {
    id: string;
    name: string;
    adno: string;
    gender?: string | null;
    photoUrl?: string | null;
  }[];
  /** Story/test override: submit here instead of calling the API. */
  onSubmit?: (records: AttendanceEntry[]) => void | Promise<void>;
}

type AttendanceChange = {
  studentId: string;
  status: ActiveStatus;
  notes: string;
  lateComing: boolean;
  lateComingTime: string;
};

/** The editor only exposes PRESENT/ABSENT/LEAVE/SICK. */
function toActiveStatus(status: AttendanceStatus): ActiveStatus {
  if (status === "ABSENT" || status === "LEAVE" || status === "SICK") {
    return status;
  }
  return "PRESENT";
}

/**
 * Thin data layer around the shared AttendanceEditorContent component.
 * Everyone starts PRESENT unless `defaultAttendance` supplies a student record.
 * `changes` only holds edited rows, and the records handed to the editor (and
 * to the API) are defaults merged with those changes.
 */
export function TakeAttendance({
  classId,
  date,
  className: classLabel,
  defaultAttendance,
  onSaved,
  students: injectedStudents,
  onSubmit,
}: TakeAttendanceProps) {
  const { user, accessToken } = useAuthStore();
  const { lang } = useLanguageStore();
  const queryClient = useQueryClient();
  const clientId = user?.clientId ?? "";
  const token = accessToken ?? "";
  const academicYearId = user?.defaultAcademicYearId ?? undefined;

  const [changes, setChanges] = useState<AttendanceChange[]>([]);
  const [saving, setSaving] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const studentsQuery = useQuery({
    queryKey: queryKeys.students.list(clientId, {
      classId,
      status: "ACTIVE",
      limit: 500,
    }),
    queryFn: ({ signal }) =>
      getStudents(clientId, token, {
        classId,
        status: "ACTIVE",
        limit: 500,
        signal,
      }),
    enabled: !injectedStudents && !!clientId && !!token && !!classId,
  });

  const students = injectedStudents ?? studentsQuery.data?.data ?? [];

  const baseRecords: AttendanceChange[] = useMemo(
    () =>
      students.map((student) => {
        const provided = defaultAttendance?.find(
          (record) => record.studentId === student.id,
        );
        if (!provided) {
          return {
            studentId: student.id,
            status: "PRESENT" as const,
            notes: "",
            lateComing: false,
            lateComingTime: "",
          };
        }
        return {
          studentId: student.id,
          status: toActiveStatus(provided.status),
          notes: provided.notes ?? "",
          lateComing:
            provided.status === "LATE" ? true : (provided.lateComing ?? false),
          lateComingTime: provided.lateComingTime ?? "",
        };
      }),
    [students, defaultAttendance],
  );

  const mergedRecords = useMemo(
    () =>
      baseRecords.map((base) => {
        const change = changes.find(
          (entry) => entry.studentId === base.studentId,
        );
        return change ? { ...base, ...change } : base;
      }),
    [baseRecords, changes],
  );

  const records = useMemo(
    () =>
      new Map(
        mergedRecords.map((record) => [
          record.studentId,
          {
            status: record.status as AttendanceStatus,
            notes: record.notes,
            lateComing: record.lateComing,
            lateComingTime: record.lateComingTime,
            dirty: changes.some((entry) => entry.studentId === record.studentId),
          },
        ]),
      ),
    [mergedRecords, changes],
  );

  const summary = useMemo(() => {
    const counts: Record<string, number> = {
      PRESENT: 0,
      ABSENT: 0,
      LEAVE: 0,
      SICK: 0,
      UNMARKED: 0,
    };
    for (const record of mergedRecords) {
      counts[record.status] = (counts[record.status] ?? 0) + 1;
    }
    return counts;
  }, [mergedRecords]);

  const pct =
    mergedRecords.length > 0
      ? Math.round((summary.PRESENT / mergedRecords.length) * 100)
      : 0;

  const editorStudents = useMemo(
    () =>
      students.map((student) => ({
        id: student.id,
        name: student.name,
        adno: student.adno,
        gender: student.gender ?? undefined,
        photoUrl: student.photoUrl ?? undefined,
      })),
    [students],
  );

  useEffect(() => {
    setChanges([]);
  }, [classId, date]);

  const updateChange = useCallback(
    (studentId: string, patch: Partial<AttendanceChange>) => {
      setChanges((prev) => {
        const base = baseRecords.find(
          (record) => record.studentId === studentId,
        );
        const current =
          prev.find((entry) => entry.studentId === studentId) ??
          base ?? {
            studentId,
            status: "PRESENT" as const,
            notes: "",
            lateComing: false,
            lateComingTime: "",
          };
        const next = { ...current, ...patch, studentId };
        const rest = prev.filter((entry) => entry.studentId !== studentId);
        if (
          next.status === "PRESENT" &&
          !next.notes &&
          !next.lateComing &&
          !next.lateComingTime
        ) {
          return rest;
        }
        return [...rest, next];
      });
    },
    [baseRecords],
  );

  const setStatus = useCallback(
    (studentId: string, status: ActiveStatus) =>
      updateChange(studentId, {
        status,
        ...(status !== "PRESENT"
          ? { lateComing: false, lateComingTime: "" }
          : {}),
      }),
    [updateChange],
  );

  const setNotes = useCallback(
    (studentId: string, notes: string) => updateChange(studentId, { notes }),
    [updateChange],
  );

  const setLateComing = useCallback(
    (studentId: string, lateComing: boolean, lateComingTime?: string) =>
      updateChange(studentId, {
        lateComing,
        lateComingTime: lateComing ? (lateComingTime ?? "") : "",
      }),
    [updateChange],
  );

  const markAll = useCallback(
    (status: ActiveStatus) =>
      setChanges(
        status === "PRESENT"
          ? []
          : baseRecords.map((record) => ({ ...record, status })),
      ),
    [baseRecords],
  );

  const clearAll = useCallback(() => {
    setChanges([]);
    setConfirmClear(false);
  }, []);

  async function handleSave() {
    const entries: AttendanceEntry[] = mergedRecords.map((record) => ({
      studentId: record.studentId,
      status: record.status,
      notes: record.notes || undefined,
      lateComing: record.status === "PRESENT" ? record.lateComing : false,
      lateComingTime:
        record.status === "PRESENT" && record.lateComing
          ? record.lateComingTime || null
          : null,
    }));

    if (
      (!onSubmit && (!clientId || !token || !classId)) ||
      entries.length === 0 ||
      saving
    ) {
      return;
    }

    setSaving(true);
    try {
      let result: BulkUpsertResponse;
      if (onSubmit) {
        // Story/test mode: no auth or backend needed.
        await onSubmit(entries);
        result = { saved: entries.length, date, classId };
      } else {
        result = await bulkUpsertAttendance(clientId, token, {
          classId,
          date,
          ...(academicYearId ? { academicYearId } : {}),
          records: entries,
        });
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: queryKeys.attendance.all }),
          queryClient.invalidateQueries({
            queryKey: queryKeys.reports.attendanceSummary(clientId),
          }),
          queryClient.invalidateQueries({
            queryKey: queryKeys.reports.classAttendanceSummary(clientId, classId),
          }),
        ]);
      }
      toast.success(t("teacherPages", "attendanceSaved", lang));
      onSaved?.(result);
    } catch (error) {
      toast.error((error as Error).message || "Failed to save attendance");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AttendanceEditorContent
      isOwnClass
      activeClassId={classId}
      classesLoading={studentsQuery.isLoading}
      records={records}
      summary={summary}
      pct={pct}
      confirmClear={confirmClear}
      setConfirmClear={setConfirmClear}
      activeClassName={classLabel}
      date={date}
      clearAll={clearAll}
      saving={saving}
      markAll={markAll}
      loading={studentsQuery.isLoading}
      error={studentsQuery.error?.message ?? null}
      students={editorStudents}
      setStatus={setStatus}
      setNotes={setNotes}
      setLateComing={setLateComing}
      hasDirty={students.length > 0}
      hasExisting={false}
      handleSave={() => void handleSave()}
    />
  );
}
