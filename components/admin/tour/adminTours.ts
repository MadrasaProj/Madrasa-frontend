import { adminTourNarration } from "./adminTourNarration";
import { adminConfigTour } from "./configTour";
import { adminSubjectsTour, adminTeachersTour, adminTeacherCheckinTour, adminAttendanceTour, adminExamsTour, adminClassTestsTour, adminFeesTour, adminFeeTypesTour, adminLeaveRequestsTour, adminAcademicYearTour, adminHolidaysTour, adminProfileTour, adminIbadahTour, adminBestPerformanceTour } from "./moduleTours";
import { adminClassTourActions, adminClassTourSteps, type AdminClassTourStep } from "@/lib/admin-class-tour";
import { classTourSubtitles } from "./classTourSubtitles";
import { adminStudentTourActions, adminStudentTourSteps, type AdminStudentTourStep } from "@/lib/admin-student-tour";
import type { AdminTourDefinition } from "./AdminTour";
import { studentTourSubtitles } from "./studentTourSubtitles";

const assetBase = import.meta.env.BASE_URL;
export const adminStudentTour: AdminTourDefinition<AdminStudentTourStep> = {
  id: "students",
  title: { ml: "വിദ്യാർത്ഥി ഗൈഡ്", eng: "Students guide" },
  stepsLabel: { ml: "വിദ്യാർത്ഥി രേഖകൾ", eng: "Student records" },
  headline: {
    ml: "വിദ്യാർത്ഥികളുടെ വിവരങ്ങൾ കൈകാര്യം ചെയ്യാൻ തയ്യാറാണോ?",
    eng: "Ready to manage your student records?",
  },
  modulePath: "/admin/students",
  moduleAction: { ml: "വിദ്യാർത്ഥികൾ തുറക്കുക", eng: "Open Students" },
  coverImage: `${assetBase}imgs/tours/admin/students/student-cog-lens.png`,
  completionMessage: {
    ml: "വിദ്യാർത്ഥി ഗൈഡിലെ എല്ലാ ഘട്ടങ്ങളും പൂർത്തിയായി.",
    eng: "You’ve completed the Students guide.",
  },
  steps: adminStudentTourSteps.map((id) => {
    const filename = id === "students/edit" ? "students-edit.json" : "students.json";
    return {
      id,
      ...adminStudentTourActions[id],
      demo: {
        recordingUrl: `${assetBase}tour/admin/${filename}`,
        chapterId: id,
        subtitles: studentTourSubtitles[id],
        narration: adminTourNarration[id],
      },
    };
  }),
};

export const adminClassTour: AdminTourDefinition<AdminClassTourStep> = {
  id: "classes",
  title: { ml: "ക്ലാസ് ഗൈഡ്", eng: "Classes guide" },
  stepsLabel: { ml: "ക്ലാസ് വിവരങ്ങൾ", eng: "Class records" },
  headline: { ml: "ക്ലാസുകൾ കൈകാര്യം ചെയ്യാൻ തയ്യാറാണോ?", eng: "Ready to manage your classes?" },
  modulePath: "/admin/classes",
  moduleAction: { ml: "ക്ലാസുകൾ തുറക്കുക", eng: "Open Classes" },
  coverImage: `${assetBase}imgs/onboarding/admin_ico.webp`,
  completionMessage: { ml: "ക്ലാസ് ഗൈഡിലെ എല്ലാ ഘട്ടങ്ങളും പൂർത്തിയായി.", eng: "You’ve completed the Classes guide." },
  steps: adminClassTourSteps.map((id) => ({
    id,
    ...adminClassTourActions[id],
    demo: {
      recordingUrl: `${assetBase}tour/admin/classes.json`,
      chapterId: id,
      subtitles: classTourSubtitles[id],
      narration: adminTourNarration[id],
    },
  })),
};

export const adminTours: readonly AdminTourDefinition<string>[] = [adminStudentTour, adminClassTour, adminSubjectsTour, adminTeachersTour, adminTeacherCheckinTour, adminAttendanceTour, adminExamsTour, adminClassTestsTour, adminFeesTour, adminFeeTypesTour, adminLeaveRequestsTour, adminAcademicYearTour, adminHolidaysTour, adminProfileTour, adminIbadahTour, adminBestPerformanceTour, adminConfigTour];
