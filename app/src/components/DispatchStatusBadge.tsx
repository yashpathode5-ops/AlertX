import React from "react";

const cfg: Record<string, { label: string; bg: string; text: string; border: string }> = {
  assigned:    { label: "Assigned",          bg: "bg-blue-100",   text: "text-blue-800",   border: "border-blue-300" },
  accepted:    { label: "Accepted",          bg: "bg-indigo-100", text: "text-indigo-800", border: "border-indigo-300" },
  responding:  { label: "Responding",        bg: "bg-yellow-100", text: "text-yellow-800", border: "border-yellow-300" },
  arrived:     { label: "Arrived",           bg: "bg-orange-100", text: "text-orange-800", border: "border-orange-300" },
  in_progress: { label: "In Progress",       bg: "bg-purple-100", text: "text-purple-800", border: "border-purple-300" },
  resolved:    { label: "Resolved",          bg: "bg-green-100",  text: "text-green-800",  border: "border-green-300" },
  declined:    { label: "Declined",          bg: "bg-red-100",    text: "text-red-800",    border: "border-red-300" },
  escalated:   { label: "Escalated",         bg: "bg-rose-100",   text: "text-rose-800",   border: "border-rose-300" },
};

export default function DispatchStatusBadge({ status }: { status: string }) {
  const c = cfg[status] ?? { label: status, bg: "bg-slate-100", text: "text-slate-700", border: "border-slate-300" };
  return (
    <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold border ${c.bg} ${c.text} ${c.border}`}>
      {c.label}
    </span>
  );
}
