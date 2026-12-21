import type { AdminStudentTourStep } from "@/lib/admin-student-tour";
import type { TourAction } from "@/components/tour/TourComponent";
import type { TourLanguage } from "@/components/tour/DemoPlayer";
import { AdminTour } from "./AdminTour";
import { adminStudentTour } from "./adminTours";

const actionCopy = {
  ml: {
    tryStep: "ഈ ഘട്ടം ചെയ്യൂ",
    clearSearch: "എല്ലാ വിദ്യാർത്ഥികളെയും കാണുക",
    addFirst: "ആദ്യ വിദ്യാർത്ഥിയെ ചേർക്കുക",
  },
  eng: {
    tryStep: "Try this step",
    clearSearch: "Show all students",
    addFirst: "Add your first student",
  },
};

type Props = {
  onGoToStep: (step: AdminStudentTourStep) => void;
  profileRecovery?: "clearSearch" | "addFirst";
};

export function AdminStudentTour({ onGoToStep, profileRecovery }: Props) {
  const getStepAction = (step: AdminStudentTourStep, lang: TourLanguage): TourAction => {
    const labels = actionCopy[lang];
    const needsProfile = step === "students/view-profile" || step === "students/edit";
    return {
      label: needsProfile && profileRecovery ? labels[profileRecovery] : labels.tryStep,
      onClick: () => onGoToStep(step),
    };
  };

  return <AdminTour tour={adminStudentTour} getStepAction={getStepAction} iconOnly />;
}
