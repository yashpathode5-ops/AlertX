import React, { useState, useEffect, useCallback, useRef } from "react";
import ReportStatusBadge from "../../components/ReportStatusBadge";
import {
  getAllReports, getReport, updateReportStatus, publishReportAsAlert,
  ApiError, type IncidentReport, type Alert,
} from "../../api";

const POLL_MS = 5000;

const TYPE_LABELS: Record<string, string> = {
  fire: "🔥 Fire", medical: "🏥 Medical", security: "🔒 Security",
  weather: "🌧 Weather", evacuation: "🚪 Evacuation", infrastructure: "⚡ Infrastructure",
};

const STATUS_TABS = ["all", "submitted", "clarification_requested", "verified", "rejected"];

function fmt(iso: string) {
  return new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

interface Props {
  onBack: () => void;
  onLogout: () => void;
  onAlertCreated: (alertId: string) => void;
}

export default function ReportManagementPage({ onBack, onLogout, onAlertCreated }: Props) {
  const [view,         setView]        = useState<"list" | "detail">("list");
  const [reports,      setReports]     = useState<IncidentReport[]>([]);
  const [selected,     setSelected]    = useState<IncidentReport | null>(null);
  const [statusFilter, setStatusFilter]= useState("all");
  const [typeFilter,   setTypeFilter]  = useState("all");
  const [loading,      setLoading]     = useState(true);
  const [listError,    setListError]   = useState<string | undefined>();
  const [actionError,  setActionError] = useState<string | undefined>();
  const [noteText,     setNoteText]    = useState("");
  const [noteMode,     setNoteMode]    = useState<"verify" | "reject" | "clarify" | null>(null);
  const [submitting,   setSubmitting]  = useState(false);
  const [publishMode,  setPublishMode] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchList = useCallback(async () => {
    try {
      const data = await getAllReports(statusFilter !== "all" ? statusFilter : undefined);
      setReports(data);
      setListError(undefined);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) onLogout();
      else setListError("Cannot reach server — retrying…");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, onLogout]);

  useEffect(() => {
    if (view !== "list") return;
    setLoading(true);
    fetchList();
    pollRef.current = setInterval(() => { if (!document.hidden) fetchList(); }, POLL_MS);
    const onVis = () => { if (!document.hidden) fetchList(); };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [fetchList, view]);

  async function openDetail(r: IncidentReport) {
    try {
      const full = await getReport(r.reportId);
      setSelected(full);
      setNoteMode(null);
      setNoteText("");
      setActionError(undefined);
      setView("detail");
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) onLogout();
    }
  }

  async function handleAction(newStatus: "verified" | "rejected" | "clarification_requested") {
    if (!selected) return;
    if ((newStatus === "rejected" || newStatus === "clarification_requested") && !noteText.trim()) {
      setActionError("A note is required for this action.");
      return;
    }
    setSubmitting(true);
    setActionError(undefined);
    try {
      const updated = await updateReportStatus(selected.reportId, {
        status: newStatus,
        admin_note: noteText.trim() || undefined,
      });
      setSelected(updated);
      setNoteMode(null);
      setNoteText("");
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Action failed.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handlePublish() {
    if (!selected) return;
    setSubmitting(true);
    setActionError(undefined);
    try {
      const alert: Alert = await publishReportAsAlert(selected.reportId, {
        title: `${TYPE_LABELS[selected.incidentType] ?? selected.incidentType} — ${selected.zone}`,
        message: selected.description,
        instructions: "Follow campus safety procedures. Await further instructions from admin.",
        severity: "High",
        incident_type: selected.incidentType,
        zones: [selected.zone],
      });
      const refreshed = await getReport(selected.reportId);
      setSelected(refreshed);
      setPublishMode(false);
      onAlertCreated(alert.alertId);
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Failed to publish alert.");
    } finally {
      setSubmitting(false);
    }
  }

  // Filter list client-side for type (server filters by status)
  const displayed = typeFilter === "all"
    ? reports
    : reports.filter((r) => r.incidentType === typeFilter);

  // ── List view ──────────────────────────────────────────────────────────────
  if (view === "list") {
    return (
      <div className="min-h-screen bg-slate-100">
        {listError && <div className="bg-orange-500 text-white text-xs text-center py-1">{listError}</div>}
        <header className="bg-slate-800 text-white sticky top-0 z-10">
          <div className="max-w-5xl mx-auto px-6 py-3 flex items-center gap-3">
            <button onClick={onBack} className="text-slate-300 hover:text-white text-sm">← Back</button>
            <span className="text-slate-500">/</span>
            <h1 className="font-semibold text-sm">Incident Reports</h1>
          </div>
        </header>
        <main className="max-w-5xl mx-auto px-6 py-6 space-y-4">
          {/* Status tabs */}
          <div className="flex border border-slate-200 rounded-lg overflow-hidden bg-white text-xs flex-wrap">
            {STATUS_TABS.map((s) => (
              <button key={s} onClick={() => setStatusFilter(s)}
                className={`px-3 py-2 font-medium capitalize transition-colors whitespace-nowrap ${
                  statusFilter === s ? "bg-slate-800 text-white" : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                {s === "all" ? "All" : s.replace(/_/g, " ")}
                {s !== "all" && (
                  <span className="ml-1 text-slate-400">
                    ({reports.filter((r) => r.status === s).length})
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Type filter */}
          <div className="flex gap-2 flex-wrap">
            {["all", "fire", "medical", "security", "weather", "evacuation", "infrastructure"].map((t) => (
              <button key={t} onClick={() => setTypeFilter(t)}
                className={`px-3 py-1 rounded-full text-xs border font-medium transition-colors ${
                  typeFilter === t ? "bg-slate-800 text-white border-slate-800" : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                }`}
              >
                {t === "all" ? "All Types" : (TYPE_LABELS[t] ?? t)}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="space-y-2">{[1,2,3].map((i) => <div key={i} className="h-20 bg-white rounded-xl border border-slate-200 animate-pulse" />)}</div>
          ) : displayed.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-xl border border-slate-200 text-slate-400">
              <p className="text-4xl mb-3">📋</p>
              <p className="font-medium">No reports for this filter</p>
            </div>
          ) : (
            <div className="space-y-3">
              {displayed.map((r) => (
                <button key={r.reportId} onClick={() => openDetail(r)}
                  className="w-full text-left bg-white rounded-xl border border-slate-200 p-4 hover:shadow-md transition-shadow focus:outline-none focus:ring-2 focus:ring-slate-400"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <ReportStatusBadge status={r.status} />
                        <span className="text-xs text-slate-500">{TYPE_LABELS[r.incidentType] ?? r.incidentType}</span>
                        {r.publishedAlertId && (
                          <span className="text-xs text-green-600 font-semibold">✅ Alert issued</span>
                        )}
                        {r.status === "clarification_requested" && (
                          <span className="text-xs text-amber-600 font-semibold animate-pulse">● Awaiting response</span>
                        )}
                      </div>
                      <p className="text-sm font-semibold text-slate-800">
                        📍 {r.zone} · {r.submitterName}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{r.description}</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-xs text-slate-400">{fmt(r.createdAt)}</p>
                      <span className="text-slate-300 text-lg">›</span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </main>
      </div>
    );
  }

  // ── Detail view ────────────────────────────────────────────────────────────
  if (!selected) return null;
  const isTerminal = selected.status === "rejected";
  const isVerified = selected.status === "verified";
  const alreadyPublished = !!selected.publishedAlertId;

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="bg-slate-800 text-white sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-6 py-3 flex items-center gap-3">
          <button onClick={() => { setView("list"); fetchList(); }} className="text-slate-300 hover:text-white text-sm">
            ← Reports
          </button>
          <span className="text-slate-500">/</span>
          <h1 className="font-semibold text-sm truncate">{TYPE_LABELS[selected.incidentType] ?? selected.incidentType} — {selected.zone}</h1>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-6 space-y-5">
        {actionError && (
          <div className="bg-red-50 border border-red-300 text-red-700 rounded-xl px-4 py-3 text-sm">{actionError}</div>
        )}

        {/* Header card */}
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <div className="flex items-center gap-2 flex-wrap mb-2">
                <ReportStatusBadge status={selected.status} />
                {alreadyPublished && <span className="text-xs text-green-600 font-semibold bg-green-50 border border-green-200 px-2 py-0.5 rounded-full">✅ Alert Published</span>}
              </div>
              <h2 className="text-lg font-bold text-slate-900">
                {TYPE_LABELS[selected.incidentType] ?? selected.incidentType}
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                📍 {selected.zone} · Submitted by {selected.submitterName} · {fmt(selected.createdAt)}
              </p>
              {selected.contact && <p className="text-xs text-slate-500 mt-0.5">📞 {selected.contact}</p>}
              {selected.reviewerName && (
                <p className="text-xs text-slate-500 mt-0.5">👤 Reviewed by {selected.reviewerName}</p>
              )}
            </div>
          </div>
          <div className="mt-4">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Description</p>
            <p className="text-sm text-slate-700 leading-relaxed">{selected.description}</p>
          </div>
          {selected.adminNote && !noteMode && (
            <div className="mt-3 bg-slate-50 rounded-lg px-3 py-2">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Admin Note</p>
              <p className="text-sm text-slate-700">{selected.adminNote}</p>
            </div>
          )}
        </div>

        {/* Clarification history */}
        {(selected.clarificationHistory?.length ?? 0) > 0 && (
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h3 className="text-sm font-semibold text-slate-700 mb-3">Clarification History</h3>
            <ol className="relative border-l-2 border-slate-200 ml-3 space-y-4">
              {selected.clarificationHistory.map((c, i) => (
                <li key={i} className="ml-4">
                  <div className="absolute w-2.5 h-2.5 bg-amber-400 rounded-full -left-1.5 border-2 border-white" />
                  <p className="text-xs font-semibold text-amber-700">Admin asked:</p>
                  <p className="text-sm text-slate-700">{c.question}</p>
                  {c.response ? (
                    <>
                      <p className="text-xs font-semibold text-blue-700 mt-1">Student replied:</p>
                      <p className="text-sm text-slate-700">{c.response}</p>
                    </>
                  ) : (
                    <p className="text-xs text-slate-400 italic mt-1">No response yet</p>
                  )}
                  <p className="text-xs text-slate-400 mt-0.5">{fmt(c.timestamp)}</p>
                </li>
              ))}
            </ol>
          </div>
        )}

        {/* Action area */}
        {!isTerminal && !alreadyPublished && (
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h3 className="text-sm font-semibold text-slate-700 mb-3">Admin Actions</h3>

            {!noteMode ? (
              <div className="flex flex-wrap gap-3">
                {!isVerified && (
                  <button
                    onClick={() => { setNoteMode("verify"); setNoteText(""); setActionError(undefined); }}
                    className="px-4 py-2.5 bg-green-600 hover:bg-green-700 text-white text-sm font-semibold rounded-lg transition-colors"
                  >
                    ✅ Verify Report
                  </button>
                )}
                <button
                  onClick={() => { setNoteMode("clarify"); setNoteText(""); setActionError(undefined); }}
                  className="px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold rounded-lg transition-colors"
                >
                  ❓ Request Clarification
                </button>
                <button
                  onClick={() => { setNoteMode("reject"); setNoteText(""); setActionError(undefined); }}
                  className="px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold rounded-lg transition-colors"
                >
                  ✕ Reject Report
                </button>
                {isVerified && !alreadyPublished && (
                  <button
                    onClick={() => setPublishMode(true)}
                    className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition-colors"
                  >
                    🚨 Publish as Official Alert
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-sm font-medium text-slate-700">
                  {noteMode === "verify"  && "Add a verification note (optional):"}
                  {noteMode === "reject"  && "Rejection reason (required):"}
                  {noteMode === "clarify" && "Clarification question (required):"}
                </p>
                <textarea
                  rows={3}
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder={noteMode === "verify" ? "Optional note…" : "Required…"}
                  className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-slate-500 resize-none"
                />
                {actionError && <p className="text-sm text-red-600">{actionError}</p>}
                <div className="flex gap-3">
                  <button onClick={() => { setNoteMode(null); setNoteText(""); setActionError(undefined); }}
                    className="px-4 py-2 border border-slate-200 rounded-lg text-sm text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => handleAction(
                      noteMode === "verify" ? "verified" :
                      noteMode === "reject" ? "rejected" : "clarification_requested"
                    )}
                    disabled={submitting}
                    className={`px-4 py-2 text-white text-sm font-semibold rounded-lg disabled:opacity-50 transition-colors ${
                      noteMode === "verify"  ? "bg-green-600 hover:bg-green-700" :
                      noteMode === "reject"  ? "bg-red-600 hover:bg-red-700" :
                                              "bg-amber-500 hover:bg-amber-600"
                    }`}
                  >
                    {submitting ? "Saving…" : "Confirm"}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {isVerified && !alreadyPublished && !noteMode && (
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
            <p className="text-sm font-semibold text-blue-800 mb-1">Ready to publish as official alert</p>
            <p className="text-xs text-blue-700 mb-3">This will create a campus alert through the standard alert pipeline (rules engine, notifications, audit log).</p>
            <button
              onClick={() => setPublishMode(true)}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition-colors"
            >
              🚨 Publish as Official Alert
            </button>
          </div>
        )}

        {isTerminal && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-700">
            This report has been rejected and cannot be actioned further.
          </div>
        )}
      </main>

      {/* Publish confirm modal */}
      {publishMode && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-xl">
            <h2 className="text-lg font-bold text-slate-900 mb-2">Publish as Official Alert?</h2>
            <p className="text-sm text-slate-600 mb-1">This will immediately:</p>
            <ul className="text-xs text-slate-600 space-y-1 list-disc list-inside mb-5">
              <li>Create a campus alert for zone <strong>{selected.zone}</strong></li>
              <li>Trigger the automatic rules engine dispatch</li>
              <li>Send notifications to all targeted users</li>
              <li>Record this action in the audit log</li>
            </ul>
            {actionError && <p className="text-sm text-red-600 mb-3">{actionError}</p>}
            <div className="flex gap-3">
              <button onClick={() => { setPublishMode(false); setActionError(undefined); }}
                className="flex-1 py-2.5 border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button onClick={handlePublish} disabled={submitting}
                className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-lg text-sm font-bold transition-colors"
              >
                {submitting ? "Publishing…" : "Publish Alert"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
