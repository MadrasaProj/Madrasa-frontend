import { adminTourNarration } from "./adminTourNarration";
import { profileTourSubtitles } from "./profileTourSubtitles";
import { holidaysTourSubtitles } from "./holidaysTourSubtitles";
import { academicTourSubtitles } from "./academicTourSubtitles";
import type { AdminTourDefinition } from "./AdminTour";
import type { DemoSubtitle } from "@/components/tour/DemoPlayer";
import { subjectsTourSubtitles } from "./subjectsTourSubtitles";
import { teachersTourSubtitles } from "./teachersTourSubtitles";
import { teacherCheckinTourSubtitles } from "./teacherCheckinTourSubtitles";
import { attendanceTourSubtitles } from "./attendanceTourSubtitles";

const assetBase = import.meta.env.BASE_URL;

type Copy = { ml: string; eng: string };
type Step = { id: string; label: Copy; tourCommand: Copy; recording?: string };

function defineTour(id: string, title: Copy, modulePath: string, subtitles: Record<string, readonly DemoSubtitle[]>, steps: Step[]): AdminTourDefinition<string> {
  return {
    id, title, modulePath,
    headline: { ml: title.ml + " തുടങ്ങാൻ തയ്യാറാണോ?", eng: `Ready to start the ${title.eng}?` },
    moduleAction: { ml: "വിഭാഗം തുറക്കുക", eng: "Open module" },
    coverImage: `${assetBase}imgs/onboarding/admin_ico.webp`,
    completionMessage: { ml: "ഗൈഡിലെ എല്ലാ ഘട്ടങ്ങളും പൂർത്തിയായി.", eng: `You’ve completed the ${title.eng}.` },
    steps: steps.map(({ recording = id, ...step }) => ({
      ...step, score: 1,
      demo: { recordingUrl: `${assetBase}tour/admin/${recording}.json`, chapterId: step.id, subtitles: subtitles[step.id] ?? [], narration: adminTourNarration[step.id] },
    })),
  };
}

export const adminSubjectsTour = defineTour("subjects", { ml: "വിഷയങ്ങൾ ഗൈഡ്", eng: "Subjects guide" }, "/admin/subjects", subjectsTourSubtitles, [
  { id: "subjects/view-list", label: { ml: "വിഷയങ്ങളുടെ പട്ടിക", eng: "View subjects" }, tourCommand: { ml: "വിഷയങ്ങളുടെ പട്ടികയും എണ്ണവും പരിശോധിക്കൂ.", eng: "Review the subject list and counts." } },
  { id: "subjects/filter", label: { ml: "ക്ലാസ് അനുസരിച്ച് തിരിക്കുക", eng: "Filter by class" }, tourCommand: { ml: "ഒരു ക്ലാസ് തിരഞ്ഞെടുത്ത് വിഷയങ്ങൾ പരിശോധിക്കൂ.", eng: "Choose a class to filter its subjects." } },
  { id: "subjects/search", label: { ml: "വിഷയം തിരയുക", eng: "Search subjects" }, tourCommand: { ml: "വിഷയത്തിന്റെ പേര് നൽകി തിരയൂ.", eng: "Search by subject name." } },
  { id: "subjects/view-details", label: { ml: "വിഷയത്തിന്റെ വിവരങ്ങൾ", eng: "View subject details" }, tourCommand: { ml: "ഒരു വിഷയം തുറന്ന് വിവരങ്ങൾ പരിശോധിക്കൂ.", eng: "Open a subject to review its details." } },
  { id: "subjects/add", label: { ml: "വിഷയം ചേർക്കുക", eng: "Add a subject" }, tourCommand: { ml: "ഒരു ക്ലാസിലേക്ക് വിഷയം ചേർക്കൂ.", eng: "Create a subject for a class." } },
  { id: "subjects/edit", label: { ml: "വിഷയം തിരുത്തുക", eng: "Edit a subject" }, tourCommand: { ml: "വിഷയത്തിന്റെ വിവരങ്ങൾ തിരുത്തി സേവ് ചെയ്യൂ.", eng: "Update a subject and save." } },
  { id: "subjects/sync-teacher", label: { ml: "അധ്യാപകനെ നിയോഗിക്കുക", eng: "Sync a teacher" }, tourCommand: { ml: "പീരിയഡ് അടിസ്ഥാനത്തിലുള്ള രീതിയിൽ ഒരു ക്ലാസിലെ എല്ലാ വിഷയങ്ങൾക്കും അധ്യാപകനെ നിയോഗിക്കൂ.", eng: "In period-based mode, assign a teacher to all active subjects in a class." } },
]);

const classBasedSubjectsTour = {
  ...adminSubjectsTour,
  steps: adminSubjectsTour.steps.filter((step) => step.id !== "subjects/sync-teacher"),
};

export function getAdminSubjectsTour(isPeriodBased: boolean) {
  return isPeriodBased ? adminSubjectsTour : classBasedSubjectsTour;
}

export const adminTeachersTour = defineTour("teachers", { ml: "അധ്യാപകർ ഗൈഡ്", eng: "Teachers guide" }, "/admin/teachers", teachersTourSubtitles, [
  { id: "teachers/view-list", label: { ml: "അധ്യാപകരുടെ പട്ടിക", eng: "View teachers" }, tourCommand: { ml: "അധ്യാപകരുടെ പട്ടിക പരിശോധിക്കൂ.", eng: "Review the teacher list." } },
  { id: "teachers/search", label: { ml: "അധ്യാപകനെ തിരയുക", eng: "Search teachers" }, tourCommand: { ml: "പേരോ യൂസർനെയിമോ നൽകി തിരയൂ.", eng: "Search by name or username." } },
  { id: "teachers/view-profile", label: { ml: "അധ്യാപകന്റെ വിവരങ്ങൾ", eng: "View a teacher profile" }, tourCommand: { ml: "ഒരു അധ്യാപകനെ തുറന്ന് വിവരങ്ങൾ പരിശോധിക്കൂ.", eng: "Open a teacher to review their profile." } },
  { id: "teachers/add", label: { ml: "അധ്യാപകനെ ചേർക്കുക", eng: "Add a teacher" }, tourCommand: { ml: "പുതിയ അധ്യാപക അക്കൗണ്ട് ചേർക്കൂ.", eng: "Create a teacher account." } },
  { id: "teachers/edit", label: { ml: "അധ്യാപകനെ തിരുത്തുക", eng: "Edit a teacher" }, tourCommand: { ml: "അധ്യാപകന്റെ വിവരങ്ങൾ തിരുത്തി സേവ് ചെയ്യൂ.", eng: "Update a teacher’s details and save." } },
  { id: "teachers/delete", label: { ml: "അധ്യാപകനെ നീക്കം ചെയ്യുക", eng: "Delete a teacher" }, tourCommand: { ml: "ആവശ്യമില്ലാത്ത അധ്യാപക അക്കൗണ്ട് നീക്കം ചെയ്യൂ.", eng: "Remove an unused teacher account." } },
  { id: "teachers/import", recording: "teachers-import", label: { ml: "അധ്യാപകരെ ഇംപോർട്ട് ചെയ്യുക", eng: "Import teachers" }, tourCommand: { ml: "ടെംപ്ലേറ്റ് ഉപയോഗിച്ച് അധ്യാപകരെ ചേർക്കൂ.", eng: "Use the import template to add teacher accounts." } },
]);

export const adminTeacherCheckinTour = defineTour("teacher-checkin", { ml: "അധ്യാപക ഹാജർ ഗൈഡ്", eng: "Teacher Check-in guide" }, "/admin/teacher-attendance", teacherCheckinTourSubtitles, [
  { id: "teacher-checkin/view-day", label: { ml: "ദിവസത്തെ ഹാജർ", eng: "View daily check-ins" }, tourCommand: { ml: "ഇന്നത്തെ അധ്യാപകരുടെ ചെക്ക് ഇൻ, ചെക്ക് ഔട്ട് പരിശോധിക്കൂ.", eng: "Review today’s teacher check-ins and check-outs." } },
  { id: "teacher-checkin/change-date", label: { ml: "തീയതി തിരഞ്ഞെടുക്കുക", eng: "Choose a date" }, tourCommand: { ml: "ഹാജർ പരിശോധിക്കാൻ മറ്റൊരു തീയതി തിരഞ്ഞെടുക്കൂ.", eng: "Choose another day to review attendance." } },
  { id: "teacher-checkin/search-teacher", label: { ml: "അധ്യാപകനെ തിരയുക", eng: "Search by teacher" }, tourCommand: { ml: "അധ്യാപകൻ അനുസരിച്ച് തിരഞ്ഞ് പേര് നൽകൂ.", eng: "Switch to By Teacher and search by name." } },
  { id: "teacher-checkin/view-history", label: { ml: "ഹാജർ ചരിത്രം പരിശോധിക്കുക", eng: "Review check-in history" }, tourCommand: { ml: "അധ്യാപകന്റെ ഹാജർ ചരിത്രം തുറക്കൂ.", eng: "Open a teacher’s check-in history." } },
]);

export const adminAttendanceTour = defineTour("attendance", { ml: "ഹാജർ ഗൈഡ്", eng: "Attendance guide" }, "/admin/attendance", attendanceTourSubtitles, [
  { id: "attendance/overview", label: { ml: "ഹാജർ അവലോകനം", eng: "View attendance overview" }, tourCommand: { ml: "എല്ലാ ക്ലാസുകളുടെയും ഹാജർ പരിശോധിക്കൂ.", eng: "Review attendance across classes." } },
  { id: "attendance/select-class", label: { ml: "ക്ലാസിന്റെ ഹാജർ", eng: "View class attendance" }, tourCommand: { ml: "ഹാജർ പരിശോധിക്കാൻ ക്ലാസ് തിരഞ്ഞെടുക്കൂ.", eng: "Select a class to view its attendance." } },
  { id: "attendance/daily", label: { ml: "ദൈനംദിന ഹാജർ", eng: "View daily attendance" }, tourCommand: { ml: "ദൈനംദിന ഹാജർ തുറന്ന് വിവരങ്ങൾ പരിശോധിക്കൂ.", eng: "Open Daily and review recorded statuses." } },
  { id: "attendance/mark", label: { ml: "ഹാജർ രേഖപ്പെടുത്തുക", eng: "Mark attendance" }, tourCommand: { ml: "ഹാജർ രേഖപ്പെടുത്തി സേവ് ചെയ്യൂ.", eng: "Open the attendance editor and save the students’ statuses." } },
  { id: "attendance/export", recording: "attendance-reporting", label: { ml: "ഹാജർ റിപ്പോർട്ട് ഡൗൺലോഡ് ചെയ്യുക", eng: "Download attendance report" }, tourCommand: { ml: "ദിവസത്തെ ഹാജർ റിപ്പോർട്ട് ഡൗൺലോഡ് ചെയ്യൂ.", eng: "Download the daily attendance Excel report." } },
  { id: "attendance/import", recording: "attendance-reporting", label: { ml: "ഹാജർ ഇംപോർട്ട് ചെയ്യുക", eng: "Import previous attendance" }, tourCommand: { ml: "പഴയ ഹാജർ ഷീറ്റ് ഇംപോർട്ട് ചെയ്യൂ.", eng: "Import a previous month’s attendance spreadsheet." } },
]);


export const adminExamsTour = defineTour("exams", { ml: "പരീക്ഷകൾ ഗൈഡ്", eng: "Exams guide" }, "/admin/exams", academicTourSubtitles, [
  { id: "exams/search", recording: "exams-search", label: { ml: "പരീക്ഷകൾ തിരയുകയും ക്രമീകരിക്കുകയും ചെയ്യുക", eng: "Search and sort exams" }, tourCommand: { ml: "പരീക്ഷയുടെ പേര് നൽകി തിരയുകയും സോർട്ടിംഗ് തിരഞ്ഞെടുക്കുകയും ചെയ്യൂ.", eng: "Search by exam name and choose how to sort the results." } },
  { id: "exams/create", recording: "exams-create", label: { ml: "പരീക്ഷ ചേർക്കുക", eng: "Create an exam" }, tourCommand: { ml: "പരീക്ഷയുടെ പേരും ആവശ്യമായ തീയതികളും നൽകി പരീക്ഷ സൃഷ്ടിക്കൂ.", eng: "Enter the exam name and required dates, then create the exam." } },
  { id: "exams/mark-entry", recording: "exams-mark-entry", label: { ml: "മാർക്ക് നൽകി സേവ് ചെയ്യുക", eng: "Enter and save marks" }, tourCommand: { ml: "പരീക്ഷ തുറന്ന് ക്ലാസും വിഷയവും തിരഞ്ഞെടുത്ത് മാർക്ക് നൽകി സേവ് ചെയ്യൂ.", eng: "Open an exam, select the class and subject, enter marks and save." } },
  { id: "exams/result-sheet", recording: "exams-result-sheet", label: { ml: "റിസൾട്ട് ഷീറ്റ്", eng: "Reports · Result Sheet" }, tourCommand: { ml: "പരീക്ഷ തുറന്ന് റിപ്പോർട്ടിലെ ക്ലാസ് റിസൾട്ട് ഷീറ്റ് പരിശോധിക്കൂ.", eng: "Open the exam report to review class marks and export the result sheet." } },
  { id: "exams/mark-cards", recording: "exams-mark-cards", label: { ml: "മാർക്ക് കാർഡുകൾ", eng: "Reports · Mark Cards" }, tourCommand: { ml: "Mark Cards തിരഞ്ഞെടുത്ത് ഒരു വിദ്യാർത്ഥിയുടെ മാർക്ക് കാർഡ് തുറക്കൂ.", eng: "Choose Mark Cards and select a student to view their individual mark card." } },
  { id: "exams/final-status", recording: "exams-final-status", label: { ml: "അന്തിമ ഫലം", eng: "Reports · Final Status" }, tourCommand: { ml: "Final Status തുറന്ന് വിദ്യാർത്ഥികളുടെ ഫലവും ഗ്രേഡും പരിശോധിക്കൂ.", eng: "Open Final Status to review and update each student's result and grade." } },
  { id: "exams/result-announcement", recording: "exams-result-announcement", label: { ml: "ഫലപ്രഖ്യാപനം", eng: "Reports · Result Announcement" }, tourCommand: { ml: "Result Announcement തിരഞ്ഞെടുത്ത് ഫലപ്രഖ്യാപന പോസ്റ്റർ പരിശോധിക്കൂ.", eng: "Choose Result Announcement to preview the results announcement poster." } },
  { id: "exams/rank-posters", recording: "exams-rank-posters", label: { ml: "റാങ്ക് പോസ്റ്ററുകൾ", eng: "Reports · Rank Posters" }, tourCommand: { ml: "Rank Posters തുറന്ന് ക്ലാസിന്റെയും വിദ്യാർത്ഥിയുടെയും റാങ്ക് പോസ്റ്ററുകൾ പരിശോധിക്കൂ.", eng: "Choose Rank Posters to view the class and individual rank posters." } },
]);

export const adminClassTestsTour = defineTour("class-tests", { ml: "ക്ലാസ് ടെസ്റ്റുകൾ ഗൈഡ്", eng: "Class tests guide" }, "/admin/exams/class-test", academicTourSubtitles, [
  { id: "class-tests/search", recording: "class-tests-search", label: { ml: "ക്ലാസ് ടെസ്റ്റുകൾ തിരയുകയും ക്രമീകരിക്കുകയും ചെയ്യുക", eng: "Search and sort class tests" }, tourCommand: { ml: "ക്ലാസ് ടെസ്റ്റിന്റെ പേര് നൽകി തിരയുകയും സോർട്ടിംഗ് തിരഞ്ഞെടുക്കുകയും ചെയ്യൂ.", eng: "Search class tests by name and choose the sorting order." } },
  { id: "class-tests/create", recording: "class-tests-create", label: { ml: "ക്ലാസ് ടെസ്റ്റ് ചേർക്കുക", eng: "Create a class test" }, tourCommand: { ml: "ടെസ്റ്റിന്റെ പേരും ക്ലാസും വിഷയവും മാർക്കും നൽകി ടെസ്റ്റ് സൃഷ്ടിക്കൂ.", eng: "Enter the test name, class, subject and marks, then create the test." } },
  { id: "class-tests/details", recording: "class-tests-details", label: { ml: "ടെസ്റ്റിന്റെ വിവരങ്ങൾ പരിശോധിക്കുക", eng: "Review test details" }, tourCommand: { ml: "ക്ലാസ് ടെസ്റ്റ് തുറന്ന് വിവരങ്ങൾ പരിശോധിക്കൂ.", eng: "Open a class test to review its settings." } },
  { id: "class-tests/mark-entry", recording: "class-tests-mark-entry", label: { ml: "ടെസ്റ്റ് മാർക്ക് സേവ് ചെയ്യുക", eng: "Enter and save test marks" }, tourCommand: { ml: "ടെസ്റ്റ് തുറന്ന് മാർക്ക് നൽകി സേവ് ചെയ്യൂ.", eng: "Open a test, enter marks and save them." } },
  { id: "class-tests/result-sheet", recording: "class-tests-result-sheet", label: { ml: "റിസൾട്ട് ഷീറ്റ്", eng: "Reports · Result Sheet" }, tourCommand: { ml: "ക്ലാസ് ടെസ്റ്റിന്റെ റിപ്പോർട്ട് തുറന്ന് മാർക്കും എക്സ്പോർട്ട് ഓപ്ഷനുകളും പരിശോധിക്കൂ.", eng: "Open the class test report to review marks and the result sheet export options." } },
]);

export const adminAcademicYearTour = defineTour(
  "academic-year",
  { ml: "അക്കാദമിക് വർഷങ്ങളുടെ ഗൈഡ്", eng: "Academic years guide" },
  "/admin/academic-year",
  academicTourSubtitles,
  [
    {
      id: "academic-year/search",
      label: { ml: "വർഷം തിരയുക", eng: "Find a year" },
      tourCommand: { ml: "വർഷത്തിന്റെ പേര് നൽകി തിരയൂ.", eng: "Search by year name." },
    },
    {
      id: "academic-year/create",
      label: { ml: "വർഷം ചേർക്കുക", eng: "Create an academic year" },
      tourCommand: { ml: "പേരും തീയതികളും പരിശോധിച്ച് വർഷം ചേർക്കൂ.", eng: "Review the name and dates, then add the year." },
    },
    {
      id: "academic-year/edit",
      label: { ml: "വർഷം തിരുത്തുക", eng: "Edit an academic year" },
      tourCommand: { ml: "പേരോ തീയതികളോ മാറ്റി സേവ് ചെയ്യൂ.", eng: "Change the name or dates and save." },
    },
    {
      id: "academic-year/current",
      label: { ml: "നിലവിലെ വർഷം മാറ്റുക", eng: "Set the current year" },
      tourCommand: { ml: "ഒരു വർഷം തിരഞ്ഞെടുത്ത് നിലവിലെയാക്കൂ.", eng: "Choose a year and set it as current." },
    },
    {
      id: "academic-year/delete",
      label: { ml: "വർഷം ഇല്ലാതാക്കുക", eng: "Delete an academic year" },
      tourCommand: { ml: "നിലവിലെ വർഷം ഒഴികെയുള്ള ഒരു വർഷം തിരഞ്ഞെടുത്ത് ഇല്ലാതാക്കൂ.", eng: "Choose a non-current year and confirm deletion." },
    },
  ],
);

export const adminProfileTour = defineTour("profile", { eng: "Profile guide", ml: "പ്രൊഫൈൽ ഗൈഡ്" }, "/admin/profile", profileTourSubtitles, [
  {
    id: "profile/overview", recording: "profile-overview",
    label: { eng: "Review your account", ml: "അക്കൗണ്ട് പരിശോധിക്കുക" },
    tourCommand: { eng: "Check your role, madrasa and contact details. Use Quick Links to open other sections.", ml: "ചുമതല, മദ്‌റസ, ബന്ധപ്പെടാനുള്ള വിവരങ്ങൾ എന്നിവ പരിശോധിക്കുക. മറ്റ് വിഭാഗങ്ങളിലേക്ക് പോകാൻ ക്വിക്ക് ലിങ്കുകൾ ഉപയോഗിക്കുക." },
  },
  {
    id: "profile/edit", recording: "profile-edit",
    label: { eng: "Edit account details", ml: "അക്കൗണ്ട് വിവരങ്ങൾ തിരുത്തുക" },
    tourCommand: { eng: "Use Update Profile to edit your display name, phone, email or address.", ml: "പ്രൊഫൈൽ അപ്‌ഡേറ്റ് ചെയ്യുക അമർത്തി പേര്, ഫോൺ, ഇമെയിൽ, വിലാസം എന്നിവ തിരുത്തുക." },
  },
  {
    id: "profile/photo", recording: "profile-photo",
    label: { eng: "Update your photo", ml: "ഫോട്ടോ മാറ്റുക" },
    tourCommand: { eng: "Choose a PNG or JPG, adjust the crop and apply it to upload your photo.", ml: "PNG അല്ലെങ്കിൽ JPG തിരഞ്ഞെടുക്കുക. ചിത്രം ക്രോപ്പ് ചെയ്ത് അപ്‌ലോഡ് ചെയ്യുക." },
  },
  {
    id: "profile/security", recording: "profile-security",
    label: { eng: "Change your password", ml: "പാസ്‌വേഡ് മാറ്റുക" },
    tourCommand: { eng: "Enter your current password, choose a new one and confirm it. Select Update Profile to save.", ml: "നിലവിലെ പാസ്‌വേഡ് നൽകി പുതിയ പാസ്‌വേഡ് രണ്ടുതവണ നൽകുക. സേവ് ചെയ്യാൻ പ്രൊഫൈൽ അപ്‌ഡേറ്റ് ചെയ്യുക അമർത്തുക." },
  },
]);

export const adminHolidaysTour = defineTour("holidays", { ml: "അവധികൾ ഗൈഡ്", eng: "Holidays guide" }, "/admin/holidays", holidaysTourSubtitles, [
  {
    id: "holidays/weekly", recording: "holidays-weekly",
    label: { eng: "Weekly holidays", ml: "പ്രതിവാര അവധികൾ" },
    tourCommand: { eng: "Friday is the default weekly holiday. Select other days to add them or tap a selected day to remove it. Changes save automatically.", ml: "വെള്ളിയാഴ്ചയാണ് പതിവ് അവധി. മറ്റ് ദിവസങ്ങൾ ചേർക്കാൻ തിരഞ്ഞെടുക്കുക. ഒഴിവാക്കാൻ വീണ്ടും അമർത്തുക. മാറ്റങ്ങൾ സ്വയം സേവ് ചെയ്യും." },
  },
  {
    id: "holidays/calendar", recording: "holidays-calendar",
    label: { eng: "Holiday calendar", ml: "അവധിക്കലണ്ടർ" },
    tourCommand: { eng: "Choose a month and year to see weekly holidays and special holidays. Select a free date to add a holiday.", ml: "മാസവും വർഷവും തിരഞ്ഞെടുത്ത് പ്രതിവാര അവധികളും മറ്റ് അവധികളും കാണുക. അവധി ചേർക്കാൻ ഒഴിവുള്ള തീയതി തിരഞ്ഞെടുക്കുക." },
  },
  {
    id: "holidays/list", recording: "holidays-list",
    label: { eng: "Holiday list", ml: "അവധിപ്പട്ടിക" },
    tourCommand: { eng: "List groups scheduled holidays by month. Use Add Holiday above the calendar or list. An empty list also has an Add Holiday button.", ml: "പട്ടികയിൽ അവധികൾ മാസം തിരിച്ച് കാണാം. കലണ്ടറിനോ പട്ടികയ്ക്കോ മുകളിലെ അവധി ചേർക്കുക ബട്ടൺ ഉപയോഗിക്കുക. പട്ടിക ശൂന്യമാണെങ്കിൽ അവിടെയും ബട്ടൺ കാണാം." },
  },
  {
    id: "holidays/add", recording: "holidays-add",
    label: { eng: "Add a holiday", ml: "അവധി ചേർക്കുക" },
    tourCommand: { eng: "Choose a start date. Leave End Date blank for one day or choose the last day for a longer holiday. Add a title, optional description and classes.", ml: "ആരംഭ തീയതി തിരഞ്ഞെടുക്കുക. ഒരു ദിവസത്തേക്ക് അവസാന തീയതി ഒഴിച്ചിടുക. ഒന്നിലധികം ദിവസങ്ങൾക്ക് അവസാന ദിവസം തിരഞ്ഞെടുക്കുക. തലക്കെട്ടും ആവശ്യമെങ്കിൽ വിവരണവും നൽകി ക്ലാസുകൾ തിരഞ്ഞെടുക്കുക." },
  },
]);

export const adminLeaveRequestsTour = defineTour("leave-requests", { ml: "അവധി അപേക്ഷകൾ ഗൈഡ്", eng: "Leave requests guide" }, "/admin/leave-requests", academicTourSubtitles, [
  { id: "leave-requests/overview", recording: "leave-requests-overview", label: { ml: "അവധി അപേക്ഷകൾ പരിശോധിക്കുക", eng: "View pending requests" }, tourCommand: { ml: "തീരുമാനിക്കാത്ത അവധി അപേക്ഷകൾ പരിശോധിക്കൂ.", eng: "Review pending leave requests." } },
  { id: "leave-requests/search", recording: "leave-requests-search", label: { ml: "അവധി അപേക്ഷകൾ തിരയുകയും ക്രമീകരിക്കുകയും ചെയ്യുക", eng: "Filter, search and sort requests" }, tourCommand: { ml: "അപേക്ഷയുടെ നില തിരഞ്ഞെടുക്കുക, പേരോ അഡ്മിഷൻ നമ്പറോ നൽകി തിരയുക, പട്ടിക ക്രമീകരിക്കുക.", eng: "Explore Pending, Approved and Rejected requests, search by name or admission number, and choose a sorting order." } },
  { id: "leave-requests/details", recording: "leave-requests-details", label: { ml: "അപേക്ഷയുടെ വിവരങ്ങൾ", eng: "Review a request" }, tourCommand: { ml: "അപേക്ഷ തുറന്ന് കാരണവും അവധി കാലയളവും പരിശോധിക്കൂ.", eng: "Open a request to review the reason and leave period." } },
  { id: "leave-requests/review", recording: "leave-requests-review", label: { ml: "അപേക്ഷ അംഗീകരിക്കുക അല്ലെങ്കിൽ നിരസിക്കുക", eng: "Approve or reject a request" }, tourCommand: { ml: "അപേക്ഷ തുറന്ന് കുറിപ്പ് നൽകി അംഗീകരിക്കുകയോ നിരസിക്കുകയോ ചെയ്യൂ.", eng: "Open a pending request, add a review note and choose Approve or Reject." } },
]);

export const adminIbadahTour = defineTour("ibadah", { ml: "ഇബാദത്ത് ഗൈഡ്", eng: "Ibadah guide" }, "/admin/ibadah", academicTourSubtitles, [
  { id: "ibadah/overview", recording: "ibadah-overview", label: { ml: "ഇബാദത്ത് അവലോകനവും തീയതി പരിധികളും", eng: "Overview and date ranges" }, tourCommand: { ml: "എല്ലാ തീയതി പരിധികളും തിരഞ്ഞെടുത്ത് ക്ലാസുകളുടെ ഇബാദത്ത് പ്രകടനം പരിശോധിക്കൂ.", eng: "Explore all overview date ranges and compare the performance of each class." } },
  { id: "ibadah/daily", recording: "ibadah-daily", label: { ml: "ദിവസത്തെ ഇബാദത്ത് പ്രകടനം", eng: "Daily class performance" }, tourCommand: { ml: "Daily തുറന്ന് വ്യത്യസ്ത തീയതികളിലെ ക്ലാസുകളുടെ പ്രകടനം പരിശോധിക്കൂ.", eng: "Open Daily, choose different dates, and compare class performance." } },
  { id: "ibadah/class-periods", recording: "ibadah-class-periods", label: { ml: "ക്ലാസും കാലയളവും തിരഞ്ഞെടുക്കുക", eng: "Class and period filters" }, tourCommand: { ml: "ക്ലാസ് മാറ്റി Weekly, Monthly, Custom എന്നിവ തിരഞ്ഞെടുത്ത് തീയതി മാറ്റൂ.", eng: "Change the class and explore weekly, monthly and custom date filters." } },
  { id: "ibadah/student-reports", recording: "ibadah-student-reports", label: { ml: "വിദ്യാർത്ഥികളുടെ പ്രകടനവും റിപ്പോർട്ടുകളും", eng: "Student progress and report downloads" }, tourCommand: { ml: "വിദ്യാർത്ഥികളുടെ ദിവസത്തെ രേഖകൾ പരിശോധിച്ച് ആഴ്ച, മാസം, തിരഞ്ഞെടുക്കുന്ന കാലയളവ് എന്നിവയുടെ റിപ്പോർട്ടുകൾ ഡൗൺലോഡ് ചെയ്യൂ.", eng: "Inspect individual student records, change the day, and download weekly, monthly and custom reports." } },
  { id: "ibadah/configuration", recording: "ibadah-configuration", label: { ml: "ഇബാദത്ത് ക്രമീകരണങ്ങളും സ്കോറും", eng: "Ibadah Configuration and scoring" }, tourCommand: { ml: "നമസ്കാരത്തിന്റെയും ഖുർആൻ വായനയുടെയും പോയിന്റുകൾ നിശ്ചയിച്ച് ട്രാക്കിങ് ക്രമീകരിക്കൂ.", eng: "Set prayer and Quran reading points and choose which activities to track." } },
  { id: "ibadah/activities", recording: "ibadah-activities", label: { ml: "ഇബാദത്ത് പ്രവർത്തനങ്ങൾ ചേർക്കുക", eng: "Custom Ibadah activities" }, tourCommand: { ml: "പുതിയ പ്രവർത്തനം ചേർത്ത് അതിന്റെ തരവും പോയിന്റും നിശ്ചയിക്കൂ.", eng: "Add an activity, choose its response type and assign points." } },
  { id: "ibadah/night-alert", recording: "ibadah-night-alert", label: { ml: "രാത്രിയിലെ ഇബാദത്ത് ഓർമ്മപ്പെടുത്തൽ", eng: "Nightly Ibadah reminder" }, tourCommand: { ml: "രക്ഷിതാക്കൾക്കുള്ള ഓർമ്മപ്പെടുത്തലിന്റെ സമയവും സന്ദേശവും ക്രമീകരിക്കൂ.", eng: "Schedule the parent reminder and preview the message and audience." } },
]);

export const adminBestPerformanceTour = defineTour("best-performance", { ml: "മികച്ച പ്രകടനം ഗൈഡ്", eng: "Best performance guide" }, "/admin/best-performance", academicTourSubtitles, [
  { id: "best-performance/filters", recording: "best-performance-filters", label: { ml: "റാങ്കിംഗ് ഫിൽട്ടറുകൾ", eng: "Explore ranking filters" }, tourCommand: { ml: "Overall, Ibadah, ആൺകുട്ടികൾ, പെൺകുട്ടികൾ, എല്ലാവരും, ക്ലാസ് എന്നീ ഫിൽട്ടറുകൾ പരിശോധിക്കൂ.", eng: "Compare Overall and Ibadah rankings using All, Boys, Girls and class filters." } },
  { id: "best-performance/dates", recording: "best-performance-dates", label: { ml: "തീയതി പരിധി തിരഞ്ഞെടുക്കുക", eng: "Change the date range" }, tourCommand: { ml: "കഴിഞ്ഞ 7 ദിവസം, ഈ മാസം, കഴിഞ്ഞ മാസം, കഴിഞ്ഞ 90 ദിവസം എന്നിവയും ഇഷ്ടമുള്ള തീയതി പരിധിയും തിരഞ്ഞെടുക്കൂ.", eng: "Try Last 7 Days, This Month, Last Month, Last 90 Days and a custom date range." } },
  { id: "best-performance/downloads", recording: "best-performance-downloads", label: { ml: "പോസ്റ്ററും റിപ്പോർട്ടും ഡൗൺലോഡ് ചെയ്യുക", eng: "Download posters and reports" }, tourCommand: { ml: "മികച്ച വിദ്യാർത്ഥികളുടെ പോസ്റ്ററും പ്രകടന റിപ്പോർട്ടും ഡൗൺലോഡ് ചെയ്യൂ.", eng: "Download PDF ranking reports and PNG top-student posters." } },
  { id: "best-performance/student-details", recording: "best-performance-student-details", label: { ml: "വിദ്യാർത്ഥിയുടെ വിശദമായ റിപ്പോർട്ട്", eng: "View individual student reports" }, tourCommand: { ml: "Overall, Ibadah എന്നീ പട്ടികകളിൽ വിദ്യാർത്ഥിയുടെ വിശദമായ പ്രകടനം പരിശോധിക്കൂ.", eng: "Open an individual student's detailed report in both Overall and Ibadah." } },
]);

export const adminFeesTour = defineTour("fees", { ml: "ഫീസ് ഗൈഡ്", eng: "Fees guide" }, "/admin/fees", academicTourSubtitles, [
  { id: "fees/overview", recording: "fees-overview", label: { ml: "ഫീസ് അവലോകനം", eng: "Fees overview" }, tourCommand: { ml: "ഫീസ് വിവരങ്ങൾ പരിശോധിക്കൂ.", eng: "Review collection totals and fee types." } },
  { id: "fees/class", recording: "fees-class", label: { ml: "ക്ലാസ് തിരഞ്ഞെടുക്കുക", eng: "Filter fees by class" }, tourCommand: { ml: "ക്ലാസ് തിരഞ്ഞെടുത്ത് ഫീസ് പരിശോധിക്കൂ.", eng: "Choose a class to review its fees." } },
  { id: "fees/one-time", recording: "fees-one-time", label: { ml: "ഒറ്റത്തവണ ഫീസ്", eng: "One-time fees and transfers" }, tourCommand: { ml: "പണമടച്ച വിവരങ്ങളും കൈമാറ്റങ്ങളും പരിശോധിക്കൂ.", eng: "Check payments, teacher transfers and reports." } },
  { id: "fees/recurring", recording: "fees-recurring", label: { ml: "ആവർത്തിക്കുന്ന ഫീസ്", eng: "Recurring fees and invoices" }, tourCommand: { ml: "വിദ്യാർത്ഥികളുടെയും ഓരോ മാസത്തെയും ഫീസ് പരിശോധിക്കൂ.", eng: "Review students, billing periods and reports." } },
]);

export const adminFeeTypesTour = defineTour("fee-types", { ml: "ഫീസ് തരങ്ങൾ ഗൈഡ്", eng: "Fee types guide" }, "/admin/fees/types", academicTourSubtitles, [
  {
    id: "fee-types/create",
    recording: "fee-types-create",
    label: { ml: "പുതിയ ഫീസ് തരം ചേർക്കുക", eng: "Create a fee type" },
    tourCommand: { ml: "ഫീസ് തരം ചേർത്ത് തുകയും കാലയളവും ക്ലാസുകളും തിരഞ്ഞെടുക്കൂ.", eng: "Set the amount, schedule and classes for a new fee type." },
  },
]);
