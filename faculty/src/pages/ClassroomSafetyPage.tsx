import React, { useState } from "react";
import { submitReport, ApiError, type User } from "../api";

/*
 * Classroom Safety Panel â€” faculty-only page.
 *
 * Covers spec sections D:
 *  - View building-specific evacuation instructions
 *  - Report evacuation issues (blocked exits, structural problems)
 *  - Report students requiring assistance
 *  - Confirm classroom evacuation status
 *  - Share official safety instructions with students (copy-to-clipboard)
 *
 * Submitting an evacuation issue or assistance report reuses the existing
 * POST /reports endpoint â€” no new backend endpoint needed.
 */

interface Props {
  user: User;
  onBack: () => void;
  onLogout: () => void;
  activeAlertTitle?: string;   // passed from shell when an active alert exists for this zone
}

type Panel = "overview" | "report-issue" | "report-assistance";

const BUILDING_INSTRUCTIONS: Record<string, { floor_plan: string; exits: string[]; warden: string }> = {
  "lab-block": {
    floor_plan: "4-floor building â€” primary exits on Ground Floor (North & South), emergency exits on each floor landing.",
    exits: ["Ground Floor North â€” main entrance", "Ground Floor South â€” rear door", "Each floor: stairwell emergency exit (east wing)"],
    warden: "Emergency Warden: Lab Safety Officer Â· ext. 2201",
  },
  "library": {
    floor_plan: "3-floor building â€” primary exit at main entrance, secondary exits at east and west reading halls.",
    exits: ["Ground Floor â€” main entrance", "Ground Floor East â€” reading hall side door", "Ground Floor West â€” periodicals exit"],
    warden: "Emergency Warden: Library Security Desk Â· ext. 2301",
  },
  "hostel-a": {
    floor_plan: "5-floor residential block â€” stairwells at both ends of each floor, ground-floor exits north and south.",
    exits: ["Ground Floor North â€” main lobby", "Ground Floor South â€” canteen corridor", "Each floor: stairwell at both ends"],
    warden: "Emergency Warden: Hostel Supervisor Â· ext. 2401",
  },
  "admin-block": {
    floor_plan: "2-floor building â€” main entrance on Ground Floor, emergency exit at rear of first floor.",
    exits: ["Ground Floor â€” main entrance (front)", "Ground Floor Rear â€” emergency exit", "First Floor â€” stairwell exit (east)"],
    warden: "Emergency Warden: Admin Reception Â· ext. 2101",
  },
};

const SAFETY_SHARE_TEXT = `ðŸš¨ CAMPUS ALERT â€” OFFICIAL INSTRUCTIONS

An emergency has been declared on campus. Please:
1. Stay calm and follow your instructor's directions.
2. Proceed to the nearest emergency exit (use stairs only).
3. Assemble at your zone's designated assembly point.
4. Do NOT use elevators.
5. Account for all individuals in your group and report to your zone warden.

Campus Security: 000-000-0001  |  Medical: 000-000-0002`;

export default function ClassroomSafetyPage({ user, onBack, onLogout, activeAlertTitle }: Props) {
  const [panel,          setPanel]          = useState<Panel>("overview");
  const [issueType,      setIssueType]      = useState("");
  const [issueDesc,      setIssueDesc]      = useState("");
  const [assistanceDesc, setAssistanceDesc] = useState("");
  const [evacuated,      setEvacuated]      = useState<boolean | null>(null);
  const [submitting,     setSubmitting]     = useState(false);
  const [submitError,    setSubmitError]    = useState<string | undefined>();
  const [submitted,      setSubmitted]      = useState<"issue" | "assistance" | null>(null);
  const [copied,         setCopied]         = useState(false);

  const buildingInfo = BUILDING_INSTRUCTIONS[user.zone ?? ""] ?? null;

  async function handleReportIssue(e: React.FormEvent) {
    e.preventDefault();
    if (!issueType) { setSubmitError("Please select an issue type."); return; }
    if (issueDesc.trim().length < 10) { setSubmitError("Description must be at least 10 characters."); return; }
    setSubmitError(undefined);
    setSubmitting(true);
    try {
      await submitReport({
        incident_type: "evacuation",
        zone: user.zone ?? "campus-wide",
        description: `[Faculty Evacuation Issue â€” ${issueType}]\n${issueDesc.trim()}`,
        contact: user.email,
      });
      setSubmitted("issue");
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) onLogout();
      else setSubmitError(err instanceof ApiError ? err.message : "Failed to submit. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReportAssistance(e: React.FormEvent) {
    e.preventDefault();
    if (assistanceDesc.trim().length < 10) { setSubmitError("Description must be at least 10 characters."); return; }
    setSubmitError(undefined);
    setSubmitting(true);
    try {
      await submitReport({
        incident_type: "medical",
        zone: user.zone ?? "campus-wide",
        description: `[Faculty â€” Student Needs Assistance]\n${assistanceDesc.trim()}`,
        contact: user.email,
      });
      setSubmitted("assistance");
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) onLogout();
      else setSubmitError(err instanceof ApiError ? err.message : "Failed to submit. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  function handleCopy() {
    navigator.clipboard.writeText(SAFETY_SHARE_TEXT).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    });
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center px-6 text-center">
        <div className="text-5xl mb-4">âœ…</div>
        <h2 className="text-xl font-bold text-slate-900 mb-2">
          {submitted === "issue" ? "Evacuation Issue Reported" : "Assistance Request Submitted"}
        </h2>
        <p className="text-sm text-slate-500 mb-6">
          Campus safety team has been notified and will respond shortly.
        </p>
        <button
          onClick={() => { setSubmitted(null); setPanel("overview"); setIssueDesc(""); setAssistanceDesc(""); }}
          className="px-6 py-2.5 bg-slate-800 text-white rounded-lg text-sm font-semibold"
        >
          Back to Classroom Safety
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-lg mx-auto px-4 py-3 flex items-center gap-3">
          <button onClick={onBack} className="text-slate-500 hover:text-slate-800 text-sm">â† Back</button>
          <div>
            <h1 className="font-bold text-slate-800 leading-tight">Classroom Safety</h1>
            <p className="text-xs text-slate-400">{user.zone} Â· {user.department}</p>
          </div>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 py-5 space-y-4">

        {/* Active alert banner */}
        {activeAlertTitle && (
          <div className="bg-red-50 border border-red-300 rounded-xl px-4 py-3 flex items-start gap-3">
            <span className="text-xl flex-shrink-0">ðŸš¨</span>
            <div>
              <p className="text-sm font-semibold text-red-800">Active Alert in Your Building</p>
              <p className="text-xs text-red-700 mt-0.5">{activeAlertTitle}</p>
            </div>
          </div>
        )}

        {panel === "overview" && (
          <>
            {/* Building info */}
            {buildingInfo ? (
              <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
                <h2 className="text-sm font-semibold text-slate-700">ðŸ¢ Building Layout</h2>
                <p className="text-sm text-slate-600">{buildingInfo.floor_plan}</p>
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">Emergency Exits</p>
                  <ul className="space-y-1">
                    {buildingInfo.exits.map((e, i) => (
                      <li key={i} className="flex gap-2 text-sm text-slate-700">
                        <span className="text-green-600 font-bold flex-shrink-0">â†—</span>
                        {e}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="bg-slate-50 rounded-lg px-3 py-2 text-xs text-slate-600">
                  ðŸ§‘â€âš•ï¸ {buildingInfo.warden}
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-xl border border-slate-200 p-4 text-sm text-slate-500">
                No building-specific instructions available for your zone.
              </div>
            )}

            {/* Evacuation status */}
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <h2 className="text-sm font-semibold text-slate-700 mb-3">Classroom Evacuation Status</h2>
              <p className="text-xs text-slate-500 mb-3">Confirm whether your classroom / area has been evacuated.</p>
              <div className="flex gap-3">
                <button
                  onClick={() => setEvacuated(true)}
                  className={`flex-1 py-2.5 rounded-lg text-sm font-semibold border-2 transition-colors ${
                    evacuated === true
                      ? "border-green-500 bg-green-600 text-white"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  âœ… Evacuated
                </button>
                <button
                  onClick={() => setEvacuated(false)}
                  className={`flex-1 py-2.5 rounded-lg text-sm font-semibold border-2 transition-colors ${
                    evacuated === false
                      ? "border-red-500 bg-red-600 text-white"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  âš  Not Clear
                </button>
              </div>
              {evacuated !== null && (
                <p className={`text-xs mt-2 font-medium ${evacuated ? "text-green-700" : "text-red-700"}`}>
                  {evacuated
                    ? "Confirmed. Proceed to your assembly point and report to the zone warden."
                    : "If evacuation is blocked, use the Report Issue button below to alert the safety team."}
                </p>
              )}
            </div>

            {/* Share safety instructions */}
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <h2 className="text-sm font-semibold text-slate-700 mb-1">Share Safety Instructions</h2>
              <p className="text-xs text-slate-500 mb-3">Copy the official evacuation message to share with students in your class.</p>
              <pre className="text-xs text-slate-600 bg-slate-50 rounded-lg p-3 whitespace-pre-wrap font-mono leading-relaxed mb-3 select-all">
                {SAFETY_SHARE_TEXT}
              </pre>
              <button
                onClick={handleCopy}
                className={`w-full py-2.5 rounded-lg text-sm font-semibold transition-colors ${
                  copied
                    ? "bg-green-600 text-white"
                    : "bg-slate-800 hover:bg-slate-900 text-white"
                }`}
              >
                {copied ? "âœ… Copied!" : "ðŸ“‹ Copy to Clipboard"}
              </button>
            </div>

            {/* Action buttons */}
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => { setPanel("report-issue"); setSubmitError(undefined); }}
                className="bg-orange-500 hover:bg-orange-600 text-white py-3 rounded-xl text-sm font-semibold transition-colors"
              >
                âš  Report Evacuation Issue
              </button>
              <button
                onClick={() => { setPanel("report-assistance"); setSubmitError(undefined); }}
                className="bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-xl text-sm font-semibold transition-colors"
              >
                ðŸ™‹ Report Student Needs Assistance
              </button>
            </div>
          </>
        )}

        {/* Report evacuation issue form */}
        {panel === "report-issue" && (
          <form onSubmit={handleReportIssue} className="space-y-4">
            <div className="bg-amber-50 border border-amber-300 rounded-xl px-4 py-3 text-sm text-amber-800">
              Report a blocked exit, structural hazard, or any obstacle preventing safe evacuation of your area.
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <label className="block text-sm font-semibold text-slate-700 mb-3">Issue Type <span className="text-red-500">*</span></label>
              <div className="space-y-2">
                {["Blocked or locked exit", "Structural damage / collapse risk", "Smoke / fire in evacuation route", "Lift in use during evacuation", "Other obstacle"].map((opt) => (
                  <label key={opt} className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="radio"
                      name="issueType"
                      value={opt}
                      checked={issueType === opt}
                      onChange={() => setIssueType(opt)}
                      className="accent-orange-500"
                    />
                    <span className="text-sm text-slate-700">{opt}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <label htmlFor="issue-desc" className="block text-sm font-semibold text-slate-700 mb-2">
                Description <span className="text-red-500">*</span>
              </label>
              <textarea
                id="issue-desc"
                rows={3}
                value={issueDesc}
                onChange={(e) => setIssueDesc(e.target.value)}
                placeholder="Describe the issue â€” exact location, floor, severityâ€¦"
                className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 resize-none"
              />
            </div>
            {submitError && (
              <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-3">{submitError}</p>
            )}
            <div className="flex gap-3">
              <button type="button" onClick={() => setPanel("overview")} className="flex-1 py-3 border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
              <button type="submit" disabled={submitting} className="flex-1 py-3 bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white font-bold rounded-xl text-sm transition-colors">
                {submitting ? "Submittingâ€¦" : "Submit Issue"}
              </button>
            </div>
          </form>
        )}

        {/* Report student needs assistance */}
        {panel === "report-assistance" && (
          <form onSubmit={handleReportAssistance} className="space-y-4">
            <div className="bg-blue-50 border border-blue-300 rounded-xl px-4 py-3 text-sm text-blue-800">
              Report a student who needs physical assistance evacuating â€” mobility issues, injury, or medical condition. Campus medical responders will be notified.
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <label htmlFor="asst-desc" className="block text-sm font-semibold text-slate-700 mb-2">
                Student and situation details <span className="text-red-500">*</span>
              </label>
              <textarea
                id="asst-desc"
                rows={4}
                value={assistanceDesc}
                onChange={(e) => setAssistanceDesc(e.target.value)}
                placeholder="Name (if known), location, floor, nature of assistance needed â€” e.g. wheelchair user on 2nd floor, Room 204â€¦"
                className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              />
            </div>
            {submitError && (
              <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-3">{submitError}</p>
            )}
            <div className="flex gap-3">
              <button type="button" onClick={() => setPanel("overview")} className="flex-1 py-3 border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
              <button type="submit" disabled={submitting} className="flex-1 py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold rounded-xl text-sm transition-colors">
                {submitting ? "Submittingâ€¦" : "Submit Assistance Request"}
              </button>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}

