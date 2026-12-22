import { useEffect, useSyncExternalStore } from "react";
import { useAuthStore } from "@/store/auth";
import { apiFetch } from "@/lib/fetch";

const API_ORIGIN = import.meta.env.VITE_API_ORIGIN ?? "http://localhost:3000";
const tourKeyPattern = /^[a-z][a-z0-9-]{0,39}(\/[a-z][a-z0-9-]{0,59}|:(intro-seen|language))$/;

type TourEntry = { key: string; value: string };
type SyncState = {
  ready: boolean;
  loaded: boolean;
  running: boolean;
  retry?: number;
};
type TourOptions = {
  storagePrefix?: string;
  actorTypes?: readonly string[];
};

export function createDemoTourProgress(tourName: string, options: TourOptions = {}) {
  const prefix = options.storagePrefix ?? `madrasa:demo-tour:${tourName}`;
  const changeEvent = `demo-tour:change:${tourName}`;
  const memory = new Map<string, string>();
  const syncStates = new Map<string, SyncState>();

  function scopeFor(clientId: string, actorId: string) {
    return `${prefix}:${encodeURIComponent(clientId)}:${encodeURIComponent(actorId)}`;
  }

  function currentContext() {
    const { user, activeClientId, accessToken } = useAuthStore.getState();
    if (!user || !activeClientId || !accessToken ||
      (options.actorTypes && !options.actorTypes.includes(user.actorType))) return null;
    return { scope: scopeFor(activeClientId, user.id), clientId: activeClientId, token: accessToken };
  }

  function stateFor(scope: string) {
    let state = syncStates.get(scope);
    if (!state) {
      state = { ready: false, loaded: false, running: false };
      syncStates.set(scope, state);
    }
    return state;
  }

  function emitChange() {
    window.dispatchEvent(new Event(changeEvent));
  }

  function read(key: string) {
    try {
      return memory.get(key) ?? window.localStorage.getItem(key);
    } catch {
      return memory.get(key);
    }
  }

  function store(key: string, value: string) {
    try {
      window.localStorage.setItem(key, value);
      memory.delete(key);
    } catch {
      memory.set(key, value);
    }
  }

  function remove(key: string) {
    memory.delete(key);
    try {
      window.localStorage.removeItem(key);
    } catch {
      // Restricted browser storage must not prevent server persistence.
    }
  }

  function cachedEntries(keyPrefix: string): TourEntry[] {
    const keys = new Set(memory.keys());
    try {
      for (let index = 0; index < window.localStorage.length; index++) {
        const key = window.localStorage.key(index);
        if (key) keys.add(key);
      }
    } catch {
      // Use the in-memory cache if browser storage is unavailable.
    }
    const entries: TourEntry[] = [];
    for (const key of keys) {
      if (!key.startsWith(keyPrefix)) continue;
      const relative = key.slice(keyPrefix.length);
      const value = read(key);
      if (!tourKeyPattern.test(relative) || value == null) continue;
      if (relative.endsWith(":language") ? value !== "eng" && value !== "ml" : value !== "1") continue;
      entries.push({ key: relative, value });
    }
    return entries;
  }

  function pendingPrefix(scope: string) {
    return `${scope}:pending:`;
  }

  function reconcile(scope: string, remote: Record<string, string>) {
    const pending = new Map(cachedEntries(pendingPrefix(scope)).map(({ key, value }) => [key, value]));
    const server = new Map(Object.entries(remote));

    // Migrate older browser-only progress without overwriting server preferences.
    for (const { key, value } of cachedEntries(`${scope}:`)) {
      if (!server.has(key) && !pending.has(key)) {
        pending.set(key, value);
        store(`${pendingPrefix(scope)}${key}`, value);
      }
    }
    for (const [key, value] of server) {
      if (!pending.has(key)) store(`${scope}:${key}`, value);
    }
    for (const [key, value] of pending) store(`${scope}:${key}`, value);
    emitChange();
  }

  async function sync(scope: string, refresh = false) {
    const context = currentContext();
    if (!context || context.scope !== scope) return;
    const state = stateFor(scope);
    if (state.running) return;
    if (state.retry !== undefined) {
      window.clearTimeout(state.retry);
      state.retry = undefined;
    }
    state.running = true;
    const url = `${API_ORIGIN}/api/v2/${encodeURIComponent(context.clientId)}/demo-tours`;

    try {
      if (!state.loaded || refresh) {
        const { tours } = await apiFetch<{ tours: Record<string, Record<string, string>> }>(url, context.token);
        reconcile(scope, tours[tourName] ?? {});
        state.loaded = true;
        state.ready = true;
        emitChange();
      }

      while (currentContext()?.scope === scope) {
        const entries = cachedEntries(pendingPrefix(scope)).slice(0, 100);
        if (!entries.length) break;

        await apiFetch<{ success: boolean }>(`${url}/${encodeURIComponent(tourName)}`, context.token, {
          method: "PATCH",
          body: JSON.stringify({ entries }),
        });
        for (const { key, value } of entries) {
          const pendingKey = `${pendingPrefix(scope)}${key}`;
          // Do not discard changes made while the request was in flight.
          if (read(pendingKey) === value) remove(pendingKey);
        }
      }
    } catch {
      if (currentContext()?.scope === scope) {
        state.retry = window.setTimeout(() => void sync(scope), 30_000);
      }
    } finally {
      state.running = false;
      if (!state.ready) {
        state.ready = true;
        emitChange();
      }
    }
  }

  function subscribe(callback: () => void) {
    window.addEventListener(changeEvent, callback);
    window.addEventListener("storage", callback);
    return () => {
      window.removeEventListener(changeEvent, callback);
      window.removeEventListener("storage", callback);
    };
  }

  function useScope() {
    const user = useAuthStore((state) => state.user);
    const clientId = useAuthStore((state) => state.activeClientId);
    const token = useAuthStore((state) => state.accessToken);
    const scope = user && clientId && token &&
      (!options.actorTypes || options.actorTypes.includes(user.actorType))
      ? scopeFor(clientId, user.id)
      : null;

    useEffect(() => {
      if (!scope) return;
      void sync(scope, true);
      const refresh = () => void sync(scope, true);
      window.addEventListener("online", refresh);
      window.addEventListener("focus", refresh);
      return () => {
        window.removeEventListener("online", refresh);
        window.removeEventListener("focus", refresh);
      };
    }, [scope, token]);

    return scope;
  }

  function useReady(scope: string | null) {
    return useSyncExternalStore(subscribe, () => scope !== null && Boolean(syncStates.get(scope)?.ready));
  }

  function write(key: string, value: string) {
    const context = currentContext();
    if (!context || !key.startsWith(`${context.scope}:`) || read(key) === value) return;
    const relative = key.slice(context.scope.length + 1);
    store(key, value);
    store(`${pendingPrefix(context.scope)}${relative}`, value);
    emitChange();
    void sync(context.scope);
  }

  function complete(scope: string | null, step: string) {
    if (!scope || currentContext()?.scope !== scope) return false;
    write(`${scope}:${step}`, "1");
    return true;
  }

  return { useScope, useReady, read, write, complete, subscribe };
}
