import { Suspense, useEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import PwaRegister from "../components/PwaRegister";
import PwaInstallBanner from "../components/PwaInstallBanner";
import { ErrorBoundary } from "../components/ErrorBoundary";
import { lazyWithRetry as lazy } from "@/lib/lazy-with-retry";
import { initPersistentStorage, saveTenantSlug } from "@/lib/slug-storage";
import { Toaster } from "sonner";
import { getTenantSlugFromPath, getRoleFromPath } from "@/lib/tenant-routing";

// ── TWA Landing ───────────────────────────────────────────────────────────────
const TwaLandingPage = lazy(() => import("../app/twa/page"));
const TenantAdminLoginPage = lazy(
  () => import("../app/m/[slug]/admin/login/page"),
);
const TenantTeacherLoginPage = lazy(
  () => import("../app/m/[slug]/teacher/login/page"),
);
const TenantParentLoginPage = lazy(
  () => import("../app/m/[slug]/parent/login/page"),
);
const TenantCommitteeLoginPage = lazy(
  () => import("../app/m/[slug]/committee/login/page"),
);
const TeacherOAuthAuthorizePage = lazy(
  () => import("../app/oauth/authorize/page"),
);

// ── Admin ─────────────────────────────────────────────────────────────────────
const AdminAbsentPage = lazy(() => import("../app/admin/absent/page"));
const AdminAcademicYearPage = lazy(
  () => import("../app/admin/academic-year/page"),
);
const AdminAttendancePage = lazy(() => import("../app/admin/attendance/page"));
const AdminBestPerformancePage = lazy(
  () => import("../app/admin/best-performance/page"),
);
const AdminLeaveRequestsPage = lazy(
  () => import("../app/admin/leave-requests/page"),
);
const AdminClassesPage = lazy(() => import("../app/admin/classes/page"));
const AdminConfigPage = lazy(() => import("../app/admin/config/page"));
const AdminClassReportPage = lazy(
  () => import("../app/admin/exams/class-report/page"),
);
const AdminExamConfigPage = lazy(
  () => import("../app/admin/exams/config/page"),
);
const AdminExamsPage = lazy(() => import("../app/admin/exams/page"));
const AdminFeesPage = lazy(() => import("../app/admin/fees/page"));
const AdminFeesTypesPage = lazy(() => import("../app/admin/fees/types/page"));
const AdminFeesPaidPage = lazy(() => import("../app/admin/fees/paid/page"));
const AdminFeesUnpaidPage = lazy(() => import("../app/admin/fees/unpaid/page"));
const AdminIbadahConfigPage = lazy(
  () => import("../app/admin/ibadah-config/page"),
);
const AdminIbadahPage = lazy(() => import("../app/admin/ibadah/page"));
const AdminLogsPage = lazy(() => import("../app/admin/logs/page"));
const AdminMadrasasPage = lazy(() => import("../app/admin/madrasas/page"));
const AdminNotificationsPage = lazy(
  () => import("../app/admin/notifications/page"),
);
const AdminHolidaysPage = lazy(() => import("../app/admin/holidays/page"));
const AdminOtherPaymentsPage = lazy(
  () => import("../app/admin/other-payments/page"),
);
const AdminDashboard = lazy(() => import("../app/admin/page"));
const AdminPlatformReportsPage = lazy(
  () => import("../app/admin/platform-reports/page"),
);
const AdminGlobalClassSubjectsPage = lazy(
  () => import("../app/admin/global-class-subjects/page"),
);
const AdminSocialFramesPage = lazy(
  () => import("../app/admin/social-frames/page"),
);
const AdminPostersPage = lazy(() => import("../app/admin/posters/page"));
const AdminPresentPage = lazy(() => import("../app/admin/present/page"));
const AdminProfilePage = lazy(() => import("../app/admin/profile/page"));
const SuperAdminIbadahPage = lazy(
  () => import("../app/super-admin/ibadah/page"),
);
const SuperAdminLoginPage = lazy(() => import("../app/super-admin/login/page"));
const CommitteeProfilePage = lazy(
  () => import("../app/committee/profile/page"),
);
const ParentProfilePage = lazy(() => import("../app/parent/profile/page"));
const TeacherProfilePage = lazy(() => import("../app/teacher/profile/page"));
const ParentStudentProfile = lazy(() => import("../app/parent/students/page"));
const AdminReportsPage = lazy(() => import("../app/admin/reports/page"));
const AdminStudentDetailPage = lazy(
  () => import("../app/admin/students/[id]/page"),
);
const AdminStudentsPage = lazy(() => import("../app/admin/students/page"));
const AdminSubjectsPage = lazy(() => import("../app/admin/subjects/page"));
const AdminSuperUsersPage = lazy(() => import("../app/admin/super-users/page"));
const AdminUsageHealthPage = lazy(
  () => import("../app/admin/usage-health/page"),
);
const AdminUsageHealthDetailPage = lazy(
  () => import("../app/admin/usage-health/[clientId]/page"),
);
const AdminTeachersPage = lazy(() => import("../app/admin/teachers/page"));
const AdminTeacherAttendancePage = lazy(
  () => import("../app/admin/teacher-attendance/page"),
);
const AdminClassTestsPage = lazy(
  () => import("../app/admin/exams/class-test/page"),
);

// ── CRM Platform Modules ──────────────────────────────────────────────────────
// Temporarily disabled old CRM lazy imports (only Districts Catalog & CRM-AI Beta are active)
// const OperationsDashboard = lazy(() => import("../app/admin/crm/operations"));
// const CrmLeadsPage = lazy(() => import("../app/admin/crm/leads"));
// const SupportDashboard = lazy(() => import("../app/admin/crm/support"));
// const CommissionsDashboard = lazy(() => import("../app/admin/crm/commissions"));
// const RenewalsDashboard = lazy(() => import("../app/admin/crm/renewals"));
const DistrictsPage = lazy(() => import("../app/admin/crm/districts"));
// const ExpensesPage = lazy(() => import("../app/admin/crm/expenses"));

// ── CRM-AI (Beta) Standalone Facility ──────────────────────────────────────────
import CrmAiIndexPage from "../app/admin/crm-ai/page";
import CrmAiLeadsPage from "../app/admin/crm-ai/leads";
import CrmAiWhatsAppPage from "../app/admin/crm-ai/whatsapp";
import CrmAiCampaignsPage from "../app/admin/crm-ai/campaigns";
import CrmAiUnansweredPage from "../app/admin/crm-ai/unanswered";
// ClassReportPage is role-agnostic; teacher route reuses the same component
const TeacherClassReportPage = AdminClassReportPage;

// ── Teacher ───────────────────────────────────────────────────────────────────
const TeacherAbsentPage = lazy(() => import("../app/teacher/absent/page"));
const TeacherAttendancePage = lazy(
  () => import("../app/teacher/attendance/page"),
);
const TeacherLeaveRequestsPage = lazy(
  () => import("../app/teacher/leave-requests/page"),
);
const TeacherCheckinPage = lazy(() => import("../app/teacher/checkin/page"));
const TeacherDiaryPage = lazy(() => import("../app/teacher/diary/page"));
const TeacherClassTestsPage = lazy(
  () => import("../app/teacher/exams/class-test/page"),
);
const TeacherExamsPage = lazy(() => import("../app/teacher/exams/page"));
const TeacherHomeworkPage = lazy(() => import("../app/teacher/homework/page"));
const TeacherIbadahPage = lazy(() => import("../app/teacher/ibadah/page"));
const TeacherNotificationsPage = lazy(
  () => import("../app/teacher/notifications/page"),
);
const TeacherDashboard = lazy(() => import("../app/teacher/page"));
const TeacherFeesPage = lazy(() => import("../app/teacher/fees/page"));
const TeacherBestPerformancePage = lazy(
  () => import("../app/teacher/best-performance/page"),
);
const TeacherIndividualReportPage = lazy(
  () => import("../app/teacher/reports/individual/page"),
);
const TeacherPresentPage = lazy(() => import("../app/teacher/present/page"));
const TeacherSocialFramesPage = lazy(
  () => import("../app/teacher/social-frames/page"),
);
const TeacherSocialFrameViewPage = lazy(
  () => import("../app/teacher/social-frames/[id]/page"),
);

// ── Parent ────────────────────────────────────────────────────────────────────
const ParentAttendancePage = lazy(
  () => import("../app/parent/attendance/page"),
);
const ParentLeaveRequestsPage = lazy(
  () => import("../app/parent/leave-requests/page"),
);
const ParentDiaryPage = lazy(() => import("../app/parent/diary/page"));
const ParentFeesPage = lazy(() => import("../app/parent/fees/page"));
const ParentHomeworkPage = lazy(() => import("../app/parent/homework/page"));
const ParentIbadahPage = lazy(() => import("../app/parent/ibadah/page"));
const ParentNotificationsPage = lazy(
  () => import("../app/parent/notifications/page"),
);
const ParentDashboard = lazy(() => import("../app/parent/page"));
const ParentIdCardsPage = lazy(() => import("../app/parent/id-cards/page"));
const ParentResultsPage = lazy(() => import("../app/parent/results/page"));
const ParentBestPerformancePage = lazy(
  () => import("../app/parent/best-performance/page"),
);
const ParentSocialFramesPage = lazy(
  () => import("../app/parent/social-frames/page"),
);
const ParentSocialFrameViewPage = lazy(
  () => import("../app/parent/social-frames/[id]/page"),
);

// ── Committee ─────────────────────────────────────────────────────────────────
const IDCardsPage = lazy(() => import("../app/admin/id-cards/page"));
const CommitteeAnnouncementsPage = lazy(
  () => import("../app/committee/announcements/page"),
);
const CommitteeAttendancePage = lazy(
  () => import("../app/committee/attendance/page"),
);
const CommitteeFinancePage = lazy(
  () => import("../app/committee/finance/page"),
);
const CommitteeDashboard = lazy(() => import("../app/committee/page"));
const CommitteeReportsPage = lazy(
  () => import("../app/committee/reports/page"),
);
const CommitteeStudentsPage = lazy(
  () => import("../app/committee/students/page"),
);
const CommitteeTeacherAttendancePage = lazy(
  () => import("../app/committee/teacher-attendance/page"),
);
const CommitteeBestPerformancePage = lazy(
  () => import("../app/committee/best-performance/page"),
);
const CommitteeIndividualReportPage = lazy(
  () => import("../app/committee/reports/individual/page"),
);

export default function App() {
  const location = useLocation();

  useEffect(() => {
    initPersistentStorage();
  }, []);

  useEffect(() => {
    const slug = getTenantSlugFromPath(location.pathname);
    const role = getRoleFromPath(location.pathname);
    if (slug) {
      saveTenantSlug(slug, role);
    }
  }, [location.pathname]);

  return (
    <>
      <Toaster position="top-right" richColors closeButton />
      <PwaRegister />
      <PwaInstallBanner />
      <ErrorBoundary resetKey={location.pathname}>
        <Suspense
          fallback={
            <div
              className="grid min-h-[50vh] place-items-center text-sm text-muted-foreground"
              role="status"
            >
              Loading page…
            </div>
          }
        >
          <Routes>
          {/* TWA Landing */}
          <Route path="/" element={<TwaLandingPage />} />
          <Route path="/twa" element={<TwaLandingPage />} />
          <Route
            path="/oauth/authorize"
            element={<TeacherOAuthAuthorizePage />}
          />
          <Route
            path="/teacher/oauth/authorize"
            element={<TeacherOAuthAuthorizePage />}
          />
          <Route
            path="/m/:slug/teacher/oauth/authorize"
            element={<TeacherOAuthAuthorizePage />}
          />
          <Route
            path="/m/:slug/admin/login"
            element={<TenantAdminLoginPage />}
          />
          <Route
            path="/m/:slug/teacher/login"
            element={<TenantTeacherLoginPage />}
          />
          <Route
            path="/m/:slug/parent/login"
            element={<TenantParentLoginPage />}
          />
          <Route
            path="/m/:slug/committee/login"
            element={<TenantCommitteeLoginPage />}
          />

          {/* Admin — bare paths kept for super-admin platform view */}
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/students" element={<AdminStudentsPage />} />
          <Route
            path="/admin/students/:id"
            element={<AdminStudentDetailPage />}
          />
          <Route path="/admin/attendance" element={<AdminAttendancePage />} />
          <Route
            path="/admin/leave-requests"
            element={<AdminLeaveRequestsPage />}
          />
          <Route path="/admin/present" element={<AdminPresentPage />} />
          <Route path="/admin/absent" element={<AdminAbsentPage />} />
          <Route path="/admin/fees" element={<AdminFeesPage />} />
          <Route path="/admin/fees/types" element={<AdminFeesTypesPage />} />
          <Route path="/admin/fees/paid" element={<AdminFeesPaidPage />} />
          <Route path="/admin/fees/unpaid" element={<AdminFeesUnpaidPage />} />
          <Route
            path="/admin/other-payments"
            element={<AdminOtherPaymentsPage />}
          />
          <Route
            path="/admin/academic-year"
            element={<AdminAcademicYearPage />}
          />
          <Route path="/admin/classes" element={<AdminClassesPage />} />
          <Route path="/admin/subjects" element={<AdminSubjectsPage />} />
          <Route path="/admin/teachers" element={<AdminTeachersPage />} />
          <Route
            path="/admin/teacher-attendance"
            element={<AdminTeacherAttendancePage />}
          />
          <Route path="/admin/exams" element={<AdminExamsPage />} />
          <Route
            path="/admin/exams/class-test"
            element={<AdminClassTestsPage />}
          />
          <Route
            path="/admin/exams/class-report"
            element={<AdminClassReportPage />}
          />
          <Route path="/admin/exams/config" element={<AdminExamConfigPage />} />
          <Route
            path="/admin/notifications"
            element={<AdminNotificationsPage />}
          />
          <Route path="/admin/holidays" element={<AdminHolidaysPage />} />
          <Route path="/admin/reports" element={<AdminReportsPage />} />
          <Route path="/admin/config" element={<AdminConfigPage />} />
          <Route path="/admin/ibadah" element={<AdminIbadahPage />} />
          <Route
            path="/admin/ibadah-config"
            element={<AdminIbadahConfigPage />}
          />
          <Route path="/admin/id-cards" element={<IDCardsPage />} />
          <Route
            path="/admin/social-frames"
            element={<AdminSocialFramesPage />}
          />
          <Route path="/admin/posters" element={<AdminPostersPage />} />
          <Route path="/admin/logs" element={<AdminLogsPage />} />
          <Route
            path="/admin/best-performance"
            element={<AdminBestPerformancePage />}
          />

          {/* Super Admin platform routes */}
          <Route path="/admin/madrasas" element={<AdminMadrasasPage />} />
          <Route
            path="/admin/usage-health"
            element={<AdminUsageHealthPage />}
          />
          <Route
            path="/admin/usage-health/:clientId"
            element={<AdminUsageHealthDetailPage />}
          />
          <Route
            path="/admin/madrasas/usage"
            element={<AdminUsageHealthPage />}
          />
          <Route path="/admin/super-users" element={<AdminSuperUsersPage />} />
          <Route
            path="/admin/platform-reports"
            element={<AdminPlatformReportsPage />}
          />
          <Route
            path="/admin/global-class-subjects"
            element={<AdminGlobalClassSubjectsPage />}
          />
          {/* Temporarily disabled old CRM routes (only Districts Catalog & CRM-AI Beta are active)
          <Route path="/admin/crm" element={<OperationsDashboard />} />
          <Route
            path="/admin/crm/operations"
            element={<OperationsDashboard />}
          />
          <Route path="/admin/crm/leads" element={<CrmLeadsPage />} />
          <Route path="/admin/crm/support" element={<SupportDashboard />} />
          <Route
            path="/admin/crm/commissions"
            element={<CommissionsDashboard />}
          />
          <Route path="/admin/crm/renewals" element={<RenewalsDashboard />} />
          <Route path="/admin/crm/expenses" element={<ExpensesPage />} />
          */}
          <Route path="/admin/crm/districts" element={<DistrictsPage />} />

          {/* CRM-AI (Beta) Standalone Facility */}
          <Route path="/admin/crm-ai" element={<CrmAiIndexPage />} />
          <Route path="/admin/crm-ai/leads" element={<CrmAiLeadsPage />} />
          <Route
            path="/admin/crm-ai/whatsapp"
            element={<CrmAiWhatsAppPage />}
          />
          <Route
            path="/admin/crm-ai/campaigns"
            element={<CrmAiCampaignsPage />}
          />
          <Route
            path="/admin/crm-ai/unanswered"
            element={<CrmAiUnansweredPage />}
          />
          <Route path="/admin/profile" element={<AdminProfilePage />} />

          {/* Super Admin (legacy /super-admin/* paths) */}
          <Route path="/super-admin/login" element={<SuperAdminLoginPage />} />
          <Route
            path="/super-admin/ibadah"
            element={<SuperAdminIbadahPage />}
          />

          {/* Profile for all roles */}
          <Route path="/teacher/profile" element={<TeacherProfilePage />} />
          <Route path="/parent/profile" element={<ParentProfilePage />} />
          <Route path="/committee/profile" element={<CommitteeProfilePage />} />

          {/* Slug-prefixed profile routes */}
          <Route path="/m/:slug/admin/profile" element={<AdminProfilePage />} />
          <Route
            path="/m/:slug/teacher/profile"
            element={<TeacherProfilePage />}
          />
          <Route
            path="/m/:slug/parent/profile"
            element={<ParentProfilePage />}
          />
          <Route
            path="/m/:slug/committee/profile"
            element={<CommitteeProfilePage />}
          />

          {/* Admin — slug-prefixed (CLIENT_ADMIN + super-admin viewing a madrasa) */}
          <Route path="/m/:slug/admin" element={<AdminDashboard />} />
          <Route
            path="/m/:slug/admin/students"
            element={<AdminStudentsPage />}
          />
          <Route
            path="/m/:slug/admin/students/:id"
            element={<AdminStudentDetailPage />}
          />
          <Route
            path="/m/:slug/admin/attendance"
            element={<AdminAttendancePage />}
          />
          <Route
            path="/m/:slug/admin/leave-requests"
            element={<AdminLeaveRequestsPage />}
          />
          <Route path="/m/:slug/admin/present" element={<AdminPresentPage />} />
          <Route path="/m/:slug/admin/absent" element={<AdminAbsentPage />} />
          <Route path="/m/:slug/admin/fees" element={<AdminFeesPage />} />
          <Route
            path="/m/:slug/admin/fees/types"
            element={<AdminFeesTypesPage />}
          />
          <Route
            path="/m/:slug/admin/fees/paid"
            element={<AdminFeesPaidPage />}
          />
          <Route
            path="/m/:slug/admin/fees/unpaid"
            element={<AdminFeesUnpaidPage />}
          />
          <Route
            path="/m/:slug/admin/other-payments"
            element={<AdminOtherPaymentsPage />}
          />
          <Route
            path="/m/:slug/admin/academic-year"
            element={<AdminAcademicYearPage />}
          />
          <Route path="/m/:slug/admin/classes" element={<AdminClassesPage />} />
          <Route
            path="/m/:slug/admin/subjects"
            element={<AdminSubjectsPage />}
          />
          <Route
            path="/m/:slug/admin/teachers"
            element={<AdminTeachersPage />}
          />
          <Route
            path="/m/:slug/admin/teacher-attendance"
            element={<AdminTeacherAttendancePage />}
          />
          <Route path="/m/:slug/admin/exams" element={<AdminExamsPage />} />
          <Route
            path="/m/:slug/admin/exams/class-test"
            element={<AdminClassTestsPage />}
          />
          <Route
            path="/m/:slug/admin/exams/class-report"
            element={<AdminClassReportPage />}
          />
          <Route
            path="/m/:slug/admin/exams/config"
            element={<AdminExamConfigPage />}
          />
          <Route
            path="/m/:slug/admin/notifications"
            element={<AdminNotificationsPage />}
          />
          <Route
            path="/m/:slug/admin/holidays"
            element={<AdminHolidaysPage />}
          />
          <Route path="/m/:slug/admin/reports" element={<AdminReportsPage />} />
          <Route path="/m/:slug/admin/ibadah" element={<AdminIbadahPage />} />
          <Route
            path="/m/:slug/admin/ibadah-config"
            element={<AdminIbadahConfigPage />}
          />
          <Route path="/m/:slug/admin/config" element={<AdminConfigPage />} />
          <Route path="/m/:slug/admin/id-cards" element={<IDCardsPage />} />
          <Route
            path="/m/:slug/admin/social-frames"
            element={<AdminSocialFramesPage />}
          />
          <Route path="/m/:slug/admin/posters" element={<AdminPostersPage />} />

          <Route path="/m/:slug/admin/logs" element={<AdminLogsPage />} />
          <Route
            path="/m/:slug/admin/best-performance"
            element={<AdminBestPerformancePage />}
          />

          {/* Teacher */}
          <Route path="/teacher" element={<TeacherDashboard />} />
          <Route path="/teacher/checkin" element={<TeacherCheckinPage />} />
          <Route
            path="/teacher/attendance"
            element={<TeacherAttendancePage />}
          />
          <Route
            path="/teacher/leave-requests"
            element={<TeacherLeaveRequestsPage />}
          />
          <Route path="/teacher/present" element={<TeacherPresentPage />} />
          <Route path="/teacher/absent" element={<TeacherAbsentPage />} />
          <Route path="/teacher/homework" element={<TeacherHomeworkPage />} />
          <Route path="/teacher/diary" element={<TeacherDiaryPage />} />
          <Route path="/teacher/ibadah" element={<TeacherIbadahPage />} />
          <Route path="/teacher/fees" element={<TeacherFeesPage />} />
          <Route path="/teacher/exams" element={<TeacherExamsPage />} />
          <Route
            path="/teacher/exams/class-test"
            element={<TeacherClassTestsPage />}
          />
          <Route
            path="/teacher/exams/class-report"
            element={<TeacherClassReportPage />}
          />
          <Route
            path="/teacher/notifications"
            element={<TeacherNotificationsPage />}
          />
          <Route
            path="/teacher/performance"
            element={<TeacherBestPerformancePage />}
          />
          <Route
            path="/teacher/best-performance"
            element={<TeacherBestPerformancePage />}
          />
          <Route
            path="/teacher/reports/individual"
            element={<TeacherIndividualReportPage />}
          />
          <Route
            path="/teacher/social-frames"
            element={<TeacherSocialFramesPage />}
          />
          <Route
            path="/teacher/social-frames/:id"
            element={<TeacherSocialFrameViewPage />}
          />

          {/* Teacher — slug-prefixed */}
          <Route path="/m/:slug/teacher" element={<TeacherDashboard />} />
          <Route
            path="/m/:slug/teacher/checkin"
            element={<TeacherCheckinPage />}
          />
          <Route
            path="/m/:slug/teacher/attendance"
            element={<TeacherAttendancePage />}
          />
          <Route
            path="/m/:slug/teacher/leave-requests"
            element={<TeacherLeaveRequestsPage />}
          />
          <Route
            path="/m/:slug/teacher/present"
            element={<TeacherPresentPage />}
          />
          <Route
            path="/m/:slug/teacher/absent"
            element={<TeacherAbsentPage />}
          />
          <Route
            path="/m/:slug/teacher/homework"
            element={<TeacherHomeworkPage />}
          />
          <Route path="/m/:slug/teacher/diary" element={<TeacherDiaryPage />} />
          <Route
            path="/m/:slug/teacher/ibadah"
            element={<TeacherIbadahPage />}
          />
          <Route path="/m/:slug/teacher/fees" element={<TeacherFeesPage />} />
          <Route path="/m/:slug/teacher/exams" element={<TeacherExamsPage />} />
          <Route
            path="/m/:slug/teacher/exams/class-test"
            element={<TeacherClassTestsPage />}
          />
          <Route
            path="/m/:slug/teacher/exams/class-report"
            element={<TeacherClassReportPage />}
          />
          <Route
            path="/m/:slug/teacher/notifications"
            element={<TeacherNotificationsPage />}
          />
          <Route
            path="/m/:slug/teacher/performance"
            element={<TeacherBestPerformancePage />}
          />
          <Route
            path="/m/:slug/teacher/best-performance"
            element={<TeacherBestPerformancePage />}
          />
          <Route
            path="/m/:slug/teacher/reports/individual"
            element={<TeacherIndividualReportPage />}
          />
          <Route
            path="/m/:slug/teacher/social-frames"
            element={<TeacherSocialFramesPage />}
          />
          <Route
            path="/m/:slug/teacher/social-frames/:id"
            element={<TeacherSocialFrameViewPage />}
          />

          {/* Parent */}
          <Route path="/parent" element={<ParentDashboard />} />
          <Route path="/parent/students" element={<ParentStudentProfile />} />
          <Route path="/parent/attendance" element={<ParentAttendancePage />} />
          <Route
            path="/parent/leave-requests"
            element={<ParentLeaveRequestsPage />}
          />
          <Route path="/parent/fees" element={<ParentFeesPage />} />
          <Route path="/parent/id-cards" element={<ParentIdCardsPage />} />
          <Route path="/parent/homework" element={<ParentHomeworkPage />} />
          <Route path="/parent/ibadah" element={<ParentIbadahPage />} />
          <Route path="/parent/results" element={<ParentResultsPage />} />
          <Route
            path="/parent/notifications"
            element={<ParentNotificationsPage />}
          />
          <Route
            path="/parent/best-performance"
            element={<ParentBestPerformancePage />}
          />
          <Route path="/parent/diary" element={<ParentDiaryPage />} />
          <Route
            path="/parent/social-frames"
            element={<ParentSocialFramesPage />}
          />
          <Route
            path="/parent/social-frames/:id"
            element={<ParentSocialFrameViewPage />}
          />
          <Route
            path="/parent/best-performance"
            element={<ParentBestPerformancePage />}
          />

          {/* Parent — slug-prefixed */}
          <Route path="/m/:slug/parent" element={<ParentDashboard />} />
          <Route
            path="/m/:slug/parent/students"
            element={<ParentStudentProfile />}
          />
          <Route
            path="/m/:slug/parent/attendance"
            element={<ParentAttendancePage />}
          />
          <Route
            path="/m/:slug/parent/leave-requests"
            element={<ParentLeaveRequestsPage />}
          />
          <Route path="/m/:slug/parent/fees" element={<ParentFeesPage />} />
          <Route
            path="/m/:slug/parent/id-cards"
            element={<ParentIdCardsPage />}
          />
          <Route
            path="/m/:slug/parent/homework"
            element={<ParentHomeworkPage />}
          />
          <Route path="/m/:slug/parent/ibadah" element={<ParentIbadahPage />} />
          <Route
            path="/m/:slug/parent/results"
            element={<ParentResultsPage />}
          />
          <Route
            path="/m/:slug/parent/notifications"
            element={<ParentNotificationsPage />}
          />
          <Route
            path="/m/:slug/parent/best-performance"
            element={<ParentBestPerformancePage />}
          />
          <Route path="/m/:slug/parent/diary" element={<ParentDiaryPage />} />
          <Route
            path="/m/:slug/parent/social-frames"
            element={<ParentSocialFramesPage />}
          />
          <Route
            path="/m/:slug/parent/social-frames/:id"
            element={<ParentSocialFrameViewPage />}
          />

          {/* Committee */}
          <Route path="/committee" element={<CommitteeDashboard />} />
          <Route
            path="/committee/attendance"
            element={<CommitteeAttendancePage />}
          />
          <Route path="/committee/finance" element={<CommitteeFinancePage />} />
          <Route
            path="/committee/students"
            element={<CommitteeStudentsPage />}
          />
          <Route
            path="/committee/announcements"
            element={<CommitteeAnnouncementsPage />}
          />
          <Route path="/committee/reports" element={<CommitteeReportsPage />} />
          <Route
            path="/committee/reports/individual"
            element={<CommitteeIndividualReportPage />}
          />
          <Route
            path="/committee/teacher-attendance"
            element={<CommitteeTeacherAttendancePage />}
          />
          <Route
            path="/committee/best-performance"
            element={<CommitteeBestPerformancePage />}
          />

          {/* Committee — slug-prefixed */}
          <Route path="/m/:slug/committee" element={<CommitteeDashboard />} />
          <Route
            path="/m/:slug/committee/attendance"
            element={<CommitteeAttendancePage />}
          />
          <Route
            path="/m/:slug/committee/finance"
            element={<CommitteeFinancePage />}
          />
          <Route
            path="/m/:slug/committee/students"
            element={<CommitteeStudentsPage />}
          />
          <Route
            path="/m/:slug/committee/announcements"
            element={<CommitteeAnnouncementsPage />}
          />
          <Route
            path="/m/:slug/committee/reports"
            element={<CommitteeReportsPage />}
          />
          <Route
            path="/m/:slug/committee/reports/individual"
            element={<CommitteeIndividualReportPage />}
          />
          <Route
            path="/m/:slug/committee/teacher-attendance"
            element={<CommitteeTeacherAttendancePage />}
          />
          <Route
            path="/m/:slug/committee/best-performance"
            element={<CommitteeBestPerformancePage />}
          />

          {/* Catch-all */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </Suspense>
      </ErrorBoundary>
    </>
  );
}
