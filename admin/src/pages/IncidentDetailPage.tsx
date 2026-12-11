import React, { useState } from "react";
import SeverityBadge from "../components/SeverityBadge";
import StatusBadge from "../components/StatusBadge";

interface Update { message: string; createdAt: string; createdBy: string; }
interface Alert {
  alertId: string;
  title: string;
  message: string;
  instructions: string;
  severity: string;
  zones: string[];
  status: string;
  notifyStatus: string;
  createdAt: string;
  updates: Update[];
}
interface Stats { targeted: number; acknowledged: number; pending: string[]; }

interface Props {
  alert: Alert;
  stats: Stats | undefined;
  onBack: () => void;
  onPostUpdate: (alertId: string, message: string) => void;
  onResolve: (alertId: string) => void;
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

export default function IncidentDetailPage({ alert, stats, onBack, onPostUpdate, onResolve }: Props) {
  const [updateMsg, setUpdateMsg] = useState("");
  const [showResolveConfirm, setShowResolveConfirm] = useState(false);
  const isResolved = alert.status === "Resolved";
  const ackPct = stats ? Math.round((stats.acknowledged / stats.targeted) * 100) : 0;

  function handlePostUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (updateMsg.trim()) {
      onPostUpdate(alert.alertId, updateMsg.trim());
      setUpdateMsg("");
    }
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
        {/* Alert header */}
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
              <p className="text-xs text-slate-500 mt-1">
                📍 {alert.zones.join(", ")} · Created {formatTime(alert.createdAt)}
              </p>
            </div>
            {!isResolved && (
              <button
                onClick={() => setShowResolveConfirm(true)}
                className="bg-slate-800 hover:bg-slate-900 text-white px-4 py-2 rounded-lg text-sm font-medium"
              >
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
              <div className="text-center">
                <p className="text-3xl font-bold text-slate-800">{stats.acknowledged}</p>
                <p className="text-xs text-slate-500">Acknowledged</p>
              </div>
              <div className="text-center">
                <p className="text-3xl font-bold text-slate-400">{stats.pending.length}</p>
                <p className="text-xs text-slate-500">Pending</p>
              </div>
              <div className="text-center">
                <p className="text-3xl font-bold text-slate-600">{stats.targeted}</p>
                <p className="text-xs text-slate-500">Targeted</p>
              </div>
            </div>
            {/* Progress bar */}
            <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden mb-3">
              <div
                className="h-full bg-green-500 rounded-full transition-all"
                style={{ width: `${ackPct}%` }}
              />
            </div>
            <p className="text-xs text-slate-500 mb-3">{ackPct}% of targeted users have acknowledged</p>
            {stats.pending.length > 0 && (
              <div>
                <p className="text-xs font-medium text-slate-500 mb-2">Pending users:</p>
                <div className="flex flex-wrap gap-1">
                  {stats.pending.map((uid) => (
                    <span key={uid} className="text-xs bg-orange-50 border border-orange-200 text-orange-700 px-2 py-0.5 rounded-full">
                      {uid}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Post update form */}
        {!isResolved && (
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h3 className="text-sm font-semibold text-slate-700 mb-3">Post an Update</h3>
            <form onSubmit={handlePostUpdate} className="flex gap-3">
              <input
                type="text"
                value={updateMsg}
                onChange={(e) => setUpdateMsg(e.target.value)}
                placeholder="e.g. Fire team has arrived on site…"
                className="flex-1 px-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-slate-500"
                required
              />
              <button
                type="submit"
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg text-sm font-medium transition-colors"
              >
                Post
              </button>
            </form>
          </div>
        )}

        {/* Timeline */}
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="text-sm font-semibold text-slate-700 mb-4">Incident Timeline</h3>
          <ol className="relative border-l-2 border-slate-200 ml-3 space-y-5">
            {/* Show creation first */}
            <li className="ml-4">
              <div className="absolute w-3 h-3 bg-red-500 rounded-full -left-1.5 border-2 border-white" />
              <p className="text-sm font-medium text-slate-800">Alert published</p>
              <p className="text-xs text-slate-400 mt-0.5">{formatTime(alert.createdAt)}</p>
            </li>
            {alert.updates.map((u, i) => (
              <li key={i} className="ml-4">
                <div className="absolute w-3 h-3 bg-blue-500 rounded-full -left-1.5 border-2 border-white" />
                <p className="text-sm text-slate-800">{u.message}</p>
                <p className="text-xs text-slate-400 mt-0.5">{formatTime(u.createdAt)} · {u.createdBy}</p>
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

      {/* Resolve confirmation modal */}
      {showResolveConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-xl">
            <h2 className="text-lg font-bold text-slate-900 mb-2">Resolve this incident?</h2>
            <p className="text-sm text-slate-600 mb-5">
              This will mark the incident as resolved. Students will see it in their history. This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowResolveConfirm(false)}
                className="flex-1 py-2.5 border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={() => { setShowResolveConfirm(false); onResolve(alert.alertId); }}
                className="flex-1 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-bold"
              >
                Yes, Resolve
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
