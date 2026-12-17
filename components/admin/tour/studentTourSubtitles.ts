import type { AdminStudentTourStep } from "@/lib/admin-student-tour";

export type TourSubtitle = {
  /** Milliseconds from the start of the chapter in the original rrweb recording. */
  atMs: number;
  ml: string;
  eng: string;
};

export const studentTourSubtitles: Record<AdminStudentTourStep, readonly TourSubtitle[]> = {
  "students/view-list": [
    { atMs: 0, ml: "ഡാഷ്ബോർഡിൽ നിന്ന് വിദ്യാർത്ഥികൾ തുറക്കൂ.", eng: "Open Students from the dashboard." },
    { atMs: 830, ml: "വിദ്യാർത്ഥികളുടെ പേരും ക്ലാസും അഡ്മിഷൻ നമ്പറും ഇവിടെ കാണാം.", eng: "Review the names, classes, and admission numbers." },
  ],
  "students/search": [
    { atMs: 0, ml: "തിരയൽ ബോക്സിൽ പേരോ അഡ്മിഷൻ നമ്പറോ നൽകൂ.", eng: "Enter a name or admission number in the search box." },
    { atMs: 1670, ml: "തിരയലിന് യോജിക്കുന്ന വിദ്യാർത്ഥികൾ പട്ടികയിൽ കാണും.", eng: "The list shows matching students." },
  ],
  "students/view-profile": [
    { atMs: 0, ml: "പ്രൊഫൈൽ തുറക്കാൻ വിദ്യാർത്ഥിയുടെ പേരിൽ അമർത്തൂ.", eng: "Select a student’s name to open their profile." },
    { atMs: 730, ml: "അഡ്മിഷൻ നമ്പറും ക്ലാസും മറ്റ് വിവരങ്ങളും പരിശോധിക്കൂ.", eng: "Review the admission number, class, and other details." },
  ],
  "students/add": [
    { atMs: 0, ml: "‘Add Student’ അമർത്തൂ.", eng: "Select Add Student." },
    { atMs: 705, ml: "വിദ്യാർത്ഥിയുടെ പേരും അഡ്മിഷൻ നമ്പറും നൽകൂ.", eng: "Enter the student’s name and admission number." },
    { atMs: 1990, ml: "രക്ഷിതാവിന്റെ വിവരങ്ങളിലേക്ക് കടക്കൂ.", eng: "Continue to the Parent section." },
    { atMs: 2160, ml: "രക്ഷിതാവിന്റെ ഫോൺ നമ്പറും ലോഗിൻ പാസ്‌വേഡും നൽകൂ.", eng: "Enter the parent’s phone number and login password." },
    { atMs: 3110, ml: "അടിയന്തര വിവരങ്ങളിലേക്ക് കടക്കൂ. ആവശ്യമെങ്കിൽ അവ ചേർക്കാം.", eng: "Continue to Emergency. These details are optional." },
    { atMs: 3920, ml: "വിവരങ്ങൾ സേവ് ചെയ്യാൻ ‘Admit Student’ അമർത്തൂ.", eng: "Select Admit Student to save the record." },
    { atMs: 4120, ml: "പുതിയ വിദ്യാർത്ഥി പട്ടികയിൽ കാണും.", eng: "The new student appears in the roster." },
  ],
  "students/edit": [
    { atMs: 0, ml: "തിരുത്തേണ്ട വിദ്യാർത്ഥിയുടെ പ്രൊഫൈൽ തുറക്കൂ.", eng: "Open the profile of the student you want to edit." },
    { atMs: 969, ml: "പ്രൊഫൈലിൽ ‘Edit’ അമർത്തൂ.", eng: "Select Edit in the student profile." },
    { atMs: 1938, ml: "ആവശ്യമായ വിവരങ്ങൾ തിരുത്തൂ. ഇവിടെ പേര് തിരുത്തുന്നു.", eng: "Update the details you need to change. This demo edits the name." },
    { atMs: 3510, ml: "രക്ഷിതാവിന്റെ വിവരങ്ങളിലേക്ക് കടക്കൂ.", eng: "Continue to the Parent section." },
    { atMs: 4459, ml: "അടിയന്തര കോൺടാക്റ്റ് വിവരങ്ങൾ പരിശോധിക്കൂ.", eng: "Continue to Emergency to review the contact details." },
    { atMs: 5399, ml: "തിരുത്തലുകൾ സേവ് ചെയ്യാൻ ‘Save changes’ അമർത്തൂ.", eng: "Select Save changes to update the student record." },
    { atMs: 6374, ml: "തിരുത്തിയ പേര് വിദ്യാർത്ഥി പട്ടികയിൽ കാണാം.", eng: "Check that the updated name appears in the student list." },
  ],
  "students/import": [
    { atMs: 0, ml: "വിദ്യാർത്ഥി പട്ടികയിൽ ‘Import’ അമർത്തൂ.", eng: "Select Import from the Students page." },
    { atMs: 730, ml: "പൂരിപ്പിച്ച Excel അല്ലെങ്കിൽ CSV ടെംപ്ലേറ്റ് അപ്‌ലോഡ് ചെയ്യൂ.", eng: "Upload a completed Excel or CSV template." },
    { atMs: 1670, ml: "പ്രിവ്യൂവിൽ പിശകുകളുണ്ടോ എന്ന് പരിശോധിക്കൂ.", eng: "Review the preview for any errors." },
    { atMs: 2470, ml: "ശരിയായ വരികൾ ചേർക്കാൻ ‘Import’ അമർത്തൂ.", eng: "Select Import to confirm the valid rows." },
    { atMs: 2720, ml: "എത്ര വിദ്യാർത്ഥികളെ ചേർത്തുവെന്ന് പരിശോധിക്കൂ.", eng: "Check how many records were imported." },
  ],
  "students/export": [
    { atMs: 0, ml: "വിദ്യാർത്ഥി പട്ടികയിൽ ‘Export’ അമർത്തൂ.", eng: "Select Export from the Students page." },
    { atMs: 730, ml: "ഏതൊക്കെ വിദ്യാർത്ഥികൾ ഉൾപ്പെടുമെന്ന് പരിശോധിക്കൂ.", eng: "Review which students will be included." },
    { atMs: 1450, ml: "Excel അല്ലെങ്കിൽ CSV തിരഞ്ഞെടുക്കൂ. ഇവിടെ CSV ആണ് ഉപയോഗിക്കുന്നത്.", eng: "Choose Excel or CSV. This demo uses CSV." },
    { atMs: 2380, ml: "പട്ടിക ഡൗൺലോഡ് ചെയ്യാൻ ‘Export CSV’ അമർത്തൂ.", eng: "Select Export CSV to download the list." },
    { atMs: 2640, ml: "ഡൗൺലോഡ് പൂർത്തിയായതായി അറിയിപ്പ് കാണും.", eng: "The download confirmation appears." },
  ],
};
