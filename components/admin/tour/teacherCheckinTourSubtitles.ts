import type { DemoSubtitle } from "@/components/tour/DemoPlayer";

export const teacherCheckinTourSubtitles: Record<string, readonly DemoSubtitle[]> = {
  "teacher-checkin/view-day": [
    { atMs: 0, ml: "ഡാഷ്ബോർഡിൽ നിന്ന് അധ്യാപക ഹാജർ തുറക്കൂ.", eng: "Open Teacher Check-in from the dashboard." },
    { atMs: 1177, ml: "ചെക്ക് ഇൻ, ചെക്ക് ഔട്ട് സമയങ്ങളും സജീവ സെഷനുകളും പരിശോധിക്കൂ.", eng: "Review check-in times, check-out times and active sessions." },
  ],
  "teacher-checkin/change-date": [
    { atMs: 0, ml: "തീയതി പട്ടികയിൽ നിന്ന് മറ്റൊരു ദിവസം തിരഞ്ഞെടുക്കൂ.", eng: "Choose another date in the date strip." },
    { atMs: 1069, ml: "തിരഞ്ഞെടുത്ത ദിവസത്തെ ഹാജർ പരിശോധിക്കൂ.", eng: "Review the attendance for that date." },
  ],
  "teacher-checkin/search-teacher": [
    { atMs: 0, ml: "‘By Teacher’ തിരഞ്ഞെടുക്കൂ.", eng: "Switch to By Teacher." },
    { atMs: 1112, ml: "അധ്യാപകന്റെ പേര് നൽകി തിരയൂ.", eng: "Search for a teacher by name." },
  ],
  "teacher-checkin/view-history": [
    { atMs: 0, ml: "അധ്യാപകന്റെ ഹാജർ ചരിത്രം തുറക്കൂ.", eng: "Open the teacher’s check-in history." },
    { atMs: 1081, ml: "ഹാജർ ദിവസങ്ങളും സമയങ്ങളും പരിശോധിക്കൂ.", eng: "Review attendance days and check-in and check-out times." },
  ],
};
