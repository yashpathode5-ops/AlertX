import React, { useState } from "react";
import { updateMyAvailability, ApiError, type User } from "../api";

interface Props {
  user: User;
  onBack: () => void;
  onUpdated: (availability: string) => void;
  onLogout: () => void;
}

const OPTIONS = [
  { value: "available", label: "Available", desc: "Ready to respond to assignments", color: "border-green-500 bg-green-900/30 text-green-300" },
  { value: "busy",      label: "Busy",      desc: "Currently occupied â€” may still receive urgent assignments", color: "border-orange-500 bg-orange-900/30 text-orange-300" },
  { value: "off_duty",  label: "Off Duty",  desc: "Not available â€” assignments will be routed to other team members", color: "border-slate-500 bg-slate-800 text-slate-400" },
];

export default function AvailabilityPage({ user, onBack, onUpdated, onLogout }: Props) {
  const [selected,   setSelected]   = useState(user.availability ?? "available");
  const [submitting, setSubmitting] = useState(false);
  const [error,      setError]      = useState<string | undefined>();
  const [saved,      setSaved]      = useState(false);

  async function handleSave() {
    setSubmitting(true);
    setError(undefined);
    try {
      const res = await updateMyAvailability(selected);
      onUpdated(res.availability);
      setSaved(true);
      setTimeout(() => { setSaved(false); onBack(); }, 1200);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) onLogout();
      else setError(err instanceof ApiError ? err.message : "Failed to update availability.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-900">
      <header className="bg-slate-800 text-white sticky top-0 z-10 border-b border-slate-700">
        <div className="max-w-2xl mx-auto px-5 py-3 flex items-center gap-3">
          <button onClick={onBack} className="text-slate-300 hover:text-white text-sm">â† Back</button>
          <h1 className="font-semibold text-sm text-white">Update Availability</h1>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-5 py-6 space-y-4">
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
          <p className="text-xs text-slate-400 mb-1">Team</p>
          <p className="text-sm font-semibold text-white capitalize">{user.team?.replace("_", " ") ?? "â€”"}</p>
          <p className="text-xs text-slate-500 mt-0.5 capitalize">{user.teamSpecialization}</p>
        </div>

        <div className="space-y-3">
          {OPTIONS.map((opt) => (
            <button key={opt.value} onClick={() => setSelected(opt.value)}
              className={`w-full text-left p-4 rounded-xl border-2 transition-colors ${
                selected === opt.value ? opt.color : "border-slate-700 bg-slate-800 text-slate-300"
              }`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-sm">{opt.label}</p>
                  <p className="text-xs opacity-80 mt-0.5">{opt.desc}</p>
                </div>
                {selected === opt.value && <span className="text-lg">âœ“</span>}
              </div>
            </button>
          ))}
        </div>

        {error && <p className="text-sm text-red-400 bg-red-900/30 border border-red-700 rounded-xl px-4 py-3">{error}</p>}

        <button onClick={handleSave} disabled={submitting || saved}
          className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold rounded-xl text-sm transition-colors"
        >
          {saved ? "âœ… Saved!" : submitting ? "Savingâ€¦" : "Save Availability"}
        </button>
      </main>
    </div>
  );
}

