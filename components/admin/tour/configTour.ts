import { adminTourNarration } from "./adminTourNarration";
import type { AdminTourDefinition } from "./AdminTour";

const steps = [
  {
    id: "config/general",
    tab: "general",
    target: '#name',
    label: { eng: "General information", ml: "പൊതുവിവരങ്ങൾ" },
    tourCommand: { eng: "Review the madrasa’s basic details and address.", ml: "മദ്റസയുടെ വിവരങ്ങളും വിലാസവും പരിശോധിക്കൂ." },
    subtitles: [
      { atMs: 0, eng: "Enter the madrasa name and its Arabic name.", ml: "മദ്റസയുടെ പേരും അറബി പേരും നൽകൂ." },
      { atMs: 986, eng: "Add the phone, email, website and year established.", ml: "ഫോൺ, ഇമെയിൽ, വെബ്സൈറ്റ്, സ്ഥാപിച്ച വർഷം എന്നിവ നൽകൂ." },
      { atMs: 1953, eng: "Enter the street address, city and state.", ml: "വിലാസം, നഗരം, സംസ്ഥാനം എന്നിവ നൽകൂ." },
      { atMs: 2919, eng: "Check the country and PIN code, then save.", ml: "രാജ്യവും പിൻകോഡും പരിശോധിച്ച് സേവ് ചെയ്യൂ." },
    ],
  },
  {
    id: "config/management",
    tab: "management",
    target: '#principalName',
    label: { eng: "Sadr Muallim", ml: "സദർ മുഅല്ലിം" },
    tourCommand: { eng: "Review the head master’s contact details.", ml: "സദർ മുഅല്ലിമിന്റെ വിവരങ്ങൾ പരിശോധിക്കൂ." },
    subtitles: [
      { atMs: 0, eng: "Open Management and enter the Sadr Muallim’s name.", ml: "Management തുറന്ന് സദർ മുഅല്ലിമിന്റെ പേര് നൽകൂ." },
      { atMs: 1472, eng: "Add the head master’s phone number.", ml: "സദർ മുഅല്ലിമിന്റെ ഫോൺ നമ്പർ നൽകൂ." },
      { atMs: 2447, eng: "Enter the email address.", ml: "ഇമെയിൽ വിലാസം നൽകൂ." },
    ],
  },
  {
    id: "config/settings",
    tab: "management",
    target: '#timezone',
    label: { eng: "Madrasa settings", ml: "മദ്റസ ക്രമീകരണങ്ങൾ" },
    tourCommand: { eng: "Set the time zone, language, currency and logo.", ml: "സമയമേഖല, ഭാഷ, കറൻസി, ലോഗോ എന്നിവ ക്രമീകരിക്കൂ." },
    subtitles: [
      { atMs: 0, eng: "Set the time zone, language and currency code.", ml: "സമയമേഖല, ഭാഷ, കറൻസി കോഡ് എന്നിവ നൽകൂ." },
      { atMs: 964, eng: "Paste the direct URL of the madrasa logo.", ml: "മദ്റസയുടെ ലോഗോയുടെ ലിങ്ക് നൽകൂ." },
      { atMs: 1931, eng: "Use Save Configuration to apply your changes.", ml: "മാറ്റങ്ങൾ സൂക്ഷിക്കാൻ Save Configuration അമർത്തൂ." },
    ],
  },
  {
    id: "config/attendance",
    tab: "attendance",
    target: '[data-config-mode]',
    label: { eng: "Attendance mode", ml: "ഹാജർ രീതി" },
    tourCommand: { eng: "Choose class-based or period-based attendance.", ml: "ക്ലാസ് അല്ലെങ്കിൽ പീരിയഡ് അടിസ്ഥാനത്തിലുള്ള ഹാജർ തിരഞ്ഞെടുക്കൂ." },
    subtitles: [
      { atMs: 0, eng: "Open Attendance to check the current mode.", ml: "നിലവിലെ രീതി അറിയാൻ Attendance തുറക്കൂ." },
      { atMs: 1461, eng: "Class Based lets the class teacher mark attendance once a day.", ml: "Class Based രീതിയിൽ ക്ലാസ് അധ്യാപകൻ ദിവസത്തിൽ ഒരിക്കൽ ഹാജർ രേഖപ്പെടുത്തും." },
      { atMs: 2898, eng: "Period Based lets each subject teacher mark attendance every period.", ml: "Period Based രീതിയിൽ ഓരോ പീരിയഡിലും വിഷയാധ്യാപകൻ ഹാജർ രേഖപ്പെടുത്തും." },
      { atMs: 4347, eng: "Select Save Attendance Mode to apply the choice.", ml: "തിരഞ്ഞെടുത്ത രീതി സൂക്ഷിക്കാൻ Save Attendance Mode അമർത്തൂ." },
    ],
  },
  {
    id: "config/committee",
    tab: "attendance",
    target: '#committee-attendance',
    label: { eng: "Committee view", ml: "കമ്മിറ്റി കാഴ്ച" },
    tourCommand: { eng: "Choose which attendance details the committee can see.", ml: "കമ്മിറ്റിക്ക് കാണാവുന്ന ഹാജർ വിവരങ്ങൾ തിരഞ്ഞെടുക്കൂ." },
    subtitles: [
      { atMs: 0, eng: "Turn off attendance to hide student and teacher attendance from the committee dashboard.", ml: "കമ്മിറ്റി ഡാഷ്ബോർഡിൽ വിദ്യാർത്ഥികളുടെയും അധ്യാപകരുടെയും ഹാജർ മറയ്ക്കാൻ ഈ സ്വിച്ച് ഓഫ് ചെയ്യൂ." },
      { atMs: 1427, eng: "Save this setting separately. Committee members can still sign in.", ml: "ഈ മാറ്റം പ്രത്യേകം സേവ് ചെയ്യൂ. കമ്മിറ്റി അംഗങ്ങൾക്ക് തുടർന്നും ലോഗിൻ ചെയ്യാം." },
      { atMs: 2398, eng: "The second switch controls teacher check-in and check-out times.", ml: "രണ്ടാമത്തെ സ്വിച്ച് അധ്യാപകരുടെ ചെക്ക് ഇൻ, ചെക്ക് ഔട്ട് സമയങ്ങൾ നിയന്ത്രിക്കുന്നു." },
      { atMs: 3830, eng: "Use Save below this switch to apply the change.", ml: "ഈ മാറ്റം സൂക്ഷിക്കാൻ താഴെയുള്ള Save അമർത്തൂ." },
    ],
  },
  {
    id: "config/schedule",
    tab: "ibadah",
    target: '#ibadah-reminder',
    label: { eng: "Nightly Ibadah alert", ml: "രാത്രിയിലെ ഇബാദത്ത് ഓർമ്മപ്പെടുത്തൽ" },
    tourCommand: { eng: "Set a nightly reminder for parents.", ml: "രക്ഷിതാക്കൾക്ക് രാത്രിയിലെ ഓർമ്മപ്പെടുത്തൽ ക്രമീകരിക്കൂ." },
    subtitles: [
      { atMs: 0, eng: "Open Ibadah Alert to schedule a reminder about prayers and deeds.", ml: "നമസ്കാരവും സൽപ്രവൃത്തികളും ഓർമ്മിപ്പിക്കാൻ Ibadah Alert തുറക്കൂ." },
      { atMs: 1447, eng: "Use the switch to enable or pause nightly notifications.", ml: "രാത്രിയിലെ അറിയിപ്പുകൾ ഓൺ ചെയ്യാനോ നിർത്താനോ ഈ സ്വിച്ച് ഉപയോഗിക്കൂ." },
      { atMs: 2414, eng: "Choose the evening delivery time in Indian Standard Time.", ml: "ഇന്ത്യൻ സമയം അനുസരിച്ച് അറിയിപ്പ് അയയ്ക്കേണ്ട സമയം തിരഞ്ഞെടുക്കൂ." },
    ],
  },
  {
    id: "config/message",
    tab: "ibadah",
    target: '#ibadah-title',
    label: { eng: "Notification content", ml: "അറിയിപ്പിന്റെ ഉള്ളടക്കം" },
    tourCommand: { eng: "Edit the reminder and check the phone preview.", ml: "ഓർമ്മപ്പെടുത്തൽ തിരുത്തി ഫോണിലെ രൂപം പരിശോധിക്കൂ." },
    subtitles: [
      { atMs: 0, eng: "Write a short notification title.", ml: "അറിയിപ്പിന് ഒരു ചെറിയ തലക്കെട്ട് നൽകൂ." },
      { atMs: 3428, eng: "Use {madrasaName} in the message to insert your madrasa’s name.", ml: "സന്ദേശത്തിൽ മദ്റസയുടെ പേര് ചേർക്കാൻ {madrasaName} ഉപയോഗിക്കൂ." },
      { atMs: 4397, eng: "Check how the message looks on a parent’s phone.", ml: "രക്ഷിതാവിന്റെ ഫോണിൽ സന്ദേശം എങ്ങനെ കാണുമെന്ന് പരിശോധിക്കൂ." },
    ],
  },
  {
    id: "config/test",
    tab: "ibadah",
    target: '[data-config-preview]',
    label: { eng: "Preview and test", ml: "പരിശോധനയും പരീക്ഷണവും" },
    tourCommand: { eng: "Check the audience before sending a test alert.", ml: "പരീക്ഷണ അറിയിപ്പ് അയയ്ക്കും മുമ്പ് ലഭിക്കുന്നവരുടെ എണ്ണം പരിശോധിക്കൂ." },
    subtitles: [
      { atMs: 0, eng: "Save the schedule and notification content.", ml: "സമയവും അറിയിപ്പിന്റെ ഉള്ളടക്കവും സേവ് ചെയ്യൂ." },
      { atMs: 981, eng: "Preview Audience counts eligible parents without sending a message.", ml: "Preview Audience വഴി സന്ദേശം അയയ്ക്കാതെ അർഹരായ രക്ഷിതാക്കളുടെ എണ്ണം അറിയാം." },
      { atMs: 1947, eng: "Send Test Alert Now sends a real reminder to eligible parents.", ml: "Send Test Alert Now അമർത്തിയാൽ അർഹരായ രക്ഷിതാക്കൾക്ക് അറിയിപ്പ് ലഭിക്കും." },
    ],
  },
  {
    id: "config/parents",
    tab: "parent-modules",
    target: '[aria-label="Fees for parents"]',
    label: { eng: "Parent modules", ml: "രക്ഷിതാക്കളുടെ വിഭാഗങ്ങൾ" },
    tourCommand: { eng: "Choose which features appear on the parent dashboard.", ml: "രക്ഷിതാക്കളുടെ ഡാഷ്ബോർഡിൽ കാണേണ്ട വിഭാഗങ്ങൾ തിരഞ്ഞെടുക്കൂ." },
    subtitles: [
      { atMs: 0, eng: "Open Parent Modules to manage access to attendance, leave, homework and more.", ml: "ഹാജർ, അവധി, ഹോംവർക്ക് തുടങ്ങിയവയുടെ ലഭ്യത ക്രമീകരിക്കാൻ Parent Modules തുറക്കൂ." },
      { atMs: 1458, eng: "For example, turn off Fees to hide fee viewing and payment.", ml: "ഫീസ് കാണാനും അടയ്ക്കാനുമുള്ള സൗകര്യം മറയ്ക്കാൻ Fees ഓഫ് ചെയ്യൂ." },
      { atMs: 2911, eng: "Select Save Module Settings to apply the switches.", ml: "മാറ്റങ്ങൾ പ്രാബല്യത്തിൽ വരാൻ Save Module Settings അമർത്തൂ." },
    ],
  },
  {
    id: "config/account",
    tab: "admin-account",
    target: '#new-username',
    label: { eng: "Admin account", ml: "അഡ്മിൻ അക്കൗണ്ട്" },
    tourCommand: { eng: "Update your sign-in email, phone or password.", ml: "ലോഗിൻ ഇമെയിൽ, ഫോൺ നമ്പർ അല്ലെങ്കിൽ പാസ്‌വേഡ് മാറ്റൂ." },
    subtitles: [
      { atMs: 0, eng: "Open Admin Account to review your current username.", ml: "നിലവിലെ യൂസർനെയിം പരിശോധിക്കാൻ Admin Account തുറക്കൂ." },
      { atMs: 1458, eng: "Enter a new email address or phone number.", ml: "പുതിയ ഇമെയിൽ വിലാസമോ ഫോൺ നമ്പറോ നൽകൂ." },
      { atMs: 2431, eng: "Select Update Username to save it.", ml: "യൂസർനെയിം സൂക്ഷിക്കാൻ Update Username അമർത്തൂ." },
      { atMs: 3397, eng: "Enter the new password twice to confirm it.", ml: "പുതിയ പാസ്‌വേഡ് രണ്ടുതവണ നൽകൂ." },
      { atMs: 4365, eng: "Select Change Password to save the new password.", ml: "പുതിയ പാസ്‌വേഡ് സൂക്ഷിക്കാൻ Change Password അമർത്തൂ." },
    ],
  },
];

export const adminConfigTour: AdminTourDefinition<string> = {
  id: "config",
  title: { eng: "Configuration guide", ml: "ക്രമീകരണങ്ങളുടെ ഗൈഡ്" },
  headline: { eng: "Ready to configure your madrasa?", ml: "മദ്റസയുടെ ക്രമീകരണങ്ങൾ പരിശോധിക്കാം?" },
  modulePath: "/admin/config",
  moduleAction: { eng: "Open Configuration", ml: "ക്രമീകരണങ്ങൾ തുറക്കൂ" },
  coverImage: `${import.meta.env.BASE_URL}imgs/onboarding/admin_ico.webp`,
  completionMessage: { eng: "You’ve completed the Configuration guide.", ml: "ക്രമീകരണങ്ങളുടെ ഗൈഡ് പൂർത്തിയായി." },
  steps: steps.map(({ id, label, tourCommand, subtitles }) => ({
    id,
    label,
    tourCommand,
    score: 1,
    demo: {
      recordingUrl: `${import.meta.env.BASE_URL}tour/admin/config.json`,
      chapterId: id,
      narration: adminTourNarration[id],
      subtitles,
    },
  })),
};

export function getConfigTourStep(id: string) {
  return steps.find((step) => step.id === id);
}
