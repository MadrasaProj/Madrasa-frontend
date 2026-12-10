import { useCallback, useEffect, useRef, useState } from "react";
import { subscribeWhatsAppPresence, updateWhatsAppPresence } from "@/lib/crm-whatsapp-api";
import { getCrmAiSocket } from "@/lib/crm-ai-socket";

type PresenceState = "composing" | "recording" | "paused";

export interface RemoteWhatsAppPresence {
  actorKey: string;
  userName: string;
  source: "TEAM" | "CONTACT";
  state: Exclude<PresenceState, "paused">;
}

export function useWhatsAppPresence(
  token: string | null | undefined,
  leadId: string,
  preferredUserId: string,
  enabled = true,
) {
  const stateRef = useRef<PresenceState>("paused");
  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const refreshTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const transition = useCallback((state: PresenceState, heartbeat = false) => {
    if (!token || !leadId || (stateRef.current === state && !heartbeat)) return;
    stateRef.current = state;
    void updateWhatsAppPresence(token, {
      leadId,
      preferredUserId: preferredUserId || undefined,
      state,
    }).catch(() => {
      // Presence is best-effort. It must never block composing or sending messages.
    });
  }, [token, leadId, preferredUserId]);

  const clearRefreshTimer = useCallback(() => {
    if (refreshTimerRef.current) clearInterval(refreshTimerRef.current);
    refreshTimerRef.current = null;
  }, []);

  const startRefreshTimer = useCallback(() => {
    if (refreshTimerRef.current) return;
    refreshTimerRef.current = setInterval(() => {
      const state = stateRef.current;
      if (state === "composing" || state === "recording") transition(state, true);
    }, 4_000);
  }, [transition]);

  const notifyTyping = useCallback((hasText: boolean) => {
    if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    if (!hasText) {
      clearRefreshTimer();
      transition("paused");
      return;
    }
    if (stateRef.current !== "recording") transition("composing");
    startRefreshTimer();
    idleTimerRef.current = setTimeout(() => {
      clearRefreshTimer();
      transition("paused");
    }, 3_500);
  }, [clearRefreshTimer, startRefreshTimer, transition]);

  const startRecordingPresence = useCallback(() => {
    if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    transition("recording");
    startRefreshTimer();
  }, [startRefreshTimer, transition]);

  const stopPresence = useCallback(() => {
    if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    idleTimerRef.current = null;
    clearRefreshTimer();
    transition("paused");
  }, [clearRefreshTimer, transition]);

  useEffect(() => {
    if (!enabled || !token || !leadId) {
      stopPresence();
      return;
    }
    void subscribeWhatsAppPresence(token, {
      leadId,
      preferredUserId: preferredUserId || undefined,
    }).catch(() => {
      // Contact activity can be unavailable because of WhatsApp privacy settings or disconnection.
    });
    return stopPresence;
  }, [enabled, token, leadId, preferredUserId, stopPresence]);

  useEffect(() => () => {
    if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    clearRefreshTimer();
    if (stateRef.current !== "paused" && token && leadId) {
      stateRef.current = "paused";
      void updateWhatsAppPresence(token, {
        leadId,
        preferredUserId: preferredUserId || undefined,
        state: "paused",
      }).catch(() => undefined);
    }
  }, [token, leadId, preferredUserId, clearRefreshTimer]);

  return { notifyTyping, startRecordingPresence, stopPresence };
}

export function useRemoteWhatsAppPresence(
  token: string | null | undefined,
  leadId: string,
  currentUserId: string | undefined,
  enabled: boolean,
) {
  const [presenceByActor, setPresenceByActor] = useState<Map<string, RemoteWhatsAppPresence>>(new Map());
  const expiryTimers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  useEffect(() => {
    if (!token || !leadId || !enabled) return;
    const socket = getCrmAiSocket(token);
    const clearActor = (actorKey: string) => {
      const existingTimer = expiryTimers.current.get(actorKey);
      if (existingTimer) clearTimeout(existingTimer);
      expiryTimers.current.delete(actorKey);
      setPresenceByActor((current) => {
        if (!current.has(actorKey)) return current;
        const next = new Map(current);
        next.delete(actorKey);
        return next;
      });
    };
    const handlePresence = (event: {
      leadId?: string;
      userId?: string;
      userName?: string;
      source?: "TEAM" | "CONTACT";
      state?: PresenceState;
      expiresAt?: number;
    }) => {
      if (event.leadId !== leadId) return;
      const source = event.source === "CONTACT" ? "CONTACT" : "TEAM";
      if (source === "TEAM" && event.userId && event.userId === currentUserId) return;
      const actorKey = source === "CONTACT" ? "CONTACT" : event.userId || event.userName || "TEAM";
      if (event.state !== "composing" && event.state !== "recording") {
        clearActor(actorKey);
        return;
      }
      const activity: RemoteWhatsAppPresence = {
        actorKey,
        userName: event.userName || (source === "CONTACT" ? "Contact" : "A teammate"),
        source,
        state: event.state,
      };
      setPresenceByActor((current) => new Map(current).set(actorKey, activity));
      const existingTimer = expiryTimers.current.get(actorKey);
      if (existingTimer) clearTimeout(existingTimer);
      const timeout = Math.max(500, Math.min(8_000, (event.expiresAt || Date.now() + 6_000) - Date.now()));
      expiryTimers.current.set(actorKey, setTimeout(() => clearActor(actorKey), timeout));
    };
    socket.on("whatsapp.presence", handlePresence);
    return () => {
      socket.off("whatsapp.presence", handlePresence);
      for (const timer of expiryTimers.current.values()) clearTimeout(timer);
      expiryTimers.current.clear();
      setPresenceByActor(new Map());
    };
  }, [token, leadId, currentUserId, enabled]);

  return Array.from(presenceByActor.values());
}
