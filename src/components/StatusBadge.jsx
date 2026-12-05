import React from "react";

const BADGE_MAP = {
  AVAILABLE: "badge-green",
  ACTIVE: "badge-green",
  RETURNED: "badge-green",
  CONFIRMED: "badge-blue",
  RESERVED: "badge-yellow",
  PENDING: "badge-yellow",
  PENDING_SUSPENSION: "badge-yellow",
  BORROWED: "badge-red",
  OVERDUE: "badge-red",
  REJECTED: "badge-red",
  SUSPENDED: "badge-red",
};

export default function StatusBadge({ status }) {
  return <span className={`badge ${BADGE_MAP[status] || "badge-blue"}`}>{status}</span>;
}
