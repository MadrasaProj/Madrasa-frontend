import type { PracticeStep } from "@/components/tour/practiceTour";

const target = (id: string) => `[data-practice-target="${id}"]`;
const student = (id: string) => `[data-student-tour-target="students/${id}"]`;
const cls = (id: string) => `[data-class-tour-target="classes/${id}"]`;

function step(selector: string, eng: string, ml: string, action?: PracticeStep["action"], required?: boolean): PracticeStep {
  return { selector, instruction: { eng, ml }, action, required };
}

const studentForm = (editing: boolean): PracticeStep[] => [
  step("#student-name", "Enter the student's full name, then select Next.", "വിദ്യാർത്ഥിയുടെ മുഴുവൻ പേര് നൽകി അടുത്തത് അമർത്തുക.", "input", true),
  step("#student-adno", "Enter the admission number.", "അഡ്മിഷൻ നമ്പർ നൽകുക.", "input", true),
  step(target("student-class"), "Choose a class if appropriate. Complete any other personal details, then select Next here.", "ക്ലാസ് തിരഞ്ഞെടുക്കുക. മറ്റ് വിവരങ്ങൾ നൽകി അടുത്തത് അമർത്തുക."),
  step(target("student-next-parent"), "Open the parent details.", "രക്ഷിതാവിന്റെ വിവരങ്ങൾ തുറക്കുക.", "click"),
  step("#student-parentPhone", "Enter the parent's phone number.", "രക്ഷിതാവിന്റെ ഫോൺ നമ്പർ നൽകുക.", "input", true),
  step("#student-parent-password", editing ? "Enter a new password only if you want to change it." : "Set a parent login password if required. Existing parent accounts may inherit their password.", "ആവശ്യമെങ്കിൽ രക്ഷിതാവിന്റെ ലോഗിൻ പാസ്‌വേഡ് നൽകുക.", "input"),
  step(target("student-next-emergency"), "Complete any other parent details and go to Emergency.", "മറ്റ് രക്ഷിതൃ വിവരങ്ങൾ നൽകി അടിയന്തര വിവരങ്ങളിലേക്ക് പോകുക.", "click"),
  { ...step(target("student-save"), editing ? "Review emergency details and save your changes." : "Add emergency details if needed, then admit the student.", "അടിയന്തര വിവരങ്ങൾ പരിശോധിച്ച് വിദ്യാർത്ഥിയുടെ വിവരങ്ങൾ സേവ് ചെയ്യുക.", "save"), confirmationSelector: target("student-confirm") },
];

const importSteps = [
  step(target("import-template"), "Download the template and fill in your records.", "ടെംപ്ലേറ്റ് ഡൗൺലോഡ് ചെയ്ത് വിവരങ്ങൾ പൂരിപ്പിക്കുക.", "click"),
  step(target("import-upload"), "Choose the completed spreadsheet.", "പൂരിപ്പിച്ച സ്പ്രെഡ്ഷീറ്റ് തിരഞ്ഞെടുക്കുക.", "wait"),
  step(target("import-submit"), "Review the rows and import the valid records.", "വിവരങ്ങൾ പരിശോധിച്ച് ഇംപോർട്ട് ചെയ്യുക.", "save"),
];

const teacherForm = (editing: boolean): PracticeStep[] => [
  step(target("teacher-name"), "Enter the teacher's full name.", "അധ്യാപകന്റെ പേര് നൽകുക.", "input", true),
  ...(!editing ? [
    step(target("teacher-username"), "Enter a username.", "യൂസർനെയിം നൽകുക.", "input", true),
    step('[name="teacher_create_pwd_field"]', "Set a password for the teacher.", "അധ്യാപകന്റെ പാസ്‌വേഡ് നൽകുക.", "input", true),
  ] : []),
  step(target("teacher-save"), "Review the other details and save.", "മറ്റ് വിവരങ്ങൾ പരിശോധിച്ച് സേവ് ചെയ്യുക.", "save"),
];

const classForm = [
  step('[title^="Select class:"]', "Select a grade.", "ക്ലാസ് തിരഞ്ഞെടുക്കുക."),
  step("#class-division", "Choose or enter a division.", "ഡിവിഷൻ തിരഞ്ഞെടുക്കുക."),
  step("#class-display-name", "Review the class display name.", "ക്ലാസിന്റെ പേര് പരിശോധിക്കുക.", "input", true),
  step('[title^="Select class teacher:"]', "Choose a class teacher if applicable.", "ക്ലാസ് അധ്യാപകനെ തിരഞ്ഞെടുക്കുക."),
  step(target("class-save"), "Save the class.", "ക്ലാസ് സേവ് ചെയ്യുക.", "save"),
];

const subjectForm = (editing: boolean): PracticeStep[] => [
  step("#subject-name", "Enter the subject name.", "വിഷയത്തിന്റെ പേര് നൽകുക.", "input", true),
  ...(!editing ? [step('[title^="Select class:"]', "Choose the class for this subject.", "വിഷയത്തിന്റെ ക്ലാസ് തിരഞ്ഞെടുക്കുക.")] : []),
  step(target("subject-save"), "Review the remaining details and save.", "മറ്റ് വിവരങ്ങൾ പരിശോധിച്ച് സേവ് ചെയ്യുക.", "save"),
];

const examReport = (section: string) => [
  step(target("exam-row"), "Open an exam.", "ഒരു പരീക്ഷ തുറക്കൂ.", "click"),
  step(target("exam-report"), "Open Report.", "Report അമർത്തൂ.", "click"),
  step(`${target("exam-report-sections")} button`, "Open the report sections.", "റിപ്പോർട്ട് വിഭാഗങ്ങൾ തുറക്കൂ.", "click"),
  step(target(`exam-report-${section}`), "Choose the report section.", "റിപ്പോർട്ട് വിഭാഗം തിരഞ്ഞെടുക്കൂ.", "click"),
];

export const practiceSteps: Record<string, readonly PracticeStep[]> = {
  "students/view-list": [step(student("view-list"), "Explore the student roster.", "വിദ്യാർത്ഥികളുടെ പട്ടിക പരിശോധിക്കുക.")],
  "students/search": [step(student("search"), "Type a name or admission number.", "പേരോ അഡ്മിഷൻ നമ്പറോ നൽകുക.", "input", true)],
  "students/view-profile": [step(student("view-profile"), "Click a student's name.", "വിദ്യാർത്ഥിയുടെ പേരിൽ അമർത്തുക.", "click"), step(target("student-profile"), "Review the student's profile.", "വിദ്യാർത്ഥിയുടെ വിവരങ്ങൾ പരിശോധിക്കുക.")],
  "students/add": [step(student("add"), "Click Add Student.", "വിദ്യാർത്ഥിയെ ചേർക്കുക അമർത്തുക.", "click"), ...studentForm(false)],
  "students/edit": [step(student("view-profile"), "Open a student profile.", "വിദ്യാർത്ഥിയുടെ പ്രൊഫൈൽ തുറക്കുക.", "click"), step(target("student-edit"), "Click Edit.", "തിരുത്തുക അമർത്തുക.", "click"), ...studentForm(true)],
  "students/import": [step(student("import"), "Click Import.", "ഇംപോർട്ട് അമർത്തുക.", "click"), ...importSteps],
  "students/export": [step(student("export"), "Open export options.", "ഡൗൺലോഡ് ഓപ്ഷനുകൾ തുറക്കുക.", "click"), step(target("student-export-format"), "Choose your export format and scope.", "ഡൗൺലോഡ് ഫോർമാറ്റ് തിരഞ്ഞെടുക്കുക."), step(target("student-export"), "Export the list.", "പട്ടിക ഡൗൺലോഡ് ചെയ്യുക.", "save")],
  "classes/view-list": [step(cls("view-list"), "Review the class list.", "ക്ലാസുകളുടെ പട്ടിക പരിശോധിക്കുക.")],
  "classes/search": [step(cls("search"), "Enter a class name.", "ക്ലാസിന്റെ പേര് നൽകുക.", "input", true)],
  "classes/view-details": [step(cls("view-details"), "Open a class.", "ഒരു ക്ലാസ് തുറക്കുക.", "click"), step("#class-subjects-title", "Review its subjects and students.", "വിഷയങ്ങളും വിദ്യാർത്ഥികളും പരിശോധിക്കുക.")],
  "classes/add": [step(cls("add"), "Click Add Class.", "ക്ലാസ് ചേർക്കുക അമർത്തുക.", "click"), ...classForm],
  "classes/edit": [step(cls("view-details"), "Open a class.", "ഒരു ക്ലാസ് തുറക്കുക.", "click"), step(target("class-edit"), "Click Edit class.", "ക്ലാസ് തിരുത്തുക അമർത്തുക.", "click"), ...classForm],
  "classes/deactivate": [step(cls("view-details"), "Open the class you want to deactivate.", "നിർജ്ജീവമാക്കേണ്ട ക്ലാസ് തുറക്കുക.", "click"), step(target("class-deactivate"), "Click Deactivate.", "നിർജ്ജീവമാക്കുക അമർത്തുക.", "click"), step(target("class-confirm"), "Review the warning and confirm only if appropriate.", "മുന്നറിയിപ്പ് പരിശോധിച്ച് ആവശ്യമെങ്കിൽ സ്ഥിരീകരിക്കുക.", "save")],
  "subjects/view-list": [step("#subjects-list-title", "Review the subjects.", "വിഷയങ്ങൾ പരിശോധിക്കുക.")],
  "subjects/search": [step('[aria-label="Search subjects"]', "Enter a subject name.", "വിഷയത്തിന്റെ പേര് നൽകുക.", "input", true)],
  "subjects/filter": [step('[aria-label^="Filter by class"]', "Choose a class to filter subjects.", "വിഷയങ്ങൾ തിരിക്കാൻ ക്ലാസ് തിരഞ്ഞെടുക്കുക.")],
  "subjects/view-details": [step(target("subject-profile"), "Open a subject.", "ഒരു വിഷയം തുറക്കുക.", "click"), step(target("subject-details"), "Review the subject details.", "വിഷയത്തിന്റെ വിവരങ്ങൾ പരിശോധിക്കുക.")],
  "subjects/add": [step(target("subject-add"), "Click Add Subject.", "വിഷയം ചേർക്കുക അമർത്തുക.", "click"), ...subjectForm(false)],
  "subjects/edit": [step(target("subject-profile"), "Open a subject.", "ഒരു വിഷയം തുറക്കുക.", "click"), step(target("subject-edit"), "Click Edit subject.", "വിഷയം തിരുത്തുക അമർത്തുക.", "click"), ...subjectForm(true)],
  "subjects/sync-teacher": [step(target("subject-sync"), "Click Sync Teacher.", "അധ്യാപകനെ നിയോഗിക്കുക അമർത്തുക.", "click"), step(target("sync-class"), "Choose the class.", "ക്ലാസ് തിരഞ്ഞെടുക്കുക."), step(target("sync-teacher"), "Choose the teacher.", "അധ്യാപകനെ തിരഞ്ഞെടുക്കുക."), step(target("sync-save"), "Assign the teacher.", "അധ്യാപകനെ നിയോഗിക്കുക.", "save")],
  "teachers/view-list": [step("#teachers-list-title", "Review the teacher list.", "അധ്യാപകരുടെ പട്ടിക പരിശോധിക്കുക.")],
  "teachers/search": [step('[aria-label="Search teachers"]', "Search by teacher name or username.", "പേരോ യൂസർനെയിമോ നൽകി തിരയുക.", "input", true)],
  "teachers/view-profile": [step(target("teacher-profile"), "Open a teacher profile.", "അധ്യാപകന്റെ പ്രൊഫൈൽ തുറക്കുക.", "click"), step(target("teacher-details"), "Review the profile details.", "പ്രൊഫൈൽ പരിശോധിക്കുക.")],
  "teachers/add": [step(target("teacher-add"), "Click Add Teacher.", "അധ്യാപകനെ ചേർക്കുക അമർത്തുക.", "click"), ...teacherForm(false)],
  "teachers/edit": [step(target("teacher-profile"), "Open a teacher profile.", "അധ്യാപകന്റെ പ്രൊഫൈൽ തുറക്കുക.", "click"), step(target("teacher-edit"), "Click Edit teacher.", "അധ്യാപകനെ തിരുത്തുക അമർത്തുക.", "click"), ...teacherForm(true)],
  "teachers/delete": [step(target("teacher-profile"), "Open the teacher account.", "അധ്യാപകന്റെ പ്രൊഫൈൽ തുറക്കുക.", "click"), step(target("teacher-delete"), "Click Delete.", "നീക്കം ചെയ്യുക അമർത്തുക.", "click"), step(target("teacher-confirm"), "Review and confirm deletion if appropriate.", "പരിശോധിച്ച് ആവശ്യമെങ്കിൽ സ്ഥിരീകരിക്കുക.", "save")],
  "teachers/import": [step(target("teacher-import"), "Open teacher import.", "അധ്യാപക ഇംപോർട്ട് തുറക്കുക.", "click"), ...importSteps],
  "teacher-checkin/view-day": [step(target("checkin-day"), "Open By Day.", "ദിവസം അനുസരിച്ച് തുറക്കുക.", "click"), step(target("checkin-summary"), "Review the daily check-ins.", "ദിവസത്തെ ഹാജർ പരിശോധിക്കുക.")],
  "teacher-checkin/change-date": [step(target("checkin-day"), "Open By Day.", "ദിവസം അനുസരിച്ച് തുറക്കുക.", "click"), step('[aria-label="Choose attendance date"]', "Choose another attendance date.", "മറ്റൊരു തീയതി തിരഞ്ഞെടുക്കുക.")],
  "teacher-checkin/search-teacher": [step(target("checkin-teacher"), "Open By Teacher.", "അധ്യാപകൻ അനുസരിച്ച് തുറക്കുക.", "click"), step('[aria-label="Search teachers"]', "Enter a teacher's name.", "അധ്യാപകന്റെ പേര് നൽകുക.", "input", true)],
  "teacher-checkin/view-history": [step(target("checkin-teacher"), "Open By Teacher.", "അധ്യാപകൻ അനുസരിച്ച് തുറക്കുക.", "click"), step(target("checkin-profile"), "Click a teacher.", "ഒരു അധ്യാപകനെ തിരഞ്ഞെടുക്കുക.", "click"), step(target("checkin-history"), "Review the check-in history.", "ഹാജർ ചരിത്രം പരിശോധിക്കുക.")],
  "attendance/overview": [step(target("attendance-overview"), "Open Overview.", "ഹാജർ അവലോകനം തുറക്കുക.")],
  "attendance/select-class": [step('[aria-label^="Select class"]', "Choose a class.", "ഒരു ക്ലാസ് തിരഞ്ഞെടുക്കുക.")],
  "attendance/daily": [step(target("attendance-daily"), "Open Daily.", "ദൈനംദിന ഹാജർ തുറക്കുക.", "click"), step('[aria-label="Choose attendance date"]', "Review the day's recorded attendance.", "ദിവസത്തെ ഹാജർ പരിശോധിക്കുക.")],
  "attendance/mark": [step(target("attendance-mark"), "Open Mark Attendance.", "ഹാജർ രേഖപ്പെടുത്തുക അമർത്തുക.", "click"), step(target("attendance-editor"), "Choose a class and date, then mark students' statuses.", "ക്ലാസും തീയതിയും തിരഞ്ഞെടുത്ത് ഹാജർ രേഖപ്പെടുത്തുക."), step(target("attendance-save"), "Save attendance.", "ഹാജർ സേവ് ചെയ്യുക.", "save")],
  "attendance/export": [step('[aria-label="Attendance options"]', "Open attendance options.", "ഹാജർ ഓപ്ഷനുകൾ തുറക്കുക.", "click"), step(target("attendance-report"), "Click Download report.", "റിപ്പോർട്ട് ഡൗൺലോഡ് അമർത്തുക.", "click"), step(target("attendance-download"), "Download the saved attendance report.", "ഹാജർ റിപ്പോർട്ട് ഡൗൺലോഡ് ചെയ്യുക.", "save")],
  "attendance/import": [step('[aria-label="Attendance options"]', "Open attendance options.", "ഹാജർ ഓപ്ഷനുകൾ തുറക്കുക.", "click"), step(target("attendance-import"), "Open previous month import.", "കഴിഞ്ഞ മാസത്തെ ഹാജർ ഇംപോർട്ട് തുറക്കുക.", "click"), step(target("attendance-import-template"), "Download the template and fill it in.", "ടെംപ്ലേറ്റ് ഡൗൺലോഡ് ചെയ്ത് പൂരിപ്പിക്കുക.", "click"), step(target("attendance-import-upload"), "Select the filled spreadsheet.", "പൂരിപ്പിച്ച സ്പ്രെഡ്ഷീറ്റ് തിരഞ്ഞെടുക്കുക.", "wait"), step(target("attendance-import-submit"), "Review and import attendance.", "ഹാജർ പരിശോധിച്ച് ഇംപോർട്ട് ചെയ്യുക.", "save")],
  "exams/search": [
    step('[aria-label="Search exams by name"]', "Enter an exam name.", "പരീക്ഷയുടെ പേര് നൽകൂ.", "input", true),
    step('[aria-label^="Sort exams:"]', "Open the sorting options.", "സോർട്ടിംഗ് ഓപ്ഷനുകൾ തുറക്കൂ.", "click"),
    step(target("exam-sort-option"), "Choose Name A–Z to sort by name.", "പേര് അനുസരിച്ച് ക്രമീകരിക്കാൻ Name A–Z തിരഞ്ഞെടുക്കൂ.", "click"),
  ],
  "exams/create": [
    step(target("exam-create"), "Click Create Exam.", "Create Exam അമർത്തൂ.", "click"),
    step("#admin-exam-name", "Enter the exam name.", "പരീക്ഷയുടെ പേര് നൽകൂ.", "input", true),
    step("#admin-exam-form", "Choose all required dates and review the remaining settings.", "ആവശ്യമായ തീയതികളും മറ്റു വിവരങ്ങളും നൽകൂ."),
    step('button[form="admin-exam-form"][type="submit"]', "Create the exam.", "പരീക്ഷ സൃഷ്ടിക്കൂ.", "save"),
  ],
  "exams/mark-entry": [
    step(target("exam-row"), "Open an exam.", "ഒരു പരീക്ഷ തുറക്കൂ.", "click"),
    step('input[type="number"]:not([disabled])', "Review the class and subject, then enter marks.", "ക്ലാസും വിഷയവും പരിശോധിച്ച് മാർക്ക് നൽകൂ.", "input", true),
    step(target("exam-save-marks"), "Save the marks.", "മാർക്ക് സേവ് ചെയ്യൂ.", "save"),
  ],
  "exams/result-sheet": [...examReport("table"), step(target("exam-report-content-table"), "Review the class marks and export controls.", "ക്ലാസ് മാർക്കും എക്സ്പോർട്ട് ഓപ്ഷനുകളും പരിശോധിക്കൂ.")],
  "exams/mark-cards": [...examReport("marklist"), step('[aria-label="Choose student mark card"] button', "Choose a student to view the mark card.", "മാർക്ക് കാർഡ് കാണാൻ വിദ്യാർത്ഥിയെ തിരഞ്ഞെടുക്കൂ.", "click")],
  "exams/final-status": [...examReport("status"), step(target("exam-report-content-status"), "Review the statuses, grades and save options.", "അന്തിമ ഫലവും ഗ്രേഡും സേവ് ഓപ്ഷനുകളും പരിശോധിക്കൂ.")],
  "exams/result-announcement": [...examReport("announcement"), step(target("exam-report-content-announcement"), "Review the announcement poster.", "ഫലപ്രഖ്യാപന പോസ്റ്റർ പരിശോധിക്കൂ.")],
  "exams/rank-posters": [...examReport("posters"), step('[aria-label="Choose rank poster"] button', "Choose a ranked student.", "റാങ്ക് നേടിയ വിദ്യാർത്ഥിയെ തിരഞ്ഞെടുക്കൂ.", "click")],
  "class-tests/search": [
    step('[aria-label="Search class tests by name"]', "Enter a test name.", "ടെസ്റ്റിന്റെ പേര് നൽകൂ.", "input", true),
    step('[aria-label^="Sort class tests:"]', "Open the sorting options.", "സോർട്ടിംഗ് ഓപ്ഷനുകൾ തുറക്കൂ.", "click"),
    step(target("class-test-sort-option"), "Choose Name A–Z to sort by name.", "പേര് അനുസരിച്ച് ക്രമീകരിക്കാൻ Name A–Z തിരഞ്ഞെടുക്കൂ.", "click"),
  ],
  "class-tests/create": [
    step(target("class-test-create"), "Click New Class Test.", "New Class Test അമർത്തൂ.", "click"),
    step("#class-test-name", "Enter the test name.", "ടെസ്റ്റിന്റെ പേര് നൽകൂ.", "input", true),
    step("#class-test-form", "Choose a class and subject, and review the dates and marks.", "ക്ലാസും വിഷയവും തിരഞ്ഞെടുത്ത് തീയതിയും മാർക്കും പരിശോധിക്കൂ."),
    step('button[form="class-test-form"][type="submit"]', "Create the test.", "ടെസ്റ്റ് സൃഷ്ടിക്കൂ.", "save"),
  ],
  "class-tests/details": [
    step(target("class-test-row"), "Open a test.", "ഒരു ടെസ്റ്റ് തുറക്കൂ.", "click"),
    step(target("class-test-details"), "Review the test information.", "ടെസ്റ്റിന്റെ വിവരങ്ങൾ പരിശോധിക്കൂ."),
  ],
  "class-tests/mark-entry": [
    step(target("class-test-row") + '[data-mark-entry-available="true"]', "Open a test with mark entry available.", "മാർക്ക് എൻട്രി ലഭ്യമായ ടെസ്റ്റ് തുറക്കൂ.", "click"),
    step(target("class-test-mark-entry"), "Select Mark Entry.", "Mark Entry തിരഞ്ഞെടുക്കൂ.", "click"),
    step('input[type="number"]:not([disabled])', "Enter the student's marks.", "വിദ്യാർത്ഥിയുടെ മാർക്ക് നൽകൂ.", "input", true),
    step(target("class-test-save-marks"), "Save the marks.", "മാർക്ക് സേവ് ചെയ്യൂ.", "save"),
  ],
  "class-tests/result-sheet": [
    step(target("class-test-row") + '[data-report-available="true"]', "Open a class test.", "ഒരു ക്ലാസ് ടെസ്റ്റ് തുറക്കൂ.", "click"),
    step(target("class-test-mark-entry") + ", " + target("class-test-view-results"), "Open Mark Entry or View Results.", "Mark Entry അല്ലെങ്കിൽ View Results തുറക്കൂ.", "click"),
    step(target("class-test-report"), "Open Report.", "Report അമർത്തൂ.", "click"),
    step('[aria-label="Report export controls"]', "Review the report and export options.", "റിപ്പോർട്ടും എക്സ്പോർട്ട് ഓപ്ഷനുകളും പരിശോധിക്കൂ."),
  ],
  "leave-requests/overview": [step("h1", "Review pending requests.", "തീരുമാനിക്കാത്ത അപേക്ഷകൾ പരിശോധിക്കൂ.")],
  "leave-requests/search": [
    step(target("leave-approved"), "Select Approved to view accepted requests.", "അംഗീകരിച്ച അപേക്ഷകൾ കാണാൻ Approved തിരഞ്ഞെടുക്കൂ.", "click"),
    step(target("leave-rejected"), "Select Rejected to view declined requests.", "നിരസിച്ച അപേക്ഷകൾ കാണാൻ Rejected തിരഞ്ഞെടുക്കൂ.", "click"),
    step(target("leave-pending"), "Return to Pending.", "Pending തിരഞ്ഞെടുക്കൂ.", "click"),
    step(target("leave-search"), "Search by name or admission number.", "പേരോ അഡ്മിഷൻ നമ്പറോ നൽകി തിരയൂ.", "input", true),
    step('[aria-label^="Sort leave requests:"]', "Open the sorting options.", "സോർട്ടിംഗ് ഓപ്ഷനുകൾ തുറക്കൂ.", "click"),
    step(target("leave-sort-name-asc"), "Choose Name A–Z to sort by student name.", "പേര് അനുസരിച്ച് ക്രമീകരിക്കാൻ Name A–Z തിരഞ്ഞെടുക്കൂ.", "click"),
  ],
  "leave-requests/details": [step(target("leave-row"), "Open a request.", "ഒരു അപേക്ഷ തുറക്കൂ.", "click"), step(target("leave-details"), "Review the reason and dates.", "കാരണവും തീയതികളും പരിശോധിക്കൂ.")],
  "leave-requests/review": [
    step(target("leave-row") + '[data-leave-status="PENDING"]', "Open a pending request.", "തീരുമാനിക്കാത്ത അപേക്ഷ തുറക്കൂ.", "click"),
    step(target("leave-note"), "Enter a review note if needed.", "ആവശ്യമെങ്കിൽ കുറിപ്പ് നൽകൂ.", "input"),
    step(target("leave-review-actions"), "Choose Approve or Reject after reviewing.", "പരിശോധിച്ച ശേഷം അംഗീകരിക്കുകയോ നിരസിക്കുകയോ ചെയ്യൂ.", "save"),
  ],
  "ibadah/overview": [
    step(target("ibadah-overview-tab"), "Open Overview.", "Overview തുറക്കൂ.", "click"),
    step('[aria-label="Ibadah overview date range"]', "Explore All Time, Last 7 Days, This Month, Last Month and Last 90 Days.", "All Time, Last 7 Days, This Month, Last Month, Last 90 Days എന്നിവ പരിശോധിക്കൂ."),
    step('[aria-label="Custom date range"]', "Choose a custom date range and apply the filter.", "ഇഷ്ടമുള്ള തീയതി പരിധി തിരഞ്ഞെടുത്ത് പ്രയോഗിക്കൂ."),
    step('[aria-label="Class summaries"]', "Review the prayer completion, student participation, days reported and Quran pages for each class.", "ഓരോ ക്ലാസിന്റെയും നമസ്കാരം, വിദ്യാർത്ഥികളുടെ പങ്കാളിത്തം, ദിവസങ്ങൾ, ഖുർആൻ പേജുകൾ എന്നിവ പരിശോധിക്കൂ."),
  ],
  "ibadah/daily": [
    step(target("ibadah-daily-overview-tab"), "Open Daily.", "Daily തുറക്കൂ.", "click"),
    step('[role="group"][aria-label="Choose ibadah date"]', "Choose different dates to compare daily performance.", "വ്യത്യസ്ത തീയതികൾ തിരഞ്ഞെടുത്ത് ദിവസത്തെ പ്രകടനം താരതമ്യം ചെയ്യൂ."),
    step('[aria-label="Class summaries"]', "Scroll through individual class summaries.", "ഓരോ ക്ലാസിന്റെയും ദിവസത്തെ കണക്കുകൾ പരിശോധിക്കൂ."),
  ],
  "ibadah/class-periods": [
    step('button[aria-label^="Active class:"], button[aria-label^="സജീവ ക്ലാസ്:"]', "Open the class selector.", "ക്ലാസ് പട്ടിക തുറക്കൂ.", "click"),
    step(target("ibadah-picker-class"), "Choose a class.", "ഒരു ക്ലാസ് തിരഞ്ഞെടുക്കൂ.", "click"),
    step(target("ibadah-weekly"), "Select Weekly.", "Weekly തിരഞ്ഞെടുക്കൂ.", "click"),
    step('[aria-label="Choose ibadah week"]', "Choose a different week.", "മറ്റൊരു ആഴ്ച തിരഞ്ഞെടുക്കൂ."),
    step(target("ibadah-monthly"), "Select Monthly.", "Monthly തിരഞ്ഞെടുക്കൂ.", "click"),
    step('[aria-label="Choose ibadah month"]', "Choose a different month.", "മറ്റൊരു മാസം തിരഞ്ഞെടുക്കൂ."),
    step(target("ibadah-custom"), "Select Custom.", "Custom തിരഞ്ഞെടുക്കൂ.", "click"),
    step('[aria-label="Custom date range"]', "Choose and apply a custom date range.", "സ്വന്തം തീയതി പരിധി തിരഞ്ഞെടുത്ത് പ്രയോഗിക്കൂ."),
  ],
  "ibadah/student-reports": [
    step('button[aria-label^="Active class:"], button[aria-label^="സജീവ ക്ലാസ്:"]', "Open the class selector.", "ക്ലാസ് പട്ടിക തുറക്കൂ.", "click"),
    step(target("ibadah-picker-class"), "Choose a class.", "ഒരു ക്ലാസ് തിരഞ്ഞെടുക്കൂ.", "click"),
    step(target("ibadah-weekly"), "Open a period view.", "ആഴ്ചയിലെ രേഖകൾ തുറക്കൂ.", "click"),
    step(target("ibadah-student"), "Open a student's record.", "വിദ്യാർത്ഥിയുടെ രേഖ തുറക്കൂ.", "click"),
    step('[aria-label="Ibadah day"]', "Change the day and review the student's prayers and Quran pages.", "തീയതി മാറ്റി വിദ്യാർത്ഥിയുടെ നമസ്കാരവും ഖുർആൻ പേജുകളും പരിശോധിക്കൂ."),
    step(target("ibadah-student-close"), "Close the student record.", "വിദ്യാർത്ഥിയുടെ രേഖ അടയ്ക്കൂ.", "click"),
    step(target("ibadah-weekly"), "Select Weekly.", "Weekly തിരഞ്ഞെടുക്കൂ.", "click"),
    step(target("ibadah-download-report"), "Download the weekly report.", "ആഴ്ച റിപ്പോർട്ട് ഡൗൺലോഡ് ചെയ്യൂ.", "click"),
    step(target("ibadah-monthly"), "Select Monthly.", "Monthly തിരഞ്ഞെടുക്കൂ.", "click"),
    step(target("ibadah-download-report"), "Download the monthly report.", "മാസ റിപ്പോർട്ട് ഡൗൺലോഡ് ചെയ്യൂ.", "click"),
    step(target("ibadah-custom"), "Select Custom.", "Custom തിരഞ്ഞെടുക്കൂ.", "click"),
    step(target("ibadah-download-report"), "Download the custom date-range report.", "തിരഞ്ഞെടുത്ത കാലയളവിന്റെ റിപ്പോർട്ട് ഡൗൺലോഡ് ചെയ്യൂ.", "click"),
  ],
  "best-performance/filters": [
    step(target("ranking-overall"), "Select Overall.", "Overall തിരഞ്ഞെടുക്കൂ.", "click"),
    step(target("ranking-boys"), "Choose Boys.", "ആൺകുട്ടികളെ തിരഞ്ഞെടുക്കൂ.", "click"),
    step(target("ranking-girls"), "Choose Girls.", "പെൺകുട്ടികളെ തിരഞ്ഞെടുക്കൂ.", "click"),
    step(target("ranking-all"), "Return to All students.", "എല്ലാ വിദ്യാർത്ഥികളെയും തിരഞ്ഞെടുക്കൂ.", "click"),
    step('button[aria-label^="Choose class:"], button[aria-label^="ക്ലാസ് തിരഞ്ഞെടുക്കുക:"]', "Open the class selector.", "ക്ലാസ് പട്ടിക തുറക്കൂ.", "click"),
    step(target("ranking-class-option"), "Choose a class.", "ക്ലാസ് തിരഞ്ഞെടുക്കൂ.", "click"),
    step(target("ranking-ibadah"), "Switch to Ibadah.", "Ibadah തിരഞ്ഞെടുക്കൂ.", "click"),
  ],
  "best-performance/dates": [
    step('button[aria-label^="Last 7 Days:"], button[aria-label^="കഴിഞ്ഞ 7 ദിവസം:"]', "Choose Last 7 Days.", "കഴിഞ്ഞ 7 ദിവസം തിരഞ്ഞെടുക്കൂ.", "click"),
    step('button[aria-label^="This Month:"], button[aria-label^="ഈ മാസം:"]', "Choose This Month.", "ഈ മാസം തിരഞ്ഞെടുക്കൂ.", "click"),
    step('button[aria-label^="Last Month:"], button[aria-label^="കഴിഞ്ഞ മാസം:"]', "Choose Last Month.", "കഴിഞ്ഞ മാസം തിരഞ്ഞെടുക്കൂ.", "click"),
    step('button[aria-label^="Last 90 Days:"], button[aria-label^="കഴിഞ്ഞ 90 ദിവസം:"]', "Choose Last 90 Days.", "കഴിഞ്ഞ 90 ദിവസം തിരഞ്ഞെടുക്കൂ.", "click"),
    step('button[aria-label="Custom date range"]', "Open the custom date picker.", "തീയതി തിരഞ്ഞെടുക്കാനുള്ള കലണ്ടർ തുറക്കൂ.", "click"),
    step('[role="dialog"]', "Clear the range if needed, then select a start and end date and apply the filter.", "ആവശ്യമെങ്കിൽ പഴയ പരിധി മായ്ച്ച് ആരംഭവും അവസാനവും തിരഞ്ഞെടുത്ത് ഫിൽട്ടർ പ്രയോഗിക്കൂ."),
  ],
  "best-performance/downloads": [
    step(target("ranking-report"), "Download the ranking report as a PDF.", "റാങ്കിംഗ് PDF റിപ്പോർട്ട് ഡൗൺലോഡ് ചെയ്യൂ.", "click"),
    step(target("ranking-poster"), "Open the poster options.", "പോസ്റ്റർ ഓപ്ഷനുകൾ തുറക്കൂ.", "click"),
    step(target("ranking-poster-download"), "Download the combined top-three poster.", "മികച്ച മൂന്ന് പേരുടെ പോസ്റ്റർ ഡൗൺലോഡ് ചെയ്യൂ.", "save"),
  ],
  "best-performance/student-details": [
    step(target("ranking-overall"), "Select Overall.", "Overall തിരഞ്ഞെടുക്കൂ.", "click"),
    step(`${target("ranking-students")} button[aria-label$=" · Performance details"], ${target("ranking-students")} button[aria-label$=" · പ്രകടന വിവരങ്ങൾ"]`, "Open a student's full Overall report.", "വിദ്യാർത്ഥിയുടെ Overall റിപ്പോർട്ട് തുറക്കൂ.", "click"),
    step('[role="dialog"] button[aria-label="Close"]', "Review the details, then close the report.", "വിവരങ്ങൾ പരിശോധിച്ച് റിപ്പോർട്ട് അടയ്ക്കൂ.", "click"),
    step(target("ranking-ibadah"), "Switch to Ibadah.", "Ibadah തിരഞ്ഞെടുക്കൂ.", "click"),
    step(`${target("ranking-students")} button[aria-label$=" · Performance details"], ${target("ranking-students")} button[aria-label$=" · പ്രകടന വിവരങ്ങൾ"]`, "Open a student's full Ibadah report.", "വിദ്യാർത്ഥിയുടെ ഇബാദത്ത് റിപ്പോർട്ട് തുറക്കൂ.", "click"),
  ],
};
