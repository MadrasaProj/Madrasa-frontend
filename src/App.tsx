import { useEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import PwaRegister from "../components/PwaRegister";
import PwaInstallBanner from "../components/PwaInstallBanner";
import { initPersistentStorage, saveTenantSlug } from "@/lib/slug-storage";
import { Toaster } from "sonner";
import { getTenantSlugFromPath, getRoleFromPath } from "@/lib/tenant-routing";

// ── TWA Landing ───────────────────────────────────────────────────────────────
import TwaLandingPage from "../app/twa/page";
import TenantAdminLoginPage from "../app/m/[slug]/admin/login/page";
import TenantTeacherLoginPage from "../app/m/[slug]/teacher/login/page";
import TenantParentLoginPage from "../app/m/[slug]/parent/login/page";
import TeacherOAuthAuthorizePage from "../app/oauth/authorize/page";

// ── Admin ─────────────────────────────────────────────────────────────────────
import AdminAbsentPage from "../app/admin/absent/page";
import AdminAcademicYearPage from "../app/admin/academic-year/page";
import AdminAttendancePage from "../app/admin/attendance/page";
import AdminBestPerformancePage from "../app/admin/best-performance/page";
import AdminLeaveRequestsPage from "../app/admin/leave-requests/page";
import AdminClassesPage from "../app/admin/classes/page";
import AdminConfigPage from "../app/admin/config/page";
import AdminClassReportPage from "../app/admin/exams/class-report/page";
import AdminExamConfigPage from "../app/admin/exams/config/page";
import AdminExamsPage from "../app/admin/exams/page";
import AdminFeesPage from "../app/admin/fees/page";
import AdminFeesTypesPage from "../app/admin/fees/types/page";
import AdminFeesPaidPage from "../app/admin/fees/paid/page";
import AdminFeesUnpaidPage from "../app/admin/fees/unpaid/page";
import AdminIbadahConfigPage from "../app/admin/ibadah-config/page";
import AdminIbadahPage from "../app/admin/ibadah/page";
import AdminLogsPage from "../app/admin/logs/page";
import AdminMadrasasPage from "../app/admin/madrasas/page";
import AdminNotificationsPage from "../app/admin/notifications/page";
import AdminHolidaysPage from "../app/admin/holidays/page";
import AdminOtherPaymentsPage from "../app/admin/other-payments/page";
import AdminDashboard from "../app/admin/page";
import AdminPlatformReportsPage from "../app/admin/platform-reports/page";
import AdminGlobalClassSubjectsPage from "../app/admin/global-class-subjects/page";
import AdminSocialFramesPage from "../app/admin/social-frames/page";
import AdminPostersPage from "../app/admin/posters/page";
import AdminPresentPage from "../app/admin/present/page";
import AdminProfilePage from "../app/admin/profile/page";
import SuperAdminIbadahPage from "../app/super-admin/ibadah/page";
import SuperAdminLoginPage from "../app/super-admin/login/page";
import CommitteeProfilePage from "../app/committee/profile/page";
import ParentProfilePage from "../app/parent/profile/page";
import TeacherProfilePage from "../app/teacher/profile/page";
import ParentStudentProfile from "../app/parent/students/page";
import AdminReportsPage from "../app/admin/reports/page";
import AdminStudentDetailPage from "../app/admin/students/[id]/page";
import AdminStudentsPage from "../app/admin/students/page";
import AdminSubjectsPage from "../app/admin/subjects/page";
import AdminSuperUsersPage from "../app/admin/super-users/page";
import AdminUsageHealthPage from "../app/admin/usage-health/page";
import AdminTeachersPage from "../app/admin/teachers/page";
import AdminTeacherAttendancePage from "../app/admin/teacher-attendance/page";
import AdminClassTestsPage from "../app/admin/exams/class-test/page";

// ── CRM Platform Modules ──────────────────────────────────────────────────────
import OperationsDashboard from "../app/admin/crm/operations";
import CrmLeadsPage from "../app/admin/crm/leads";
import SupportDashboard from "../app/admin/crm/support";
import CommissionsDashboard from "../app/admin/crm/commissions";
import RenewalsDashboard from "../app/admin/crm/renewals";
import DistrictsPage from "../app/admin/crm/districts";
import ExpensesPage from "../app/admin/crm/expenses";

// ── CRM-AI (Beta) Standalone Facility ──────────────────────────────────────────
import CrmAiIndexPage from "../app/admin/crm-ai/page";
import CrmAiLeadsPage from "../app/admin/crm-ai/leads";
import CrmAiWhatsAppPage from "../app/admin/crm-ai/whatsapp";
import CrmAiCampaignsPage from "../app/admin/crm-ai/campaigns";
import CrmAiUnansweredPage from "../app/admin/crm-ai/unanswered";
// ClassReportPage is role-agnostic; teacher route reuses the same component
const TeacherClassReportPage = AdminClassReportPage;

// ── Teacher ───────────────────────────────────────────────────────────────────
import TeacherAbsentPage from "../app/teacher/absent/page";
import TeacherAttendancePage from "../app/teacher/attendance/page";
import TeacherLeaveRequestsPage from "../app/teacher/leave-requests/page";
import TeacherCheckinPage from "../app/teacher/checkin/page";
import TeacherDiaryPage from "../app/teacher/diary/page";
import TeacherClassTestsPage from "../app/teacher/exams/class-test/page";
import TeacherExamsPage from "../app/teacher/exams/page";
import TeacherHomeworkPage from "../app/teacher/homework/page";
import TeacherIbadahPage from "../app/teacher/ibadah/page";
import TeacherNotificationsPage from "../app/teacher/notifications/page";
import TeacherDashboard from "../app/teacher/page";
import TeacherFeesPage from "../app/teacher/fees/page";
 import TeacherBestPerformancePage from "../app/teacher/best-performance/page";
import TeacherIndividualReportPage from "../app/teacher/reports/individual/page";
import TeacherPresentPage from "../app/teacher/present/page";
import TeacherSocialFramesPage from "../app/teacher/social-frames/page";
import TeacherSocialFrameViewPage from "../app/teacher/social-frames/[id]/page";

// ── Parent ────────────────────────────────────────────────────────────────────
import ParentAttendancePage from "../app/parent/attendance/page";
import ParentLeaveRequestsPage from "../app/parent/leave-requests/page";
import ParentDiaryPage from "../app/parent/diary/page";
import ParentFeesPage from "../app/parent/fees/page";
import ParentHomeworkPage from "../app/parent/homework/page";
import ParentIbadahPage from "../app/parent/ibadah/page";
import ParentNotificationsPage from "../app/parent/notifications/page";
import ParentDashboard from "../app/parent/page";
import ParentIdCardsPage from "../app/parent/id-cards/page";
import ParentResultsPage from "../app/parent/results/page";
import ParentBestPerformancePage from "../app/parent/best-performance/page";
import ParentSocialFramesPage from "../app/parent/social-frames/page";
import ParentSocialFrameViewPage from "../app/parent/social-frames/[id]/page";

// ── Committee ─────────────────────────────────────────────────────────────────
import IDCardsPage from "../app/admin/id-cards/page";
import CommitteeAnnouncementsPage from "../app/committee/announcements/page";
import CommitteeAttendancePage from "../app/committee/attendance/page";
import CommitteeFinancePage from "../app/committee/finance/page";
import CommitteeDashboard from "../app/committee/page";
import CommitteeReportsPage from "../app/committee/reports/page";
import CommitteeStudentsPage from "../app/committee/students/page";
import CommitteeTeacherAttendancePage from "../app/committee/teacher-attendance/page";
import CommitteeBestPerformancePage from "../app/committee/best-performance/page";
import CommitteeIndividualReportPage from "../app/committee/reports/individual/page";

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
      <Routes>
        {/* TWA Landing */}
        <Route path="/" element={<TwaLandingPage />} />
        <Route path="/twa" element={<TwaLandingPage />} />
        <Route path="/oauth/authorize" element={<TeacherOAuthAuthorizePage />} />
        <Route path="/teacher/oauth/authorize" element={<TeacherOAuthAuthorizePage />} />
        <Route path="/m/:slug/teacher/oauth/authorize" element={<TeacherOAuthAuthorizePage />} />
        <Route path="/m/:slug/admin/login" element={<TenantAdminLoginPage />} />
        <Route path="/m/:slug/teacher/login" element={<TenantTeacherLoginPage />} />
        <Route path="/m/:slug/parent/login" element={<TenantParentLoginPage />} />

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
        <Route path="/admin/academic-year" element={<AdminAcademicYearPage />} />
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
        <Route path="/admin/social-frames" element={<AdminSocialFramesPage />} />
        <Route path="/admin/posters" element={<AdminPostersPage />} />
        <Route path="/admin/logs" element={<AdminLogsPage />} />
        <Route
          path="/admin/best-performance"
          element={<AdminBestPerformancePage />}
        />

        {/* Super Admin platform routes */}
        <Route path="/admin/madrasas" element={<AdminMadrasasPage />} />
        <Route path="/admin/usage-health" element={<AdminUsageHealthPage />} />
        <Route path="/admin/madrasas/usage" element={<AdminUsageHealthPage />} />
        <Route path="/admin/super-users" element={<AdminSuperUsersPage />} />
        <Route
          path="/admin/platform-reports"
          element={<AdminPlatformReportsPage />}
        />
        <Route
          path="/admin/global-class-subjects"
          element={<AdminGlobalClassSubjectsPage />}
        />
        <Route path="/admin/crm" element={<OperationsDashboard />} />
        <Route path="/admin/crm/operations" element={<OperationsDashboard />} />
        <Route path="/admin/crm/leads" element={<CrmLeadsPage />} />
        <Route path="/admin/crm/support" element={<SupportDashboard />} />
        <Route
          path="/admin/crm/commissions"
          element={<CommissionsDashboard />}
        />
        <Route path="/admin/crm/renewals" element={<RenewalsDashboard />} />
        <Route path="/admin/crm/districts" element={<DistrictsPage />} />
        <Route path="/admin/crm/expenses" element={<ExpensesPage />} />

        {/* CRM-AI (Beta) Standalone Facility */}
        <Route path="/admin/crm-ai" element={<CrmAiIndexPage />} />
        <Route path="/admin/crm-ai/leads" element={<CrmAiLeadsPage />} />
        <Route path="/admin/crm-ai/whatsapp" element={<CrmAiWhatsAppPage />} />
        <Route path="/admin/crm-ai/campaigns" element={<CrmAiCampaignsPage />} />
        <Route path="/admin/crm-ai/unanswered" element={<CrmAiUnansweredPage />} />
        <Route path="/admin/profile" element={<AdminProfilePage />} />

        {/* Super Admin (legacy /super-admin/* paths) */}
        <Route path="/super-admin/login" element={<SuperAdminLoginPage />} />
        <Route path="/super-admin/ibadah" element={<SuperAdminIbadahPage />} />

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
        <Route path="/m/:slug/parent/profile" element={<ParentProfilePage />} />
        <Route
          path="/m/:slug/committee/profile"
          element={<CommitteeProfilePage />}
        />

        {/* Admin — slug-prefixed (CLIENT_ADMIN + super-admin viewing a madrasa) */}
        <Route path="/m/:slug/admin" element={<AdminDashboard />} />
        <Route path="/m/:slug/admin/students" element={<AdminStudentsPage />} />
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
        <Route path="/m/:slug/admin/subjects" element={<AdminSubjectsPage />} />
        <Route path="/m/:slug/admin/teachers" element={<AdminTeachersPage />} />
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
        <Route path="/m/:slug/admin/holidays" element={<AdminHolidaysPage />} />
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
        <Route
          path="/m/:slug/admin/posters"
          element={<AdminPostersPage />}
        />

        <Route path="/m/:slug/admin/logs" element={<AdminLogsPage />} />
        <Route
          path="/m/:slug/admin/best-performance"
          element={<AdminBestPerformancePage />}
        />

        {/* Teacher */}
        <Route path="/teacher" element={<TeacherDashboard />} />
        <Route path="/teacher/checkin" element={<TeacherCheckinPage />} />
        <Route path="/teacher/attendance" element={<TeacherAttendancePage />} />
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
        <Route path="/teacher/exams/class-test" element={<TeacherClassTestsPage />} />
        <Route path="/teacher/exams/class-report" element={<TeacherClassReportPage />} />
        <Route path="/teacher/notifications" element={<TeacherNotificationsPage />} />
         <Route path="/teacher/best-performance" element={<TeacherBestPerformancePage />} />
        <Route path="/teacher/reports/individual" element={<TeacherIndividualReportPage />} />
        <Route path="/teacher/social-frames" element={<TeacherSocialFramesPage />} />
        <Route path="/teacher/social-frames/:id" element={<TeacherSocialFrameViewPage />} />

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
        <Route path="/m/:slug/teacher/absent" element={<TeacherAbsentPage />} />
        <Route
          path="/m/:slug/teacher/homework"
          element={<TeacherHomeworkPage />}
        />
        <Route path="/m/:slug/teacher/diary" element={<TeacherDiaryPage />} />
        <Route path="/m/:slug/teacher/ibadah" element={<TeacherIbadahPage />} />
        <Route path="/m/:slug/teacher/fees" element={<TeacherFeesPage />} />
        <Route path="/m/:slug/teacher/exams" element={<TeacherExamsPage />} />
        <Route path="/m/:slug/teacher/exams/class-test" element={<TeacherClassTestsPage />} />
        <Route path="/m/:slug/teacher/exams/class-report" element={<TeacherClassReportPage />} />
        <Route path="/m/:slug/teacher/notifications" element={<TeacherNotificationsPage />} />
         <Route path="/m/:slug/teacher/best-performance" element={<TeacherBestPerformancePage />} />
        <Route path="/m/:slug/teacher/reports/individual" element={<TeacherIndividualReportPage />} />
        <Route path="/m/:slug/teacher/social-frames" element={<TeacherSocialFramesPage />} />
        <Route path="/m/:slug/teacher/social-frames/:id" element={<TeacherSocialFrameViewPage />} />

        {/* Parent */}
        <Route path="/parent" element={<ParentDashboard />} />
        <Route path="/parent/students" element={<ParentStudentProfile />} />
        <Route path="/parent/attendance" element={<ParentAttendancePage />} />
        <Route path="/parent/leave-requests" element={<ParentLeaveRequestsPage />} />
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
        <Route path="/parent/social-frames" element={<ParentSocialFramesPage />} />
        <Route path="/parent/social-frames/:id" element={<ParentSocialFrameViewPage />} />
        <Route path="/parent/best-performance" element={<ParentBestPerformancePage />} />

        {/* Parent — slug-prefixed */}
        <Route path="/m/:slug/parent" element={<ParentDashboard />} />
        <Route path="/m/:slug/parent/students" element={<ParentStudentProfile />} />
        <Route path="/m/:slug/parent/attendance" element={<ParentAttendancePage />} />
        <Route path="/m/:slug/parent/leave-requests" element={<ParentLeaveRequestsPage />} />
        <Route path="/m/:slug/parent/fees" element={<ParentFeesPage />} />
        <Route path="/m/:slug/parent/id-cards" element={<ParentIdCardsPage />} />
        <Route path="/m/:slug/parent/homework" element={<ParentHomeworkPage />} />
        <Route path="/m/:slug/parent/ibadah" element={<ParentIbadahPage />} />
        <Route path="/m/:slug/parent/results" element={<ParentResultsPage />} />
        <Route
          path="/m/:slug/parent/notifications"
          element={<ParentNotificationsPage />}
        />
        <Route
          path="/m/:slug/parent/best-performance"
          element={<ParentBestPerformancePage />}
        />
        <Route path="/m/:slug/parent/diary" element={<ParentDiaryPage />} />
        <Route path="/m/:slug/parent/social-frames" element={<ParentSocialFramesPage />} />
        <Route path="/m/:slug/parent/social-frames/:id" element={<ParentSocialFrameViewPage />} />

        {/* Committee */}
        <Route path="/committee" element={<CommitteeDashboard />} />
        <Route
          path="/committee/attendance"
          element={<CommitteeAttendancePage />}
        />
        <Route path="/committee/finance" element={<CommitteeFinancePage />} />
        <Route path="/committee/students" element={<CommitteeStudentsPage />} />
        <Route
          path="/committee/announcements"
          element={<CommitteeAnnouncementsPage />}
        />
        <Route path="/committee/reports" element={<CommitteeReportsPage />} />
        <Route path="/committee/reports/individual" element={<CommitteeIndividualReportPage />} />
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
    </>
  );
}
