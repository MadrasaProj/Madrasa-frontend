import type { AdminClassTourStep } from "@/lib/admin-class-tour";
import type { DemoSubtitle } from "@/components/tour/DemoPlayer";

export const classTourSubtitles: Record<AdminClassTourStep, readonly DemoSubtitle[]> = {
  "classes/view-list": [
    { atMs: 0, ml: "ഡാഷ്ബോർഡിൽ നിന്ന് ക്ലാസുകൾ തുറക്കൂ.", eng: "Open Classes from the dashboard." },
    { atMs: 1135, ml: "ക്ലാസുകൾ, വിദ്യാർത്ഥികൾ, വിഷയങ്ങൾ, അധ്യാപകർ എന്നിവയുടെ വിവരങ്ങൾ പരിശോധിക്കൂ.", eng: "Review the class, student, subject, and teacher counts." },
  ],
  "classes/search": [
    { atMs: 0, ml: "തിരയൽ ബോക്സിൽ ക്ലാസിന്റെ പേര് നൽകൂ.", eng: "Enter a class name in the search box." },
    { atMs: 2049, ml: "തിരയലിന് യോജിക്കുന്ന ക്ലാസുകൾ പട്ടികയിൽ കാണും.", eng: "The list shows matching classes." },
  ],
  "classes/view-details": [
    { atMs: 0, ml: "വിവരങ്ങൾ തുറക്കാൻ ക്ലാസിന്റെ പേരിൽ അമർത്തൂ.", eng: "Select a class to open its details." },
    { atMs: 1134, ml: "ക്ലാസ് അധ്യാപകൻ, വിഷയങ്ങൾ, വിദ്യാർത്ഥികൾ എന്നിവ പരിശോധിക്കൂ.", eng: "Review the class teacher, subjects, and students." },
  ],
  "classes/add": [
    { atMs: 0, ml: "പട്ടികയിലേക്ക് മടങ്ങി തിരയൽ ഒഴിവാക്കൂ.", eng: "Return to the list and clear the search." },
    { atMs: 2899, ml: "‘Add Class’ അമർത്തൂ.", eng: "Select Add Class." },
    { atMs: 4026, ml: "ക്ലാസ് തിരഞ്ഞെടുക്കൂ.", eng: "Choose the grade level." },
    { atMs: 6718, ml: "ഡിവിഷൻ തിരഞ്ഞെടുത്താൽ പേര് സ്വയമേവ വരും.", eng: "Choose a division to generate the display name." },
    { atMs: 7974, ml: "ക്ലാസ് അധ്യാപകനെ തിരഞ്ഞെടുക്കൂ.", eng: "Choose a class teacher." },
    { atMs: 10558, ml: "‘Create Class’ അമർത്തി സേവ് ചെയ്യൂ.", eng: "Select Create Class to save." },
    { atMs: 11825, ml: "പുതിയ ക്ലാസ് പട്ടികയിൽ കാണും.", eng: "The new class appears in the list." },
  ],
  "classes/edit": [
    { atMs: 0, ml: "തിരുത്തേണ്ട ക്ലാസ് തുറന്ന് ‘Edit class’ അമർത്തൂ.", eng: "Open the class and select Edit class." },
    { atMs: 2231, ml: "ആവശ്യമായ വിവരങ്ങൾ തിരുത്തൂ. ഇവിടെ പേര് തിരുത്തുന്നു.", eng: "Update the details. This demo changes the display name." },
    { atMs: 5170, ml: "‘Save Changes’ അമർത്തൂ.", eng: "Select Save Changes." },
    { atMs: 6309, ml: "തിരുത്തിയ പേര് പട്ടികയിൽ കാണാം.", eng: "The updated name appears in the list." },
  ],
  "classes/deactivate": [
    { atMs: 0, ml: "ആവശ്യമില്ലാത്ത ക്ലാസ് തുറന്ന് ‘Deactivate’ അമർത്തൂ.", eng: "Open the unused class and select Deactivate." },
    { atMs: 2235, ml: "അറിയിപ്പ് പരിശോധിച്ച് നിർജ്ജീവമാക്കൽ സ്ഥിരീകരിക്കൂ.", eng: "Read the warning and confirm deactivation." },
    { atMs: 4679, ml: "അറിയിപ്പ് പരിശോധിക്കൂ. ക്ലാസ് പട്ടികയിൽ നിന്ന് നീക്കം ചെയ്യപ്പെടും.", eng: "Check the confirmation. The class is removed from the list." },
  ],
};
