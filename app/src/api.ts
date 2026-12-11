/**
 * AlertX — unified API client
 *
 * Single source of truth for all backend communication.
 * VITE_USE_MOCK=true  → returns static mock data, no network calls.
 * VITE_USE_MOCK=false → calls the FastAPI backend at VITE_API_URL.
 *
 * Token stored in localStorage. Every authenticated request adds:
 *   Authorization: Bearer <token>
 * A 401 clears the token so the router redirects to login.
 */

const BASE      = import.meta.env.VITE_API_URL ?? "http://localhost:8000";
const USE_MOCK  = import.meta.env.VITE_USE_MOCK === "true";

const TOKEN_KEY = "alertx_token";
const USER_KEY  = "alertx_user";

// ── Types ──────────────────────────────────────────────────────────────────────

export interface User {
  userId: string;
  name: string;
  email: string;
  role: "admin" | "student";
  zone: string | null;
}

export interface AlertUpdate {
  message: string;
  createdAt: string;
  createdBy: string;
}

export interface Alert {
  alertId: string;
  title: string;
  message: string;
  instructions: string;
  severity: string;
  incidentType?: string;
  zones: string[];
  status: string;
  notifyStatus: string;
  createdAt: string;
  resolvedAt?: string | null;
  updates: AlertUpdate[];   // always an array — normalised in getAlerts()
}

export interface AlertCreatePayload {
  title: string;
  message: string;
  instructions: string;
  severity: string;
  incident_type: string;
  zones: string[];
}

// Alias used by App.tsx
export type CreateAlertPayload = AlertCreatePayload;

export interface Stats {
  alertId: string;
  targeted: number;
  acknowledged: number;
  acknowledgedNames: string[];   // ["Asha Patel", "Rajan Singh"]
  pendingNames: string[];        // ["Vikram Joshi", "Meena Kapoor"]
}

export interface AuditEntry {
  logId: string;
  actorUserId: string;
  action: string;
  alertId: string | null;
  detail: Record<string, unknown> | null;
  timestamp: string;
}

export interface Contact {
  name: string;
  number: string;
}

export interface AckResult {
  alertId: string;
  alreadyAcknowledged: boolean;
  ackedAt: string;
}

// ── Error ──────────────────────────────────────────────────────────────────────

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = "ApiError";
  }
}

// ── Token helpers ──────────────────────────────────────────────────────────────

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function clearAuth(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export function getStoredUser(): User | null {
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try { return JSON.parse(raw) as User; } catch { return null; }
}

// ── Core fetch ─────────────────────────────────────────────────────────────────

async function req<T>(
  method: string,
  path: string,
  body?: unknown,
  authed = true,
): Promise<T> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };

  if (authed) {
    const token = getToken();
    if (!token) throw new ApiError(401, "Not logged in");
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (res.status === 401) {
    clearAuth();
    throw new ApiError(401, "Session expired — please log in again");
  }

  if (!res.ok) {
    let msg = `HTTP ${res.status}`;
    try { const j = await res.json(); msg = j?.detail ?? JSON.stringify(j); } catch { /* */ }
    throw new ApiError(res.status, msg);
  }

  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

// ── Mock data (used when VITE_USE_MOCK=true) ───────────────────────────────────

const MOCK_CONTACTS: Contact[] = [
  { name: "Campus Security",   number: "000-000-0001" },
  { name: "Medical Room",      number: "000-000-0002" },
  { name: "Fire Control Room", number: "000-000-0003" },
  { name: "Helpdesk",          number: "000-000-0004" },
];

// ── Auth ───────────────────────────────────────────────────────────────────────

export async function login(email: string, password: string): Promise<User> {
  if (USE_MOCK) {
    // Simple mock validation
    if (!email.endsWith("@campus.edu") || password.length < 6)
      throw new ApiError(401, "Invalid email or password");

    const role: "admin" | "student" = email.startsWith("admin") ? "admin" : "student";
    const user: User = {
      userId: role === "admin" ? "u-admin-1" : "u-s-101",
      name:   role === "admin" ? "Admin One" : "Asha Patel",
      email,
      role,
      zone:   role === "student" ? "lab-block" : null,
    };
    localStorage.setItem(TOKEN_KEY, "mock-token");
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    return user;
  }

  const data = await req<{ access_token: string }>(
    "POST", "/auth/login", { email, password }, false,
  );
  localStorage.setItem(TOKEN_KEY, data.access_token);

  const user = await req<User>("GET", "/auth/me");
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  return user;
}

export function logout(): void {
  clearAuth();
}

// ── Alerts ─────────────────────────────────────────────────────────────────────

export async function getAlerts(): Promise<Alert[]> {
  if (USE_MOCK) return [];
  const raw = await req<Alert[]>("GET", "/alerts");
  // GET /alerts returns AlertListItem — no updates/message/instructions fields.
  // Normalise so the UI can safely call .length without crashing.
  // Callers that need updates must call getAlert(id) individually, or use
  // mergeAlerts() to preserve updates already in local state.
  return raw.map((a) => ({
    ...a,
    zones:        Array.isArray(a.zones)        ? a.zones        : [],
    updates:      Array.isArray((a as any).updates) ? (a as any).updates : [],
    message:      (a as any).message      ?? "",
    instructions: (a as any).instructions ?? "",
    notifyStatus: (a as any).notifyStatus  ?? "",
  }));
}

/**
 * Merge a fresh list (from GET /alerts) with the existing local state.
 * The list endpoint omits `updates`, `message`, and `instructions`.
 * For any alert already in `existing` with real updates, we keep those
 * updates unless the status changed (which means we re-fetch the full detail).
 */
export function mergeAlerts(fresh: Alert[], existing: Alert[]): Alert[] {
  const existingMap = new Map(existing.map((a) => [a.alertId, a]));
  return fresh.map((freshItem) => {
    const prev = existingMap.get(freshItem.alertId);
    if (!prev) return freshItem;
    // If status changed the server may have new updates — keep fresh but
    // preserve existing updates until the next detail fetch overwrites them.
    return {
      ...freshItem,
      // Keep existing richer fields if the list didn't return them
      updates:      (freshItem.updates.length > 0 ? freshItem.updates : prev.updates),
      message:      freshItem.message      || prev.message,
      instructions: freshItem.instructions || prev.instructions,
      notifyStatus: freshItem.notifyStatus || prev.notifyStatus,
    };
  });
}

export async function getAlert(alertId: string): Promise<Alert> {
  if (USE_MOCK) throw new ApiError(404, "Alert not found");
  const a = await req<Alert>("GET", `/alerts/${alertId}`);
  return {
    ...a,
    zones:   Array.isArray(a.zones)   ? a.zones   : [],
    updates: Array.isArray(a.updates) ? a.updates : [],
  };
}

export async function createAlert(payload: AlertCreatePayload): Promise<Alert> {
  if (USE_MOCK) throw new ApiError(0, "Mock: not implemented");
  return req<Alert>("POST", "/alerts", payload);
}

export async function postUpdate(alertId: string, message: string): Promise<Alert> {
  if (USE_MOCK) throw new ApiError(0, "Mock: not implemented");
  return req<Alert>("POST", `/alerts/${alertId}/updates`, { message });
}

export async function resolveAlert(alertId: string): Promise<Alert> {
  if (USE_MOCK) throw new ApiError(0, "Mock: not implemented");
  return req<Alert>("POST", `/alerts/${alertId}/resolve`, {});
}

// ── Acknowledge ────────────────────────────────────────────────────────────────

export async function acknowledgeAlert(alertId: string): Promise<AckResult> {
  if (USE_MOCK) return { alertId, alreadyAcknowledged: false, ackedAt: new Date().toISOString() };
  return req<AckResult>("POST", `/alerts/${alertId}/ack`, {});
}

// ── Stats ──────────────────────────────────────────────────────────────────────

export async function getStats(alertId: string): Promise<Stats> {
  if (USE_MOCK) return { alertId, targeted: 0, acknowledged: 0, pendingUserIds: [] };
  return req<Stats>("GET", `/alerts/${alertId}/stats`);
}

// ── Audit ──────────────────────────────────────────────────────────────────────

export async function getAuditLog(): Promise<AuditEntry[]> {
  if (USE_MOCK) return [];
  const res = await req<{ total: number; items: AuditEntry[] }>("GET", "/audit");
  return res.items;
}

// ── Contacts (static) ──────────────────────────────────────────────────────────

export function getContacts(): Contact[] {
  return MOCK_CONTACTS;
}

// ── Ack persistence (localStorage per user) ───────────────────────────────────
// The backend is the source of truth, but we cache acked IDs locally so the
// student's list page shows the ✓ badge without needing an extra endpoint.

function ackedKey(userId: string): string {
  return `alertx_acked_${userId}`;
}

export function loadAckedIds(userId: string): Set<string> {
  try {
    const raw = localStorage.getItem(ackedKey(userId));
    if (!raw) return new Set();
    return new Set(JSON.parse(raw) as string[]);
  } catch {
    return new Set();
  }
}

export function saveAckedId(userId: string, alertId: string): void {
  const current = loadAckedIds(userId);
  current.add(alertId);
  localStorage.setItem(ackedKey(userId), JSON.stringify([...current]));
}
