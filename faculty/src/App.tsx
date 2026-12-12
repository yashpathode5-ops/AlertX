/**
 * AlertX Faculty App
 *
 * Standalone Vite app for faculty users.
 * Connects to the shared backend at VITE_API_URL (default http://localhost:8000).
 * Only accepts logins from accounts with role="faculty".
 *
 * Shared resources used (from same backend):
 *   GET /alerts          — zone-filtered alerts
 *   GET /alerts/{id}     — alert detail + updates (responder progress visible here)
 *   POST /alerts/{id}/ack — acknowledge alert
 *   POST /reports        — submit incident report
 *   GET  /reports/mine   — view own submitted reports
 *   POST /reports/{id}/clarify — respond to admin clarification
 */

import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  login, logout, getStoredUser, clearAuth,
  getAlerts, getAlert, acknowledgeAlert,
  loadAckedIds, persistAck,
  type User, type Alert,
  ApiError,
} from "./api";

import LoginPage              from "./pages/LoginPage";
import FacultyAlertListPage   from "./pages/FacultyAlertListPage";
import AlertDetailPage        from "./pages/AlertDetailPage";
import ReportIncidentPage     from "./pages/ReportIncidentPage";
import MyReportsPage          from "./pages/MyReportsPage";
import SafetyInfoPage         from "./pages/SafetyInfoPage";
import NotificationHistoryPage from "./pages/NotificationHistoryPage";
import ClassroomSafetyPage    from "./pages/ClassroomSafetyPage";

const POLL_MS  = 5000;
const BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

type Screen = "list" | "detail" | "report" | "my-reports" | "safety" | "notifications" | "classroom";

export default function App() {
  const [user,       setUser]      = useState<User | null | false>(null);
  const [loginError, setLoginError]= useState<string | undefined>();
  const [loginLoading, setLoginLoading] = useState(false);

  const [screen,     setScreen]    = useState<Screen>("list");
  const [alerts,     setAlerts]    = useState<Alert[]>([]);
  const [detail,     setDetail]    = useState<Alert | null>(null);
  const [ackedIds,   setAckedIds]  = useState<Set<string>>(new Set());
  const [activeTab,  setActiveTab] = useState<"active" | "history">("active");
  const [selectedId, setSelected]  = useState<string | null>(null);
  const [listError,  setListError] = useState<string | undefined>();
  const [ackError,   setAckError]  = useState<string | undefined>();
  const listPollRef   = useRef<ReturnType<typeof setInterval> | null>(null);
  const detailPollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // ── Session restore ───────────────────────────────────────────────────────────
  useEffect(() => {
    const stored = getStoredUser();
    const token  = localStorage.getItem("alertx_token");
    if (!stored || !token) { clearAuth(); setUser(false); return; }
    fetch(`${BASE_URL}/auth/me`, { headers: { Authorization: `Bearer ${token}` } })
      .then(async (res) => {
        if (res.ok) {
          const fresh = await res.json() as User;
          if (fresh.role !== "faculty") { clearAuth(); setUser(false); return; }
          localStorage.setItem("alertx_user", JSON.stringify(fresh));
          setUser(fresh);
        } else { clearAuth(); setUser(false); }
      })
      .catch(() => { if (stored?.role === "faculty") setUser(stored); else { clearAuth(); setUser(false); } });
  }, []);

  // Update ackedIds when user loads
  useEffect(() => {
    if (user && user !== false) setAckedIds(loadAckedIds(user.userId));
  }, [user]);

  // ── List polling ──────────────────────────────────────────────────────────────
  const fetchList = useCallback(async () => {
    if (!user) return;
    try {
      setAlerts(await getAlerts());
      setListError(undefined);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) handleLogout();
      else setListError("Cannot reach server — retrying…");
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;
    fetchList();
    listPollRef.current = setInterval(() => { if (!document.hidden) fetchList(); }, POLL_MS);
    const onVis = () => { if (!document.hidden) fetchList(); };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      if (listPollRef.current) clearInterval(listPollRef.current);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [fetchList, user]);

  // ── Detail polling ────────────────────────────────────────────────────────────
  const fetchDetail = useCallback(async (id: string) => {
    try {
      setDetail(await getAlert(id));
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) handleLogout();
      else if (err instanceof ApiError && err.status === 403) { setScreen("list"); setDetail(null); }
    }
  }, []);

  useEffect(() => {
    if (screen !== "detail" || !selectedId) {
      if (detailPollRef.current) clearInterval(detailPollRef.current);
      return;
    }
    fetchDetail(selectedId);
    detailPollRef.current = setInterval(() => { if (!document.hidden) fetchDetail(selectedId); }, POLL_MS);
    return () => { if (detailPollRef.current) clearInterval(detailPollRef.current); };
  }, [screen, selectedId, fetchDetail]);

  // ── Handlers ──────────────────────────────────────────────────────────────────
  async function handleLogin(email: string, password: string) {
    setLoginError(undefined);
    setLoginLoading(true);
    try {
      const u = await login(email, password);
      setUser(u);
    } catch (err) {
      setLoginError(err instanceof ApiError ? err.message : "Login failed");
    } finally {
      setLoginLoading(false);
    }
  }

  function handleLogout() {
    logout();
    setUser(false);
    setAlerts([]);
    setAckedIds(new Set());
    setLoginError(undefined);
  }

  async function handleAck(alertId: string) {
    if (!user || user === false) return;
    setAckError(undefined);
    try {
      await acknowledgeAlert(alertId);
      setAckedIds((prev) => persistAck(user.userId, alertId, prev));
      await fetchDetail(alertId);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 409) setAckedIds((prev) => persistAck((user as User).userId, alertId, prev));
        else if (err.status === 401) handleLogout();
        else setAckError(err.message || "Could not send acknowledgement.");
      } else {
        setAckError("Network error — please try again.");
      }
    }
  }

  function openDetail(id: string) {
    setSelected(id);
    setDetail(null);
    setScreen("detail");
  }

  // ── Render ────────────────────────────────────────────────────────────────────
  if (user === null)
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-slate-400 text-sm">Connecting…</div>
      </div>
    );

  if (user === false)
    return <LoginPage onLogin={handleLogin} error={loginError} loading={loginLoading} />;

  if (screen === "report")
    return <ReportIncidentPage onSuccess={() => setScreen("list")} onBack={() => setScreen("list")} />;

  if (screen === "my-reports")
    return <MyReportsPage onBack={() => setScreen("list")} onLogout={handleLogout} />;

  if (screen === "safety")
    return <SafetyInfoPage onBack={() => setScreen("list")} />;

  if (screen === "notifications")
    return (
      <NotificationHistoryPage
        alerts={alerts}
        ackedIds={ackedIds}
        onSelectAlert={openDetail}
        onBack={() => setScreen("list")}
      />
    );

  if (screen === "classroom")
    return (
      <ClassroomSafetyPage
        user={user}
        onBack={() => setScreen("list")}
        onLogout={handleLogout}
        activeAlertTitle={
          alerts.find((a) => a.status !== "Resolved" &&
            (a.zones.includes("campus-wide") || a.zones.includes(user.zone ?? "")))?.title
        }
      />
    );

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
    <FacultyAlertListPage
      alerts={alerts}
      user={user}
      ackedIds={ackedIds}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      onSelectAlert={openDetail}
      onLogout={handleLogout}
      onReport={() => setScreen("report")}
      onMyReports={() => setScreen("my-reports")}
      onNotificationHistory={() => setScreen("notifications")}
      onSafetyInfo={() => setScreen("safety")}
      onClassroomSafety={() => setScreen("classroom")}
      loadError={listError}
    />
  );
}
