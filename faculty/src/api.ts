/**
 * AlertX Faculty — API client
 * Connects to the shared backend at VITE_API_URL (default: http://localhost:8000).
 * Token stored in localStorage under alertx_token.
 */

const BASE      = import.meta.env.VITE_API_URL ?? "http://localhost:8000";
const TOKEN_KEY = "alertx_token";
const USER_KEY  = "alertx_user";

// ── Types ──────────────────────────────────────────────────────────────────────

export interface User {
  userId: string;
  name: string;
  email: string;
  role: "faculty";
  zone: string | null;
  department: string | null;
  team: string | null;
  teamSpecialization: string | null;
  availability: string | null;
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
  incidentType: string;
  zones: string[];
  status: string;
  notifyStatus: string;
  createdAt: string;
  resolvedAt: string | null;
  updates: AlertUpdate[];
}

export interface AckResult {
  alertId: string;
  alreadyAcknowledged: boolean;
  ackedAt: string;
}

export interface IncidentReport {
  reportId: string;
  incidentType: string;
  zone: string;
  description: string;
  contact: string | null;
  photoDataUrl: string | null;
  status: string;
  adminNote: string | null;
  clarificationHistory: { question: string; response: string | null; timestamp: string }[];
  publishedAlertId: string | null;
  submitterName: string;
  reviewerName: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ReportCreatePayload {
  incident_type: string;
  zone: string;
  description: string;
  contact?: string;
  photo_data_url?: string;
}

export interface Contact {
  name: string;
  number: string;
}

// ── Error ──────────────────────────────────────────────────────────────────────

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = "ApiError";
  }
}

// ── Token helpers ──────────────────────────────────────────────────────────────

export function getToken(): string | null { return localStorage.getItem(TOKEN_KEY); }
export function clearAuth(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}
export function getStoredUser(): User | null {
  try { return JSON.parse(localStorage.getItem(USER_KEY) ?? "null"); } catch { return null; }
}

// ── Core fetch ─────────────────────────────────────────────────────────────────

async function req<T>(method: string, path: string, body?: unknown, authed = true): Promise<T> {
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
  if (res.status === 401) { clearAuth(); throw new ApiError(401, "Session expired — please log in again"); }
  if (!res.ok) {
    let msg = `HTTP ${res.status}`;
    try { const j = await res.json(); msg = j?.detail ?? JSON.stringify(j); } catch { /* */ }
    throw new ApiError(res.status, msg);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

// ── Auth ───────────────────────────────────────────────────────────────────────

export async function login(email: string, password: string): Promise<User> {
  const data = await req<{ access_token: string }>("POST", "/auth/login", { email, password }, false);
  localStorage.setItem(TOKEN_KEY, data.access_token);
  const user = await req<User>("GET", "/auth/me");
  if (user.role !== "faculty") {
    clearAuth();
    throw new ApiError(403, "This portal is for faculty accounts only.");
  }
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  return user;
}

export function logout(): void { clearAuth(); }

// ── Alerts ─────────────────────────────────────────────────────────────────────

export async function getAlerts(): Promise<Alert[]> {
  const raw = await req<Alert[]>("GET", "/alerts");
  return raw.map((a) => ({
    ...a,
    zones:        Array.isArray(a.zones)   ? a.zones   : [],
    updates:      Array.isArray((a as any).updates) ? (a as any).updates : [],
    message:      (a as any).message      ?? "",
    instructions: (a as any).instructions ?? "",
    notifyStatus: (a as any).notifyStatus ?? "",
  }));
}

export async function getAlert(alertId: string): Promise<Alert> {
  const a = await req<Alert>("GET", `/alerts/${alertId}`);
  return {
    ...a,
    zones:   Array.isArray(a.zones)   ? a.zones   : [],
    updates: Array.isArray(a.updates) ? a.updates : [],
  };
}

export async function acknowledgeAlert(alertId: string): Promise<AckResult> {
  return req<AckResult>("POST", `/alerts/${alertId}/ack`, {});
}

// ── Incident Reports ──────────────────────────────────────────────────────────

export async function submitReport(payload: ReportCreatePayload): Promise<IncidentReport> {
  return req<IncidentReport>("POST", "/reports", payload);
}

export async function getMyReports(): Promise<IncidentReport[]> {
  return req<IncidentReport[]>("GET", "/reports/mine");
}

export async function submitClarification(reportId: string, response: string): Promise<IncidentReport> {
  return req<IncidentReport>("POST", `/reports/${reportId}/clarify`, { response });
}

// ── Contacts (static) ──────────────────────────────────────────────────────────

export function getContacts(): Contact[] {
  return [
    { name: "Campus Security",   number: "000-000-0001" },
    { name: "Medical Room",      number: "000-000-0002" },
    { name: "Fire Control Room", number: "000-000-0003" },
    { name: "Helpdesk",          number: "000-000-0004" },
  ];
}

// ── Ack persistence (localStorage per user) ───────────────────────────────────

function ackedKey(userId: string) { return `alertx_acked_${userId}`; }

export function loadAckedIds(userId: string): Set<string> {
  try { return new Set(JSON.parse(localStorage.getItem(ackedKey(userId)) ?? "[]")); }
  catch { return new Set(); }
}

export function persistAck(userId: string, alertId: string, current: Set<string>): Set<string> {
  const next = new Set([...current, alertId]);
  localStorage.setItem(ackedKey(userId), JSON.stringify([...next]));
  return next;
}
