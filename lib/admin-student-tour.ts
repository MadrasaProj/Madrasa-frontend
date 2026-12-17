import { useAuthStore } from "@/store/auth";

type TourCopy = { ml: string; eng: string };

export const adminStudentTour = {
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

export type AdminStudentTourStep = keyof typeof adminStudentTour;
export const adminStudentTourSteps = Object.keys(adminStudentTour) as AdminStudentTourStep[];

const changeEvent = "admin-student-tour:change";
const memory = new Map<string, string>();

export function useAdminStudentTourScope() {
  const user = useAuthStore((state) => state.user);
  const clientId = useAuthStore((state) => state.activeClientId);

  if (!user || !clientId || (user.actorType !== "CLIENT_ADMIN" && user.actorType !== "SUPER_ADMIN")) {
    return null;
  }

  return `madrasa:admin-tour:${encodeURIComponent(clientId)}:${encodeURIComponent(user.id)}`;
}

export function readTourValue(key: string) {
  try {
    return memory.get(key) ?? window.localStorage.getItem(key);
  } catch {
    return memory.get(key);
  }
}

export function writeTourValue(key: string, value: string) {
  if (readTourValue(key) === value) return;
  try {
    window.localStorage.setItem(key, value);
    memory.delete(key);
  } catch {
    memory.set(key, value);
  }
  window.dispatchEvent(new Event(changeEvent));
}

export function markAdminStudentTourStep(scope: string | null, step: AdminStudentTourStep) {
  if (scope) writeTourValue(`${scope}:${step}`, "1");
}

export function subscribeToAdminStudentTour(callback: () => void) {
  window.addEventListener(changeEvent, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(changeEvent, callback);
    window.removeEventListener("storage", callback);
  };
}
