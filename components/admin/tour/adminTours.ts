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
      },
    };
  }),
};

export const adminTours: readonly AdminTourDefinition<string>[] = [adminStudentTour];
