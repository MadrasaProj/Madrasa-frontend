import { AdminTour, type AdminTourDefinition } from "./AdminTour";
import type { PracticeStep } from "@/components/tour/practiceTour";

export function AdminModuleTour({ tour, onGoToStep, getPractice }: {
  tour: AdminTourDefinition<string>;
  onGoToStep: (step: string) => void;
  getPractice?: (step: string) => readonly PracticeStep[] | undefined;
}) {
  return <AdminTour tour={tour} iconOnly getStepAction={(step, lang) => ({
    label: lang === "ml" ? "ഈ ഘട്ടം ചെയ്യൂ" : "Try this step",
    onClick: () => onGoToStep(step),
    practice: getPractice?.(step),
  })} />;
}
