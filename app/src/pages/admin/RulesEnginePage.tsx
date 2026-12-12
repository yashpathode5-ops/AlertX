import React, { useState, useEffect, useCallback } from "react";
import {
  listRules, createRule, updateRule, deleteRule,
  ApiError, type RuleItem, type RuleCreatePayload,
} from "../../api";

const INCIDENT_TYPES = ["fire", "medical", "security", "weather", "evacuation", "infrastructure"];
const SEVERITIES     = ["Critical", "High", "Medium", "Informational"];
const ZONES          = ["campus-wide", "lab-block", "library", "hostel-a", "admin-block"];

const KNOWN_TEAMS   = ["fire_team", "medical_team", "security_team", "admin_team"];
const KNOWN_ACTIONS = [
  "evacuate", "escalate", "notify_fire_department", "lockdown_campus", "notify_police",
  "dispatch_ambulance", "call_hospital", "clear_access_path", "monitor_cctv",
  "increase_patrol", "weather_advisory", "full_evacuation", "muster_roll",
  "notify_wardens", "isolate_affected_area", "notify_maintenance",
];

interface Props {
  onBack: () => void;
  onLogout: () => void;
}

type Mode = "list" | "create" | "edit";

const emptyForm = (): RuleCreatePayload => ({
  name: "", incident_type: "", severity: null, zone: null,
  teams: [], actions: [], priority: 100, is_active: true,
});

export default function RulesEnginePage({ onBack, onLogout }: Props) {
  const [mode,       setMode]       = useState<Mode>("list");
  const [rules,      setRules]      = useState<RuleItem[]>([]);
  const [loading,    setLoading]    = useState(true);
  const [error,      setError]      = useState<string | undefined>();
  const [form,       setForm]       = useState<RuleCreatePayload>(emptyForm());
  const [editId,     setEditId]     = useState<number | null>(null);
  const [saving,     setSaving]     = useState(false);
  const [saveError,  setSaveError]  = useState<string | undefined>();
  const [deleting,   setDeleting]   = useState<number | null>(null);

  const fetchRules = useCallback(async () => {
    try {
      setRules(await listRules());
      setError(undefined);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) onLogout();
      else setError("Could not load rules.");
    } finally {
      setLoading(false);
    }
  }, [onLogout]);

  useEffect(() => { fetchRules(); }, [fetchRules]);

  function startCreate() {
    setForm(emptyForm());
    setEditId(null);
    setSaveError(undefined);
    setMode("create");
  }

  function startEdit(rule: RuleItem) {
    setForm({
      name: rule.name, incident_type: rule.incidentType,
      severity: rule.severity, zone: rule.zone,
      teams: [...rule.teams], actions: [...rule.actions],
      priority: rule.priority, is_active: rule.isActive,
    });
    setEditId(rule.id);
    setSaveError(undefined);
    setMode("edit");
  }

  async function handleSave() {
    if (!form.name.trim())         { setSaveError("Name is required."); return; }
    if (!form.incident_type)       { setSaveError("Incident type is required."); return; }
    if (form.teams.length === 0 && form.actions.length === 0) {
      setSaveError("At least one team or action is required."); return;
    }
    setSaveError(undefined);
    setSaving(true);
    try {
      if (mode === "edit" && editId !== null) {
        const updated = await updateRule(editId, form);
        setRules((prev) => prev.map((r) => r.id === editId ? updated : r));
      } else {
        const created = await createRule(form);
        setRules((prev) => [created, ...prev]);
      }
      setMode("list");
    } catch (err) {
      setSaveError(err instanceof ApiError ? err.message : "Failed to save rule.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(ruleId: number) {
    setDeleting(ruleId);
    try {
      await deleteRule(ruleId);
      setRules((prev) => prev.map((r) => r.id === ruleId ? { ...r, isActive: false } : r));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to delete rule.");
    } finally {
      setDeleting(null);
    }
  }

  function toggleItem(list: string[], item: string, setter: (v: string[]) => void) {
    setter(list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
  }

  // ── List view ──────────────────────────────────────────────────────────────
  if (mode === "list") {
    return (
      <div className="min-h-screen bg-slate-100">
        <header className="bg-slate-800 text-white sticky top-0 z-10">
          <div className="max-w-5xl mx-auto px-6 py-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button onClick={onBack} className="text-slate-300 hover:text-white text-sm">← Back</button>
              <span className="text-slate-500">/</span>
              <h1 className="font-semibold text-sm">Dispatch Rules Engine</h1>
            </div>
            <button onClick={startCreate}
              className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-3 py-1.5 rounded-lg"
            >
              + New Rule
            </button>
          </div>
        </header>

        <main className="max-w-5xl mx-auto px-6 py-6 space-y-4">
          {error && <div className="bg-red-50 border border-red-300 text-red-700 rounded-xl px-4 py-3 text-sm">{error}</div>}

          <div className="bg-blue-50 border border-blue-200 rounded-xl px-4 py-3 text-xs text-blue-800">
            <strong>How the rules engine works:</strong> When an alert is created, all active rules whose
            incident type, severity and zone conditions match are collected. Their teams and actions are
            merged (duplicates removed) and auto-dispatched. All matching rules fire — not just the first one.
          </div>

          {loading ? (
            <div className="space-y-2">{[1,2,3].map((i) => <div key={i} className="h-24 bg-white rounded-xl border border-slate-200 animate-pulse" />)}</div>
          ) : rules.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-xl border border-slate-200 text-slate-400">
              <p className="text-4xl mb-3">⚙️</p>
              <p className="font-medium">No rules defined yet</p>
              <button onClick={startCreate} className="mt-3 text-sm text-blue-600 font-semibold underline">Create the first rule</button>
            </div>
          ) : (
            <div className="space-y-3">
              {rules.map((rule) => (
                <div key={rule.id} className={`bg-white rounded-xl border border-slate-200 p-4 ${!rule.isActive ? "opacity-50" : ""}`}>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1.5">
                        <span className="font-semibold text-slate-800 text-sm">{rule.name}</span>
                        {!rule.isActive && <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full">Inactive</span>}
                        <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">Priority {rule.priority}</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5 text-xs mb-2">
                        <span className="bg-orange-100 text-orange-800 px-2 py-0.5 rounded">Type: {rule.incidentType}</span>
                        {rule.severity && <span className="bg-yellow-100 text-yellow-800 px-2 py-0.5 rounded">Severity: {rule.severity}</span>}
                        {rule.zone && <span className="bg-blue-100 text-blue-800 px-2 py-0.5 rounded">Zone: {rule.zone}</span>}
                        {!rule.severity && <span className="bg-slate-100 text-slate-500 px-2 py-0.5 rounded">Any severity</span>}
                        {!rule.zone && <span className="bg-slate-100 text-slate-500 px-2 py-0.5 rounded">Any zone</span>}
                      </div>
                      <div className="text-xs text-slate-600">
                        <span className="font-medium">Teams:</span> {rule.teams.join(", ") || "none"} ·{" "}
                        <span className="font-medium">Actions:</span> {rule.actions.join(", ") || "none"}
                      </div>
                    </div>
                    <div className="flex gap-2 flex-shrink-0">
                      <button onClick={() => startEdit(rule)}
                        className="text-xs px-3 py-1.5 border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50"
                      >
                        Edit
                      </button>
                      {rule.isActive && (
                        <button onClick={() => handleDelete(rule.id)} disabled={deleting === rule.id}
                          className="text-xs px-3 py-1.5 border border-red-200 rounded-lg text-red-600 hover:bg-red-50 disabled:opacity-50"
                        >
                          {deleting === rule.id ? "…" : "Disable"}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>
    );
  }

  // ── Create / Edit form ─────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-slate-100">
      <header className="bg-slate-800 text-white sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-6 py-3 flex items-center gap-3">
          <button onClick={() => setMode("list")} className="text-slate-300 hover:text-white text-sm">← Rules</button>
          <span className="text-slate-500">/</span>
          <h1 className="font-semibold text-sm">{mode === "edit" ? "Edit Rule" : "New Rule"}</h1>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-6 py-6 space-y-4">
        {saveError && <div className="bg-red-50 border border-red-300 text-red-700 rounded-xl px-4 py-3 text-sm">{saveError}</div>}

        {/* Name & priority */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Rule Name <span className="text-red-500">*</span></label>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Fire – Critical (any zone)"
              className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-slate-500"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Priority (lower = higher priority)</label>
            <input type="number" min={1} max={999} value={form.priority}
              onChange={(e) => setForm({ ...form, priority: Number(e.target.value) })}
              className="w-32 px-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-slate-500"
            />
          </div>
          <div className="flex items-center gap-2">
            <input type="checkbox" id="is_active" checked={form.is_active}
              onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
              className="accent-slate-700"
            />
            <label htmlFor="is_active" className="text-sm text-slate-700">Active (rule will be evaluated)</label>
          </div>
        </div>

        {/* Conditions */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <h2 className="text-sm font-semibold text-slate-700">Matching Conditions</h2>
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Incident Type <span className="text-red-500">*</span></label>
            <div className="flex flex-wrap gap-2">
              {INCIDENT_TYPES.map((t) => (
                <button key={t} type="button" onClick={() => setForm({ ...form, incident_type: t })}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border-2 capitalize transition-colors ${
                    form.incident_type === t ? "border-slate-700 bg-slate-800 text-white" : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Severity (blank = match any)</label>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setForm({ ...form, severity: null })}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border-2 transition-colors ${
                  !form.severity ? "border-slate-700 bg-slate-800 text-white" : "border-slate-200 bg-slate-50 text-slate-700"
                }`}
              >
                Any
              </button>
              {SEVERITIES.map((s) => (
                <button key={s} type="button" onClick={() => setForm({ ...form, severity: s })}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border-2 transition-colors ${
                    form.severity === s ? "border-slate-700 bg-slate-800 text-white" : "border-slate-200 bg-slate-50 text-slate-700"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Zone (blank = match any)</label>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setForm({ ...form, zone: null })}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border-2 transition-colors ${
                  !form.zone ? "border-slate-700 bg-slate-800 text-white" : "border-slate-200 bg-slate-50 text-slate-700"
                }`}
              >
                Any
              </button>
              {ZONES.map((z) => (
                <button key={z} type="button" onClick={() => setForm({ ...form, zone: z })}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border-2 transition-colors ${
                    form.zone === z ? "border-slate-700 bg-slate-800 text-white" : "border-slate-200 bg-slate-50 text-slate-700"
                  }`}
                >
                  {z}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Teams & actions */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <h2 className="text-sm font-semibold text-slate-700">Response: Teams & Actions</h2>
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Response Teams</label>
            <div className="flex flex-wrap gap-2">
              {KNOWN_TEAMS.map((t) => (
                <button key={t} type="button"
                  onClick={() => toggleItem(form.teams, t, (v) => setForm({ ...form, teams: v }))}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium border-2 transition-colors ${
                    form.teams.includes(t) ? "border-blue-500 bg-blue-600 text-white" : "border-slate-200 bg-slate-50 text-slate-700"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Actions</label>
            <div className="flex flex-wrap gap-2">
              {KNOWN_ACTIONS.map((a) => (
                <button key={a} type="button"
                  onClick={() => toggleItem(form.actions, a, (v) => setForm({ ...form, actions: v }))}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium border-2 transition-colors ${
                    form.actions.includes(a) ? "border-green-500 bg-green-600 text-white" : "border-slate-200 bg-slate-50 text-slate-700"
                  }`}
                >
                  {a}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex gap-3 pb-6">
          <button onClick={() => setMode("list")}
            className="flex-1 py-3 border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button onClick={handleSave} disabled={saving}
            className="flex-1 py-3 bg-slate-800 hover:bg-slate-900 disabled:opacity-50 text-white font-bold rounded-xl text-sm transition-colors"
          >
            {saving ? "Saving…" : mode === "edit" ? "Save Changes" : "Create Rule"}
          </button>
        </div>
      </main>
    </div>
  );
}
