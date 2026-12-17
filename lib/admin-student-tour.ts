import { markAdminTourStep } from "@/lib/admin-tour-progress";

type TourCopy = { ml: string; eng: string };

export const adminStudentTourActions = {
  "students/view-list": {
    score: 1,
    label: { ml: "വിദ്യാർത്ഥികളുടെ പട്ടിക", eng: "View the student list" },
    tourCommand: {
      ml: "വിദ്യാർത്ഥികൾ എന്ന വിഭാഗം തുറന്ന് പട്ടിക നോക്കൂ.",
      eng: "Open Students and take a look at the roster.",
    },
  },
  "students/search": {
    score: 1,
    label: { ml: "വിദ്യാർത്ഥിയെ തിരയുക", eng: "Search for a student" },
    tourCommand: {
      ml: "പേരോ അഡ്മിഷൻ നമ്പറോ നൽകി ഒരു വിദ്യാർത്ഥിയെ തിരഞ്ഞുനോക്കൂ.",
      eng: "Search for a student by name or admission number.",
    },
  },
  "students/view-profile": {
    score: 1,
    label: { ml: "വിദ്യാർത്ഥിയുടെ പ്രൊഫൈൽ", eng: "View a student profile" },
    tourCommand: {
      ml: "ഒരു വിദ്യാർത്ഥിയുടെ പേരിൽ അമർത്തി പ്രൊഫൈൽ തുറന്നുനോക്കൂ.",
      eng: "Select a student’s name to open their profile.",
    },
  },
  "students/add": {
    score: 1,
    label: { ml: "വിദ്യാർത്ഥിയെ ചേർക്കുക", eng: "Add a student" },
    tourCommand: {
      ml: "ഒരു പുതിയ വിദ്യാർത്ഥിയുടെ വിവരങ്ങൾ നൽകി സേവ് ചെയ്യൂ.",
      eng: "Enter a new student’s details and save their record.",
    },
  },
  "students/edit": {
    score: 1,
    label: { ml: "വിദ്യാർത്ഥിയുടെ വിവരങ്ങൾ തിരുത്തുക", eng: "Edit a student" },
    tourCommand: {
      ml: "വിദ്യാർത്ഥിയുടെ പ്രൊഫൈൽ തുറന്ന് വിവരങ്ങൾ തിരുത്തി സേവ് ചെയ്യൂ.",
      eng: "Open a student’s profile, choose Edit, and save your changes.",
    },
  },
  "students/import": {
    score: 1,
    label: { ml: "വിദ്യാർത്ഥികളെ ഇംപോർട്ട് ചെയ്യുക", eng: "Import students" },
    tourCommand: {
      ml: "ഇംപോർട്ട് ടെംപ്ലേറ്റ് ഉപയോഗിച്ച് വിദ്യാർത്ഥികളുടെ വിവരങ്ങൾ ചേർക്കൂ.",
      eng: "Use the import template to add student records from a spreadsheet.",
    },
  },
  "students/export": {
    score: 1,
    label: { ml: "പട്ടിക ഡൗൺലോഡ് ചെയ്യുക", eng: "Export the student list" },
    tourCommand: {
      ml: "വിദ്യാർത്ഥികളുടെ പട്ടിക Excel അല്ലെങ്കിൽ CSV ഫയലായി ഡൗൺലോഡ് ചെയ്യൂ.",
      eng: "Download the student list as an Excel or CSV file.",
    },
  },
} satisfies Record<string, { score: number; label: TourCopy; tourCommand: TourCopy }>;

export type AdminStudentTourStep = keyof typeof adminStudentTourActions;
export const adminStudentTourSteps = Object.keys(adminStudentTourActions) as AdminStudentTourStep[];

export function markAdminStudentTourStep(scope: string | null, step: AdminStudentTourStep) {
  markAdminTourStep(scope, step);
}
