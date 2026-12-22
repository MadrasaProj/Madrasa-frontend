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
};
