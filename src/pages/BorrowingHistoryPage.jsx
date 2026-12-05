import React from "react";
import { useLibrary } from "../context/LibraryContext";
import StatusBadge from "../components/StatusBadge";

export default function BorrowingHistoryPage() {
  const { state } = useLibrary();
  const loans = state.loans.filter((l) => l.memberId === state.activeMemberId);

  const findBookTitle = (copyId) =>
    state.books.find((b) => b.copies.some((c) => c.copyId === copyId))?.title || "Unknown";

  return (
    <>
      <h1 style={{ marginBottom: "1rem" }}>Borrowing History</h1>
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Loan ID</th><th>Book</th><th>Handled By (0..1)</th><th>Issue Date</th><th>Due Date</th><th>Return Date</th><th>Status</th><th>Fine</th></tr>
          </thead>
          <tbody>
            {loans.map((loan) => (
              <tr key={loan.loanId}>
                <td>{loan.loanId}</td>
                <td>{findBookTitle(loan.copyId)}</td>
                <td>{loan.librarianId || "Unassigned (0)"}</td>
                <td>{loan.issueDate || "—"}</td>
                <td>{loan.dueDate || "—"}</td>
                <td>{loan.returnDate || "—"}</td>
                <td><StatusBadge status={loan.status} /></td>
                <td>{loan.fine ? `$${loan.fine.amount.toFixed(2)}` : "$0.00"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
