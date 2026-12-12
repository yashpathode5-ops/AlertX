import React, { useState } from "react";

interface Props {
  onBack: () => void;
}

const PROCEDURES = [
  {
    id: "fire",
    icon: "ðŸ”¥",
    title: "Fire Emergency",
    steps: [
      "Activate the nearest fire alarm pull station.",
      "Call campus security: 000-000-0001.",
      "Evacuate immediately â€” use stairs, never elevators.",
      "Close (do not lock) doors behind you as you leave.",
      "Assemble at the designated assembly point for your building.",
      "Do not re-enter until the all-clear is given by authorities.",
    ],
  },
  {
    id: "medical",
    icon: "ðŸ¥",
    title: "Medical Emergency",
    steps: [
      "Call campus medical room: 000-000-0002.",
      "For life-threatening emergencies call campus security: 000-000-0001.",
      "Keep the person calm and still. Do not move them unless there is immediate danger.",
      "Clear the area and keep a path open for medical responders.",
      "If trained, begin CPR only if the person is unresponsive and not breathing.",
      "Stay with the person until help arrives.",
    ],
  },
  {
    id: "security",
    icon: "ðŸ”’",
    title: "Security Threat",
    steps: [
      "Call campus security immediately: 000-000-0001.",
      "Do not confront the individual â€” your safety is the priority.",
      "If indoors: lock or barricade the door, turn off lights, silence your phone.",
      "Move away from windows and doors and stay low.",
      "Do not leave until you receive an official all-clear.",
      "Cooperate fully with security and police instructions.",
    ],
  },
  {
    id: "weather",
    icon: "ðŸŒ§",
    title: "Severe Weather",
    steps: [
      "Move indoors immediately and away from windows.",
      "Avoid open areas, rooftops, tall trees and metal structures.",
      "All outdoor activities are automatically suspended during a weather advisory.",
      "Monitor AlertX for real-time updates from campus admin.",
      "Do not use lifts during a thunderstorm.",
      "Wait for the official all-clear before resuming outdoor activities.",
    ],
  },
  {
    id: "evacuation",
    icon: "ðŸšª",
    title: "Evacuation",
    steps: [
      "On hearing the evacuation alarm, stop what you are doing immediately.",
      "Take your personal essentials only â€” do not delay.",
      "Follow the green evacuation signs to the nearest exit.",
      "Use stairs only â€” never use elevators during an evacuation.",
      "Assist anyone with mobility difficulties near you.",
      "Report to your zone warden at the assembly point for roll-call.",
    ],
  },
];

const ASSEMBLY_POINTS = [
  { zone: "Lab Block",    location: "Sports Ground â€” Gate 3",        icon: "âš½" },
  { zone: "Library",      location: "Main Lawn â€” North entrance",    icon: "ðŸŒ¿" },
  { zone: "Hostel A",     location: "Hostel A parking area",         icon: "ðŸ…¿ï¸" },
  { zone: "Admin Block",  location: "Front plaza â€” flagpole area",   icon: "ðŸš©" },
  { zone: "Campus-wide",  location: "Sports Ground â€” central field", icon: "ðŸŸ" },
];

const CONTACTS = [
  { name: "Campus Security",    number: "000-000-0001", icon: "ðŸ›¡ï¸", note: "24 Ã— 7 emergency line" },
  { name: "Medical Room",       number: "000-000-0002", icon: "ðŸ¥", note: "On-campus first aid" },
  { name: "Fire Control Room",  number: "000-000-0003", icon: "ðŸ”¥", note: "Fire & evacuation support" },
  { name: "Helpdesk",           number: "000-000-0004", icon: "ðŸ“ž", note: "General campus queries" },
];

type Tab = "procedures" | "assembly" | "contacts";

export default function SafetyInfoPage({ onBack }: Props) {
  const [tab, setTab] = useState<Tab>("procedures");
  const [open, setOpen] = useState<string | null>(null);

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-lg mx-auto px-4 py-3 flex items-center gap-3">
          <button onClick={onBack} className="text-slate-500 hover:text-slate-800 text-sm">â† Back</button>
          <h1 className="font-bold text-slate-800">Safety Information</h1>
        </div>
        <div className="max-w-lg mx-auto px-4 flex border-t border-slate-100">
          {(["procedures", "assembly", "contacts"] as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`flex-1 py-2.5 text-xs font-semibold capitalize transition-colors ${
                tab === t
                  ? "text-red-600 border-b-2 border-red-600"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              {t === "procedures" ? "Procedures" : t === "assembly" ? "Assembly Points" : "Contacts"}
            </button>
          ))}
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 py-4 space-y-3">

        {/* Emergency Procedures */}
        {tab === "procedures" && PROCEDURES.map((p) => {
          const isOpen = open === p.id;
          return (
            <div key={p.id} className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <button
                onClick={() => setOpen(isOpen ? null : p.id)}
                className="w-full flex items-center justify-between px-4 py-3.5 text-left focus:outline-none"
              >
                <div className="flex items-center gap-3">
                  <span className="text-xl" aria-hidden>{p.icon}</span>
                  <span className="font-semibold text-slate-800 text-sm">{p.title}</span>
                </div>
                <span className="text-slate-400">{isOpen ? "âŒƒ" : "âŒ„"}</span>
              </button>
              {isOpen && (
                <ol className="border-t border-slate-100 px-4 pb-4 pt-3 space-y-2">
                  {p.steps.map((step, i) => (
                    <li key={i} className="flex gap-3 text-sm text-slate-700">
                      <span className="flex-shrink-0 w-5 h-5 rounded-full bg-red-100 text-red-700 text-xs font-bold flex items-center justify-center">
                        {i + 1}
                      </span>
                      {step}
                    </li>
                  ))}
                </ol>
              )}
            </div>
          );
        })}

        {/* Assembly Points */}
        {tab === "assembly" && (
          <>
            <p className="text-xs text-slate-500 px-1">
              Go to your zone's assembly point immediately after evacuating. Report to the zone warden for roll-call.
            </p>
            {ASSEMBLY_POINTS.map((a) => (
              <div key={a.zone} className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-4">
                <span className="text-2xl" aria-hidden>{a.icon}</span>
                <div>
                  <p className="font-semibold text-slate-800 text-sm">{a.zone}</p>
                  <p className="text-xs text-slate-500 mt-0.5">ðŸ“ {a.location}</p>
                </div>
              </div>
            ))}
          </>
        )}

        {/* Contacts */}
        {tab === "contacts" && CONTACTS.map((c) => (
          <div key={c.name} className="bg-white rounded-xl border border-slate-200 p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="text-2xl" aria-hidden>{c.icon}</span>
              <div>
                <p className="font-semibold text-slate-800 text-sm">{c.name}</p>
                <p className="text-xs text-slate-500">{c.note}</p>
              </div>
            </div>
            <a
              href={`tel:${c.number}`}
              className="inline-flex items-center gap-1.5 bg-green-600 hover:bg-green-700 text-white px-3 py-2 rounded-lg text-xs font-semibold transition-colors flex-shrink-0"
            >
              ðŸ“ž {c.number}
            </a>
          </div>
        ))}
      </main>
    </div>
  );
}

