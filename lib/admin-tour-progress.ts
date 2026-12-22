import { useAuthStore } from "@/store/auth";

const changeEvent = "admin-tour:change";
const memory = new Map<string, string>();

export function useAdminTourScope() {
  const user = useAuthStore((state) => state.user);
  const clientId = useAuthStore((state) => state.activeClientId);

  if (!user || !clientId || (user.actorType !== "CLIENT_ADMIN" && user.actorType !== "SUPER_ADMIN")) {
    return null;
  }

  return `madrasa:admin-tour:${encodeURIComponent(clientId)}:${encodeURIComponent(user.id)}`;
}

export function readTourValue(key: string) {
  try {
    return memory.get(key) ?? window.localStorage.getItem(key);
  } catch {
    return memory.get(key);
  }
}

export function writeTourValue(key: string, value: string) {
  if (readTourValue(key) === value) return;
  try {
    window.localStorage.setItem(key, value);
    memory.delete(key);
  } catch {
    memory.set(key, value);
  }
  window.dispatchEvent(new Event(changeEvent));
}

export function markAdminTourStep(scope: string | null, step: string) {
  if (scope) {
    writeTourValue(`${scope}:${step}`, "1");
    window.dispatchEvent(new CustomEvent("admin-tour:step-performed", { detail: step }));
  }
}

export function subscribeToAdminTour(callback: () => void) {
  window.addEventListener(changeEvent, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(changeEvent, callback);
    window.removeEventListener("storage", callback);
  };
}
