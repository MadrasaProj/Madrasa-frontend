import { useAdminTourScope, readTourValue } from "@/lib/admin-tour-progress";
import { AdminTour } from "./AdminTour";
import { adminTours } from "./adminTours";

export function AdminTours() {
  const scope = useAdminTourScope();
  if (!scope) return null;

  // Only one tour may open by default when the dashboard is mounted.
  const intro = adminTours.find(({ id, steps }) =>
    !readTourValue(`${scope}:${id}:intro-seen`) &&
    steps.some((step) => readTourValue(`${scope}:${step.id}`) !== "1"),
  );

  return (
    <div className="flex flex-wrap gap-2">
      {adminTours.map((tour) => <AdminTour key={tour.id} tour={tour} allowIntro={tour.id === intro?.id} />)}
    </div>
  );
}
