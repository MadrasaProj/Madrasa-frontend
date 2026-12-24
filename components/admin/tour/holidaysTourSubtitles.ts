import type { DemoSubtitle } from "@/components/tour/DemoPlayer";

export const holidaysTourSubtitles: Record<string, readonly DemoSubtitle[]> = {
  "holidays/weekly": [
    { atMs: 0, eng: "Friday is the default weekly holiday.", ml: "വെള്ളിയാഴ്ചയാണ് പതിവ് അവധി." },
    { atMs: 1500, eng: "Select Saturday to add it. Changes save automatically.", ml: "ശനിയാഴ്ച കൂടി തിരഞ്ഞെടുക്കുക. മാറ്റങ്ങൾ സ്വയം സേവ് ചെയ്യും." },
    { atMs: 4900, eng: "Tap Saturday again to remove it.", ml: "ശനിയാഴ്ച ഒഴിവാക്കാൻ വീണ്ടും അമർത്തുക." },
  ],
  "holidays/calendar": [
    { atMs: 0, eng: "The calendar shows weekly and scheduled holidays.", ml: "കലണ്ടറിൽ പ്രതിവാര അവധികളും മറ്റ് അവധികളും കാണാം." },
    { atMs: 1500, eng: "Select January from the month picker.", ml: "മാസങ്ങളുടെ പട്ടികയിൽ നിന്ന് ജനുവരി തിരഞ്ഞെടുക്കുക." },
    { atMs: 4600, eng: "Choose 2027 to see next January.", ml: "അടുത്ത ജനുവരി കാണാൻ 2027 തിരഞ്ഞെടുക്കുക." },
    { atMs: 7700, eng: "Tap a free date to start a holiday.", ml: "അവധി ചേർക്കാൻ ഒഴിവുള്ള തീയതി അമർത്തുക." },
  ],
  "holidays/list": [
    { atMs: 0, eng: "Select List to see scheduled holidays by month.", ml: "അവധികൾ മാസം തിരിച്ച് കാണാൻ പട്ടിക തിരഞ്ഞെടുക്കുക." },
    { atMs: 5500, eng: "Add holiday works in either view. On phones, it appears at the bottom.", ml: "രണ്ട് കാഴ്ചകളിലും അവധി ചേർക്കാം. ഫോണിൽ ബട്ടൺ താഴെയാണ്." },
  ],
  "holidays/add": [
    { atMs: 0, eng: "Tap December 21 to set the start date.", ml: "ആരംഭ തീയതിയായി ഡിസംബർ 21 തിരഞ്ഞെടുക്കുക." },
    { atMs: 3100, eng: "For one day, leave End date blank.", ml: "ഒരു ദിവസത്തേക്ക് അവസാന തീയതി ഒഴിച്ചിടുക." },
    { atMs: 5300, eng: "Rain · Red Alert fills in the title and description.", ml: "മഴ · റെഡ് അലർട്ട് തിരഞ്ഞെടുത്താൽ തലക്കെട്ടും വിവരണവും ലഭിക്കും." },
    { atMs: 7900, eng: "Range Meeting is another preset.", ml: "റേഞ്ച് മീറ്റിംഗും തിരഞ്ഞെടുക്കാം." },
    { atMs: 10300, eng: "For a longer holiday, choose the last day. Here it’s December 23.", ml: "ഒന്നിലധികം ദിവസങ്ങൾക്ക് അവസാന ദിവസം തിരഞ്ഞെടുക്കുക. ഇവിടെ ഡിസംബർ 23 ആണ്." },
    { atMs: 14500, eng: "Replace the preset title with Study break.", ml: "തലക്കെട്ട് പഠനാവധി എന്നാക്കി മാറ്റുക." },
    { atMs: 19900, eng: "Add an optional description.", ml: "ആവശ്യമെങ്കിൽ വിവരണം നൽകുക." },
    { atMs: 24500, eng: "All classes are included by default. Select Class 6 A to limit this holiday.", ml: "സാധാരണയായി എല്ലാ ക്ലാസുകൾക്കും അവധിയാണ്. ആറാം ക്ലാസ് എ മാത്രം തിരഞ്ഞെടുക്കുക." },
    { atMs: 29000, eng: "Check the dates and class, then save with Add holiday.", ml: "തീയതികളും ക്ലാസും പരിശോധിച്ച് അവധി ചേർക്കുക അമർത്തുക." },
  ],
};
