/**
 * AlertX Student — shared API client
 *
 * Reads VITE_API_URL and VITE_USE_MOCK from .env.
 * When VITE_USE_MOCK=true  → returns local mockData (no network calls).
 * When VITE_USE_MOCK=false → calls the real FastAPI backend.
 *
 * Token is stored in localStorage under "alertx_token".
 * Every authenticated request sends: Authorization: Bearer <token>
 * A 401 response clears the token so the app redirects to login.
 */

import { mockData } from "./mockData";

const BASE = import.meta.env.VITE_API_URL ?? "http://localhost:8000";
const USE_MOCK = import.meta.env.VITE_USE_MOCK === "true";

const TOKEN_KEY = "alertx_token";
const USER_KEY  = "alertx_user";

// ── Token helpers ──────────────────────────────────────────────────────────────

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function clearAuth(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

// ── Types ──────────────────────────────────────────────────────────────────────

export interface User {
  userId: string;
  name: string;
  role: string;
  zone: string | null;
  email: string;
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
  zones: string[];
  status: string;
  notifyStatus: string;
  createdAt: string;
  resolvedAt?: string | null;
  updates: AlertUpdate[];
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

// ── Low-level fetch wrapper ────────────────────────────────────────────────────

async function request<T>(
  method: string,
  path: string,
  body?: unknown,
  authed = true,
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (authed) {
    const token = getToken();
    if (!token) throw new ApiError(401, "No token — please log in");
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
    let message = `HTTP ${res.status}`;
    try {
      const json = await res.json();
      message = json?.detail ?? JSON.stringify(json);
    } catch {
      // non-JSON error body
    }
    throw new ApiError(res.status, message);
  }

  // 204 No Content
  if (res.status === 204) return undefined as T;

  return res.json() as Promise<T>;
}

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = "ApiError";
  }
}

// ── Auth ───────────────────────────────────────────────────────────────────────

export async function login(email: string, password: string): Promise<User> {
  if (USE_MOCK) {
    // Accept any @campus.edu address in mock mode
    if (!email.endsWith("@campus.edu") || password.length < 6) {
      throw new ApiError(401, "Invalid email or password");
    }
    const user = mockData.currentUser as User;
    localStorage.setItem(TOKEN_KEY, "mock-token");
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    return user;
  }

  const data = await request<{ access_token: string }>(
    "POST", "/auth/login", { email, password }, false,
  );
  localStorage.setItem(TOKEN_KEY, data.access_token);

  // Fetch the real user profile
  const user = await request<User>("GET", "/auth/me");
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  return user;
}

export function getStoredUser(): User | null {
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try { return JSON.parse(raw) as User; } catch { return null; }
}

export function logout(): void {
  clearAuth();
}

// ── Alerts ─────────────────────────────────────────────────────────────────────

export async function getAlerts(): Promise<Alert[]> {
  if (USE_MOCK) return mockData.alerts as Alert[];
  return request<Alert[]>("GET", "/alerts");
}

export async function getAlert(alertId: string): Promise<Alert> {
  if (USE_MOCK) {
    const a = mockData.alerts.find((x) => x.alertId === alertId);
    if (!a) throw new ApiError(404, "Alert not found");
    return a as Alert;
  }
  return request<Alert>("GET", `/alerts/${alertId}`);
}

// ── Acknowledge ────────────────────────────────────────────────────────────────

export async function acknowledgeAlert(alertId: string): Promise<AckResult> {
  if (USE_MOCK) {
    return { alertId, alreadyAcknowledged: false, ackedAt: new Date().toISOString() };
  }
  return request<AckResult>("POST", `/alerts/${alertId}/ack`, {});
}

// ── Contacts ───────────────────────────────────────────────────────────────────

export function getContacts(): Contact[] {
  // Contacts are static demo data — no backend endpoint needed
  return mockData.contacts as Contact[];
}
