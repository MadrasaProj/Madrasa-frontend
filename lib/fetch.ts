// Shared fetch utility for all API lib files.
// Classifies network/timeout errors into human-readable messages.

export class ApiError extends Error {
  constructor(message: string, public readonly code: string, public readonly details?: any) {
    super(message);
    this.name = "ApiError";
  }
}

export const NETWORK_ERROR = "Could not connect to the server. Check your internet connection and try again.";
export const TIMEOUT_ERROR = "This is taking longer than expected. Please try again.";
export const SERVER_ERROR  = "We could not complete your request. Please try again in a moment.";
export const AUTH_ERROR    = "Your session has expired. Please sign in again.";
export const DEFAULT_ERROR = "We could not complete your request. Please try again.";

const TECHNICAL_ERROR = /\b(prisma|postgres(?:ql)?|sqlstate|stack trace|internal server error|relation .* does not exist|syntax error at|constraint failed|foreign key|query engine|\bP\d{4}\b|ECONNREFUSED|ECONNRESET|ETIMEDOUT|ENOTFOUND|AxiosError|TypeError:|ReferenceError:|Unexpected token|Unexpected end of JSON|JSON\.parse|Request failed with status code|Cannot read properties of undefined|<!doctype html|<html)\b/i;

function safeMessage(message: unknown, fallback: string): string {
  if (typeof message !== "string") return fallback;
  const cleaned = message.replace(/\s+/g, " ").trim();
  if (!cleaned || TECHNICAL_ERROR.test(cleaned)) return fallback;
  return cleaned.length > 280 ? fallback : cleaned;
}

export function friendlyApiMessage(payload: unknown, status: number): string {
  if (status === 401) return AUTH_ERROR;
  if (status === 403) return "You do not have permission to do that. Contact your administrator if you think you should.";
  if (status === 404) return "We could not find that item. Refresh the page and try again.";
  if (status === 429) return "Too many attempts. Wait a moment, then try again.";
  if (status >= 500) return SERVER_ERROR;

  const p = payload as Record<string, unknown> | null;
  if (Array.isArray(p?.errors)) {
    const messages = p.errors
      .map((entry: any) => safeMessage(entry?.message, ""))
      .filter(Boolean);
    if (messages.length) return [...new Set(messages)].join(" ");
  }
  if (typeof p?.message === "string") {
    return safeMessage(p.message, status === 409
      ? "These details conflict with an existing record. Review them and try again."
      : "Please check the entered details and try again.");
  }
  if (Array.isArray(p?.message)) {
    const messages = p.message.map((message) => safeMessage(message, "")).filter(Boolean);
    if (messages.length) return [...new Set(messages)].join(" ");
  }
  if (typeof p?.error === "string") {
    return safeMessage(p.error, status === 409
      ? "These details conflict with an existing record. Review them and try again."
      : "Please check the entered details and try again.");
  }
  if (status === 400 || status === 422) return "Please check the entered details and try again.";
  if (status === 409) return "These details conflict with an existing record. Review them and try again.";
  return DEFAULT_ERROR;
}

export function friendlyErrorMessage(error: unknown, fallback = DEFAULT_ERROR): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) {
    if (error.name === "AbortError") return TIMEOUT_ERROR;
    if (/failed to fetch|networkerror|network request failed|econnrefused|econnreset|etimedout|enotfound/i.test(error.message)) {
      return NETWORK_ERROR;
    }
    return safeMessage(error.message, fallback);
  }
  return fallback;
}

function safeErrorDetails(payload: unknown): unknown {
  const p = payload as Record<string, unknown> | null;
  if (typeof p?.error_description === "string") {
    return { error_description: safeMessage(p.error_description, DEFAULT_ERROR) };
  }
  if (Array.isArray(p?.errors)) {
    return p.errors.map((entry: any) => ({
      field: typeof entry?.field === "string" ? entry.field : undefined,
      fieldName: typeof entry?.fieldName === "string" ? entry.fieldName : undefined,
      message: safeMessage(entry?.message, "Please check this field."),
    }));
  }
  return null;
}

export async function apiFetch<T>(
  url: string,
  token: string,
  init?: RequestInit,
  timeoutMs = 15_000,
): Promise<T> {
  const externalSignal = init?.signal;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  // If the caller passed a signal, forward its abort into our internal
  // controller. This is what lets React Query cancel inflight requests when
  // keys change, components unmount, etc.
  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) controller.abort();
    else externalSignal.addEventListener("abort", onExternalAbort);
  }

  try {
    const res = await fetch(url, {
      ...init,
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...(init?.headers ?? {}),
      },
    });

    const payload = await res.json().catch(() => null);

    if (!res.ok) {
      if (res.status === 401 && typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("auth:unauthorized"));
      }
      throw new ApiError(friendlyApiMessage(payload, res.status), String(res.status), safeErrorDetails(payload));
    }

    return payload as T;
  } catch (err) {
    if (err instanceof ApiError) throw err;

    const msg = (err as Error)?.message ?? "";
    if ((err as Error)?.name === "AbortError") {
      if (externalSignal?.aborted) {
        throw err;
      }
      throw new ApiError(TIMEOUT_ERROR, "TIMEOUT");
    }
    if (
      msg === "Failed to fetch" ||
      msg.includes("NetworkError") ||
      msg.includes("Network request failed") ||
      msg.includes("ERR_CONNECTION_REFUSED") ||
      msg.includes("ECONNREFUSED")
    ) {
      throw new ApiError(NETWORK_ERROR, "NETWORK");
    }

    throw new ApiError(friendlyErrorMessage(err), "UNKNOWN");
  } finally {
    clearTimeout(timer);
    if (externalSignal) externalSignal.removeEventListener("abort", onExternalAbort);
  }
}
