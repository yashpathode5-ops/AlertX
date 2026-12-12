import React, { useState } from "react";
import DispatchStatusBadge from "../components/DispatchStatusBadge";
import SeverityBadge from "../components/SeverityBadge";
import type { DispatchItem, User } from "../api";

const TYPE_ICONS: Record<string, string> = {
  fire: "ðŸ”¥", medical: "ðŸ¥", security: "ðŸ”’",
  weather: "ðŸŒ§", evacuation: "ðŸšª", infrastructure: "âš¡",
};

const ACTIVE_STATUSES = new Set(["assigned", "accepted", "responding", "arrived", "in_progress"]);

function fmt(iso: string) {
  return new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

interface Props {
  dispatches: DispatchItem[];
  user: User;
  loadError?: string;
  onSelect: (id: string) => void;
  onLogout: () => void;
  onHistory: () => void;
  onAvailability: () => void;
}

export default function AssignmentListPage({
  dispatches, user, loadError, onSelect, onLogout, onHistory, onAvailability,
}: Props) {
  const [tab, setTab] = useState<"active" | "history">("active");

  const active  = dispatches.filter((d) => ACTIVE_STATUSES.has(d.status));
  const history = dispatches.filter((d) => !ACTIVE_STATUSES.has(d.status));
  const shown   = tab === "active" ? active : history;

  const availColor: Record<string, string> = {
    available: "bg-green-100 text-green-700",
    busy:      "bg-orange-100 text-orange-700",
    off_duty:  "bg-slate-100 text-slate-500",
  };

  return (
    <div className="min-h-screen bg-slate-900">
      {loadError && <div className="bg-orange-500 text-white text-xs text-center py-1">{loadError}</div>}

      <header className="bg-slate-800 text-white sticky top-0 z-10 border-b border-slate-700">
        <div className="max-w-2xl mx-auto px-5 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-xl" aria-hidden>ðŸš’</span>
            <div>
              <span className="font-bold text-base">AlertX</span>
              <span className="ml-2 text-xs text-slate-400">Responder</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={onAvailability}
              className={`text-xs px-2.5 py-1 rounded-full font-semibold capitalize ${availColor[user.availability ?? "available"] ?? availColor.available}`}
            >
              â— {(user.availability ?? "available").replace("_", " ")}
            </button>
            <button onClick={onLogout} className="text-slate-400 hover:text-white text-sm">Sign out</button>
          </div>
        </div>

        {/* Profile strip */}
        <div className="max-w-2xl mx-auto px-5 pb-2 flex items-center gap-3">
          <span className="text-xs bg-slate-700 text-slate-300 px-2 py-0.5 rounded-full">
            ðŸ›¡ï¸ {user.team?.replace("_", " ") ?? "â€”"}
          </span>
          <span className="text-xs bg-slate-700 text-slate-300 px-2 py-0.5 rounded-full capitalize">
            {user.teamSpecialization ?? "â€”"}
          </span>
          <span className="text-xs text-slate-500">Â· {user.name}</span>
        </div>

        {/* Tabs */}
        <div className="max-w-2xl mx-auto px-5 flex border-t border-slate-700">
          {(["active", "history"] as const).map((t) => (
            <button key={t} onClick={() => setTab(t)}
              className={`flex-1 py-2.5 text-sm font-medium transition-colors ${
                tab === t ? "text-white border-b-2 border-white" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {t === "active" ? `Active (${active.length})` : `History (${history.length})`}
            </button>
          ))}
          <button onClick={onHistory}
            className="px-4 py-2.5 text-xs text-slate-400 hover:text-white"
          >
            All history â†’
          </button>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-5 py-5 space-y-3">
        {shown.length === 0 ? (
          <div className="text-center py-16 text-slate-500">
            <p className="text-4xl mb-3">{tab === "active" ? "âœ…" : "ðŸ“‹"}</p>
            <p className="font-medium text-slate-400">
              {tab === "active" ? "No active assignments" : "No completed assignments"}
            </p>
            {tab === "active" && <p className="text-sm mt-1">Your team will be notified when a new incident is assigned.</p>}
          </div>
        ) : shown.map((d) => (
          <button key={d.dispatchId} onClick={() => onSelect(d.dispatchId)}
            className="w-full text-left bg-slate-800 border border-slate-700 rounded-xl p-4 hover:bg-slate-750 hover:border-slate-500 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-1.5">
                  <DispatchStatusBadge status={d.status} />
                  <SeverityBadge severity={d.alertSeverity} />
                  {d.status === "assigned" && (
                    <span className="text-xs text-blue-400 font-semibold animate-pulse">â— New assignment</span>
                  )}
                </div>
                <p className="font-semibold text-white text-sm leading-tight">
                  {TYPE_ICONS[d.alertIncidentType] ?? "ðŸš¨"} {d.alertTitle}
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  ðŸ“ {d.alertZones.join(", ")} Â· Team: {d.teamName.replace("_", " ")}
                </p>
              </div>
              <div className="text-right flex-shrink-0">
                <p className="text-xs text-slate-500">{fmt(d.createdAt)}</p>
                <span className="text-slate-500 text-lg">â€º</span>
              </div>
            </div>
          </button>
        ))}
      </main>

      <div className="h-6" />
    </div>
  );
}

