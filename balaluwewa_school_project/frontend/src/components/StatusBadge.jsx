import React from "react";

const STATUS_MAP = {
  present: { cls: "badge-emerald", label: "Present" },
  absent: { cls: "badge-danger", label: "Absent" },
  late: { cls: "badge-warning", label: "Late" },
  excused: { cls: "badge-info", label: "Excused" },
  approved: { cls: "badge-emerald", label: "Approved" },
  active: { cls: "badge-emerald", label: "Active" },
  pending: { cls: "badge-warning", label: "Pending" },
  inactive: { cls: "badge-slate", label: "Inactive" },
  function: { cls: "badge-gold", label: "Special Function" },
  sports: { cls: "badge-indigo", label: "Sports Meet" },
  announcement: { cls: "badge-info", label: "Announcement" },
  principal: { cls: "badge-gold", label: "Principal" },
  teacher: { cls: "badge-emerald", label: "Teacher" },
  student: { cls: "badge-info", label: "Student" },
  parent: { cls: "badge-indigo", label: "Parent" },
  guest: { cls: "badge-slate", label: "Guest" },
};

export default function StatusBadge({ value, children }) {
  const key = String(value || "").toLowerCase();
  const cfg = STATUS_MAP[key] || { cls: "badge-slate", label: value || "—" };
  return <span className={`badge ${cfg.cls}`}>{children || cfg.label}</span>;
}
