import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  login, logout, getStoredUser, getAlerts, getAlert,
  acknowledgeAlert, getContacts,
  type User, type Alert, type Contact, ApiError,
} from "./api";
import LoginPage from "./pages/LoginPage";
import AlertListPage from "./pages/AlertListPage";
import AlertDetailPage from "./pages/AlertDetailPage";
import ContactsPage from "./pages/ContactsPage";

type Screen = "login" | "list" | "detail" | "contacts";

const POLL_MS = 5000;

export default function App() {
  const [screen, setScreen]           = useState<Screen>("login");
  const [user, setUser]               = useState<User | null>(null);
  const [alerts, setAlerts]           = useState<Alert[]>([]);
  const [contacts]                    = useState<Contact[]>(getContacts());
  const [selectedId, setSelectedId]   = useState<string | null>(null);
  const [ackedIds, setAckedIds]       = useState<Set<string>>(new Set());
  const [activeTab, setActiveTab]     = useState<"active" | "history">("active");
  const [loginError, setLoginError]   = useState<string | undefined>();
  const [loadError, setLoadError]     = useState<string | undefined>();
  const pollRef                       = useRef<ReturnType<typeof setInterval> | null>(null);

  // ── Restore session on mount ─────────────────────────────────────────────────
  useEffect(() => {
    const stored = getStoredUser();
    if (stored) {
      setUser(stored);
      setScreen("list");
    }
  }, []);

  // ── Fetch alerts ──────────────────────────────────────────────────────────────
  const fetchAlerts = useCallback(async () => {
    try {
      const data = await getAlerts();
      setAlerts(data);
      setLoadError(undefined);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        handleLogout();
      } else {
        setLoadError("Could not reach the server. Retrying…");
      }
    }
  }, []);

  // ── Start / stop polling ──────────────────────────────────────────────────────
  useEffect(() => {
    if (screen !== "list" && screen !== "detail") {
      if (pollRef.current) clearInterval(pollRef.current);
      return;
    }

    // Fetch immediately on screen entry
    fetchAlerts();

    // Poll every 5 s, pause when tab is hidden
    pollRef.current = setInterval(() => {
      if (!document.hidden) fetchAlerts();
    }, POLL_MS);

    const handleVisibility = () => {
      if (!document.hidden) fetchAlerts();
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [screen, fetchAlerts]);

  // ── Auth handlers ─────────────────────────────────────────────────────────────
  async function handleLogin(email: string, password: string) {
    setLoginError(undefined);
    try {
      const u = await login(email, password);
      setUser(u);
      setScreen("list");
    } catch (err) {
      setLoginError(err instanceof ApiError ? err.message : "Login failed");
    }
  }

  function handleLogout() {
    logout();
    setUser(null);
    setAlerts([]);
    setAckedIds(new Set());
    setScreen("login");
  }

  // ── Alert handlers ────────────────────────────────────────────────────────────
  function handleSelectAlert(alertId: string) {
    setSelectedId(alertId);
    setScreen("detail");
  }

  async function handleAck(alertId: string) {
    try {
      await acknowledgeAlert(alertId);
      setAckedIds((prev) => new Set([...prev, alertId]));
      // Re-fetch so the detail screen shows the updated state
      fetchAlerts();
    } catch (err) {
      // If it was already acknowledged, still mark it locally
      if (err instanceof ApiError && err.status === 409) {
        setAckedIds((prev) => new Set([...prev, alertId]));
      }
    }
  }

  const selectedAlert = alerts.find((a) => a.alertId === selectedId) ?? null;

  return (
    <>
      {screen === "login" && (
        <LoginPage onLogin={handleLogin} error={loginError} />
      )}

      {screen === "list" && user && (
        <>
          <AlertListPage
            alerts={alerts}
            user={user}
            ackedIds={ackedIds}
            onSelectAlert={handleSelectAlert}
            onLogout={handleLogout}
            activeTab={activeTab}
            onTabChange={setActiveTab}
          />
          {/* Load error banner */}
          {loadError && (
            <div className="fixed top-0 left-0 right-0 bg-orange-500 text-white text-xs text-center py-1 z-50">
              {loadError}
            </div>
          )}
          {/* Floating contacts button */}
          <button
            onClick={() => setScreen("contacts")}
            className="fixed bottom-6 right-5 bg-white border border-slate-200 shadow-lg rounded-full px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2 z-20"
          >
            <span aria-hidden>📞</span> Emergency Contacts
          </button>
        </>
      )}

      {screen === "detail" && selectedAlert && (
        <AlertDetailPage
          alert={selectedAlert}
          onAck={handleAck}
          ackedIds={ackedIds}
          onBack={() => setScreen("list")}
        />
      )}

      {screen === "contacts" && (
        <ContactsPage
          contacts={contacts}
          onBack={() => setScreen("list")}
        />
      )}
    </>
  );
}
