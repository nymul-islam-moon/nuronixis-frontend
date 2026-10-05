/**
 * Frontend logger.
 *
 * Each helper logs locally via console.log/warn/error. Only warnings and
 * errors are also mirrored to the backend (POST /api/log/frontend, fire-and-
 * forget) so they show up in docker logs. Info lines stay in the browser
 * console: every API call, SSE tick and poll used to POST here too, which
 * doubled request volume (S11).
 */

const BASE = import.meta.env.VITE_API_URL || "http://localhost:8000";

async function _send(level, message, context) {
  try {
    await fetch(`${BASE}/api/log/frontend`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ level, message, context }),
    });
  } catch {
    // Silently ignore network failures — logging must never break the app
  }
}

export function logInfo(message, context = {}) {
  console.log("[FRONTEND]", message, context);
}

export function logWarn(message, context = {}) {
  console.warn("[FRONTEND]", message, context);
  _send("warn", message, context);
}

export function logError(message, context = {}) {
  console.error("[FRONTEND]", message, context);
  _send("error", message, context);
}
