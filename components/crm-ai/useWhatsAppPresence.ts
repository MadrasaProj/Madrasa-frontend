import { useCallback, useEffect, useRef, useState } from "react";
import { subscribeWhatsAppPresence, updateWhatsAppPresence } from "@/lib/crm-whatsapp-api";
import { getCrmAiSocket } from "@/lib/crm-ai-socket";

type OutboundPresenceState = "composing" | "recording" | "paused";
type PresenceState = OutboundPresenceState | "available" | "unavailable";

export interface RemoteWhatsAppPresence {
  actorKey: string;
  userName: string;
  source: "TEAM" | "CONTACT";
  state: Exclude<PresenceState, "paused">;
  lastSeenAt?: number;
}

export function formatWhatsAppLastSeen(timestampMs?: number): string {
  if (!timestampMs || !Number.isFinite(timestampMs)) return "";
  const d = new Date(timestampMs);
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const yesterdayStart = todayStart - 86_400_000;
  const timeStr = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  if (d.getTime() >= todayStart) return `last seen today at ${timeStr}`;
  if (d.getTime() >= yesterdayStart) return `last seen yesterday at ${timeStr}`;
  return `last seen ${d.toLocaleDateString([], { day: "numeric", month: "short" })} at ${timeStr}`;
}

export function formatContactPresenceLabel(items: RemoteWhatsAppPresence[]): { text: string; active: boolean } | null {
  const contact = items.find((item) => item.source === "CONTACT");
  if (contact) {
    if (contact.state === "recording") return { text: "recording audio...", active: true };
    if (contact.state === "composing") return { text: "typing...", active: true };
    if (contact.state === "available") return { text: "online", active: true };
    if (contact.state === "unavailable") {
      return { text: formatWhatsAppLastSeen(contact.lastSeenAt) || "offline", active: false };
    }
  }
  const teammate = items.find((item) => item.source === "TEAM");
  if (teammate) {
    return {
      text: `${teammate.userName} is ${teammate.state === "recording" ? "recording audio..." : "typing..."}`,
      active: true,
    };
  }
  return null;
}

export function useWhatsAppPresence(
  token: string | null | undefined,
  leadId: string,
  preferredUserId: string,
  enabled = true,
) {
  const stateRef = useRef<OutboundPresenceState>("paused");
  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const refreshTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const transition = useCallback((state: OutboundPresenceState, heartbeat = false) => {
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
      lastSeenAt?: number;
      expiresAt?: number;
    }) => {
      if (event.leadId !== leadId) return;
      const source = event.source === "CONTACT" ? "CONTACT" : "TEAM";
      if (source === "TEAM" && event.userId && event.userId === currentUserId) return;
      const actorKey = source === "CONTACT" ? "CONTACT" : event.userId || event.userName || "TEAM";
      const rawState = event.state;
      const isContactState = source === "CONTACT" && (rawState === "available" || rawState === "unavailable");
      const nextState: Exclude<PresenceState, "paused"> | null =
        rawState === "composing" || rawState === "recording" || isContactState ? rawState : null;
      if (!nextState) {
        clearActor(actorKey);
        return;
      }
      const activity: RemoteWhatsAppPresence = {
        actorKey,
        userName: event.userName || (source === "CONTACT" ? "Contact" : "A teammate"),
        source,
        state: nextState,
        ...(event.lastSeenAt ? { lastSeenAt: event.lastSeenAt } : {}),
      };
      setPresenceByActor((current) => new Map(current).set(actorKey, activity));
      const existingTimer = expiryTimers.current.get(actorKey);
      if (existingTimer) clearTimeout(existingTimer);
      const maxWindow = event.state === "unavailable" ? 60_000 : event.state === "available" ? 30_000 : 8_000;
      const timeout = Math.max(500, Math.min(maxWindow, (event.expiresAt || Date.now() + 6_000) - Date.now()));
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
