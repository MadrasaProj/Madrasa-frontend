import { useAdminTourScope, useAdminTourReady, readTourValue } from "@/lib/admin-tour-progress";
import { AdminTour } from "./AdminTour";
import { adminTours } from "./adminTours";
import { getAdminSubjectsTour } from "./moduleTours";
import { useAuthStore } from "@/store/auth";

export function AdminTours() {
  const scope = useAdminTourScope();
  const isPeriodBased = useAuthStore((state) => state.user?.attendanceMode === "PERIOD_BASED");
  const ready = useAdminTourReady(scope);
  if (!scope || !ready) return null;
  const availableTours = adminTours.map((tour) => tour.id === "subjects" ? getAdminSubjectsTour(isPeriodBased) : tour);

  // Only one tour may open by default when the dashboard is mounted.
  const intro = availableTours.find(({ id, steps }) =>
    !readTourValue(`${scope}:${id}:intro-seen`) &&
    steps.some((step) => readTourValue(`${scope}:${step.id}`) !== "1"),
  );

  return (
    <div className="flex flex-wrap gap-2">
      {availableTours.map((tour) => <AdminTour key={tour.id} tour={tour} allowIntro={tour.id === intro?.id} />)}
    </div>
  );
}
