import { lazy, type ComponentType, type LazyExoticComponent } from "react";

const CHUNK_RELOAD_KEY = "madrasa_chunk_reload_at";
const RELOAD_COOLDOWN_MS = 15_000;

/**
 * Returns true when an error was caused by a failed dynamic import / stale chunk
 * (common after a new deployment while an older PWA or tab is still open).
 */
export function isChunkLoadError(error: unknown): boolean {
  if (!error) return false;
  const message =
    error instanceof Error
      ? `${error.name} ${error.message}`
      : typeof error === "string"
        ? error
        : "";
  const lower = message.toLowerCase();
  return (
    lower.includes("chunkloaderror") ||
    lower.includes("failed to fetch dynamically imported module") ||
    lower.includes("importing a module script failed") ||
    lower.includes("error loading dynamically imported module") ||
    lower.includes("unable to preload css") ||
    lower.includes("expected a javascript-or-wasm module script")
  );
}

/**
 * Triggers a single hard reload if one hasn't occurred within the cooldown window.
 * Returns true if a reload was initiated.
 */
export function reloadOnceForChunkError(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const last = sessionStorage.getItem(CHUNK_RELOAD_KEY);
    const now = Date.now();
    if (!last || now - parseInt(last, 10) > RELOAD_COOLDOWN_MS) {
      sessionStorage.setItem(CHUNK_RELOAD_KEY, String(now));
      window.location.reload();
      return true;
    }
  } catch {
    // sessionStorage may be unavailable in restricted contexts
  }
  return false;
}

/**
 * Drop-in replacement for React.lazy that retries once on transient network errors
 * and reloads the page once on stale-chunk deployment mismatches before falling back
 * to the nearest ErrorBoundary.
 */
export function lazyWithRetry<T extends ComponentType<any>>(
  factory: () => Promise<{ default: T }>,
): LazyExoticComponent<T> {
  return lazy(async () => {
    try {
      return await factory();
    } catch (firstError) {
      if (!isChunkLoadError(firstError)) {
        throw firstError;
      }

      // Brief retry for transient mobile network hiccups
      await new Promise((resolve) => setTimeout(resolve, 150));
      try {
        return await factory();
      } catch (retryError) {
        if (isChunkLoadError(retryError) && reloadOnceForChunkError()) {
          // Keep Suspense pending while the browser navigates to the fresh build
          return new Promise<{ default: T }>(() => {});
        }
        throw retryError;
      }
    }
  });
}
