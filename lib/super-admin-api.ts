import { apiFetch, friendlyApiMessage, friendlyErrorMessage } from "@/lib/fetch";

const API_ORIGIN = import.meta.env.VITE_API_ORIGIN ?? "http://localhost:3000";
const API_BASE_PATH = import.meta.env.VITE_API_BASE_PATH ?? "/api/v2";
const API_BASE = `${API_ORIGIN}${API_BASE_PATH}`;

function getJson<T>(path: string, token: string): Promise<T> {
  return apiFetch<T>(`${API_BASE}${path}`, token);
}

function mutateJson<T>(
  method: "POST" | "PATCH" | "PUT",
  path: string,
  body: unknown,
  token: string,
): Promise<T> {
  const payload = body === null || body === undefined ? {} : body;
  return apiFetch<T>(`${API_BASE}${path}`, token, {
    method,
    body: JSON.stringify(payload),
  });
}

// ── Clients ───────────────────────────────────────────────────────────────────

export interface ClientListItem {
  id: string;
  name: string;
  slug: string;
  arabicName?: string;
  city?: string;
  state?: string;
  status: string;
  isLoginEnabled: boolean;
  attendanceMode: string;
  educationSystemId?: string;
  educationSystem?: { id: string; name: string; code: string } | null;
  subscriptionStart?: string;
  subscriptionEnd?: string;
  lastLoginAt?: string;
  createdAt: string;
  currentAcademicYear?: { id: string; name: string } | null;
  currentAcademicYearId?: string | null;
  loginEmail?: string;
  loginPhone?: string;
  assigneeId?: string | null;
  assignee?: { id: string; name: string; username: string; role: string } | null;
  _count: { users: number; students: number };
}

export function listClients(token: string) {
  return getJson<{ data: ClientListItem[]; total: number }>("/super-admin/clients", token);
}

export function getClient(clientId: string, token: string) {
  return getJson<ClientListItem>(`/super-admin/clients/${clientId}`, token);
}

export interface UpdateClientDto {
  name?: string;
  arabicName?: string;
  city?: string;
  state?: string;
  status?: "ACTIVE" | "SUSPENDED" | "TRIAL" | "CANCELLED";
  isLoginEnabled?: boolean;
  attendanceMode?: "CLASS_BASED" | "PERIOD_BASED";
  adminIdentifier?: string;
  password?: string;
  committieUsername?: string;
  committiePassword?: string;
  educationSystemId?: string;
  gradeLevelIds?: string[];
  classLevels?: number[];
  divisions?: Record<string, string[]>;
  assigneeId?: string | null;
}

export function updateClient(clientId: string, dto: UpdateClientDto, token: string) {
  return mutateJson<Partial<ClientListItem>>("PATCH", `/super-admin/clients/${clientId}`, dto, token);
}

export function assignClient(clientId: string, assigneeId: string | null, token: string) {
  return mutateJson<ClientListItem>("PATCH", `/super-admin/clients/${clientId}/assign`, { assigneeId }, token);
}

// ── Subscription Payments ────────────────────────────────────────────────────

export interface ClientPayment {
  id: string;
  clientId: string;
  amount: string;    // Decimal comes as string from Prisma JSON
  paidAt: string;
  periodStart: string;
  periodEnd: string;
  method?: string;
  reference?: string;
  notes?: string;
  recordedBy: string;
  createdAt: string;
}

export interface CreatePaymentDto {
  amount: number;
  paidAt: string;
  periodStart: string;
  periodEnd: string;
  method?: string;
  reference?: string;
  notes?: string;
}

export function listClientPayments(clientId: string, token: string) {
  return getJson<{ data: ClientPayment[]; total: number }>(
    `/super-admin/clients/${clientId}/payments`,
    token,
  );
}

export function recordClientPayment(clientId: string, dto: CreatePaymentDto, token: string) {
  return mutateJson<ClientPayment>("POST", `/super-admin/clients/${clientId}/payments`, dto, token);
}

// ── Activity Logs ─────────────────────────────────────────────────────────────

export interface ActivityLogItem {
  id: string;
  clientId: string;
  actorId: string;
  actorName?: string;
  actorType: string;
  action: string;
  resource: string;
  resourceId?: string;
  meta?: unknown;
  ip?: string;
  createdAt: string;
}

export function getClientLogs(clientId: string, token: string, skip = 0, take = 100) {
  return getJson<{ data: ActivityLogItem[]; total: number }>(
    `/super-admin/clients/${clientId}/logs?skip=${skip}&take=${take}`,
    token,
  );
}

function deleteJson(path: string, token: string): Promise<void> {
  return apiFetch<void>(`${API_BASE}${path}`, token, { method: "DELETE" });
}

// ── Super Admin Users ─────────────────────────────────────────────────────────

export interface SuperAdminUser {
  id: string;
  name: string;
  identifier: string;
  role?: string;
  isPrimary: boolean;
  createdAt: string;
}

export interface AssignableUser {
  id: string;
  name: string;
  identifier: string;
  role: string;
  isPrimary?: boolean;
  clientName?: string | null;
}

export function listAssignableUsers(token: string, search?: string) {
  const q = search ? `?search=${encodeURIComponent(search)}` : "";
  return getJson<{ data: AssignableUser[]; total: number }>(`/super-admin/assignable-users${q}`, token);
}

export function listSuperAdminUsers(token: string) {
  return getJson<{ data: SuperAdminUser[]; total: number }>("/super-admin/users", token);
}

export function createSuperAdminUser(
  dto: { name: string; identifier: string; password: string; role?: string },
  token: string,
) {
  return mutateJson<SuperAdminUser>("POST", "/super-admin/users", dto, token);
}

export function updateSuperAdminUser(
  userId: string,
  dto: { name?: string; password?: string; role?: string },
  token: string,
) {
  return mutateJson<SuperAdminUser>("PATCH", `/super-admin/users/${userId}`, dto, token);
}

export function deleteSuperAdminUser(userId: string, token: string) {
  return deleteJson(`/super-admin/users/${userId}`, token);
}

// ── Create Madrasa ────────────────────────────────────────────────────────────

export interface CreateClientDto {
  name: string;
  slug: string;
  arabicName?: string;
  city?: string;
  state?: string;
  attendanceMode?: "CLASS_BASED" | "PERIOD_BASED";
  adminName: string;
  adminIdentifier: string;
  adminPassword: string;
  committieUsername?: string;
  committiePassword?: string;
  status?: "ACTIVE" | "SUSPENDED" | "TRIAL" | "CANCELLED";
  isLoginEnabled?: boolean;
  educationSystemId?: string;
  gradeLevelIds?: string[];
  classLevels?: number[];
  divisions?: Record<string, string[]>;
  assigneeId?: string;
  autoCreateClassTeacher?: boolean;
  teacherAssignedClasses?: { gradeLevelId: string; division: string }[];
}

export function createClient(dto: CreateClientDto, token: string) {
  return mutateJson<ClientListItem>("POST", "/super-admin/clients", dto, token);
}

// ── Education Systems ─────────────────────────────────────────────────────────

export interface GradeLevelInfo {
  id: string;
  name: string;
  level: number;
}

export interface EducationSystemInfo {
  id: string;
  name: string;
  code: string;
  description?: string;
  gradeLevels: GradeLevelInfo[];
}

export function listEducationSystems(token: string) {
  return getJson<{ data: EducationSystemInfo[]; total: number }>("/super-admin/education-systems", token);
}

// ── Education Systems CRUD ────────────────────────────────────────────────────

export interface CreateEducationSystemDto {
  name: string;
  code: string;
  description?: string;
}

export interface UpdateEducationSystemDto {
  name?: string;
  code?: string;
  description?: string;
  status?: 'ACTIVE' | 'INACTIVE';
}

export function createEducationSystem(dto: CreateEducationSystemDto, token: string) {
  return mutateJson<EducationSystemInfo>('POST', '/super-admin/education-systems', dto, token);
}

export function updateEducationSystem(systemId: string, dto: UpdateEducationSystemDto, token: string) {
  return mutateJson<EducationSystemInfo>('PATCH', `/super-admin/education-systems/${systemId}`, dto, token);
}

export function deleteEducationSystem(systemId: string, token: string) {
  return deleteJson(`/super-admin/education-systems/${systemId}`, token);
}

// ── Grade Levels CRUD ────────────────────────────────────────────────────────

export interface GradeLevelDetail {
  id: string;
  name: string;
  level: number;
  status?: string;
}

export function createGradeLevel(systemId: string, dto: { name: string; level: number }, token: string) {
  return mutateJson<GradeLevelDetail>('POST', `/super-admin/education-systems/${systemId}/grade-levels`, dto, token);
}

export function updateGradeLevel(gradeLevelId: string, dto: { name?: string; level?: number; status?: 'ACTIVE' | 'INACTIVE' }, token: string) {
  return mutateJson<GradeLevelDetail>('PATCH', `/super-admin/grade-levels/${gradeLevelId}`, dto, token);
}

export function deleteGradeLevel(gradeLevelId: string, token: string) {
  return deleteJson(`/super-admin/grade-levels/${gradeLevelId}`, token);
}

// ── Class Subjects CRUD ───────────────────────────────────────────────────────

export interface ClassSubjectInfo {
  id: string;
  subjectName: string;
  maxMarks?: number | null;
  passMarks?: number | null;
  annualPassMarks?: number | null;
  gradeConfig?: Record<string, any> | null;
}

export interface CreateClassSubjectDto {
  subjectName: string;
  maxMarks?: number;
  passMarks?: number;
  annualPassMarks?: number;
  gradeConfig?: Record<string, any>;
}

export interface UpdateClassSubjectDto {
  subjectName?: string;
  maxMarks?: number | null;
  passMarks?: number | null;
  annualPassMarks?: number | null;
  gradeConfig?: Record<string, any> | null;
}

export function getGradeLevelSubjects(gradeLevelId: string, token: string) {
  return getJson<{ data: ClassSubjectInfo[] }>(`/super-admin/grade-levels/${gradeLevelId}/class-subjects`, token);
}

export function createClassSubject(gradeLevelId: string, dto: CreateClassSubjectDto, token: string) {
  return mutateJson<ClassSubjectInfo>('POST', `/super-admin/grade-levels/${gradeLevelId}/class-subjects`, dto, token);
}

export function updateClassSubject(classSubjectId: string, dto: UpdateClassSubjectDto, token: string) {
  return mutateJson<ClassSubjectInfo>('PATCH', `/super-admin/class-subjects/${classSubjectId}`, dto, token);
}

export function deleteClassSubject(classSubjectId: string, token: string) {
  return deleteJson(`/super-admin/class-subjects/${classSubjectId}`, token);
}

export function syncEducationSystemSubjects(systemId: string, token: string, isAsync?: boolean) {
  const query = isAsync !== undefined ? `?async=${isAsync}` : '';
  return mutateJson<{
    success: boolean;
    async?: boolean;
    jobId?: string;
    message?: string;
    systemId?: string;
    systemName?: string;
    stats?: {
      gradeLevelsProcessed?: number;
      classesUpdated?: number;
      subjectsAdded?: number;
      subjectsLinked?: number;
      totalSubjects?: number;
    };
  }>('POST', `/super-admin/education-systems/${systemId}/sync-subjects${query}`, {}, token);
}

export function syncGradeLevelSubjects(gradeLevelId: string, token: string, isAsync?: boolean) {
  const query = isAsync !== undefined ? `?async=${isAsync}` : '';
  return mutateJson<{
    success: boolean;
    async?: boolean;
    jobId?: string;
    message?: string;
    gradeLevelId?: string;
    gradeLevelName?: string;
    stats?: {
      subjectsProcessed?: number;
      classesUpdated?: number;
      subjectsAdded?: number;
      subjectsLinked?: number;
    };
  }>('POST', `/super-admin/grade-levels/${gradeLevelId}/sync-subjects${query}`, {}, token);
}

export function getSyncJobStatus(jobId: string, token: string) {
  return getJson<{
    id: string;
    type: 'SYSTEM_SYNC' | 'GRADE_LEVEL_SYNC';
    targetId: string;
    targetName: string;
    status: 'RUNNING' | 'COMPLETED' | 'FAILED';
    totalSubjects: number;
    completedSubjects: number;
    classesUpdated: number;
    subjectsAdded: number;
    subjectsLinked: number;
    startedAt: string;
    completedAt?: string;
    error?: string;
  }>(`/super-admin/sync-jobs/${jobId}`, token);
}

// ── Platform Report ───────────────────────────────────────────────────────────

export interface PlatformStats {
  totalClients: number;
  activeClients: number;
  trialClients: number;
  suspendedClients: number;
  totalStudents: number;
  totalStaff: number;
  totalRevenue: number;
  clientSummaries: Array<{
    id: string;
    name: string;
    slug: string;
    status: string;
    students: number;
    staff: number;
    lastLoginAt?: string;
    subscriptionEnd?: string;
  }>;
}

export function getPlatformStats(token: string) {
  return getJson<PlatformStats>("/super-admin/reports/platform", token);
}

// ── Profile Update (all user types) ──────────────────────────────────────────

export interface UpdateProfileDto {
  name?: string;
  currentPassword?: string;
  newPassword?: string;
  parentAltPhone?: string;
  parentEmail?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  pincode?: string;
  bloodGroup?: string;
  email?: string;
  phone?: string;
  msrId?: string;
}

export function updateProfile(token: string, dto: UpdateProfileDto) {
  return mutateJson<{ id: string; name: string }>("PATCH", "/auth/profile", dto, token);
}

export async function uploadProfilePhoto(
  token: string,
  file: File,
): Promise<{ id: string; photo: string; photoUrl: string | null }> {
  const formData = new FormData();
  formData.append("photo", file);

  const url = `${API_BASE}/auth/profile/photo`;
  try {
    const res = await fetch(url, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: "Upload failed" }));
      throw new Error(friendlyApiMessage(err, res.status));
    }

    return await res.json();
  } catch (error) {
    throw new Error(friendlyErrorMessage(error, "Could not upload your profile photo. Try again."));
  }
}

export async function deleteProfilePhoto(
  token: string,
): Promise<{ message: string; photo: null; photoUrl: null }> {
  const url = `${API_BASE}/auth/profile/photo`;
  try {
    const res = await fetch(url, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: "Delete failed" }));
      throw new Error(friendlyApiMessage(err, res.status));
    }

    return await res.json();
  } catch (error) {
    throw new Error(friendlyErrorMessage(error, "Could not remove your profile photo. Try again."));
  }
}

// Client-scoped log (for admin/committee viewing own logs)
export function getActivityLogs(
  clientId: string,
  token: string,
  params: { actorType?: string; action?: string; skip?: number; take?: number } = {},
) {
  const q = new URLSearchParams();
  if (params.actorType) q.set("actorType", params.actorType);
  if (params.action) q.set("action", params.action);
  if (params.skip) q.set("skip", String(params.skip));
  if (params.take) q.set("take", String(params.take));
  const qs = q.toString() ? `?${q}` : "";
  return getJson<{ data: ActivityLogItem[]; total: number }>(
    `/${clientId}/reports/activity-logs${qs}`,
    token,
  );
}

// ── Yearly Exams (Terms) ────────────────────────────────────────────────────

export interface YearlyExamSubjectOverride {
  maxMarks?: number;
  passMarks?: number;
  annualPassMarks?: number;
  gradeConfig?: Record<string, { min: number }>;
  [key: string]: any;
}

export type YearlyExamConfig = Record<string, Record<string, boolean | YearlyExamSubjectOverride>>;

// ── Exam Terms (formerly Yearly Exams) ──────────────────────────────────────

export interface ExamTermRecord {
  id: string;
  systemId: string;
  name: string;
  term?: string | null;
  config: YearlyExamConfig;
  createdAt: string;
  updatedAt: string;
}

// Backward-compatible alias
export type YearlyExamRecord = ExamTermRecord;

export function listEducationSystemExamTerms(systemId: string, token: string) {
  return getJson<{ data: ExamTermRecord[] }>(
    `/super-admin/education-systems/${systemId}/exam-terms`,
    token,
  );
}

export function createEducationSystemExamTerm(
  systemId: string,
  dto: { name: string; term?: string; config?: YearlyExamConfig },
  token: string,
) {
  return mutateJson<{ data: ExamTermRecord }>(
    "POST",
    `/super-admin/education-systems/${systemId}/exam-terms`,
    dto,
    token,
  );
}

export function updateEducationSystemExamTerm(
  termId: string,
  dto: { name?: string; term?: string; config?: YearlyExamConfig },
  token: string,
) {
  return mutateJson<{ data: ExamTermRecord }>(
    "PATCH",
    `/super-admin/exam-terms/${termId}`,
    dto,
    token,
  );
}

export function deleteEducationSystemExamTerm(termId: string, token: string) {
  return deleteJson(`/super-admin/exam-terms/${termId}`, token);
}

// Aliases for backward compatibility
export const listEducationSystemYearlyExams = listEducationSystemExamTerms;
export const createEducationSystemYearlyExam = createEducationSystemExamTerm;
export const updateEducationSystemYearlyExam = updateEducationSystemExamTerm;
export const deleteEducationSystemYearlyExam = deleteEducationSystemExamTerm;

// ── Usage Health & Adoption Intelligence ─────────────────────────────────────

export type UsagePeriodPreset = "today" | "yesterday" | "7d" | "14d" | "30d" | "60d" | "90d" | "custom";

export interface UsageTrendInfo {
  direction: "UP" | "DOWN" | "STABLE";
  deltaPct: number;
  alertLevel: "CRITICAL_DROP" | "WARNING_DROP" | "NONE";
  message: string;
}

export interface UsageHealthMetrics {
  attendance: {
    score: number;
    avgClassesPerDay: number;
    totalClasses: number;
    avgStudentsMarkedPerDay: number;
    lastDate: string | null;
    trend: UsageTrendInfo;
    status: "HIGH" | "MED" | "LOW";
  };
  ibadah: {
    score: number;
    avgStudentsPerDay: number;
    uniqueStudentsInPeriod: number;
    totalStudents: number;
    lastDate: string | null;
    trend: UsageTrendInfo;
    status: "HIGH" | "MED" | "LOW";
  };
  homework: {
    score: number;
    classesWithHomework: number;
    totalClasses: number;
    totalAssignments: number;
    trend: UsageTrendInfo;
    status: "HIGH" | "MED" | "LOW";
  };
  classTests: {
    score: number;
    classesWithTests: number;
    totalClasses: number;
    totalTestsRunning: number;
    trend: UsageTrendInfo;
    status: "HIGH" | "MED" | "LOW";
  };
  logins: {
    score: number;
    avgDailyUniqueLogins: number;
    uniqueUsersInPeriod: number;
    totalPossible: number;
    breakdown: {
      teachers: number;
      totalTeachers: number;
      parents: number;
      totalParents: number;
      admins: number;
    };
    lastLoginAt: string | null;
    isLoginEnabled: boolean;
    trend: UsageTrendInfo;
    status: "FREQUENT" | "RECENT" | "INACTIVE" | "DISABLED";
  };
  diary?: {
    classesWithDiary: number;
    totalEntries: number;
  };
}

export interface UsageHealthScoring {
  overallScore: number;
  prevOverallScore: number;
  trend: UsageTrendInfo;
  healthTier: "HEALTHY" | "MODERATE" | "AT_RISK" | "DORMANT";
  recommendation: string;
  priorityAction: string;
}

export interface UsageHealthClientItem {
  id: string;
  name: string;
  slug: string;
  arabicName?: string;
  city?: string;
  state?: string;
  status: string;
  createdAt: string;
  lastLoginAt?: string;
  attendanceMode: string;
  isLoginEnabled?: boolean;
  assigneeId?: string | null;
  assignee?: { id: string; name: string; username: string; role?: string } | null;
  counts: {
    students: number;
    classes: number;
    teachers: number;
    parents: number;
    possibleLogins: number;
  };
  workingDays: number;
  allHolidaysInPeriod: boolean;
  metrics: UsageHealthMetrics;
  scoring: UsageHealthScoring;
}

export interface UsageHealthSummary {
  totalClientsInScope: number;
  avgOverallScore: number;
  avgIbadahScore: number;
  avgAttendanceScore: number;
  avgHomeworkScore: number;
  avgClassTestScore: number;
  avgLoginScore: number;
  trends?: {
    overall: UsageTrendInfo;
    attendance: UsageTrendInfo;
    ibadah: UsageTrendInfo;
    homework: UsageTrendInfo;
    classTests: UsageTrendInfo;
    logins: UsageTrendInfo;
  };
  totalAvgIbadahStudents: number;
  totalStudentsInScope: number;
  totalAvgAttClasses: number;
  totalClassesInScope: number;
  totalHwClasses: number;
  totalTestClasses: number;
  totalAvgDailyLogins: number;
  totalPossibleLogins: number;
  healthyCount: number;
  moderateCount: number;
  atRiskCount: number;
  dormantCount: number;
  droppingCount: number;
  totalUnassignedCount: number;
  totalMadrasasCount: number;
}

export interface UsageHealthResponse {
  period: {
    preset: UsagePeriodPreset;
    from: string;
    to: string;
    days: number;
    comparisonLabel?: string;
  };
  data: UsageHealthClientItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  summary: UsageHealthSummary;
}

export interface UsageHealthQueryParams {
  page?: number;
  limit?: number;
  assigneeId?: string;
  search?: string;
  tier?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  period?: UsagePeriodPreset;
  from?: string;
  to?: string;
  refresh?: boolean;
}

export function getUsageHealth(params: UsageHealthQueryParams, token: string) {
  const query = new URLSearchParams();
  if (params.page !== undefined) query.set("page", String(params.page));
  if (params.limit !== undefined) query.set("limit", String(params.limit));
  if (params.assigneeId !== undefined) query.set("assigneeId", params.assigneeId);
  if (params.search) query.set("search", params.search);
  if (params.tier) query.set("tier", params.tier);
  if (params.sortBy) query.set("sortBy", params.sortBy);
  if (params.sortOrder) query.set("sortOrder", params.sortOrder);
  if (params.period) query.set("period", params.period);
  if (params.from) query.set("from", params.from);
  if (params.to) query.set("to", params.to);
  if (params.refresh) query.set("refresh", "true");

  const qs = query.toString();
  return getJson<UsageHealthResponse>(`/super-admin/usage-health${qs ? `?${qs}` : ""}`, token);
}

// ── Per-Madrasa Global & Class-wise Analytics ─────────────────────────────────

export interface MadrasaGlobalDayPoint {
  date: string;
  label: string;
  isHoliday: boolean;
  overallScore: number;
  attendancePct: number;
  attendanceClasses: number;
  totalClasses: number;
  ibadahPct: number;
  ibadahStudents: number;
  totalStudents: number;
  homeworkPct: number;
  homeworkClasses: number;
  classTestPct: number;
  testClasses: number;
  loginPct: number;
  uniqueLogins: number;
  totalPossibleLogins: number;
}

export interface MadrasaClassDayPoint {
  date: string;
  label: string;
  isHoliday: boolean;
  overallScore: number;
  attendancePct: number;
  attendanceStudents: number;
  ibadahPct: number;
  ibadahStudents: number;
  homeworkPct: number;
  homeworkCount: number;
  classTestPct: number;
  classTestCount: number;
}

export interface MadrasaClassAnalyticsItem {
  id: string;
  name: string;
  studentCount: number;
  classTeacherName: string | null;
  summary: {
    overallScore: number;
    attendancePct: number;
    ibadahPct: number;
    homeworkDaysPct: number;
    classTestDaysPct: number;
    totalHomeworkCount: number;
    hasRunningClassTest: boolean;
  };
  trends: {
    overall: UsageTrendInfo;
    attendance: UsageTrendInfo;
    ibadah: UsageTrendInfo;
    homework: UsageTrendInfo;
    classTests: UsageTrendInfo;
  };
  dailySeries: MadrasaClassDayPoint[];
}

export interface MadrasaDropAlert {
  scope: "GLOBAL" | "CLASS";
  targetName: string;
  criterion: string;
  deltaPct: number;
  alertLevel: "CRITICAL_DROP" | "WARNING_DROP";
  message: string;
}

export interface MadrasaAnalyticsResponse {
  client: {
    id: string;
    name: string;
    slug: string;
    city?: string;
    state?: string;
    status: string;
    isLoginEnabled: boolean;
    assignee?: { id: string; name: string; role: string } | null;
    counts: {
      students: number;
      classes: number;
      teachers: number;
      parents: number;
      possibleLogins: number;
    };
  };
  period: {
    preset: UsagePeriodPreset;
    from: string;
    to: string;
    days: number;
    workingDays: number;
  };
  global: {
    summary: {
      overallScore: number;
      attendancePct: number;
      ibadahPct: number;
      homeworkPct: number;
      classTestPct: number;
      loginPct: number;
    };
    trends: {
      overall: UsageTrendInfo;
      attendance: UsageTrendInfo;
      ibadah: UsageTrendInfo;
      homework: UsageTrendInfo;
      classTests: UsageTrendInfo;
      logins: UsageTrendInfo;
    };
    dailySeries: MadrasaGlobalDayPoint[];
  };
  classes: MadrasaClassAnalyticsItem[];
  dropAlerts: MadrasaDropAlert[];
}

export function getMadrasaUsageAnalytics(
  clientId: string,
  params: { period?: UsagePeriodPreset; from?: string; to?: string; refresh?: boolean },
  token: string,
) {
  const query = new URLSearchParams();
  if (params.period) query.set("period", params.period);
  if (params.from) query.set("from", params.from);
  if (params.to) query.set("to", params.to);
  if (params.refresh) query.set("refresh", "true");
  const qs = query.toString();
  return getJson<MadrasaAnalyticsResponse>(
    `/super-admin/usage-health/${clientId}/analytics${qs ? `?${qs}` : ""}`,
    token,
  );
}

// ── Dashboard Least Performing Assigned Madrasas (3d) ────────────────────────

export interface LeastPerformingMadrasaItem {
  id: string;
  name: string;
  slug: string;
  city?: string | null;
  status: string;
  overallScore: number;
  trend: UsageTrendInfo;
  attendance: { score: number; avgClassesPerDay: number; totalClasses: number };
  ibadah: { score: number; avgStudentsPerDay: number; totalStudents: number };
  logins: { uniqueUsersInPeriod: number; totalPossible: number };
  reasons: string[];
}

export function getLeastPerformingAssignedMadrasas(token: string) {
  return getJson<{ data: LeastPerformingMadrasaItem[]; totalAssigned: number; periodDays: number }>(
    "/super-admin/dashboard/least-performing",
    token,
  );
}

// ── Dashboard Trends: Single Multi-Line Chart Grouped by Partners ───────────

export type PerformanceTabKey =
  | "overall"
  | "attendance"
  | "ibadah"
  | "logins"
  | "homework"
  | "classTests";

export interface PartnerLineMeta {
  assigneeId: string;
  name: string;
  role: string | null;
  isMe: boolean;
  madrasaCount: number;
  averages: Record<PerformanceTabKey, number>;
}

export interface PartnerSeriesPoint {
  date: string;
  label: string;
  overall: Record<string, number>;
  attendance: Record<string, number>;
  ibadah: Record<string, number>;
  logins: Record<string, number>;
  homework: Record<string, number>;
  classTests: Record<string, number>;
}

export interface DashboardPartnerTrendsResponse {
  period: {
    preset: UsagePeriodPreset;
    from: string;
    to: string;
    days: number;
  };
  partners: PartnerLineMeta[];
  series: PartnerSeriesPoint[];
}

export function getDashboardPartnerTrends(
  token: string,
  period: UsagePeriodPreset = "7d",
  refresh = false,
) {
  return getJson<DashboardPartnerTrendsResponse>(
    `/super-admin/dashboard/partner-trends?period=${period}${refresh ? "&refresh=true" : ""}`,
    token,
  );
}

