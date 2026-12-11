import React, { useState } from "react";
import type { AuditEntry } from "../../api";

interface Props {
  audit: AuditEntry[];
  onBack: () => void;
}

const actionLabels: Record<string, { label: string; color: string }> = {
  create_alert:   { label: "Alert Created",   color: "bg-red-100 text-red-700" },
  add_update:     { label: "Update Posted",   color: "bg-blue-100 text-blue-700" },
  resolve_alert:  { label: "Alert Resolved",  color: "bg-green-100 text-green-700" },
  register_user:  { label: "User Registered", color: "bg-purple-100 text-purple-700" },
};

function fmt(iso: string) {
  return new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

export default function AuditPage({ audit, onBack }: Props) {
  const [filter, setFilter] = useState("all");
  const unique = ["all", ...Array.from(new Set(audit.map((e) => e.action)))];
  const shown  = filter === "all" ? audit : audit.filter((e) => e.action === filter);

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="bg-slate-800 text-white sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-6 py-3 flex items-center gap-3">
          <button onClick={onBack} className="text-slate-300 hover:text-white text-sm">← Incidents</button>
          <span className="text-slate-500">/</span>
          <h1 className="font-semibold text-sm">Audit Log</h1>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-6">
        <div className="flex gap-2 flex-wrap mb-5">
          {unique.map((a) => (
            <button key={a} onClick={() => setFilter(a)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                filter === a
                  ? "border-slate-700 bg-slate-800 text-white"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {a === "all" ? "All actions" : (actionLabels[a]?.label ?? a)}
            </button>
          ))}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                {["Time", "Actor", "Action", "Alert ID"].map((h) => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {shown.length === 0 ? (
                <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-400">No entries</td></tr>
              ) : shown.map((e) => {
                const ac = actionLabels[e.action];
                return (
                  <tr key={e.logId} className="hover:bg-slate-50">
                    <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">{fmt(e.timestamp)}</td>
                    <td className="px-4 py-3 font-medium text-slate-800">{e.actorUserId}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded text-xs font-medium ${ac?.color ?? "bg-slate-100 text-slate-600"}`}>
                        {ac?.label ?? e.action}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500 font-mono">{e.alertId ?? "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-slate-400 mt-3 text-right">{shown.length} entries</p>
      </main>
    </div>
  );
}
