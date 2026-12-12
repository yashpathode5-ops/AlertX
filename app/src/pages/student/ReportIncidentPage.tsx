import React, { useState, useRef } from "react";
import { submitReport, ApiError } from "../../api";

const INCIDENT_TYPES = [
  { value: "fire",           label: "🔥 Fire" },
  { value: "medical",        label: "🏥 Medical Emergency" },
  { value: "security",       label: "🔒 Security Threat" },
  { value: "infrastructure", label: "⚡ Infrastructure Issue" },
  { value: "evacuation",     label: "🚪 Evacuation" },
  { value: "weather",        label: "🌧 Weather" },
];

const ZONES = [
  "campus-wide",
  "lab-block",
  "library",
  "hostel-a",
  "admin-block",
];

interface Props {
  onSuccess: () => void;
  onBack: () => void;
}

export default function ReportIncidentPage({ onSuccess, onBack }: Props) {
  const [incidentType, setIncidentType] = useState("");
  const [zone,         setZone]         = useState("");
  const [description,  setDescription]  = useState("");
  const [contact,      setContact]      = useState("");
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [submitting,   setSubmitting]   = useState(false);
  const [error,        setError]        = useState<string | undefined>();
  const [success,      setSuccess]      = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  function handlePhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setError("Photo must be under 5 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setPhotoPreview(reader.result as string);
    reader.readAsDataURL(file);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!incidentType) { setError("Please select an incident type."); return; }
    if (!zone)         { setError("Please select a location."); return; }
    if (description.trim().length < 10) { setError("Description must be at least 10 characters."); return; }

    setError(undefined);
    setSubmitting(true);
    try {
      await submitReport({
        incident_type: incidentType,
        zone,
        description: description.trim(),
        ...(contact.trim() ? { contact: contact.trim() } : {}),
        ...(photoPreview    ? { photo_data_url: photoPreview } : {}),
      });
      setSuccess(true);
      setTimeout(onSuccess, 1800);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to submit report. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (success) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center px-6 text-center">
        <div className="text-5xl mb-4">✅</div>
        <h2 className="text-xl font-bold text-slate-900 mb-2">Report Submitted</h2>
        <p className="text-sm text-slate-500">Your report has been received. Campus safety team will review it shortly.</p>
        <p className="text-xs text-slate-400 mt-3">Returning to dashboard…</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-lg mx-auto px-4 py-3 flex items-center gap-3">
          <button onClick={onBack} className="text-slate-500 hover:text-slate-800 text-sm">← Back</button>
          <h1 className="font-bold text-slate-800">Report Emergency</h1>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 py-5">
        <div className="bg-amber-50 border border-amber-300 rounded-xl px-4 py-3 mb-5 text-sm text-amber-800">
          <span className="font-semibold">⚠ For life-threatening emergencies</span> call campus security immediately at <a href="tel:000-000-0001" className="underline font-medium">000-000-0001</a> before filing a report.
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">

          {/* Incident type */}
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <label className="block text-sm font-semibold text-slate-700 mb-3">
              Incident Category <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              {INCIDENT_TYPES.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setIncidentType(t.value)}
                  className={`text-left px-3 py-2.5 rounded-lg border-2 text-sm font-medium transition-colors ${
                    incidentType === t.value
                      ? "border-red-500 bg-red-50 text-red-800"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Zone */}
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <label htmlFor="zone" className="block text-sm font-semibold text-slate-700 mb-2">
              Incident Location <span className="text-red-500">*</span>
            </label>
            <select
              id="zone"
              value={zone}
              onChange={(e) => setZone(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-red-500"
            >
              <option value="">Select location…</option>
              {ZONES.map((z) => (
                <option key={z} value={z}>{z}</option>
              ))}
            </select>
          </div>

          {/* Description */}
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <label htmlFor="desc" className="block text-sm font-semibold text-slate-700 mb-2">
              Description <span className="text-red-500">*</span>
            </label>
            <textarea
              id="desc"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what you observed in detail — what happened, how many people are affected, any visible danger…"
              className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-red-500 resize-none"
            />
            <p className={`text-xs mt-1 ${description.length < 10 ? "text-slate-400" : "text-green-600"}`}>
              {description.length}/10 characters minimum
            </p>
          </div>

          {/* Photo */}
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              Photo <span className="text-slate-400 font-normal">(optional)</span>
            </label>
            {photoPreview ? (
              <div className="relative">
                <img src={photoPreview} alt="Incident photo preview" className="w-full max-h-48 object-cover rounded-lg border border-slate-200" />
                <button
                  type="button"
                  onClick={() => { setPhotoPreview(null); if (fileRef.current) fileRef.current.value = ""; }}
                  className="absolute top-2 right-2 bg-black/60 hover:bg-black/80 text-white rounded-full w-7 h-7 flex items-center justify-center text-sm"
                  aria-label="Remove photo"
                >
                  ✕
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="w-full border-2 border-dashed border-slate-300 hover:border-slate-400 rounded-lg py-6 text-slate-500 text-sm flex flex-col items-center gap-1 transition-colors"
              >
                <span className="text-2xl">📷</span>
                <span>Tap to attach a photo</span>
                <span className="text-xs text-slate-400">JPG, PNG or WEBP · max 5 MB</span>
              </button>
            )}
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={handlePhoto}
            />
          </div>

          {/* Contact */}
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <label htmlFor="contact" className="block text-sm font-semibold text-slate-700 mb-2">
              Your contact number <span className="text-slate-400 font-normal">(optional)</span>
            </label>
            <input
              id="contact"
              type="tel"
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="e.g. 9876543210"
              className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
            />
            <p className="text-xs text-slate-400 mt-1">Only visible to campus safety admins.</p>
          </div>

          {error && (
            <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-3">{error}</p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-bold rounded-xl text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
          >
            {submitting ? "Submitting…" : "🚨 Submit Emergency Report"}
          </button>
        </form>
      </main>
    </div>
  );
}
