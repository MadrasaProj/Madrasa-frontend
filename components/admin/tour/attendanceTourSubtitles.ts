import type { DemoSubtitle } from "@/components/tour/DemoPlayer";

export const attendanceTourSubtitles: Record<string, readonly DemoSubtitle[]> = {
  "attendance/overview": [
    { atMs: 0, ml: "മെനുവിൽ നിന്ന് ഹാജർ തുറക്കൂ.", eng: "Open Attendance from the menu." },
    { atMs: 2598, ml: "എല്ലാ ക്ലാസുകളുടെയും ഹാജർ കണക്കുകൾ പരിശോധിക്കൂ.", eng: "Review the attendance totals for all classes." },
  ],
  "attendance/select-class": [
    { atMs: 0, ml: "ഹാജർ പരിശോധിക്കാൻ ക്ലാസ് തിരഞ്ഞെടുക്കൂ.", eng: "Select a class to review its summary." },
    { atMs: 2366, ml: "വിദ്യാർത്ഥികളുടെ ഹാജർ പരിശോധിക്കൂ.", eng: "Review the student attendance records." },
  ],
  "attendance/daily": [
    { atMs: 0, ml: "സേവ് ചെയ്ത ഹാജർ പരിശോധിക്കാൻ ‘Daily’ തിരഞ്ഞെടുക്കൂ.", eng: "Select Daily to review the saved statuses." },
    { atMs: 1111, ml: "ഹാജരായവരും ഹാജരാകാത്തവരും പരിശോധിക്കൂ.", eng: "Review the present and absent students." },
  ],
  "attendance/mark": [
    { atMs: 0, ml: "ഹാജർ തിരുത്താൻ ‘Daily Attendance’ തുറക്കൂ.", eng: "Open Daily Attendance to edit the selected class." },
    { atMs: 1100, ml: "സ്വിച്ച് ഉപയോഗിച്ച് ബിലാലിന്റെ ഹാജർ രേഖപ്പെടുത്തൂ.", eng: "Mark Bilal present using the switch." },
    { atMs: 2181, ml: "ഹാജർ സേവ് ചെയ്യാൻ ‘Save’ അമർത്തൂ.", eng: "Select Save to update attendance." },
  ],
  "attendance/export": [
    { atMs: 0, ml: "ഹാജർ ഓപ്ഷനുകൾ തുറക്കൂ.", eng: "Open Attendance options." },
    { atMs: 1261, ml: "‘Download report’ തിരഞ്ഞെടുക്കൂ.", eng: "Select Download report." },
    { atMs: 2545, ml: "ദിവസത്തെ Excel റിപ്പോർട്ട് ഡൗൺലോഡ് ചെയ്യാൻ എല്ലാ ക്ലാസുകളും തിരഞ്ഞെടുക്കൂ.", eng: "Choose all classes to download the daily Excel report." },
    { atMs: 4009, ml: "ഡൗൺലോഡ് പൂർത്തിയായതായി അറിയിപ്പ് പരിശോധിക്കൂ.", eng: "Check the download confirmation." },
  ],
  "attendance/import": [
    { atMs: 0, ml: "ഹാജർ ഓപ്ഷനുകളിൽ ‘Import previous month’ തിരഞ്ഞെടുക്കൂ.", eng: "Choose Import previous month in Attendance options." },
    { atMs: 2407, ml: "ക്ലാസ്, മാസം, വർഷം എന്നിവ പരിശോധിക്കൂ.", eng: "Review the class, month and year." },
    { atMs: 3210, ml: "പൂരിപ്പിച്ച ഹാജർ ഷീറ്റ് അപ്‌ലോഡ് ചെയ്യൂ.", eng: "Upload a completed attendance spreadsheet." },
    { atMs: 4431, ml: "ശരിയായ ഹാജർ രേഖകൾ പരിശോധിച്ച് ഇംപോർട്ട് ചെയ്യൂ.", eng: "Review the valid records and import attendance." },
    { atMs: 5559, ml: "ഇംപോർട്ട് പൂർത്തിയായതായി പരിശോധിക്കൂ.", eng: "Review the import confirmation." },
  ],
};
