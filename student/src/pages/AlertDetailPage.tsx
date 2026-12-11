import React, { useState } from "react";
import SeverityBadge from "../components/SeverityBadge";
import StatusBadge from "../components/StatusBadge";

interface Update {
  message: string;
  createdAt: string;
  createdBy: string;
}

interface Alert {
  alertId: string;
  title: string;
  message: string;
  instructions: string;
  severity: string;
  zones: string[];
  status: string;
  createdAt: string;
  updates: Update[];
}

interface Props {
  alert: Alert;
  onAck: (alertId: string) => void;
  ackedIds: Set<string>;
  onBack: () => void;
}

const severityBanner: Record<string, string> = {
  Critical: "bg-red-600",
  High: "bg-orange-500",
  Medium: "bg-yellow-400",
  Informational: "bg-blue-500",
};

function formatTime(iso: string) {
  return new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

export default function AlertDetailPage({ alert, onAck, ackedIds, onBack }: Props) {
  const isAcked = ackedIds.has(alert.alertId);
  const isResolved = alert.status === "Resolved";
  const bannerColor = severityBanner[alert.severity] ?? "bg-blue-500";

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top severity banner */}
      <div className={`${bannerColor} px-4 pt-safe-top pb-3 text-white`}>
        <button
          onClick={onBack}
          className="flex items-center gap-1 text-white/80 text-sm mb-3 hover:text-white"
          aria-label="Back to alerts"
        >
          ← Back
        </button>
        <div className="flex items-center gap-2 flex-wrap">
          <SeverityBadge severity={alert.severity} />
          <StatusBadge status={alert.status} />
        </div>
        <h1 className="text-xl font-bold mt-2 leading-tight">{alert.title}</h1>
        <p className="text-white/70 text-xs mt-1">
          {alert.zones.join(", ")} · {formatTime(alert.createdAt)}
        </p>
      </div>

      <div className="max-w-lg mx-auto px-4 py-5 space-y-4">
        {/* Message */}
        <section className="bg-white rounded-xl border border-slate-200 p-4">
          <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Situation</h2>
          <p className="text-sm text-slate-800 leading-relaxed">{alert.message}</p>
        </section>

        {/* Instructions — most prominent */}
        <section className="bg-amber-50 border border-amber-300 rounded-xl p-4">
          <h2 className="text-xs font-semibold text-amber-700 uppercase tracking-wide mb-2">⚠ What you must do</h2>
          <p className="text-sm text-amber-900 font-medium leading-relaxed">{alert.instructions}</p>
        </section>

        {/* Acknowledge */}
        {!isResolved && (
          <div className="text-center">
            {isAcked ? (
              <div className="inline-flex items-center gap-2 bg-green-50 border border-green-300 text-green-700 rounded-xl px-5 py-3 text-sm font-semibold">
                <span aria-hidden>✅</span> You have acknowledged this alert
              </div>
            ) : (
              <button
                onClick={() => onAck(alert.alertId)}
                className="w-full py-3.5 bg-green-600 hover:bg-green-700 text-white font-bold rounded-xl text-base transition-colors focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2"
              >
                ✓ Acknowledge — I am safe
              </button>
            )}
          </div>
        )}

        {/* Timeline of updates */}
        {alert.updates.length > 0 && (
          <section>
            <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Updates</h2>
            <ol className="relative border-l-2 border-slate-200 ml-3 space-y-4">
              {[...alert.updates].reverse().map((u, i) => (
                <li key={i} className="ml-4">
                  <div className="absolute w-3 h-3 bg-blue-500 rounded-full -left-1.5 border-2 border-white" />
                  <p className="text-sm text-slate-800">{u.message}</p>
                  <p className="text-xs text-slate-400 mt-1">{formatTime(u.createdAt)}</p>
                </li>
              ))}
            </ol>
          </section>
        )}
      </div>
    </div>
  );
}
