import React from "react";
import SeverityBadge from "../components/SeverityBadge";
import StatusBadge from "../components/StatusBadge";

interface Alert {
  alertId: string;
  title: string;
  severity: string;
  zones: string[];
  status: string;
  createdAt: string;
  updates: unknown[];
}

interface Stats {
  targeted: number;
  acknowledged: number;
  pending: string[];
}

interface Props {
  alerts: Alert[];
  stats: Record<string, Stats>;
  onSelect: (alertId: string) => void;
  onCreateAlert: () => void;
  onLogout: () => void;
  user: { name: string };
  activeTab: "active" | "history";
  onTabChange: (tab: "active" | "history") => void;
  onAudit: () => void;
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

export default function ActiveIncidentsPage({ alerts, stats, onSelect, onCreateAlert, onLogout, user, activeTab, onTabChange, onAudit }: Props) {
  const active = alerts.filter((a) => a.status !== "Resolved");
  const history = alerts.filter((a) => a.status === "Resolved");
  const shown = activeTab === "active" ? active : history;

  return (
    <div className="min-h-screen bg-slate-100">
      {/* Sidebar-style header on desktop, top bar on mobile */}
      <header className="bg-slate-800 text-white sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-xl" aria-hidden>🛡️</span>
            <span className="font-bold text-lg">AlertX Admin</span>
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={onAudit}
              className="text-slate-300 hover:text-white text-sm"
            >
              Audit Log
            </button>
            <span className="text-slate-400 text-sm hidden sm:block">{user.name}</span>
            <button onClick={onLogout} className="text-slate-400 hover:text-white text-sm">Sign out</button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-6">
        {/* Summary cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
          {[
            { label: "Active Incidents", value: active.length, color: "text-red-600" },
            { label: "Total Alerts", value: alerts.length, color: "text-slate-700" },
            {
              label: "Avg. Ack Rate",
              value: active.length
                ? Math.round(
                    active.reduce((sum, a) => {
                      const s = stats[a.alertId];
                      return sum + (s ? (s.acknowledged / s.targeted) * 100 : 0);
                    }, 0) / active.length
                  ) + "%"
                : "—",
              color: "text-green-600",
            },
            { label: "Resolved", value: history.length, color: "text-slate-500" },
          ].map((card) => (
            <div key={card.label} className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-xs text-slate-500 mb-1">{card.label}</p>
              <p className={`text-2xl font-bold ${card.color}`}>{card.value}</p>
            </div>
          ))}
        </div>

        {/* Action bar */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex border border-slate-200 rounded-lg overflow-hidden bg-white text-sm">
            {(["active", "history"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => onTabChange(tab)}
                className={`px-4 py-2 font-medium transition-colors ${
                  activeTab === tab ? "bg-slate-800 text-white" : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                {tab === "active" ? `Active (${active.length})` : `Resolved (${history.length})`}
              </button>
            ))}
          </div>
          <button
            onClick={onCreateAlert}
            className="bg-red-600 hover:bg-red-700 text-white font-semibold px-4 py-2 rounded-lg text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
          >
            + New Alert
          </button>
        </div>

        {/* Alert list */}
        {shown.length === 0 ? (
          <div className="text-center py-16 text-slate-400 bg-white rounded-xl border border-slate-200">
            <p className="text-4xl mb-3">{activeTab === "active" ? "✅" : "📋"}</p>
            <p className="font-medium">No {activeTab === "active" ? "active incidents" : "resolved incidents"}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {shown.map((alert) => {
              const s = stats[alert.alertId];
              const ackPct = s ? Math.round((s.acknowledged / s.targeted) * 100) : 0;
              return (
                <button
                  key={alert.alertId}
                  onClick={() => onSelect(alert.alertId)}
                  className="w-full text-left bg-white rounded-xl border border-slate-200 p-4 hover:shadow-md transition-shadow focus:outline-none focus:ring-2 focus:ring-slate-400"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <SeverityBadge severity={alert.severity} />
                        <StatusBadge status={alert.status} />
                        <span className="text-xs text-slate-400">{formatTime(alert.createdAt)}</span>
                      </div>
                      <h3 className="font-semibold text-slate-900">{alert.title}</h3>
                      <p className="text-xs text-slate-500 mt-1">
                        📍 {alert.zones.join(", ")}
                        {alert.updates.length > 0 && ` · ${alert.updates.length} update${alert.updates.length > 1 ? "s" : ""}`}
                      </p>
                    </div>
                    {s && (
                      <div className="text-right flex-shrink-0">
                        <p className="text-sm font-bold text-slate-700">{s.acknowledged}/{s.targeted}</p>
                        <p className="text-xs text-slate-400">acknowledged</p>
                        <div className="mt-1 w-24 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-green-500 rounded-full transition-all"
                            style={{ width: `${ackPct}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
