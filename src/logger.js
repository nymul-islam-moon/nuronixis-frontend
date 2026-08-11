/**
 * Frontend logger — mirrors log calls to the backend so they appear in docker logs.
 *
 * Each helper:
 *  1. Logs locally via console.log/warn/error
 *  2. Fire-and-forgets a POST to /api/log/frontend (never throws)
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
  _send("info", message, context);
}

export function logWarn(message, context = {}) {
  console.warn("[FRONTEND]", message, context);
  _send("warn", message, context);
}

export function logError(message, context = {}) {
  console.error("[FRONTEND]", message, context);
  _send("error", message, context);
}
