import React, { useState, useEffect, useCallback } from "react";
import { listUsers, setUserActivation, ApiError, type UserSummary } from "../../api";

interface Props {
  onBack: () => void;
  onLogout: () => void;
}

const ROLE_FILTERS = ["all", "student", "faculty", "admin"];
const ACTIVE_FILTERS = [
  { value: "all",   label: "All" },
  { value: "true",  label: "Active" },
  { value: "false", label: "Inactive" },
];

const roleBadge: Record<string, string> = {
  admin:   "bg-purple-100 text-purple-800 border-purple-300",
  faculty: "bg-blue-100 text-blue-800 border-blue-300",
  student: "bg-green-100 text-green-800 border-green-300",
};

function fmt(iso: string) {
  return new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

export default function UserManagementPage({ onBack, onLogout }: Props) {
  const [users,       setUsers]       = useState<UserSummary[]>([]);
  const [loading,     setLoading]     = useState(true);
  const [error,       setError]       = useState<string | undefined>();
  const [roleFilter,  setRoleFilter]  = useState("all");
  const [activeFilter,setActiveFilter]= useState("all");
  const [search,      setSearch]      = useState("");
  const [toggling,    setToggling]    = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | undefined>();

  const fetchUsers = useCallback(async () => {
    try {
      const data = await listUsers(
        roleFilter !== "all" ? roleFilter : undefined,
        activeFilter !== "all" ? activeFilter : undefined,
        search.trim() || undefined,
      );
      setUsers(data);
      setError(undefined);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) onLogout();
      else setError("Could not load users.");
    } finally {
      setLoading(false);
    }
  }, [roleFilter, activeFilter, search, onLogout]);

  useEffect(() => { setLoading(true); fetchUsers(); }, [fetchUsers]);

  async function handleToggle(user: UserSummary) {
    const newActive = user.isActive.toLowerCase() !== "true";
    setToggling(user.userId);
    setActionError(undefined);
    try {
      const updated = await setUserActivation(user.userId, newActive);
      setUsers((prev) => prev.map((u) => u.userId === user.userId ? updated : u));
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Failed to update account.");
    } finally {
      setToggling(null);
    }
  }

  const counts = {
    total:    users.length,
    active:   users.filter((u) => u.isActive.toLowerCase() === "true").length,
    inactive: users.filter((u) => u.isActive.toLowerCase() !== "true").length,
  };

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="bg-slate-800 text-white sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-6 py-3 flex items-center gap-3">
          <button onClick={onBack} className="text-slate-300 hover:text-white text-sm">← Back</button>
          <span className="text-slate-500">/</span>
          <h1 className="font-semibold text-sm">User Management</h1>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-6 space-y-5">
        {/* Summary cards */}
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: "Total Users",   value: counts.total,    color: "text-slate-700" },
            { label: "Active",        value: counts.active,   color: "text-green-600" },
            { label: "Inactive",      value: counts.inactive, color: "text-red-500" },
          ].map((c) => (
            <div key={c.label} className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-xs text-slate-500 mb-1">{c.label}</p>
              <p className={`text-2xl font-bold ${c.color}`}>{c.value}</p>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or email…"
            className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-slate-500"
          />
          <div className="flex gap-3 flex-wrap items-center">
            <div className="flex border border-slate-200 rounded-lg overflow-hidden text-xs">
              {ROLE_FILTERS.map((r) => (
                <button key={r} onClick={() => setRoleFilter(r)}
                  className={`px-3 py-1.5 capitalize font-medium transition-colors ${
                    roleFilter === r ? "bg-slate-800 text-white" : "text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {r === "all" ? "All Roles" : r}
                </button>
              ))}
            </div>
            <div className="flex border border-slate-200 rounded-lg overflow-hidden text-xs">
              {ACTIVE_FILTERS.map((f) => (
                <button key={f.value} onClick={() => setActiveFilter(f.value)}
                  className={`px-3 py-1.5 font-medium transition-colors ${
                    activeFilter === f.value ? "bg-slate-800 text-white" : "text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {actionError && (
          <div className="bg-red-50 border border-red-300 text-red-700 rounded-xl px-4 py-3 text-sm">{actionError}</div>
        )}

        {/* Table */}
        {loading ? (
          <div className="space-y-2">
            {[1,2,3].map((i) => <div key={i} className="h-14 bg-white rounded-xl border border-slate-200 animate-pulse" />)}
          </div>
        ) : error ? (
          <div className="text-center py-16 text-slate-400">
            <p className="text-4xl mb-3">⚠️</p>
            <p className="text-sm">{error}</p>
          </div>
        ) : users.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-xl border border-slate-200 text-slate-400">
            <p className="text-4xl mb-3">👥</p>
            <p className="font-medium">No users match the current filters</p>
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  {["Name / Email", "Role", "Zone / Dept", "Joined", "Status", "Action"].map((h) => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => {
                  const active = u.isActive.toLowerCase() === "true";
                  return (
                    <tr key={u.userId} className={`hover:bg-slate-50 ${!active ? "opacity-60" : ""}`}>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-800">{u.name}</p>
                        <p className="text-xs text-slate-400">{u.email}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-semibold border capitalize ${roleBadge[u.role] ?? "bg-slate-100 text-slate-600"}`}>
                          {u.role}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">
                        {u.zone ? <span>📍 {u.zone}</span> : null}
                        {u.department ? <><br />🎓 {u.department}</> : null}
                        {!u.zone && !u.department ? "—" : null}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">{fmt(u.createdAt)}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${active ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
                          {active ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => handleToggle(u)}
                          disabled={toggling === u.userId}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors disabled:opacity-50 ${
                            active
                              ? "bg-red-50 hover:bg-red-100 text-red-700 border border-red-200"
                              : "bg-green-50 hover:bg-green-100 text-green-700 border border-green-200"
                          }`}
                        >
                          {toggling === u.userId ? "…" : active ? "Deactivate" : "Activate"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <p className="text-xs text-slate-400 px-4 py-2 border-t border-slate-100">{users.length} user{users.length !== 1 ? "s" : ""}</p>
          </div>
        )}
      </main>
    </div>
  );
}
