import React from "react";

const cfg: Record<string, { label: string; icon: string; bg: string; text: string; border: string }> = {
  Critical:      { label: "Critical", icon: "🔴", bg: "bg-red-100",    text: "text-red-800",    border: "border-red-300" },
  High:          { label: "High",     icon: "🟠", bg: "bg-orange-100", text: "text-orange-800", border: "border-orange-300" },
  Medium:        { label: "Medium",   icon: "🟡", bg: "bg-yellow-100", text: "text-yellow-800", border: "border-yellow-300" },
  Informational: { label: "Info",     icon: "🔵", bg: "bg-blue-100",   text: "text-blue-800",   border: "border-blue-300" },
};

export default function SeverityBadge({ severity }: { severity: string }) {
  const c = cfg[severity] ?? cfg["Informational"];
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border ${c.bg} ${c.text} ${c.border}`}>
      <span aria-hidden>{c.icon}</span>
      <span>{c.label}</span>
    </span>
  );
}
