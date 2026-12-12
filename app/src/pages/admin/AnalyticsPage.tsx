import React, { useState, useEffect } from "react";
import { getAnalyticsSummary, ApiError, type Alert, type IncidentReport, type AuditEntry } from "../../api";

interface Props {
  onBack: () => void;
  onLogout: () => void;
}

function Bar({ pct, color }: { pct: number; color: string }) {
  return (
    <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
      <div className={`h-full rounded-full transition-all ${color}`} style={{ width: `${Math.min(pct, 100)}%` }} />
    </div>
  );
}

export default function AnalyticsPage({ onBack, onLogout }: Props) {
  const [alerts,   setAlerts]   = useState<Alert[]>([]);
  const [reports,  setReports]  = useState<IncidentReport[]>([]);
  const [audit,    setAudit]    = useState<AuditEntry[]>([]);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState<string | undefined>();

  useEffect(() => {
    getAnalyticsSummary()
      .then(({ alerts, allReports, auditEntries }) => {
        setAlerts(alerts);
        setReports(allReports);
        setAudit(auditEntries);
      })
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) onLogout();
        else setError("Could not load analytics data.");
      })
      .finally(() => setLoading(false));
  }, [onLogout]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100">
        <header className="bg-slate-800 text-white sticky top-0 z-10">
          <div className="max-w-5xl mx-auto px-6 py-3 flex items-center gap-3">
            <button onClick={onBack} className="text-slate-300 hover:text-white text-sm">← Back</button>
            <span className="text-slate-500">/</span>
            <h1 className="font-semibold text-sm">Analytics</h1>
          </div>
        </header>
        <main className="max-w-5xl mx-auto px-6 py-6 grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[1,2,3,4,5,6,7,8].map((i) => <div key={i} className="h-24 bg-white rounded-xl border border-slate-200 animate-pulse" />)}
        </main>
      </div>
    );
  }

  // ── Computed stats ─────────────────────────────────────────────────────────
  const totalAlerts   = alerts.length;
  const activeAlerts  = alerts.filter((a) => a.status !== "Resolved").length;
  const resolved      = alerts.filter((a) => a.status === "Resolved").length;

  // By type
  const byType: Record<string, number> = {};
  alerts.forEach((a) => { byType[a.incidentType ?? "unknown"] = (byType[a.incidentType ?? "unknown"] ?? 0) + 1; });

  // By severity
  const bySeverity: Record<string, number> = {};
  alerts.forEach((a) => { bySeverity[a.severity] = (bySeverity[a.severity] ?? 0) + 1; });

  // By zone
  const byZone: Record<string, number> = {};
  alerts.forEach((a) => (a.zones ?? []).forEach((z) => { byZone[z] = (byZone[z] ?? 0) + 1; }));

  // Reports
  const totalReports    = reports.length;
  const verifiedReports = reports.filter((r) => r.status === "verified").length;
  const rejectedReports = reports.filter((r) => r.status === "rejected").length;
  const publishedAlerts = reports.filter((r) => r.publishedAlertId).length;
  const pendingReports  = reports.filter((r) => r.status === "submitted" || r.status === "clarification_requested").length;

  // Audit activity in last 7 days
  const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const recentAudit  = audit.filter((e) => new Date(e.timestamp).getTime() > sevenDaysAgo);
  const auditByAction: Record<string, number> = {};
  recentAudit.forEach((e) => { auditByAction[e.action] = (auditByAction[e.action] ?? 0) + 1; });

  const topAuditActions = Object.entries(auditByAction).sort((a, b) => b[1] - a[1]).slice(0, 6);

  const severityOrder = ["Critical", "High", "Medium", "Informational"];
  const severityColors: Record<string, string> = {
    Critical: "bg-red-500", High: "bg-orange-500", Medium: "bg-yellow-400", Informational: "bg-blue-400",
  };
  const typeColors: Record<string, string> = {
    fire: "bg-red-500", medical: "bg-pink-500", security: "bg-purple-500",
    weather: "bg-blue-500", evacuation: "bg-orange-500", infrastructure: "bg-slate-500",
  };

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="bg-slate-800 text-white sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-6 py-3 flex items-center gap-3">
          <button onClick={onBack} className="text-slate-300 hover:text-white text-sm">← Back</button>
          <span className="text-slate-500">/</span>
          <h1 className="font-semibold text-sm">Analytics & Reports</h1>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-6 space-y-6">
        {error && <div className="bg-red-50 border border-red-300 text-red-700 rounded-xl px-4 py-3 text-sm">{error}</div>}

        {/* KPI summary */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: "Total Alerts",     value: totalAlerts,   color: "text-slate-700" },
            { label: "Active Incidents", value: activeAlerts,  color: "text-red-600" },
            { label: "Resolved",         value: resolved,      color: "text-green-600" },
            { label: "Incident Reports", value: totalReports,  color: "text-blue-600" },
          ].map((c) => (
            <div key={c.label} className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-xs text-slate-500 mb-1">{c.label}</p>
              <p className={`text-3xl font-bold ${c.color}`}>{c.value}</p>
            </div>
          ))}
        </div>

        {/* Reports breakdown + Alert by severity */}
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h2 className="text-sm font-semibold text-slate-700 mb-4">Incident Reports</h2>
            <div className="space-y-3">
              {[
                { label: "Total Submitted",  value: totalReports,    pct: 100,          color: "bg-blue-500" },
                { label: "Pending Review",   value: pendingReports,  pct: totalReports ? (pendingReports/totalReports)*100 : 0, color: "bg-amber-400" },
                { label: "Verified",         value: verifiedReports, pct: totalReports ? (verifiedReports/totalReports)*100 : 0, color: "bg-green-500" },
                { label: "Rejected",         value: rejectedReports, pct: totalReports ? (rejectedReports/totalReports)*100 : 0, color: "bg-red-500" },
                { label: "Published as Alert", value: publishedAlerts, pct: totalReports ? (publishedAlerts/totalReports)*100 : 0, color: "bg-purple-500" },
              ].map((s) => (
                <div key={s.label} className="flex items-center gap-3">
                  <span className="text-xs text-slate-500 w-32 flex-shrink-0">{s.label}</span>
                  <Bar pct={s.pct} color={s.color} />
                  <span className="text-xs font-bold text-slate-700 w-6 text-right">{s.value}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h2 className="text-sm font-semibold text-slate-700 mb-4">Alerts by Severity</h2>
            {totalAlerts === 0 ? (
              <p className="text-sm text-slate-400">No alerts yet.</p>
            ) : (
              <div className="space-y-3">
                {severityOrder.map((s) => {
                  const count = bySeverity[s] ?? 0;
                  return (
                    <div key={s} className="flex items-center gap-3">
                      <span className="text-xs text-slate-500 w-24 flex-shrink-0">{s}</span>
                      <Bar pct={(count / totalAlerts) * 100} color={severityColors[s] ?? "bg-slate-400"} />
                      <span className="text-xs font-bold text-slate-700 w-6 text-right">{count}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* By type + by zone */}
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h2 className="text-sm font-semibold text-slate-700 mb-4">Alerts by Incident Type</h2>
            {totalAlerts === 0 ? (
              <p className="text-sm text-slate-400">No alerts yet.</p>
            ) : (
              <div className="space-y-3">
                {Object.entries(byType).sort((a, b) => b[1] - a[1]).map(([type, count]) => (
                  <div key={type} className="flex items-center gap-3">
                    <span className="text-xs text-slate-500 w-24 flex-shrink-0 capitalize">{type}</span>
                    <Bar pct={(count / totalAlerts) * 100} color={typeColors[type] ?? "bg-slate-400"} />
                    <span className="text-xs font-bold text-slate-700 w-6 text-right">{count}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h2 className="text-sm font-semibold text-slate-700 mb-4">Alerts by Zone</h2>
            {totalAlerts === 0 ? (
              <p className="text-sm text-slate-400">No alerts yet.</p>
            ) : (
              <div className="space-y-3">
                {Object.entries(byZone).sort((a, b) => b[1] - a[1]).map(([zone, count]) => (
                  <div key={zone} className="flex items-center gap-3">
                    <span className="text-xs text-slate-500 w-28 flex-shrink-0 truncate">{zone}</span>
                    <Bar pct={(count / Math.max(...Object.values(byZone))) * 100} color="bg-indigo-500" />
                    <span className="text-xs font-bold text-slate-700 w-6 text-right">{count}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Recent admin activity */}
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h2 className="text-sm font-semibold text-slate-700 mb-1">Admin Activity — Last 7 Days</h2>
          <p className="text-xs text-slate-400 mb-4">{recentAudit.length} actions recorded</p>
          {topAuditActions.length === 0 ? (
            <p className="text-sm text-slate-400">No admin activity in the last 7 days.</p>
          ) : (
            <div className="space-y-3">
              {topAuditActions.map(([action, count]) => (
                <div key={action} className="flex items-center gap-3">
                  <span className="text-xs text-slate-500 w-44 flex-shrink-0 font-mono">{action}</span>
                  <Bar pct={(count / (topAuditActions[0]?.[1] ?? 1)) * 100} color="bg-slate-500" />
                  <span className="text-xs font-bold text-slate-700 w-6 text-right">{count}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
