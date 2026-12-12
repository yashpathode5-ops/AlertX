import React from "react";

const cfg: Record<string, { label: string; bg: string; text: string; border: string }> = {
  submitted:               { label: "Submitted",           bg: "bg-blue-100",   text: "text-blue-800",   border: "border-blue-300" },
  under_review:            { label: "Under Review",        bg: "bg-yellow-100", text: "text-yellow-800", border: "border-yellow-300" },
  verified:                { label: "Verified",            bg: "bg-green-100",  text: "text-green-800",  border: "border-green-300" },
  dispatched:              { label: "Dispatched",          bg: "bg-purple-100", text: "text-purple-800", border: "border-purple-300" },
  resolved:                { label: "Resolved",            bg: "bg-gray-100",   text: "text-gray-600",   border: "border-gray-300" },
  rejected:                { label: "Rejected",            bg: "bg-red-100",    text: "text-red-800",    border: "border-red-300" },
  clarification_requested: { label: "Needs Clarification", bg: "bg-amber-100",  text: "text-amber-800",  border: "border-amber-300" },
};

export default function ReportStatusBadge({ status }: { status: string }) {
  const c = cfg[status] ?? { label: status, bg: "bg-slate-100", text: "text-slate-700", border: "border-slate-300" };
  return (
    <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold border ${c.bg} ${c.text} ${c.border}`}>
      {c.label}
    </span>
  );
}
