import { createDemoTourProgress } from "@/lib/demo-tour-progress";

const adminTour = createDemoTourProgress("adminTour", {
  storagePrefix: "madrasa:admin-tour",
  actorTypes: ["CLIENT_ADMIN", "SUPER_ADMIN"],
});

export const useAdminTourScope = adminTour.useScope;
export const useAdminTourReady = adminTour.useReady;
export const readTourValue = adminTour.read;
export const writeTourValue = adminTour.write;
export const subscribeToAdminTour = adminTour.subscribe;

export function markAdminTourStep(scope: string | null, step: string) {
  if (adminTour.complete(scope, step)) {
    window.dispatchEvent(new CustomEvent("admin-tour:step-performed", { detail: step }));
  }
}
