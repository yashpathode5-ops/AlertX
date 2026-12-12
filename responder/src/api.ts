/**
 * AlertX Responder - API client
 * Connects to the shared backend at VITE_API_URL (default: http://localhost:8000).
 * Only accepts logins from accounts with role="responder".
 */

const BASE      = import.meta.env.VITE_API_URL ?? "http://localhost:8000";
const TOKEN_KEY = "alertx_token";
const USER_KEY  = "alertx_user";

export interface User {
  userId: string;
  name: string;
  email: string;
  role: "responder";
  zone: string | null;
  department: string | null;
  team: string | null;
  teamSpecialization: string | null;
  availability: string | null;
}

export interface DispatchItem {
  dispatchId: string;
  alertId: string;
  alertTitle: string;
  alertSeverity: string;
  alertZones: string[];
  alertIncidentType: string;
  alertMessage: string;
  alertInstructions: string;
  teamName: string;
  status: string;
  declineReason: string | null;
  statusHistory: { status: string; note: string; timestamp: string; responderId: number | null }[];
  actionsTaken: string | null;
  resolutionNotes: string | null;
  assistanceRequests: { text: string; timestamp: string }[];
  handlerName: string | null;
  createdAt: string;
  updatedAt: string;
}

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = "ApiError";
  }
}

export function getToken(): string | null { return localStorage.getItem(TOKEN_KEY); }
export function clearAuth(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}
export function getStoredUser(): User | null {
  try { return JSON.parse(localStorage.getItem(USER_KEY) ?? "null"); } catch { return null; }
}

async function req<T>(method: string, path: string, body?: unknown, authed = true): Promise<T> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (authed) {
    const token = getToken();
    if (!token) throw new ApiError(401, "Not logged in");
    headers["Authorization"] = Bearer +   + token;
  }
  const res = await fetch(BASE + path, {
    method, headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (res.status === 401) { clearAuth(); throw new ApiError(401, "Session expired"); }
  if (!res.ok) {
    let msg = HTTP +   + res.status;
    try { const j = await res.json(); msg = j?.detail ?? JSON.stringify(j); } catch { }
    throw new ApiError(res.status, msg);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export async function login(email: string, password: string): Promise<User> {
  const data = await req<{ access_token: string }>("POST", "/auth/login", { email, password }, false);
  localStorage.setItem(TOKEN_KEY, data.access_token);
  const user = await req<User>("GET", "/auth/me");
  if (user.role !== "responder") {
    clearAuth();
    throw new ApiError(403, "This portal is for responder accounts only.");
  }
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  return user;
}

export function logout(): void { clearAuth(); }

export async function getMyDispatches(activeOnly = false): Promise<DispatchItem[]> {
  return req<DispatchItem[]>("GET", /dispatches/mine?active_only=);
}

export async function acceptDispatch(dispatchId: string): Promise<DispatchItem> {
  return req<DispatchItem>("POST", /dispatches//accept, {});
}

export async function declineDispatch(dispatchId: string, reason: string): Promise<DispatchItem> {
  return req<DispatchItem>("POST", /dispatches//decline, { reason });
}

export async function updateDispatchStatus(dispatchId: string, newStatus: string, note: string): Promise<DispatchItem> {
  return req<DispatchItem>("POST", /dispatches//status, { new_status: newStatus, note });
}

export async function resolveDispatch(
  dispatchId: string, actionsTaken: string, resolutionNotes: string, photoDataUrl?: string
): Promise<DispatchItem> {
  return req<DispatchItem>("POST", /dispatches//resolve, {
    actions_taken: actionsTaken,
    resolution_notes: resolutionNotes,
    photo_data_url: photoDataUrl ?? null,
  });
}

export async function requestDispatchAssistance(dispatchId: string, text: string): Promise<DispatchItem> {
  return req<DispatchItem>("POST", /dispatches//assistance, { text });
}

export async function updateMyAvailability(availability: string): Promise<{ availability: string }> {
  return req<{ availability: string }>("PATCH", "/dispatches/availability", { availability });
}
