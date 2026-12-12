import React from "react";
import SeverityBadge from "../../components/SeverityBadge";
import StatusBadge from "../../components/StatusBadge";
import type { Alert, User } from "../../api";

interface Props {
  alerts: Alert[];
  user: User;
  ackedIds: Set<string>;
  activeTab: "active" | "history";
  onTabChange: (t: "active" | "history") => void;
  onSelectAlert: (id: string) => void;
  onLogout: () => void;
  onReport: () => void;
  onMyReports: () => void;
  onNotificationHistory: () => void;
  onSafetyInfo: () => void;
  onClassroomSafety: () => void;
  loadError?: string;
}

const severityLeft: Record<string, string> = {
  Critical:      "border-l-red-600",
  High:          "border-l-orange-500",
  Medium:        "border-l-yellow-400",
  Informational: "border-l-blue-500",
};

function fmt(iso: string) {
  return new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

export default function FacultyAlertListPage({
  alerts, user, ackedIds, activeTab, onTabChange,
  onSelectAlert, onLogout,
  onReport, onMyReports, onNotificationHistory, onSafetyInfo, onClassroomSafety,
  loadError,
}: Props) {
  const active  = alerts.filter((a) => a.status !== "Resolved");
  const history = alerts.filter((a) => a.status === "Resolved");
  const shown   = activeTab === "active" ? active : history;

  return (
    <div className="min-h-screen bg-slate-50">
      {loadError && (
        <div className="bg-orange-500 text-white text-xs text-center py-1">{loadError}</div>
      )}

      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-lg mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-red-600 text-xl" aria-hidden>🚨</span>
            <span className="font-bold text-slate-800">AlertX</span>
            <span className="text-xs text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">Faculty</span>
          </div>
          <div className="text-right">
            <p className="text-xs font-medium text-slate-700">{user.name}</p>
            <button onClick={onLogout} className="text-xs text-slate-400 hover:text-red-600">Sign out</button>
          </div>
        </div>

        <div className="max-w-lg mx-auto px-4 pb-2 flex items-center gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1 text-xs bg-slate-100 text-slate-600 px-2 py-1 rounded-full">
            <span aria-hidden>📍</span> {user.zone}
          </span>
          {user.department && (
            <span className="inline-flex items-center gap-1 text-xs bg-blue-50 text-blue-700 px-2 py-1 rounded-full">
              <span aria-hidden>🎓</span> {user.department}
            </span>
          )}
          <span className="text-xs text-slate-400">· updates every 5 s</span>
        </div>

        <div className="max-w-lg mx-auto px-4 flex border-t border-slate-100">
          {(["active", "history"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => onTabChange(tab)}
              className={`flex-1 py-2.5 text-sm font-medium transition-colors ${
                activeTab === tab
                  ? "text-red-600 border-b-2 border-red-600"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              {tab === "active" ? `Active (${active.length})` : `History (${history.length})`}
            </button>
          ))}
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 py-4 space-y-3">
        {shown.length === 0 ? (
          <div className="text-center py-16 text-slate-400">
            <p className="text-4xl mb-3">{activeTab === "active" ? "✅" : "📋"}</p>
            <p className="font-medium">No {activeTab === "active" ? "active alerts" : "resolved alerts"}</p>
            {activeTab === "active" && <p className="text-sm mt-1">Your campus zone is currently safe.</p>}
          </div>
        ) : (
          shown.map((alert) => (
            <button
              key={alert.alertId}
              onClick={() => onSelectAlert(alert.alertId)}
              className={`w-full text-left bg-white rounded-xl border border-slate-200 p-4 border-l-4 ${
                severityLeft[alert.severity] ?? "border-l-blue-500"
              } hover:shadow-md transition-shadow focus:outline-none focus:ring-2 focus:ring-red-400`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <SeverityBadge severity={alert.severity} />
                    <StatusBadge   status={alert.status} />
                    {ackedIds.has(alert.alertId) && (
                      <span className="text-xs text-green-600 font-medium">✓ Acknowledged</span>
                    )}
                  </div>
                  <h3 className="font-semibold text-slate-900 text-sm leading-tight">{alert.title}</h3>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2">{alert.message}</p>
                </div>
                <span className="text-slate-300 text-lg flex-shrink-0">›</span>
              </div>
              <div className="flex items-center gap-3 mt-2 text-xs text-slate-400 flex-wrap">
                <span>📍 {(alert.zones ?? []).join(", ")}</span>
                <span>·</span>
                <span>{fmt(alert.createdAt)}</span>
                {(alert.updates ?? []).length > 0 && (
                  <span>· {alert.updates.length} update{alert.updates.length > 1 ? "s" : ""}</span>
                )}
              </div>
            </button>
          ))
        )}
      </main>

      {/* Bottom navigation bar — 5 items for faculty */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 z-20">
        <div className="max-w-lg mx-auto px-2 py-2 grid grid-cols-5 gap-1">
          <button
            onClick={onReport}
            className="flex flex-col items-center gap-1 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white transition-colors"
          >
            <span className="text-base" aria-hidden>🚨</span>
            <span className="text-xs font-semibold leading-tight">Report</span>
          </button>
          <button
            onClick={onClassroomSafety}
            className="flex flex-col items-center gap-1 py-2 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <span className="text-base" aria-hidden>🏫</span>
            <span className="text-xs font-medium leading-tight">Classroom</span>
          </button>
          <button
            onClick={onMyReports}
            className="flex flex-col items-center gap-1 py-2 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <span className="text-base" aria-hidden>📋</span>
            <span className="text-xs font-medium leading-tight">My Reports</span>
          </button>
          <button
            onClick={onNotificationHistory}
            className="flex flex-col items-center gap-1 py-2 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <span className="text-base" aria-hidden>🔔</span>
            <span className="text-xs font-medium leading-tight">History</span>
          </button>
          <button
            onClick={onSafetyInfo}
            className="flex flex-col items-center gap-1 py-2 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <span className="text-base" aria-hidden>🛡️</span>
            <span className="text-xs font-medium leading-tight">Safety</span>
          </button>
        </div>
      </div>
      <div className="h-20" />
    </div>
  );
}
