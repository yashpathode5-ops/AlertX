import React, { useState, useEffect, useCallback } from "react";
import ReportStatusBadge from "../../components/ReportStatusBadge";
import { getMyReports, submitClarification, ApiError, type IncidentReport } from "../../api";

const TYPE_LABELS: Record<string, string> = {
  fire: "🔥 Fire", medical: "🏥 Medical", security: "🔒 Security",
  weather: "🌧 Weather", evacuation: "🚪 Evacuation", infrastructure: "⚡ Infrastructure",
};

function fmt(iso: string) {
  return new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

interface Props {
  onBack: () => void;
  onLogout: () => void;
}

export default function MyReportsPage({ onBack, onLogout }: Props) {
  const [reports,     setReports]     = useState<IncidentReport[]>([]);
  const [loading,     setLoading]     = useState(true);
  const [error,       setError]       = useState<string | undefined>();
  const [expanded,    setExpanded]    = useState<string | null>(null);
  const [clarifyText, setClarifyText] = useState("");
  const [clarifyErr,  setClarifyErr]  = useState<string | undefined>();
  const [clarifying,  setClarifying]  = useState(false);

  const fetchReports = useCallback(async () => {
    try {
      const data = await getMyReports();
      setReports(data);
      setError(undefined);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) onLogout();
      else setError("Could not load reports. Tap to retry.");
    } finally {
      setLoading(false);
    }
  }, [onLogout]);

  useEffect(() => { fetchReports(); }, [fetchReports]);

  async function handleClarify(reportId: string) {
    if (!clarifyText.trim()) { setClarifyErr("Please enter a response."); return; }
    setClarifyErr(undefined);
    setClarifying(true);
    try {
      const updated = await submitClarification(reportId, clarifyText.trim());
      setReports((prev) => prev.map((r) => r.reportId === reportId ? updated : r));
      setClarifyText("");
      setExpanded(null);
    } catch (err) {
      setClarifyErr(err instanceof ApiError ? err.message : "Failed to submit response.");
    } finally {
      setClarifying(false);
    }
  }

  const statusSteps = ["submitted", "under_review", "verified", "dispatched", "resolved"];

  function ProgressBar({ status }: { status: string }) {
    if (status === "rejected") {
      return (
        <div className="mt-3 flex items-center gap-2 text-xs text-red-600">
          <span className="w-2 h-2 rounded-full bg-red-500 flex-shrink-0" />
          Report was rejected
        </div>
      );
    }
    if (status === "clarification_requested") {
      return (
        <div className="mt-3 flex items-center gap-2 text-xs text-amber-700">
          <span className="w-2 h-2 rounded-full bg-amber-500 flex-shrink-0 animate-pulse" />
          Waiting for your clarification
        </div>
      );
    }
    const idx = statusSteps.indexOf(status);
    return (
      <div className="mt-3">
        <div className="flex items-center gap-0.5">
          {statusSteps.map((s, i) => (
            <React.Fragment key={s}>
              <div className={`h-1.5 flex-1 rounded-full ${i <= idx ? "bg-green-500" : "bg-slate-200"}`} />
              {i < statusSteps.length - 1 && <div className="w-1" />}
            </React.Fragment>
          ))}
        </div>
        <p className="text-xs text-slate-400 mt-1 capitalize">{status.replace(/_/g, " ")}</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-lg mx-auto px-4 py-3 flex items-center gap-3">
          <button onClick={onBack} className="text-slate-500 hover:text-slate-800 text-sm">← Back</button>
          <h1 className="font-bold text-slate-800">My Reports</h1>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 py-5 space-y-3">
        {loading && (
          <div className="space-y-3">
            {[1, 2].map((i) => (
              <div key={i} className="h-28 bg-white rounded-xl border border-slate-200 animate-pulse" />
            ))}
          </div>
        )}

        {!loading && error && (
          <div className="text-center py-16">
            <p className="text-4xl mb-3">⚠️</p>
            <p className="text-sm text-slate-600 mb-4">{error}</p>
            <button
              onClick={() => { setLoading(true); fetchReports(); }}
              className="text-sm text-red-600 font-medium underline"
            >
              Retry
            </button>
          </div>
        )}

        {!loading && !error && reports.length === 0 && (
          <div className="text-center py-16 text-slate-400">
            <p className="text-4xl mb-3">📋</p>
            <p className="font-medium">No reports submitted yet</p>
            <p className="text-sm mt-1">Use "Report Emergency" to flag an incident.</p>
          </div>
        )}

        {!loading && !error && reports.map((report) => {
          const isExpanded = expanded === report.reportId;
          const needsClarification = report.status === "clarification_requested";
          const lastClarification = report.clarificationHistory?.slice(-1)[0];

          return (
            <div key={report.reportId} className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              {/* Summary row */}
              <button
                className="w-full text-left p-4 focus:outline-none"
                onClick={() => setExpanded(isExpanded ? null : report.reportId)}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <ReportStatusBadge status={report.status} />
                      {needsClarification && (
                        <span className="text-xs font-semibold text-amber-600 animate-pulse">● Action needed</span>
                      )}
                    </div>
                    <p className="font-semibold text-slate-900 text-sm">
                      {TYPE_LABELS[report.incidentType] ?? report.incidentType}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">📍 {report.zone} · {fmt(report.createdAt)}</p>
                  </div>
                  <span className="text-slate-300 text-lg flex-shrink-0">{isExpanded ? "⌃" : "⌄"}</span>
                </div>
                <ProgressBar status={report.status} />
              </button>

              {/* Expanded detail */}
              {isExpanded && (
                <div className="border-t border-slate-100 px-4 pb-4 pt-3 space-y-3">
                  <div>
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Your Description</p>
                    <p className="text-sm text-slate-700">{report.description}</p>
                  </div>

                  {report.adminNote && !needsClarification && (
                    <div className="bg-slate-50 rounded-lg p-3">
                      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Admin Note</p>
                      <p className="text-sm text-slate-700">{report.adminNote}</p>
                    </div>
                  )}

                  {report.publishedAlertId && (
                    <div className="bg-green-50 border border-green-200 rounded-lg px-3 py-2 text-xs text-green-700 font-medium">
                      ✅ An official campus alert was issued from this report.
                    </div>
                  )}

                  {/* Clarification request */}
                  {needsClarification && lastClarification && (
                    <div className="bg-amber-50 border border-amber-300 rounded-xl p-3 space-y-3">
                      <div>
                        <p className="text-xs font-semibold text-amber-700 uppercase tracking-wide mb-1">
                          Admin is asking:
                        </p>
                        <p className="text-sm text-amber-900 font-medium">{lastClarification.question}</p>
                      </div>
                      <textarea
                        rows={3}
                        value={clarifyText}
                        onChange={(e) => setClarifyText(e.target.value)}
                        placeholder="Type your response here…"
                        className="w-full px-3 py-2 rounded-lg border border-amber-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 resize-none bg-white"
                      />
                      {clarifyErr && (
                        <p className="text-xs text-red-600">{clarifyErr}</p>
                      )}
                      <button
                        onClick={() => handleClarify(report.reportId)}
                        disabled={clarifying}
                        className="w-full py-2.5 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white font-semibold rounded-lg text-sm transition-colors"
                      >
                        {clarifying ? "Sending…" : "Send Clarification"}
                      </button>
                    </div>
                  )}

                  {/* Clarification history */}
                  {(report.clarificationHistory?.length ?? 0) > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Clarification History</p>
                      <ol className="relative border-l-2 border-slate-200 ml-3 space-y-3">
                        {report.clarificationHistory.map((c, i) => (
                          <li key={i} className="ml-4">
                            <div className="absolute w-2.5 h-2.5 bg-amber-400 rounded-full -left-1.5 border-2 border-white" />
                            <p className="text-xs font-semibold text-amber-700">Admin asked:</p>
                            <p className="text-sm text-slate-700">{c.question}</p>
                            {c.response && (
                              <>
                                <p className="text-xs font-semibold text-blue-700 mt-1">You replied:</p>
                                <p className="text-sm text-slate-700">{c.response}</p>
                              </>
                            )}
                            <p className="text-xs text-slate-400 mt-0.5">{fmt(c.timestamp)}</p>
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </main>
    </div>
  );
}
