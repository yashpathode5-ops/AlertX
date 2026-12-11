/**
 * AlertX — unified app
 *
 * Data principle: every action writes to the server immediately.
 * Every render reads from the server. No stale local state for server data.
 *
 * Student shell:
 *   - Polls GET /alerts every 5 s for the list.
 *   - On open detail: fetches GET /alerts/{id} for the full object (with updates).
 *   - Polls GET /alerts/{id} every 5 s while detail is open.
 *   - Ack is written to server; acked IDs also saved to localStorage so the
 *     ✓ badge on the list survives a refresh without an extra endpoint.
 *
 * Admin shell:
 *   - Polls GET /alerts + GET /alerts/{id}/stats every 5 s for the list.
 *   - On open detail: fetches GET /alerts/{id} (full, with updates) + stats.
 *   - Polls GET /alerts/{id} every 5 s while detail is open.
 *   - postUpdate / resolve / createAlert all write to server then immediately
 *     re-fetch the affected alert so the UI reflects server truth.
 */

import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  login, logout, getStoredUser, clearAuth,
  getAlerts, getAlert, acknowledgeAlert,
  createAlert, postUpdate, resolveAlert,
  getStats, getAuditLog, getContacts,
  type User, type Alert, type Stats, type AuditEntry, type Contact,
  type CreateAlertPayload,
  ApiError,
} from "./api";

import LoginPage           from "./pages/LoginPage";
import AlertListPage       from "./pages/student/AlertListPage";
import AlertDetailPage     from "./pages/student/AlertDetailPage";
import ContactsPage        from "./pages/student/ContactsPage";
import ActiveIncidentsPage from "./pages/admin/ActiveIncidentsPage";
import CreateAlertPage     from "./pages/admin/CreateAlertPage";
import IncidentDetailPage  from "./pages/admin/IncidentDetailPage";
import AuditPage           from "./pages/admin/AuditPage";

const POLL_MS  = 5000;
const BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8000";
// localStorage key for per-user acked alert IDs
const ackedKey = (uid: string) => `alertx_acked_${uid}`;

function loadAckedIds(uid: string): Set<string> {
  try { return new Set(JSON.parse(localStorage.getItem(ackedKey(uid)) ?? "[]")); }
  catch { return new Set(); }
}
function persistAck(uid: string, alertId: string, current: Set<string>): Set<string> {
  const next = new Set([...current, alertId]);
  localStorage.setItem(ackedKey(uid), JSON.stringify([...next]));
  return next;
}

// ── Student shell ──────────────────────────────────────────────────────────────

type StudentScreen = "list" | "detail" | "contacts";

function StudentShell({ user, onLogout }: { user: User; onLogout: () => void }) {
  const [screen,     setScreen]    = useState<StudentScreen>("list");
  const [alerts,     setAlerts]    = useState<Alert[]>([]);
  const [detail,     setDetail]    = useState<Alert | null>(null);
  const [ackedIds,   setAckedIds]  = useState<Set<string>>(() => loadAckedIds(user.userId));
  const [activeTab,  setActiveTab] = useState<"active" | "history">("active");
  const [selectedId, setSelected]  = useState<string | null>(null);
  const [contacts]                 = useState<Contact[]>(getContacts());
  const [listError,  setListError] = useState<string | undefined>();
  const [ackError,   setAckError]  = useState<string | undefined>();
  const listPollRef                = useRef<ReturnType<typeof setInterval> | null>(null);
  const detailPollRef              = useRef<ReturnType<typeof setInterval> | null>(null);

  // ── List polling ─────────────────────────────────────────────────────────────
  const fetchList = useCallback(async () => {
    try {
      setAlerts(await getAlerts());
      setListError(undefined);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) onLogout();
      else setListError("Cannot reach server — retrying…");
    }
  }, [onLogout]);

  useEffect(() => {
    fetchList();
    listPollRef.current = setInterval(() => { if (!document.hidden) fetchList(); }, POLL_MS);
    const onVisible = () => { if (!document.hidden) fetchList(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      if (listPollRef.current) clearInterval(listPollRef.current);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [fetchList]);

  // ── Detail polling ────────────────────────────────────────────────────────────
  const fetchDetail = useCallback(async (id: string) => {
    try {
      setDetail(await getAlert(id));
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) onLogout();
    }
  }, [onLogout]);

  useEffect(() => {
    if (screen !== "detail" || !selectedId) {
      if (detailPollRef.current) clearInterval(detailPollRef.current);
      return;
    }
    fetchDetail(selectedId);
    detailPollRef.current = setInterval(
      () => { if (!document.hidden) fetchDetail(selectedId); }, POLL_MS
    );
    return () => { if (detailPollRef.current) clearInterval(detailPollRef.current); };
  }, [screen, selectedId, fetchDetail]);

  // ── Acknowledge ───────────────────────────────────────────────────────────────
  async function handleAck(alertId: string) {
    setAckError(undefined);
    try {
      await acknowledgeAlert(alertId);
      setAckedIds((prev) => persistAck(user.userId, alertId, prev));
      // Re-fetch detail immediately so the button state updates from server
      await fetchDetail(alertId);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        // Already acked on server — just update local state
        setAckedIds((prev) => persistAck(user.userId, alertId, prev));
      } else if (err instanceof ApiError && err.status === 401) {
        onLogout();
      } else {
        setAckError("Could not send acknowledgement — please try again.");
      }
    }
  }

  function openDetail(id: string) {
    setSelected(id);
    setDetail(null); // clear stale detail while loading
    setScreen("detail");
  }

  if (screen === "contacts")
    return <ContactsPage contacts={contacts} onBack={() => setScreen("list")} />;

  if (screen === "detail")
    return (
      <AlertDetailPage
        alert={detail}
        loading={detail === null}
        onAck={handleAck}
        ackedIds={ackedIds}
        ackError={ackError}
        onBack={() => { setScreen("list"); setDetail(null); }}
      />
    );

  return (
    <AlertListPage
      alerts={alerts}
      user={user}
      ackedIds={ackedIds}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      onSelectAlert={openDetail}
      onLogout={onLogout}
      onContacts={() => setScreen("contacts")}
      loadError={listError}
    />
  );
}

// ── Admin shell ────────────────────────────────────────────────────────────────

type AdminScreen = "incidents" | "create" | "detail" | "audit";

function AdminShell({ user, onLogout }: { user: User; onLogout: () => void }) {
  const [screen,      setScreen]     = useState<AdminScreen>("incidents");
  const [alerts,      setAlerts]     = useState<Alert[]>([]);
  const [detail,      setDetail]     = useState<Alert | null>(null);
  const [stats,       setStats]      = useState<Record<string, Stats>>({});
  const [detailStats, setDetailStats]= useState<Stats | undefined>();
  const [auditLog,    setAuditLog]   = useState<AuditEntry[]>([]);
  const [selectedId,  setSelected]   = useState<string | null>(null);
  const [activeTab,   setActiveTab]  = useState<"active" | "history">("active");
  const [listError,   setListError]  = useState<string | undefined>();
  const [actionError, setActionError]= useState<string | undefined>();
  const [submitting,  setSubmitting] = useState(false);
  const listPollRef                  = useRef<ReturnType<typeof setInterval> | null>(null);
  const detailPollRef                = useRef<ReturnType<typeof setInterval> | null>(null);

  // ── List polling ──────────────────────────────────────────────────────────────
  const fetchList = useCallback(async () => {
    try {
      const data = await getAlerts();
      setAlerts(data);
      setListError(undefined);
      // Fetch stats for all active alerts in parallel
      const active = data.filter((a) => a.status !== "Resolved");
      const results = await Promise.allSettled(
        active.map((a) => getStats(a.alertId).then((s) => [a.alertId, s] as const))
      );
      const newStats: Record<string, Stats> = {};
      results.forEach((r) => {
        if (r.status === "fulfilled") { const [id, s] = r.value; newStats[id] = s; }
      });
      setStats(newStats);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) onLogout();
      else setListError("Cannot reach server — retrying…");
    }
  }, [onLogout]);

  useEffect(() => {
    if (screen === "create") return;
    fetchList();
    if (screen === "audit") fetchAudit();
    listPollRef.current = setInterval(() => {
      if (!document.hidden) {
        fetchList();
        if (screen === "audit") fetchAudit();
      }
    }, POLL_MS);
    const onVisible = () => {
      if (!document.hidden) { fetchList(); if (screen === "audit") fetchAudit(); }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      if (listPollRef.current) clearInterval(listPollRef.current);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [screen, fetchList]);

  // ── Detail polling ────────────────────────────────────────────────────────────
  const fetchDetailAndStats = useCallback(async (id: string) => {
    try {
      const [fullAlert, s] = await Promise.all([getAlert(id), getStats(id)]);
      setDetail(fullAlert);
      setDetailStats(s);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) onLogout();
    }
  }, [onLogout]);

  useEffect(() => {
    if (screen !== "detail" || !selectedId) {
      if (detailPollRef.current) clearInterval(detailPollRef.current);
      return;
    }
    fetchDetailAndStats(selectedId);
    detailPollRef.current = setInterval(
      () => { if (!document.hidden) fetchDetailAndStats(selectedId); }, POLL_MS
    );
    return () => { if (detailPollRef.current) clearInterval(detailPollRef.current); };
  }, [screen, selectedId, fetchDetailAndStats]);

  // ── Audit ─────────────────────────────────────────────────────────────────────
  async function fetchAudit() {
    try { setAuditLog(await getAuditLog()); } catch { /* non-critical */ }
  }

  // ── Create alert ──────────────────────────────────────────────────────────────
  async function handleCreateAlert(payload: CreateAlertPayload) {
    setActionError(undefined);
    setSubmitting(true);
    try {
      await createAlert(payload);    // writes to server
      await fetchList();             // re-fetch list so new alert appears immediately
      setScreen("incidents");
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Failed to create alert");
    } finally {
      setSubmitting(false);
    }
  }

  // ── Post update ───────────────────────────────────────────────────────────────
  async function handlePostUpdate(alertId: string, message: string) {
    setActionError(undefined);
    try {
      await postUpdate(alertId, message);       // writes to server
      await fetchDetailAndStats(alertId);        // re-fetch full detail from server
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Failed to post update");
    }
  }

  // ── Resolve ───────────────────────────────────────────────────────────────────
  async function handleResolve(alertId: string) {
    setActionError(undefined);
    try {
      await resolveAlert(alertId);              // writes to server
      await fetchDetailAndStats(alertId);        // re-fetch so status updates
      await fetchList();                         // update list counts
      setScreen("incidents");
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Failed to resolve");
    }
  }

  function openDetail(id: string) {
    setSelected(id);
    setDetail(null);
    setDetailStats(undefined);
    setActionError(undefined);
    setScreen("detail");
  }

  if (screen === "create")
    return (
      <CreateAlertPage
        onSubmit={handleCreateAlert}
        onCancel={() => setScreen("incidents")}
        submitting={submitting}
        error={actionError}
      />
    );

  if (screen === "detail")
    return (
      <IncidentDetailPage
        alert={detail}
        loading={detail === null}
        stats={detailStats}
        onBack={() => { setScreen("incidents"); setDetail(null); }}
        onPostUpdate={handlePostUpdate}
        onResolve={handleResolve}
        actionError={actionError}
      />
    );

  if (screen === "audit")
    return <AuditPage audit={auditLog} onBack={() => setScreen("incidents")} />;

  return (
    <ActiveIncidentsPage
      alerts={alerts}
      stats={stats}
      user={user}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      onSelect={openDetail}
      onCreateAlert={() => { setActionError(undefined); setScreen("create"); }}
      onLogout={onLogout}
      onAudit={() => { fetchAudit(); setScreen("audit"); }}
      loadError={listError}
    />
  );
}

// ── Root ───────────────────────────────────────────────────────────────────────

export default function App() {
  const [user,       setUser]       = useState<User | null | false>(null);
  const [loginError, setLoginError] = useState<string | undefined>();
  const [loading,    setLoading]    = useState(false);

  // On mount: validate stored token against live backend.
  // null → checking, false → no session, User → valid session.
  useEffect(() => {
    const stored = getStoredUser();
    const token  = localStorage.getItem("alertx_token");
    if (!stored || !token) { clearAuth(); setUser(false); return; }

    fetch(`${BASE_URL}/auth/me`, { headers: { Authorization: `Bearer ${token}` } })
      .then(async (res) => {
        if (res.ok) {
          const fresh = await res.json() as User;
          localStorage.setItem("alertx_user", JSON.stringify(fresh));
          setUser(fresh);
        } else {
          clearAuth();
          setUser(false);
        }
      })
      .catch(() => setUser(stored)); // offline — trust cache
  }, []);

  const handleLogout = useCallback(() => {
    logout();
    setUser(false);
    setLoginError(undefined);
  }, []);

  async function handleLogin(email: string, password: string) {
    setLoginError(undefined);
    setLoading(true);
    try {
      setUser(await login(email, password));
    } catch (err) {
      setLoginError(err instanceof ApiError ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  }

  if (user === null)
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-slate-400 text-sm">Connecting…</div>
      </div>
    );

  if (user === false)
    return <LoginPage onLogin={handleLogin} error={loginError} loading={loading} />;

  if (user.role === "admin")
    return <AdminShell user={user} onLogout={handleLogout} />;

  return <StudentShell user={user} onLogout={handleLogout} />;
}
