import React, { useState, useRef } from "react";
import DispatchStatusBadge from "../components/DispatchStatusBadge";
import SeverityBadge from "../components/SeverityBadge";
import {
  acceptDispatch, declineDispatch, updateDispatchStatus,
  resolveDispatch, requestDispatchAssistance,
  ApiError, type DispatchItem,
} from "../api";

const TYPE_ICONS: Record<string, string> = {
  fire: "ðŸ”¥", medical: "ðŸ¥", security: "ðŸ”’",
  weather: "ðŸŒ§", evacuation: "ðŸšª", infrastructure: "âš¡",
};

const STATUS_FLOW = [
  { from: "accepted",    to: "responding",  label: "â–¶ Mark Responding",       color: "bg-yellow-500 hover:bg-yellow-600" },
  { from: "responding",  to: "arrived",     label: "ðŸ“ Mark Arrived",          color: "bg-orange-500 hover:bg-orange-600" },
  { from: "arrived",     to: "in_progress", label: "âš™ Mark In Progress",       color: "bg-purple-600 hover:bg-purple-700" },
];

const TERMINAL = new Set(["resolved", "declined", "escalated"]);

function fmt(iso: string) {
  return new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

interface Props {
  dispatch: DispatchItem | null;
  loading?: boolean;
  onBack: () => void;
  onUpdate: (updated: DispatchItem) => void;
  onLogout: () => void;
}

export default function AssignmentDetailPage({ dispatch: d, loading, onBack, onUpdate, onLogout }: Props) {
  const [mode,          setMode]         = useState<"view" | "decline" | "resolve" | "assist" | "escalate">("view");
  const [declineReason, setDeclineReason]= useState("");
  const [actionsTaken,  setActionsTaken] = useState("");
  const [resNotes,      setResNotes]     = useState("");
  const [assistText,    setAssistText]   = useState("");
  const [photoPreview,  setPhotoPreview] = useState<string | null>(null);
  const [submitting,    setSubmitting]   = useState(false);
  const [error,         setError]        = useState<string | undefined>();
  const fileRef = useRef<HTMLInputElement>(null);

  if (loading || !d) {
    return (
      <div className="min-h-screen bg-slate-900">
        <header className="bg-slate-800 text-white sticky top-0 z-10 border-b border-slate-700">
          <div className="max-w-2xl mx-auto px-5 py-3 flex items-center gap-3">
            <button onClick={onBack} className="text-slate-300 hover:text-white text-sm">â† Assignments</button>
          </div>
        </header>
        <main className="max-w-2xl mx-auto px-5 py-5 space-y-3">
          {[1,2,3].map((i) => <div key={i} className="h-28 bg-slate-800 rounded-xl border border-slate-700 animate-pulse" />)}
        </main>
      </div>
    );
  }

  async function run(fn: () => Promise<DispatchItem>) {
    setSubmitting(true);
    setError(undefined);
    try {
      const updated = await fn();
      onUpdate(updated);
      setMode("view");
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) onLogout();
      else setError(err instanceof ApiError ? err.message : "Action failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  function handlePhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { setError("Photo must be under 5 MB."); return; }
    const reader = new FileReader();
    reader.onload = () => setPhotoPreview(reader.result as string);
    reader.readAsDataURL(file);
  }

  const nextStep = STATUS_FLOW.find((s) => s.from === d.status);
  const isTerminal = TERMINAL.has(d.status);
  const canEscalate = !isTerminal;

  return (
    <div className="min-h-screen bg-slate-900">
      <header className="bg-slate-800 text-white sticky top-0 z-10 border-b border-slate-700">
        <div className="max-w-2xl mx-auto px-5 py-3 flex items-center gap-3">
          <button onClick={onBack} className="text-slate-300 hover:text-white text-sm">â† Assignments</button>
          <span className="text-slate-600">/</span>
          <h1 className="font-semibold text-sm truncate text-white">
            {TYPE_ICONS[d.alertIncidentType] ?? "ðŸš¨"} {d.alertTitle}
          </h1>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-5 py-5 space-y-4">
        {error && (
          <div className="bg-red-900/50 border border-red-700 text-red-300 rounded-xl px-4 py-3 text-sm">{error}</div>
        )}

        {/* Incident card */}
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
          <div className="flex items-center gap-2 flex-wrap mb-3">
            <DispatchStatusBadge status={d.status} />
            <SeverityBadge severity={d.alertSeverity} />
            <span className="text-xs text-slate-400 capitalize">{d.teamName.replace("_", " ")}</span>
          </div>
          <h2 className="text-lg font-bold text-white mb-1">{d.alertTitle}</h2>
          <p className="text-xs text-slate-400 mb-4">
            ðŸ“ {d.alertZones.join(", ")} Â· Dispatched {fmt(d.createdAt)}
            {d.handlerName && ` Â· Handled by ${d.handlerName}`}
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Situation</p>
              <p className="text-sm text-slate-300">{d.alertMessage}</p>
            </div>
            <div className="bg-amber-900/30 border border-amber-700/50 rounded-lg p-3">
              <p className="text-xs font-semibold text-amber-400 uppercase tracking-wide mb-1">âš  Instructions</p>
              <p className="text-sm text-amber-200">{d.alertInstructions}</p>
            </div>
          </div>
        </div>

        {/* Accept / Decline â€” only for assigned status */}
        {d.status === "assigned" && mode === "view" && (
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
            <p className="text-sm font-semibold text-white mb-3">Assignment Acknowledgment</p>
            <div className="flex gap-3">
              <button onClick={() => run(() => acceptDispatch(d.dispatchId))} disabled={submitting}
                className="flex-1 py-3 bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white font-bold rounded-xl text-sm transition-colors"
              >
                {submitting ? "â€¦" : "âœ… Accept Assignment"}
              </button>
              <button onClick={() => { setMode("decline"); setDeclineReason(""); setError(undefined); }} disabled={submitting}
                className="flex-1 py-3 bg-red-700 hover:bg-red-800 disabled:opacity-50 text-white font-bold rounded-xl text-sm transition-colors"
              >
                âœ• Decline
              </button>
            </div>
          </div>
        )}

        {/* Decline form */}
        {mode === "decline" && (
          <div className="bg-slate-800 border border-red-700 rounded-xl p-4 space-y-3">
            <p className="text-sm font-semibold text-red-300">Reason for declining (required)</p>
            <textarea rows={3} value={declineReason} onChange={(e) => setDeclineReason(e.target.value)}
              placeholder="Explain why you cannot respond to this assignmentâ€¦"
              className="w-full px-3 py-2.5 rounded-lg border border-slate-600 bg-slate-900 text-white text-sm focus:outline-none focus:ring-2 focus:ring-red-500 resize-none"
            />
            {error && <p className="text-xs text-red-400">{error}</p>}
            <div className="flex gap-3">
              <button onClick={() => setMode("view")} className="flex-1 py-2.5 border border-slate-600 rounded-xl text-sm text-slate-400 hover:bg-slate-700">Cancel</button>
              <button disabled={submitting || !declineReason.trim()}
                onClick={() => run(() => declineDispatch(d.dispatchId, declineReason))}
                className="flex-1 py-2.5 bg-red-700 hover:bg-red-800 disabled:opacity-50 text-white font-bold rounded-xl text-sm"
              >
                {submitting ? "â€¦" : "Confirm Decline"}
              </button>
            </div>
          </div>
        )}

        {/* Status progression */}
        {nextStep && mode === "view" && (
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
            <p className="text-sm font-semibold text-white mb-3">Update Response Status</p>
            <button
              onClick={() => run(() => updateDispatchStatus(d.dispatchId, nextStep.to, ""))}
              disabled={submitting}
              className={`w-full py-3 ${nextStep.color} disabled:opacity-50 text-white font-bold rounded-xl text-sm transition-colors`}
            >
              {submitting ? "Updatingâ€¦" : nextStep.label}
            </button>
          </div>
        )}

        {/* In-progress actions */}
        {!isTerminal && mode === "view" && d.status !== "assigned" && (
          <div className="grid grid-cols-2 gap-3">
            {d.status === "in_progress" && (
              <button onClick={() => { setMode("resolve"); setActionsTaken(""); setResNotes(""); setPhotoPreview(null); setError(undefined); }}
                className="py-3 bg-green-700 hover:bg-green-800 text-white font-semibold rounded-xl text-sm"
              >
                âœ… Submit Resolution
              </button>
            )}
            <button onClick={() => { setMode("assist"); setAssistText(""); setError(undefined); }}
              className="py-3 bg-blue-700 hover:bg-blue-800 text-white font-semibold rounded-xl text-sm"
            >
              ðŸ™‹ Request Assistance
            </button>
            {canEscalate && (
              <button onClick={() => { setMode("escalate"); setError(undefined); }}
                className="py-3 bg-rose-700 hover:bg-rose-800 text-white font-semibold rounded-xl text-sm"
              >
                âš  Escalate
              </button>
            )}
          </div>
        )}

        {/* Resolve form */}
        {mode === "resolve" && (
          <div className="bg-slate-800 border border-green-700 rounded-xl p-4 space-y-3">
            <p className="text-sm font-semibold text-green-300">Incident Resolution Report</p>
            <div>
              <label className="text-xs text-slate-400 mb-1 block">Actions Taken (required)</label>
              <textarea rows={3} value={actionsTaken} onChange={(e) => setActionsTaken(e.target.value)}
                placeholder="Describe all actions taken to resolve the incidentâ€¦"
                className="w-full px-3 py-2 rounded-lg border border-slate-600 bg-slate-900 text-white text-sm focus:outline-none focus:ring-2 focus:ring-green-500 resize-none"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400 mb-1 block">Resolution Notes (optional)</label>
              <textarea rows={2} value={resNotes} onChange={(e) => setResNotes(e.target.value)}
                placeholder="Any additional notes for the adminâ€¦"
                className="w-full px-3 py-2 rounded-lg border border-slate-600 bg-slate-900 text-white text-sm focus:outline-none focus:ring-2 focus:ring-green-500 resize-none"
              />
            </div>
            {/* Photo */}
            {photoPreview ? (
              <div className="relative">
                <img src={photoPreview} alt="Evidence" className="w-full max-h-48 object-cover rounded-lg border border-slate-600" />
                <button onClick={() => { setPhotoPreview(null); if (fileRef.current) fileRef.current.value = ""; }}
                  className="absolute top-2 right-2 bg-black/60 text-white rounded-full w-7 h-7 flex items-center justify-center text-sm"
                  aria-label="Remove photo"
                >âœ•</button>
              </div>
            ) : (
              <button type="button" onClick={() => fileRef.current?.click()}
                className="w-full border-2 border-dashed border-slate-600 hover:border-slate-400 rounded-lg py-4 text-slate-400 text-sm flex items-center justify-center gap-2"
              >
                <span>ðŸ“·</span> Attach Evidence Photo (optional)
              </button>
            )}
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handlePhoto} />
            {error && <p className="text-xs text-red-400">{error}</p>}
            <div className="flex gap-3">
              <button onClick={() => setMode("view")} className="flex-1 py-2.5 border border-slate-600 rounded-xl text-sm text-slate-400">Cancel</button>
              <button disabled={submitting || !actionsTaken.trim()}
                onClick={() => run(() => resolveDispatch(d.dispatchId, actionsTaken, resNotes, photoPreview ?? undefined))}
                className="flex-1 py-2.5 bg-green-700 hover:bg-green-800 disabled:opacity-50 text-white font-bold rounded-xl text-sm"
              >
                {submitting ? "Submittingâ€¦" : "Submit Resolution"}
              </button>
            </div>
          </div>
        )}

        {/* Assistance request form */}
        {mode === "assist" && (
          <div className="bg-slate-800 border border-blue-700 rounded-xl p-4 space-y-3">
            <p className="text-sm font-semibold text-blue-300">Request Additional Assistance</p>
            <textarea rows={3} value={assistText} onChange={(e) => setAssistText(e.target.value)}
              placeholder="Describe what resources or assistance you needâ€¦"
              className="w-full px-3 py-2 rounded-lg border border-slate-600 bg-slate-900 text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            />
            {error && <p className="text-xs text-red-400">{error}</p>}
            <div className="flex gap-3">
              <button onClick={() => setMode("view")} className="flex-1 py-2.5 border border-slate-600 rounded-xl text-sm text-slate-400">Cancel</button>
              <button disabled={submitting || !assistText.trim()}
                onClick={() => run(() => requestDispatchAssistance(d.dispatchId, assistText))}
                className="flex-1 py-2.5 bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white font-bold rounded-xl text-sm"
              >
                {submitting ? "Sendingâ€¦" : "Send Request"}
              </button>
            </div>
          </div>
        )}

        {/* Escalate confirm */}
        {mode === "escalate" && (
          <div className="bg-slate-800 border border-rose-700 rounded-xl p-4 space-y-3">
            <p className="text-sm font-semibold text-rose-300">âš  Escalate Incident</p>
            <p className="text-xs text-slate-400">Escalation will notify the admin that this incident requires additional authority or resources. This cannot be undone.</p>
            {error && <p className="text-xs text-red-400">{error}</p>}
            <div className="flex gap-3">
              <button onClick={() => setMode("view")} className="flex-1 py-2.5 border border-slate-600 rounded-xl text-sm text-slate-400">Cancel</button>
              <button disabled={submitting}
                onClick={() => run(() => updateDispatchStatus(d.dispatchId, "escalated", "Escalation requested by responder"))}
                className="flex-1 py-2.5 bg-rose-700 hover:bg-rose-800 disabled:opacity-50 text-white font-bold rounded-xl text-sm"
              >
                {submitting ? "â€¦" : "Confirm Escalate"}
              </button>
            </div>
          </div>
        )}

        {/* Closed state info */}
        {d.status === "resolved" && d.actionsTaken && (
          <div className="bg-green-900/30 border border-green-700/50 rounded-xl p-4">
            <p className="text-xs font-semibold text-green-400 uppercase tracking-wide mb-1">Resolution Report</p>
            <p className="text-sm text-green-200">{d.actionsTaken}</p>
            {d.resolutionNotes && <p className="text-xs text-slate-400 mt-1">{d.resolutionNotes}</p>}
          </div>
        )}

        {/* Assistance requests history */}
        {d.assistanceRequests.length > 0 && (
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
            <p className="text-sm font-semibold text-white mb-3">Assistance Requests Sent</p>
            <div className="space-y-2">
              {d.assistanceRequests.map((r, i) => (
                <div key={i} className="flex gap-3 text-sm">
                  <span className="text-slate-500 text-xs flex-shrink-0">{fmt(r.timestamp)}</span>
                  <span className="text-slate-300">{r.text}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Timeline */}
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
          <p className="text-sm font-semibold text-white mb-3">Assignment Timeline</p>
          <ol className="relative border-l-2 border-slate-600 ml-3 space-y-4">
            {d.statusHistory.map((h, i) => (
              <li key={i} className="ml-4">
                <div className="absolute w-2.5 h-2.5 bg-blue-500 rounded-full -left-1.5 border-2 border-slate-800" />
                <DispatchStatusBadge status={h.status} />
                {h.note && <p className="text-xs text-slate-400 mt-0.5">{h.note}</p>}
                <p className="text-xs text-slate-500">{fmt(h.timestamp)}</p>
              </li>
            ))}
          </ol>
        </div>
      </main>
    </div>
  );
}

