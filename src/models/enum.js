export const CopyStatus = Object.freeze({
  AVAILABLE: "AVAILABLE",
  RESERVED: "RESERVED",
  BORROWED: "BORROWED",
});

export const MemberStatus = Object.freeze({
  ACTIVE: "ACTIVE",
  PENDING_SUSPENSION: "PENDING_SUSPENSION",
  SUSPENDED: "SUSPENDED",
});

export const LoanStatus = Object.freeze({
  PENDING: "PENDING",
  CONFIRMED: "CONFIRMED",
  REJECTED: "REJECTED",
  RETURNED: "RETURNED",
  OVERDUE: "OVERDUE",
});
