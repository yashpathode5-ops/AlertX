import React, { useState, useEffect, useCallback } from "react";
import { getNotifications, getAlerts, ApiError, type NotificationEntry, type Alert } from "../../api";

interface Props {
  onBack: () => void;
  onLogout: () => void;
}

function fmt(iso: string) {
  return new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

export default function NotificationsPage({ onBack, onLogout }: Props) {
  const [notifications, setNotifications] = useState<NotificationEntry[]>([]);
  const [alerts,        setAlerts]        = useState<Alert[]>([]);
  const [alertFilter,   setAlertFilter]   = useState("all");
  const [loading,       setLoading]       = useState(true);
  const [error,         setError]         = useState<string | undefined>();

  const fetchData = useCallback(async () => {
    try {
      const [notifs, alertList] = await Promise.all([
        getNotifications(alertFilter !== "all" ? alertFilter : undefined),
        getAlerts(),
      ]);
      setNotifications(notifs);
      setAlerts(alertList);
      setError(undefined);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) onLogout();
      else setError("Could not load notification data.");
    } finally {
      setLoading(false);
    }
  }, [alertFilter, onLogout]);

  useEffect(() => { setLoading(true); fetchData(); }, [fetchData]);

  const sent   = notifications.filter((n) => n.status === "sent").length;
  const failed = notifications.filter((n) => n.status === "failed").length;

  const alertOptions = [
    { value: "all", label: "All Alerts" },
    ...alerts.slice(0, 20).map((a) => ({ value: a.alertId, label: a.title })),
  ];

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="bg-slate-800 text-white sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-6 py-3 flex items-center gap-3">
          <button onClick={onBack} className="text-slate-300 hover:text-white text-sm">← Back</button>
          <span className="text-slate-500">/</span>
          <h1 className="font-semibold text-sm">Notification Management</h1>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-6 space-y-5">
        {error && <div className="bg-red-50 border border-red-300 text-red-700 rounded-xl px-4 py-3 text-sm">{error}</div>}

        {/* Summary */}
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: "Total Notifications", value: notifications.length, color: "text-slate-700" },
            { label: "Delivered",           value: sent,                 color: "text-green-600" },
            { label: "Failed",              value: failed,               color: "text-red-500" },
          ].map((c) => (
            <div key={c.label} className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-xs text-slate-500 mb-1">{c.label}</p>
              <p className={`text-2xl font-bold ${c.color}`}>{c.value}</p>
            </div>
          ))}
        </div>

        {/* Filter */}
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <label htmlFor="alert-filter" className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">
            Filter by Alert
          </label>
          <select
            id="alert-filter"
            value={alertFilter}
            onChange={(e) => setAlertFilter(e.target.value)}
            className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-slate-500"
          >
            {alertOptions.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>

        {/* Table */}
        {loading ? (
          <div className="space-y-2">{[1,2,3].map((i) => <div key={i} className="h-12 bg-white rounded-xl border border-slate-200 animate-pulse" />)}</div>
        ) : notifications.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-xl border border-slate-200 text-slate-400">
            <p className="text-4xl mb-3">📬</p>
            <p className="font-medium">No notification records for this filter</p>
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  {["Alert ID", "Recipient", "Channel", "Status", "Sent At"].map((h) => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {notifications.map((n) => (
                  <tr key={n.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 text-xs font-mono text-slate-600">{n.alertId}</td>
                    <td className="px-4 py-3 text-xs text-slate-700">{n.recipientUserId ?? "—"}</td>
                    <td className="px-4 py-3 text-xs text-slate-500 capitalize">{n.channel}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                        n.status === "sent" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                      }`}>
                        {n.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">{fmt(n.sentAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="text-xs text-slate-400 px-4 py-2 border-t border-slate-100">{notifications.length} records</p>
          </div>
        )}
      </main>
    </div>
  );
}
