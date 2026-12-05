import React, { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { FINE_RATE_PER_DAY, useLibrary } from "../context/LibraryContext";
import { LoanStatus } from "../models/domain";

export default function ReturnBookPage() {
  const { state, returnLoan } = useLibrary();
  const [searchParams] = useSearchParams();
  const returnable = state.loans.filter((l) => l.status === LoanStatus.CONFIRMED);
  const [selectedLoanId, setSelectedLoanId] = useState(searchParams.get("loanId") || "");

  useEffect(() => {
    if (!selectedLoanId && returnable.length > 0) {
      setSelectedLoanId(returnable[0].loanId);
    }
  }, [returnable, selectedLoanId]);

  const findBookTitle = (copyId) =>
    state.books.find((b) => b.copies.some((c) => c.copyId === copyId))?.title || "Unknown";

  return (
    <>
      <h1 style={{ marginBottom: "1rem" }}>Return a Borrowed Book</h1>
      <div className="card">
        {returnable.length === 0 ? (
          <p>No currently borrowed books awaiting return.</p>
        ) : (
          <>
            <p style={{ color: "var(--muted)", marginBottom: "1rem" }}>
              Select an active loan below. Returning after the due date automatically applies an overdue fine (${FINE_RATE_PER_DAY.toFixed(2)}/day).
            </p>
            <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", alignItems: "center" }}>
              <select value={selectedLoanId} onChange={(e) => setSelectedLoanId(e.target.value)}>
                {returnable.map((l) => (
                  <option key={l.loanId} value={l.loanId}>
                    {l.loanId} — {findBookTitle(l.copyId)} (Due: {l.dueDate})
                  </option>
                ))}
              </select>
              <button className="btn btn-success" onClick={() => returnLoan(selectedLoanId)}>
                Complete Return
              </button>
            </div>
          </>
        )}
      </div>
    </>
  );
}
