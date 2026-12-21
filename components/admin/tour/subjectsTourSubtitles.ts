import type { DemoSubtitle } from "@/components/tour/DemoPlayer";

export const subjectsTourSubtitles: Record<string, readonly DemoSubtitle[]> = {
  "subjects/view-list": [
    { atMs: 0, ml: "മെനുവിൽ നിന്ന് വിഷയങ്ങൾ തുറക്കൂ.", eng: "Open Subjects from the menu." },
    { atMs: 2576, ml: "വിഷയങ്ങളുടെ എണ്ണവും നിലയും പരിശോധിക്കൂ.", eng: "Review subject counts and status." },
  ],
  "subjects/filter": [
    { atMs: 0, ml: "ഒരു ക്ലാസ് തിരഞ്ഞെടുത്ത് വിഷയങ്ങൾ പരിശോധിക്കൂ.", eng: "Choose a class to filter its subjects." },
  ],
  "subjects/search": [
    { atMs: 0, ml: "തിരയൽ ബോക്സിൽ വിഷയത്തിന്റെ പേര് നൽകൂ.", eng: "Enter a subject name in the search box." },
    { atMs: 1911, ml: "തിരയലിന് യോജിക്കുന്ന വിഷയം പരിശോധിക്കൂ.", eng: "Review the matching subject." },
  ],
  "subjects/view-details": [
    { atMs: 0, ml: "ഖുർആൻ വിഷയം തുറക്കൂ.", eng: "Select Quran to open its details." },
    { atMs: 1050, ml: "ക്ലാസ്, അധ്യാപകൻ, നില എന്നിവ പരിശോധിക്കൂ.", eng: "Review the class, teacher and status." },
  ],
  "subjects/add": [
    { atMs: 0, ml: "വിവരങ്ങൾ അടച്ച് തിരയൽ ഒഴിവാക്കൂ.", eng: "Close the details and clear the search." },
    { atMs: 2837, ml: "‘Add Subject’ അമർത്തി പേര് നൽകൂ.", eng: "Select Add Subject and enter a name." },
    { atMs: 6262, ml: "അധ്യാപകനെ തിരഞ്ഞെടുക്കൂ.", eng: "Choose an assigned teacher." },
    { atMs: 8739, ml: "പുതിയ വിഷയം സേവ് ചെയ്യൂ.", eng: "Save the new subject." },
  ],
  "subjects/edit": [
    { atMs: 0, ml: "പുതിയ വിഷയം തുറന്ന് ‘Edit subject’ അമർത്തൂ.", eng: "Open the new subject and select Edit subject." },
    { atMs: 2259, ml: "വിഷയത്തിന്റെ പേര് തിരുത്തൂ.", eng: "Change the subject name." },
    { atMs: 5414, ml: "തിരുത്തലുകൾ സേവ് ചെയ്യൂ.", eng: "Save your changes." },
  ],
  "subjects/sync-teacher": [
    { atMs: 0, ml: "പീരിയഡ് അടിസ്ഥാനത്തിലുള്ള രീതിയിൽ ‘Sync Teacher’ അമർത്തൂ.", eng: "In period-based mode, select Sync Teacher." },
    { atMs: 1047, ml: "ഈ ക്ലാസിലെ എല്ലാ വിഷയങ്ങൾക്കും അധ്യാപകനെ തിരഞ്ഞെടുക്കൂ.", eng: "Choose a teacher for all active subjects in this class." },
    { atMs: 3765, ml: "‘Assign’ അമർത്തി അറിയിപ്പ് പരിശോധിക്കൂ.", eng: "Select Assign and review the confirmation." },
  ],
};
