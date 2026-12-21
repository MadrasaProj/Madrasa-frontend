import type { DemoSubtitle } from "@/components/tour/DemoPlayer";

export const teachersTourSubtitles: Record<string, readonly DemoSubtitle[]> = {
  "teachers/view-list": [
    { atMs: 0, ml: "മെനുവിൽ നിന്ന് അധ്യാപകർ തുറക്കൂ.", eng: "Open Teachers from the menu." },
    { atMs: 2495, ml: "പേര്, യൂസർനെയിം, നില എന്നിവ പരിശോധിക്കൂ.", eng: "Review names, usernames and status." },
  ],
  "teachers/search": [
    { atMs: 0, ml: "പേരോ യൂസർനെയിമോ നൽകി തിരയൂ.", eng: "Search by name or username." },
  ],
  "teachers/view-profile": [
    { atMs: 0, ml: "അധ്യാപകന്റെ വിവരങ്ങൾ തുറക്കൂ.", eng: "Select a teacher to open their details." },
    { atMs: 1062, ml: "യൂസർനെയിം, നില, ക്ലാസുകൾ പരിശോധിക്കൂ.", eng: "Review username, status and assigned classes." },
  ],
  "teachers/add": [
    { atMs: 0, ml: "വിവരങ്ങൾ അടച്ച് തിരയൽ ഒഴിവാക്കൂ.", eng: "Close details and clear the search." },
    { atMs: 2766, ml: "‘Add Teacher’ അമർത്തൂ.", eng: "Select Add Teacher." },
    { atMs: 3819, ml: "അധ്യാപകന്റെ മുഴുവൻ പേര് നൽകൂ.", eng: "Enter the teacher’s full name." },
    { atMs: 6414, ml: "യൂസർനെയിമും പാസ്‌വേഡും നൽകൂ.", eng: "Enter a username and a password." },
    { atMs: 11200, ml: "അധ്യാപക അക്കൗണ്ട് ചേർക്കൂ.", eng: "Create the teacher account." },
  ],
  "teachers/edit": [
    { atMs: 0, ml: "പുതിയ അധ്യാപകനെ തുറന്ന് ‘Edit teacher’ അമർത്തൂ.", eng: "Open the new teacher and select Edit teacher." },
    { atMs: 2267, ml: "പേര് തിരുത്തൂ.", eng: "Update the name." },
    { atMs: 5328, ml: "‘Save Changes’ അമർത്തൂ.", eng: "Select Save Changes." },
  ],
  "teachers/delete": [
    { atMs: 0, ml: "ആവശ്യമില്ലാത്ത അക്കൗണ്ട് തുറന്ന് ‘Delete’ അമർത്തൂ.", eng: "Open the unused account and select Delete." },
    { atMs: 2220, ml: "അറിയിപ്പ് വായിച്ച് നീക്കം ചെയ്യൽ സ്ഥിരീകരിക്കൂ.", eng: "Read the warning and confirm deletion." },
  ],
  "teachers/import": [
    { atMs: 0, ml: "അധ്യാപകരുടെ പേജിൽ ‘Import’ അമർത്തൂ.", eng: "Select Import on the Teachers page." },
    { atMs: 1107, ml: "പൂരിപ്പിച്ച CSV അല്ലെങ്കിൽ Excel ടെംപ്ലേറ്റ് അപ്‌ലോഡ് ചെയ്യൂ.", eng: "Upload the completed CSV or Excel template." },
    { atMs: 2427, ml: "പ്രിവ്യൂ പരിശോധിച്ച് ശരിയായ വരി ഇംപോർട്ട് ചെയ്യൂ.", eng: "Review the preview and import the valid row." },
    { atMs: 3554, ml: "ഇംപോർട്ട് ഫലം പരിശോധിച്ച് ‘Done’ അമർത്തൂ.", eng: "Review the import result and select Done." },
  ],
};
