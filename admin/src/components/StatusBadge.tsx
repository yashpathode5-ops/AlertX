import React from "react";

const configs: Record<string, { label: string; bg: string; text: string }> = {
  Active:   { label: "Active",   bg: "bg-green-100", text: "text-green-700" },
  Updated:  { label: "Updated",  bg: "bg-blue-100",  text: "text-blue-700" },
  Resolved: { label: "Resolved", bg: "bg-gray-100",  text: "text-gray-500" },
};

export default function StatusBadge({ status }: { status: string }) {
  const c = configs[status] ?? configs["Active"];
  return (
    <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${c.bg} ${c.text}`}>
      {c.label}
    </span>
  );
}
