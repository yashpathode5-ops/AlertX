import React, { useState } from "react";
import SeverityBadge from "../../components/SeverityBadge";
import StatusBadge from "../../components/StatusBadge";
import type { Alert, Stats } from "../../api";

interface Props {
  alert: Alert | null;
  loading?: boolean;
  stats?: Stats;
  onBack: () => void;
  onPostUpdate: (alertId: string, message: string) => void;
  onResolve: (alertId: string) => void;
  actionError?: string;
}

function fmt(iso: string) {
  return new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

export default function IncidentDetailPage({ alert, loading, stats, onBack, onPostUpdate, onResolve, actionError }: Props) {
  const [updateMsg,       setUpdateMsg]       = useState("");
  const [showResolveConfirm, setShowResolve]  = useState(false);

  // Loading skeleton
  if (loading || !alert)
    return (
      <div className="min-h-screen bg-slate-100">
        <header className="bg-slate-800 text-white sticky top-0 z-10">
          <div className="max-w-4xl mx-auto px-6 py-3 flex items-center gap-3">
            <button onClick={onBack} className="text-slate-300 hover:text-white text-sm">← Incidents</button>
          </div>
        </header>
        <main className="max-w-4xl mx-auto px-6 py-6 space-y-4">
          {[1,2,3].map(i => <div key={i} className="h-32 bg-white rounded-xl border border-slate-200 animate-pulse" />)}
        </main>
      </div>
    );

  const isResolved = alert.status === "Resolved";
  const updates    = alert.updates ?? [];
  const pct        = stats && stats.targeted ? Math.round((stats.acknowledged / stats.targeted) * 100) : 0;

  function handlePostUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!updateMsg.trim()) return;
    onPostUpdate(alert!.alertId, updateMsg.trim());
    setUpdateMsg("");
  }

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="bg-slate-800 text-white sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-6 py-3 flex items-center gap-3">
          <button onClick={onBack} className="text-slate-300 hover:text-white text-sm">← Incidents</button>
          <span className="text-slate-500">/</span>
          <h1 className="font-semibold text-sm truncate">{alert.title}</h1>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-6 space-y-5">
        {actionError && (
          <div className="bg-red-50 border border-red-300 text-red-700 rounded-xl px-4 py-3 text-sm">{actionError}</div>
        )}

        {/* Header */}
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <div className="flex items-center gap-2 flex-wrap mb-2">
                <SeverityBadge severity={alert.severity} />
                <StatusBadge status={alert.status} />
                <span className={`text-xs px-2 py-0.5 rounded ${alert.notifyStatus === "sent" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
                  notify: {alert.notifyStatus}
                </span>
              </div>
              <h2 className="text-xl font-bold text-slate-900">{alert.title}</h2>
              <p className="text-xs text-slate-500 mt-1">📍 {(alert.zones ?? []).join(", ")} · {fmt(alert.createdAt)}</p>
            </div>
            {!isResolved && (
              <button onClick={() => setShowResolve(true)}
                className="bg-slate-800 hover:bg-slate-900 text-white px-4 py-2 rounded-lg text-sm font-medium">
                Mark Resolved
              </button>
            )}
          </div>
          <div className="mt-4 grid sm:grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-1">Situation</p>
              <p className="text-slate-700">{alert.message}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-1">Instructions</p>
              <p className="text-slate-700">{alert.instructions}</p>
            </div>
          </div>
        </div>

        {/* Acknowledgement progress */}
        {stats && (
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h3 className="text-sm font-semibold text-slate-700 mb-3">Acknowledgement Progress</h3>
            <div className="flex items-end gap-6 mb-3">
              {[
                { label: "Acknowledged", value: stats.acknowledged,  color: "text-green-600" },
                { label: "Pending",      value: stats.pendingNames.length, color: "text-orange-500" },
                { label: "Targeted",     value: stats.targeted,       color: "text-slate-600" },
              ].map((s) => (
                <div key={s.label} className="text-center">
                  <p className={`text-3xl font-bold ${s.color}`}>{s.value}</p>
                  <p className="text-xs text-slate-500">{s.label}</p>
                </div>
              ))}
            </div>
            <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden mb-2">
              <div className="h-full bg-green-500 rounded-full transition-all" style={{ width: `${pct}%` }} />
            </div>
            <p className="text-xs text-slate-500 mb-4">{pct}% of targeted students have acknowledged</p>

            <div className="grid sm:grid-cols-2 gap-4">
              {/* Acknowledged */}
              {stats.acknowledgedNames.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-green-700 uppercase tracking-wide mb-2">
                    ✓ Acknowledged ({stats.acknowledgedNames.length})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {stats.acknowledgedNames.map((name) => (
                      <span key={name} className="text-xs bg-green-50 border border-green-200 text-green-700 px-2.5 py-1 rounded-full font-medium">
                        {name}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Pending */}
              {stats.pendingNames.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-orange-600 uppercase tracking-wide mb-2">
                    ⏳ Pending ({stats.pendingNames.length})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {stats.pendingNames.map((name) => (
                      <span key={name} className="text-xs bg-orange-50 border border-orange-200 text-orange-700 px-2.5 py-1 rounded-full">
                        {name}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Post update */}
        {!isResolved && (
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h3 className="text-sm font-semibold text-slate-700 mb-3">Post an Update</h3>
            <form onSubmit={handlePostUpdate} className="flex gap-3">
              <input type="text" required value={updateMsg} onChange={(e) => setUpdateMsg(e.target.value)}
                placeholder="e.g. Fire team has arrived on site…"
                className="flex-1 px-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-slate-500" />
              <button type="submit"
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg text-sm font-medium transition-colors">
                Post
              </button>
            </form>
          </div>
        )}

        {/* Timeline — always from server */}
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="text-sm font-semibold text-slate-700 mb-4">Incident Timeline</h3>
          <ol className="relative border-l-2 border-slate-200 ml-3 space-y-5">
            <li className="ml-4">
              <div className="absolute w-3 h-3 bg-red-500 rounded-full -left-1.5 border-2 border-white" />
              <p className="text-sm font-medium text-slate-800">Alert published</p>
              <p className="text-xs text-slate-400 mt-0.5">{fmt(alert.createdAt)}</p>
            </li>
            {updates.map((u, i) => (
              <li key={i} className="ml-4">
                <div className="absolute w-3 h-3 bg-blue-500 rounded-full -left-1.5 border-2 border-white" />
                <p className="text-sm text-slate-800">{u.message}</p>
                <p className="text-xs text-slate-400 mt-0.5">{fmt(u.createdAt)} · {u.createdBy}</p>
              </li>
            ))}
            {isResolved && (
              <li className="ml-4">
                <div className="absolute w-3 h-3 bg-green-500 rounded-full -left-1.5 border-2 border-white" />
                <p className="text-sm font-medium text-green-700">Incident resolved</p>
              </li>
            )}
          </ol>
        </div>
      </main>

      {/* Resolve confirm */}
      {showResolveConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-xl">
            <h2 className="text-lg font-bold text-slate-900 mb-2">Resolve this incident?</h2>
            <p className="text-sm text-slate-600 mb-5">Students will see it in history. This cannot be undone.</p>
            <div className="flex gap-3">
              <button onClick={() => setShowResolve(false)}
                className="flex-1 py-2.5 border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50">
                Cancel
              </button>
              <button onClick={() => { setShowResolve(false); onResolve(alert!.alertId); }}
                className="flex-1 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-bold">
                Yes, Resolve
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
