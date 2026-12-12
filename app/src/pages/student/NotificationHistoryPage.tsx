import React from "react";
import SeverityBadge from "../../components/SeverityBadge";
import StatusBadge from "../../components/StatusBadge";
import type { Alert } from "../../api";

const severityLeft: Record<string, string> = {
  Critical:      "border-l-red-600",
  High:          "border-l-orange-500",
  Medium:        "border-l-yellow-400",
  Informational: "border-l-blue-500",
};

function fmt(iso: string) {
  return new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

interface Props {
  alerts: Alert[];
  ackedIds: Set<string>;
  onSelectAlert: (id: string) => void;
  onBack: () => void;
}

export default function NotificationHistoryPage({ alerts, ackedIds, onSelectAlert, onBack }: Props) {
  // All alerts are shown newest-first. Badge indicates whether acknowledged.
  const sorted = [...alerts].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );

  const totalAcked   = sorted.filter((a) => ackedIds.has(a.alertId)).length;
  const totalUnacked = sorted.filter((a) => !ackedIds.has(a.alertId) && a.status !== "Resolved").length;

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-lg mx-auto px-4 py-3 flex items-center gap-3">
          <button onClick={onBack} className="text-slate-500 hover:text-slate-800 text-sm">← Back</button>
          <h1 className="font-bold text-slate-800">Notification History</h1>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 py-5 space-y-3">
        {/* Summary strip */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: "Total",         value: sorted.length,   color: "text-slate-700" },
            { label: "Acknowledged",  value: totalAcked,      color: "text-green-600" },
            { label: "Pending ack",   value: totalUnacked,    color: "text-orange-500" },
          ].map((s) => (
            <div key={s.label} className="bg-white rounded-xl border border-slate-200 p-3 text-center">
              <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
              <p className="text-xs text-slate-500 mt-0.5">{s.label}</p>
            </div>
          ))}
        </div>

        {sorted.length === 0 && (
          <div className="text-center py-16 text-slate-400">
            <p className="text-4xl mb-3">🔔</p>
            <p className="font-medium">No alerts received yet</p>
            <p className="text-sm mt-1">Alerts for your zone will appear here.</p>
          </div>
        )}

        {sorted.map((alert) => {
          const acked    = ackedIds.has(alert.alertId);
          const resolved = alert.status === "Resolved";
          return (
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
                    {acked ? (
                      <span className="text-xs text-green-600 font-semibold">✓ Acknowledged</span>
                    ) : !resolved ? (
                      <span className="text-xs text-orange-500 font-semibold">⏳ Awaiting ack</span>
                    ) : null}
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
          );
        })}
      </main>
    </div>
  );
}
