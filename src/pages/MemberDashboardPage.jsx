import React from "react";
import { useLibrary } from "../context/LibraryContext";
import { LoanStatus } from "../models/domain";
import StatusBadge from "../components/StatusBadge";

const MemberDashboardPage = () => {
  const { state, returnLoan } = useLibrary();

  const member = state.members.find((m) => m.id === state.activeMemberId);
  const memberLoans = state.loans.filter((loan) => loan.memberId === state.activeMemberId);

  const visibleLoans = memberLoans.filter((loan) =>
    [LoanStatus.PENDING, LoanStatus.CONFIRMED, LoanStatus.OVERDUE].includes(loan.status)
  );

  const getBookTitle = (copyId) => {
    const book = state.books.find((b) => b.copies.some((c) => c.copyId === copyId));
    return book ? book.title : "Unknown Book";
  };

  if (!member) {
    return (
      <section className="card">
        <p style={{ color: "var(--muted)" }}>Active member profile not found.</p>
      </section>
    );
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Member Dashboard</h1>
          <p style={{ color: "var(--muted)", fontSize: "0.88rem" }}>
            Account standing and current borrowing activity.
          </p>
        </div>
        <StatusBadge status={member.status} />
      </div>

      <section className="card" style={{ marginBottom: "1.75rem" }}>
        <h2 style={{ marginBottom: "0.85rem" }}>Member Profile</h2>
        <div className="grid">
          <div>
            <p style={{ color: "var(--muted)", fontSize: "0.82rem" }}>Name</p>
            <strong>{member.name}</strong>
          </div>
          <div>
            <p style={{ color: "var(--muted)", fontSize: "0.82rem" }}>Username</p>
            <strong>@{member.username}</strong>
          </div>
          <div>
            <p style={{ color: "var(--muted)", fontSize: "0.82rem" }}>Email</p>
            <strong>{member.email}</strong>
          </div>
          <div>
            <p style={{ color: "var(--muted)", fontSize: "0.82rem" }}>Account Status</p>
            <div style={{ marginTop: "0.2rem" }}>
              <StatusBadge status={member.status} />
            </div>
          </div>
        </div>
      </section>

      <h2 style={{ marginBottom: "0.75rem" }}>Active &amp; Pending Loans</h2>
      <div className="table-wrap">
        {visibleLoans.length === 0 ? (
          <div style={{ padding: "1.25rem", color: "var(--muted)" }}>
            No active, pending, or overdue loans found.
          </div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Loan ID</th>
                <th>Book Title</th>
                <th>Copy ID</th>
                <th>Issue Date</th>
                <th>Due Date</th>
                <th>Loan Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {visibleLoans.map((loan) => {
                const canReturn =
                  loan.status === LoanStatus.CONFIRMED || loan.status === LoanStatus.OVERDUE;

                return (
                  <tr key={loan.loanId}>
                    <td>
                      <strong>{loan.loanId}</strong>
                    </td>
                    <td>{getBookTitle(loan.copyId)}</td>
                    <td>#{loan.copyId}</td>
                    <td>{loan.issueDate || "—"}</td>
                    <td>{loan.dueDate || "—"}</td>
                    <td>
                      <StatusBadge status={loan.status} />
                    </td>
                    <td>
                      {canReturn ? (
                        <button
                          type="button"
                          className={`btn btn-sm ${
                            loan.status === LoanStatus.OVERDUE ? "btn-danger" : ""
                          }`}
                          onClick={() => returnLoan(loan.loanId)}
                        >
                          {loan.status === LoanStatus.OVERDUE ? "Return (Overdue)" : "Return"}
                        </button>
                      ) : (
                        <span style={{ color: "var(--muted)", fontSize: "0.84rem" }}>
                          Awaiting Librarian
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
};

export default MemberDashboardPage;
