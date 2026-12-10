import { io, Socket } from "socket.io-client";

const API_ORIGIN = import.meta.env.VITE_API_ORIGIN ?? "http://localhost:3000";
let activeSocket: Socket | null = null;
let activeToken: string | null = null;

export function getCrmAiSocket(token: string): Socket {
  if (activeSocket && activeToken === token) return activeSocket;
  activeSocket?.disconnect();
  activeToken = token;
  activeSocket = io(`${API_ORIGIN}/crm-ai`, {
    auth: { token },
    transports: ["websocket"],
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 15000,
  });
  return activeSocket;
}
