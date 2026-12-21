import { AdminTour, type AdminTourDefinition } from "./AdminTour";

export function AdminModuleTour({ tour, onGoToStep }: {
  tour: AdminTourDefinition<string>;
  onGoToStep: (step: string) => void;
}) {
  return <AdminTour tour={tour} iconOnly getStepAction={(step, lang) => ({
    label: lang === "ml" ? "ഈ ഘട്ടം ചെയ്യൂ" : "Try this step",
    onClick: () => onGoToStep(step),
  })} />;
}
