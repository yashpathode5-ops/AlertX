import React, { useState } from "react";

const ZONES      = ["campus-wide", "lab-block", "library", "hostel-a", "admin-block"];
const SEVERITIES = ["Critical", "High", "Medium", "Informational"];

const TEMPLATES: Record<string, { title: string; message: string; instructions: string; incident_type: string } | null> = {
  "":       null,
  fire:     { title: "Fire Alarm",            incident_type: "fire",      message: "Smoke or fire detected on campus.",                    instructions: "Evacuate immediately using the nearest stairs. Do NOT use elevators. Assemble at the designated assembly point." },
  medical:  { title: "Medical Emergency",     incident_type: "medical",   message: "A medical emergency has been reported on campus.",     instructions: "Clear the area and call campus medical immediately. Do not move the patient unless directed." },
  weather:  { title: "Severe Weather Advisory", incident_type: "weather", message: "Severe weather conditions expected on campus.",        instructions: "Stay indoors away from windows. Avoid open areas until the advisory is lifted." },
  security: { title: "Security Alert",        incident_type: "security",  message: "A security incident has been reported on campus.",     instructions: "Lock doors, stay inside, await further instructions." },
};

const severityColors: Record<string, string> = {
  Critical:      "border-red-500 bg-red-50 text-red-800",
  High:          "border-orange-500 bg-orange-50 text-orange-800",
  Medium:        "border-yellow-500 bg-yellow-50 text-yellow-800",
  Informational: "border-blue-500 bg-blue-50 text-blue-800",
};

export interface CreateAlertFormData {
  title: string;
  message: string;
  instructions: string;
  severity: string;
  zones: string[];
  incident_type: string;
}

interface Props {
  onSubmit: (data: CreateAlertFormData) => void;
  onCancel: () => void;
  submitting?: boolean;
  error?: string;
}

export default function CreateAlertPage({ onSubmit, onCancel, submitting, error }: Props) {
  const [title,        setTitle]        = useState("");
  const [message,      setMessage]      = useState("");
  const [instructions, setInstructions] = useState("");
  const [severity,     setSeverity]     = useState("High");
  const [zones,        setZones]        = useState<string[]>(["campus-wide"]);
  const [template,     setTemplate]     = useState("");

  function applyTemplate(key: string) {
    setTemplate(key);
    const t = TEMPLATES[key];
    if (t) { setTitle(t.title); setMessage(t.message); setInstructions(t.instructions); }
    else   { setTitle(""); setMessage(""); setInstructions(""); }
  }

  function toggleZone(z: string) {
    setZones((prev) => prev.includes(z) ? prev.filter((x) => x !== z) : [...prev, z]);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (zones.length === 0) return;
    const incidentType = TEMPLATES[template]?.incident_type ?? "fire";
    onSubmit({ title, message, instructions, severity, zones, incident_type: incidentType });
  }

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="bg-slate-800 text-white sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-6 py-3 flex items-center gap-3">
          <button onClick={onCancel} className="text-slate-300 hover:text-white text-sm">← Back</button>
          <h1 className="font-bold text-base">Create Alert</h1>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-6 py-6 space-y-5">
        {error && (
          <div className="bg-red-50 border border-red-300 text-red-700 rounded-xl px-4 py-3 text-sm">{error}</div>
        )}

        {/* Templates */}
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h2 className="text-sm font-semibold text-slate-700 mb-3">Quick Templates</h2>
          <div className="flex gap-2 flex-wrap">
            {Object.entries({ "": "Custom", fire: "🔥 Fire", medical: "🏥 Medical", weather: "🌧 Weather", security: "🔒 Security" }).map(([key, label]) => (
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
                <button key={s} type="button" onClick={() => setSeverity(s)}
                  className={`py-2 px-3 rounded-lg text-sm font-medium border-2 transition-colors ${
                    severity === s ? severityColors[s] : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* Fields */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div>
              <label htmlFor="title" className="block text-sm font-semibold text-slate-700 mb-1">
                Title <span className="text-red-500">*</span>
              </label>
              <input id="title" type="text" required value={title} onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Fire Alarm in Lab Block"
                className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-slate-500" />
            </div>
            <div>
              <label htmlFor="message" className="block text-sm font-semibold text-slate-700 mb-1">
                Situation <span className="text-red-500">*</span>
              </label>
              <textarea id="message" required rows={3} value={message} onChange={(e) => setMessage(e.target.value)}
                placeholder="Briefly describe what is happening."
                className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-slate-500 resize-none" />
            </div>
            <div>
              <label htmlFor="instructions" className="block text-sm font-semibold text-slate-700 mb-1">
                Instructions <span className="text-red-500">*</span>
              </label>
              <textarea id="instructions" required rows={3} value={instructions} onChange={(e) => setInstructions(e.target.value)}
                placeholder="Tell students exactly what to do."
                className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-slate-500 resize-none" />
            </div>
          </div>

          {/* Zones */}
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h2 className="text-sm font-semibold text-slate-700 mb-1">Target Zones <span className="text-red-500">*</span></h2>
            <p className="text-xs text-slate-400 mb-3">Only students in selected zones will see this alert.</p>
            <div className="flex flex-wrap gap-2">
              {ZONES.map((z) => (
                <button key={z} type="button" onClick={() => toggleZone(z)}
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
            {zones.length === 0 && <p className="text-xs text-red-500 mt-2">Select at least one zone.</p>}
          </div>

          <button
            type="submit"
            disabled={submitting || zones.length === 0}
            className="w-full py-3.5 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-bold rounded-xl text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
          >
            {submitting ? "Publishing…" : "🚀 Publish Alert"}
          </button>
        </form>
      </main>
    </div>
  );
}
