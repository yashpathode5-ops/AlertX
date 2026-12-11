import React, { useState } from "react";

const ZONES = ["campus-wide", "lab-block", "library", "hostel-a", "admin-block"];
const SEVERITIES = ["Critical", "High", "Medium", "Informational"];
const TEMPLATES = {
  "": null,
  fire: {
    title: "Fire Alarm",
    message: "Smoke or fire detected on campus.",
    instructions: "Evacuate immediately using the nearest stairs. Do NOT use elevators. Assemble at the designated assembly point.",
  },
  medical: {
    title: "Medical Emergency",
    message: "A medical emergency has been reported on campus.",
    instructions: "Clear the area and call campus medical immediately. Do not move the patient unless directed.",
  },
  weather: {
    title: "Severe Weather Advisory",
    message: "Severe weather conditions expected on campus.",
    instructions: "Stay indoors away from windows. Avoid open areas until the advisory is lifted.",
  },
};

interface Props {
  onSubmit: (alert: { title: string; message: string; instructions: string; severity: string; zones: string[]; incident_type: string }) => void;
  onCancel: () => void;
}

export default function CreateAlertPage({ onSubmit, onCancel }: Props) {
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [instructions, setInstructions] = useState("");
  const [severity, setSeverity] = useState("High");
  const [zones, setZones] = useState<string[]>(["campus-wide"]);
  const [template, setTemplate] = useState("");
  const [submitted, setSubmitted] = useState(false);

  function applyTemplate(key: string) {
    setTemplate(key);
    const t = TEMPLATES[key as keyof typeof TEMPLATES];
    if (t) {
      setTitle(t.title);
      setMessage(t.message);
      setInstructions(t.instructions);
    }
  }

  function toggleZone(z: string) {
    setZones((prev) =>
      prev.includes(z) ? prev.filter((x) => x !== z) : [...prev, z]
    );
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (zones.length === 0) return;
    setSubmitted(true);
    // Map template key to backend incident_type; default to "fire" for custom
    const incidentTypeMap: Record<string, string> = {
      fire: "fire", medical: "medical", weather: "weather", "": "fire",
    };
    onSubmit({ title, message, instructions, severity, zones, incident_type: incidentTypeMap[template] ?? "fire" });
  }

  const severityColors: Record<string, string> = {
    Critical: "border-red-500 bg-red-50 text-red-800",
    High: "border-orange-500 bg-orange-50 text-orange-800",
    Medium: "border-yellow-500 bg-yellow-50 text-yellow-800",
    Informational: "border-blue-500 bg-blue-50 text-blue-800",
  };

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={onCancel} className="text-slate-500 hover:text-slate-800 text-sm">← Back</button>
            <h1 className="font-bold text-slate-800 text-lg">Create Alert</h1>
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-6 py-6">
        {/* Template picker */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 mb-5">
          <h2 className="text-sm font-semibold text-slate-700 mb-3">Quick Templates</h2>
          <div className="flex gap-2 flex-wrap">
            {[["", "Custom"], ["fire", "🔥 Fire"], ["medical", "🏥 Medical"], ["weather", "🌧 Weather"]].map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => applyTemplate(key)}
                className={`px-3 py-1.5 rounded-lg text-sm border transition-colors ${
                  template === key
                    ? "border-slate-700 bg-slate-800 text-white"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Severity */}
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h2 className="text-sm font-semibold text-slate-700 mb-3">Severity</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {SEVERITIES.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSeverity(s)}
                  className={`py-2 px-3 rounded-lg text-sm font-medium border-2 transition-colors ${
                    severity === s
                      ? severityColors[s]
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* Title / message / instructions */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div>
              <label htmlFor="title" className="block text-sm font-semibold text-slate-700 mb-1">
                Title <span className="text-red-500">*</span>
              </label>
              <input
                id="title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Fire Alarm in Lab Block"
                className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-slate-500"
              />
            </div>
            <div>
              <label htmlFor="message" className="block text-sm font-semibold text-slate-700 mb-1">
                Situation summary <span className="text-red-500">*</span>
              </label>
              <textarea
                id="message"
                required
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Briefly describe what is happening."
                className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-slate-500 resize-none"
              />
            </div>
            <div>
              <label htmlFor="instructions" className="block text-sm font-semibold text-slate-700 mb-1">
                Instructions <span className="text-red-500">*</span>
              </label>
              <textarea
                id="instructions"
                required
                rows={3}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="Tell students exactly what to do right now."
                className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-slate-500 resize-none"
              />
            </div>
          </div>

          {/* Zones */}
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h2 className="text-sm font-semibold text-slate-700 mb-1">Target zones <span className="text-red-500">*</span></h2>
            <p className="text-xs text-slate-400 mb-3">Only students in selected zones will see this alert.</p>
            <div className="flex flex-wrap gap-2">
              {ZONES.map((z) => (
                <button
                  key={z}
                  type="button"
                  onClick={() => toggleZone(z)}
                  className={`px-3 py-1.5 rounded-full text-sm border-2 transition-colors ${
                    zones.includes(z)
                      ? "border-slate-700 bg-slate-800 text-white"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {z}
                </button>
              ))}
            </div>
            {zones.length === 0 && (
              <p className="text-xs text-red-500 mt-2">Select at least one zone.</p>
            )}
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={submitted || zones.length === 0}
            className="w-full py-3.5 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-bold rounded-xl text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
          >
            {submitted ? "Publishing…" : "🚀 Publish Alert"}
          </button>
        </form>
      </main>
    </div>
  );
}
