import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  login, logout, getStoredUser, clearAuth,
  getMyDispatches, type User, type DispatchItem, ApiError,
} from "./api";
import LoginPage         from "./pages/LoginPage";
import AssignmentListPage   from "./pages/AssignmentListPage";
import AssignmentDetailPage from "./pages/AssignmentDetailPage";
import AvailabilityPage     from "./pages/AvailabilityPage";

const POLL_MS  = 5000;
const BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8000";
type Screen = "list" | "detail" | "availability";

export default function App() {
  const [user,         setUser]        = useState<User | null | false>(null);
  const [loginError,   setLoginError]  = useState<string | undefined>();
  const [loginLoading, setLoginLoading]= useState(false);
  const [screen,       setScreen]      = useState<Screen>("list");
  const [dispatches,   setDispatches]  = useState<DispatchItem[]>([]);
  const [detail,       setDetail]      = useState<DispatchItem | null>(null);
  const [selectedId,   setSelected]    = useState<string | null>(null);
  const [listError,    setListError]   = useState<string | undefined>();
  const listPollRef   = useRef<ReturnType<typeof setInterval> | null>(null);
  const detailPollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const stored = getStoredUser();
    const token  = localStorage.getItem("alertx_token");
    if (!stored || !token) { clearAuth(); setUser(false); return; }
    fetch(BASE_URL + "/auth/me", { headers: { Authorization: "Bearer " + token } })
      .then(async (res) => {
        if (res.ok) {
          const fresh = await res.json() as User;
          if (fresh.role !== "responder") { clearAuth(); setUser(false); return; }
          localStorage.setItem("alertx_user", JSON.stringify(fresh));
          setUser(fresh);
        } else { clearAuth(); setUser(false); }
      })
      .catch(() => { if (stored?.role === "responder") setUser(stored); else { clearAuth(); setUser(false); } });
  }, []);

  const fetchList = useCallback(async () => {
    if (!user) return;
    try { setDispatches(await getMyDispatches()); setListError(undefined); }
    catch (err) {
      if (err instanceof ApiError && err.status === 401) handleLogout();
      else setListError("Cannot reach server - retrying...");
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

  const refreshDetail = useCallback((id: string) => {
    const found = dispatches.find((d) => d.dispatchId === id);
    if (found) setDetail(found);
  }, [dispatches]);

  useEffect(() => {
    if (screen !== "detail" || !selectedId) {
      if (detailPollRef.current) clearInterval(detailPollRef.current);
      return;
    }
    refreshDetail(selectedId);
    detailPollRef.current = setInterval(() => { if (!document.hidden) refreshDetail(selectedId); }, POLL_MS);
    return () => { if (detailPollRef.current) clearInterval(detailPollRef.current); };
  }, [screen, selectedId, refreshDetail]);

  async function handleLogin(email: string, password: string) {
    setLoginError(undefined); setLoginLoading(true);
    try { setUser(await login(email, password)); }
    catch (err) { setLoginError(err instanceof ApiError ? err.message : "Login failed"); }
    finally { setLoginLoading(false); }
  }

  function handleLogout() {
    logout(); setUser(false); setDispatches([]); setLoginError(undefined);
  }

  function openDetail(id: string) {
    setSelected(id);
    setDetail(dispatches.find((d) => d.dispatchId === id) ?? null);
    setScreen("detail");
  }

  function handleUpdate(updated: DispatchItem) {
    setDetail(updated);
    setDispatches((prev) => prev.map((d) => d.dispatchId === updated.dispatchId ? updated : d));
  }

  if (user === null)
    return <div className="min-h-screen flex items-center justify-center bg-slate-900"><div className="text-slate-400 text-sm">Connecting...</div></div>;

  if (user === false)
    return <LoginPage onLogin={handleLogin} error={loginError} loading={loginLoading} />;

  if (screen === "availability")
    return (
      <AvailabilityPage
        user={user}
        onBack={() => setScreen("list")}
        onLogout={handleLogout}
        onUpdated={(avail) => { setUser({ ...user, availability: avail }); setScreen("list"); }}
      />
    );

  if (screen === "detail")
    return (
      <AssignmentDetailPage
        dispatch={detail}
        loading={detail === null}
        onBack={() => { setScreen("list"); setDetail(null); fetchList(); }}
        onUpdate={handleUpdate}
        onLogout={handleLogout}
      />
    );

  return (
    <AssignmentListPage
      dispatches={dispatches}
      user={user}
      loadError={listError}
      onSelect={openDetail}
      onLogout={handleLogout}
      onHistory={() => setScreen("list")}
      onAvailability={() => setScreen("availability")}
    />
  );
}
