import { markAdminTourStep } from "@/lib/admin-tour-progress";

export const adminClassTourActions = {
  "classes/view-list": {
    score: 1,
    label: { ml: "ക്ലാസുകളുടെ പട്ടിക", eng: "View the class list" },
    tourCommand: { ml: "ക്ലാസുകൾ തുറന്ന് പട്ടിക പരിശോധിക്കൂ.", eng: "Open Classes and review the class list." },
  },
  "classes/search": {
    score: 1,
    label: { ml: "ക്ലാസ് തിരയുക", eng: "Search for a class" },
    tourCommand: { ml: "ക്ലാസിന്റെ പേര് നൽകി തിരഞ്ഞുനോക്കൂ.", eng: "Search for a class by name." },
  },
  "classes/view-details": {
    score: 1,
    label: { ml: "ക്ലാസിന്റെ വിവരങ്ങൾ", eng: "View class details" },
    tourCommand: { ml: "ഒരു ക്ലാസ് തുറന്ന് അധ്യാപകൻ, വിഷയങ്ങൾ, വിദ്യാർത്ഥികൾ എന്നിവ പരിശോധിക്കൂ.", eng: "Open a class to review its teacher, subjects, and students." },
  },
  "classes/add": {
    score: 1,
    label: { ml: "ക്ലാസ് ചേർക്കുക", eng: "Add a class" },
    tourCommand: { ml: "ക്ലാസ്, ഡിവിഷൻ, അധ്യാപകൻ എന്നിവ തിരഞ്ഞെടുത്ത് പുതിയ ക്ലാസ് ചേർക്കൂ.", eng: "Choose a grade, division, and teacher to create a class." },
  },
  "classes/edit": {
    score: 1,
    label: { ml: "ക്ലാസ് തിരുത്തുക", eng: "Edit a class" },
    tourCommand: { ml: "ഒരു ക്ലാസ് തുറന്ന് വിവരങ്ങൾ തിരുത്തി സേവ് ചെയ്യൂ.", eng: "Open a class, select Edit class, and save your changes." },
  },
  "classes/deactivate": {
    score: 1,
    label: { ml: "ക്ലാസ് നിർജ്ജീവമാക്കുക", eng: "Deactivate a class" },
    tourCommand: { ml: "ആവശ്യമില്ലാത്ത ക്ലാസ് തിരഞ്ഞെടുത്ത് നിർജ്ജീവമാക്കൂ.", eng: "Open a class you no longer need and confirm deactivation." },
  },
};

export type AdminClassTourStep = keyof typeof adminClassTourActions;
export const adminClassTourSteps = Object.keys(adminClassTourActions) as AdminClassTourStep[];

export function markAdminClassTourStep(scope: string | null, step: AdminClassTourStep) {
  markAdminTourStep(scope, step);
}
