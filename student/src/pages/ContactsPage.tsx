import React from "react";

interface Contact { name: string; number: string; }

interface Props {
  contacts: Contact[];
  onBack: () => void;
}

export default function ContactsPage({ contacts, onBack }: Props) {
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-lg mx-auto px-4 py-3 flex items-center gap-3">
          <button onClick={onBack} className="text-slate-500 hover:text-slate-800 text-sm" aria-label="Back">
            ← Back
          </button>
          <h1 className="font-bold text-slate-800">Emergency Contacts</h1>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 py-5 space-y-3">
        <p className="text-sm text-slate-500 mb-4">
          Use these numbers only during a campus emergency. These are demonstration contacts.
        </p>
        {contacts.map((c, i) => (
          <div key={i} className="bg-white rounded-xl border border-slate-200 p-4 flex items-center justify-between">
            <div>
              <p className="font-semibold text-slate-800 text-sm">{c.name}</p>
              <p className="text-xs text-slate-500 mt-0.5">Emergency line</p>
            </div>
            <a
              href={`tel:${c.number}`}
              className="inline-flex items-center gap-1 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
              aria-label={`Call ${c.name}`}
            >
              📞 {c.number}
            </a>
          </div>
        ))}
      </main>
    </div>
  );
}
