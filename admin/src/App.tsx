import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  login, logout, getStoredUser, getAlerts, getAlert,
  createAlert, postUpdate, resolveAlert, getStats, getAuditLog,
  type User, type Alert, type Stats, type AuditEntry, ApiError,
} from "./api";
import LoginPage from "./pages/LoginPage";
import ActiveIncidentsPage from "./pages/ActiveIncidentsPage";
import CreateAlertPage from "./pages/CreateAlertPage";
import IncidentDetailPage from "./pages/IncidentDetailPage";
import AuditPage from "./pages/AuditPage";

type Screen = "login" | "incidents" | "create" | "detail" | "audit";

const POLL_MS = 5000;

export default function App() {
  const [screen, setScreen]         = useState<Screen>("login");
  const [user, setUser]             = useState<User | null>(null);
  const [alerts, setAlerts]         = useState<Alert[]>([]);
  const [stats, setStats]           = useState<Record<string, Stats>>({});
  const [auditLog, setAuditLog]     = useState<AuditEntry[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeTab, setActiveTab]   = useState<"active" | "history">("active");
  const [loginError, setLoginError] = useState<string | undefined>();
  const [loadError, setLoadError]   = useState<string | undefined>();
  const [actionError, setActionError] = useState<string | undefined>();
  const pollRef                     = useRef<ReturnType<typeof setInterval> | null>(null);

  // ── Restore session on mount ─────────────────────────────────────────────────
  useEffect(() => {
    const stored = getStoredUser();
    if (stored && stored.role === "admin") {
      setUser(stored);
      setScreen("incidents");
    }
  }, []);

  // ── Fetch alerts + stats ──────────────────────────────────────────────────────
  const fetchAlerts = useCallback(async () => {
    try {
      const data = await getAlerts();
      setAlerts(data);
      setLoadError(undefined);

      // Fetch stats for all non-resolved alerts in parallel
      const active = data.filter((a) => a.status !== "Resolved");
      const statsResults = await Promise.allSettled(
        active.map((a) => getStats(a.alertId).then((s) => [a.alertId, s] as const))
      );
      const newStats: Record<string, Stats> = {};
      statsResults.forEach((r) => {
        if (r.status === "fulfilled") {
          const [id, s] = r.value;
          newStats[id] = s;
        }
      });
      setStats(newStats);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        handleLogout();
      } else {
        setLoadError("Could not reach the server. Retrying…");
      }
    }
  }, []);

  // ── Fetch audit log ───────────────────────────────────────────────────────────
  const fetchAudit = useCallback(async () => {
    try {
      const items = await getAuditLog();
      setAuditLog(items);
    } catch {
      // non-critical — don't block the UI
    }
  }, []);

  // ── Polling ───────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (screen === "login" || screen === "create") {
      if (pollRef.current) clearInterval(pollRef.current);
      return;
    }

    fetchAlerts();
    if (screen === "audit") fetchAudit();

    pollRef.current = setInterval(() => {
      if (!document.hidden) {
        fetchAlerts();
        if (screen === "audit") fetchAudit();
      }
    }, POLL_MS);

    const handleVisibility = () => {
      if (!document.hidden) {
        fetchAlerts();
        if (screen === "audit") fetchAudit();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [screen, fetchAlerts, fetchAudit]);

  // ── Auth ──────────────────────────────────────────────────────────────────────
  async function handleLogin(email: string, password: string) {
    setLoginError(undefined);
    try {
      const u = await login(email, password);
      setUser(u);
      setScreen("incidents");
    } catch (err) {
      setLoginError(err instanceof ApiError ? err.message : "Login failed");
    }
  }

  function handleLogout() {
    logout();
    setUser(null);
    setAlerts([]);
    setStats({});
    setScreen("login");
  }

  // ── Create alert ──────────────────────────────────────────────────────────────
  async function handleCreateAlert(payload: {
    title: string; message: string; instructions: string;
    severity: string; zones: string[]; incident_type: string;
  }) {
    setActionError(undefined);
    try {
      await createAlert({
        title: payload.title,
        message: payload.message,
        instructions: payload.instructions,
        severity: payload.severity,
        incident_type: payload.incident_type,
        zones: payload.zones,
      });
      setScreen("incidents");
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Failed to create alert");
    }
  }

  // ── Post update ───────────────────────────────────────────────────────────────
  async function handlePostUpdate(alertId: string, message: string) {
    setActionError(undefined);
    try {
      const updated = await postUpdate(alertId, message);
      // Merge the updated alert back into the list immediately
      setAlerts((prev) =>
        prev.map((a) => (a.alertId === alertId ? updated : a))
      );
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Failed to post update");
    }
  }

  // ── Resolve ───────────────────────────────────────────────────────────────────
  async function handleResolve(alertId: string) {
    setActionError(undefined);
    try {
      const resolved = await resolveAlert(alertId);
      setAlerts((prev) =>
        prev.map((a) => (a.alertId === alertId ? resolved : a))
      );
      setScreen("incidents");
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Failed to resolve alert");
    }
  }

  const selectedAlert = alerts.find((a) => a.alertId === selectedId) ?? null;

  return (
    <>
      {/* Global action error banner */}
      {actionError && (
        <div className="fixed top-0 left-0 right-0 bg-red-600 text-white text-xs text-center py-1.5 z-50 flex items-center justify-center gap-3">
          <span>{actionError}</span>
          <button onClick={() => setActionError(undefined)} className="underline">dismiss</button>
        </div>
      )}

      {screen === "login" && (
        <LoginPage onLogin={handleLogin} error={loginError} />
      )}

      {screen === "incidents" && user && (
        <>
          <ActiveIncidentsPage
            alerts={alerts}
            stats={stats}
            onSelect={(id) => { setSelectedId(id); setScreen("detail"); }}
            onCreateAlert={() => setScreen("create")}
            onLogout={handleLogout}
            user={user}
            activeTab={activeTab}
            onTabChange={setActiveTab}
            onAudit={() => setScreen("audit")}
          />
          {loadError && (
            <div className="fixed top-0 left-0 right-0 bg-orange-500 text-white text-xs text-center py-1 z-50">
              {loadError}
            </div>
          )}
        </>
      )}

      {screen === "create" && (
        <CreateAlertPage
          onSubmit={handleCreateAlert}
          onCancel={() => setScreen("incidents")}
        />
      )}

      {screen === "detail" && selectedAlert && (
        <IncidentDetailPage
          alert={selectedAlert}
          stats={stats[selectedAlert.alertId]}
          onBack={() => setScreen("incidents")}
          onPostUpdate={handlePostUpdate}
          onResolve={handleResolve}
        />
      )}

      {screen === "audit" && (
        <AuditPage
          audit={auditLog}
          onBack={() => setScreen("incidents")}
        />
      )}
    </>
  );
}
