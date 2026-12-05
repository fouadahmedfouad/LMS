import React, { useState } from "react";
import { useLibrary } from "../context/LibraryContext";
import { CopyStatus, LoanStatus, MemberStatus } from "../models/domain";
import StatusBadge from "../components/StatusBadge";

export default function LibrarianDashboardPage() {
  const {
    state,
    confirmLoan,
    rejectLoan,
    applyFine,
    addBook,
    removeBook,
    addCopyToBook,
    removeBookCopy,
    updateMemberStatus,
  } = useLibrary();

  const [fineAmounts, setFineAmounts] = useState({});
  const [copyAddCounts, setCopyAddCounts] = useState({});
  const [selectedBadCopies, setSelectedBadCopies] = useState({});
  const [form, setForm] = useState({
    title: "",
    author: "",
    isbn: "",
    category: "",
    copiesCount: 1,
  });

  const totalCopies = state.books.reduce((sum, b) => sum + b.copies.length, 0);
  const availableCopies = state.books.reduce(
    (sum, b) => sum + b.copies.filter((c) => c.status === CopyStatus.AVAILABLE).length,
    0
  );
  const overdueCount = state.loans.filter((l) => l.status === LoanStatus.OVERDUE).length;

  const handleAddBook = (e) => {
    e.preventDefault();
    const ok = addBook({
      ...form,
      copiesCount: Number(form.copiesCount),
    });
    if (ok) {
      setForm({ title: "", author: "", isbn: "", category: "", copiesCount: 1 });
    }
  };

  const handleAddCopies = (bookId) => {
    const count = Number(copyAddCounts[bookId] ?? 1);
    const ok = addCopyToBook(bookId, count);
    if (ok) {
      setCopyAddCounts((prev) => ({ ...prev, [bookId]: 1 }));
    }
  };

  const handleRemoveBadCopy = (bookId, removableCopies) => {
    const chosenId = Number(selectedBadCopies[bookId] ?? removableCopies[0]?.copyId);
    if (!chosenId) return;
    const ok = removeBookCopy(bookId, chosenId);
    if (ok) {
      setSelectedBadCopies((prev) => {
        const next = { ...prev };
        delete next[bookId];
        return next;
      });
    }
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Administration</h1>
          <p style={{ color: "var(--muted)", fontSize: "0.88rem" }}>
            System summary, loan approvals, overdue fines, member accounts, and catalog inventory.
          </p>
        </div>
      </div>

      {/* System Summary */}
      <div className="grid" style={{ marginBottom: "1.75rem" }}>
        <div className="card">
          <p style={{ color: "var(--muted)", fontSize: "0.84rem" }}>Catalog Titles</p>
          <h3 style={{ fontSize: "1.5rem", marginTop: "0.2rem" }}>{state.books.length}</h3>
        </div>
        <div className="card">
          <p style={{ color: "var(--muted)", fontSize: "0.84rem" }}>Available Copies</p>
          <h3 style={{ fontSize: "1.5rem", marginTop: "0.2rem" }}>
            {availableCopies} / {totalCopies}
          </h3>
        </div>
        <div className="card">
          <p style={{ color: "var(--muted)", fontSize: "0.84rem" }}>Overdue Loans</p>
          <h3 style={{ fontSize: "1.5rem", marginTop: "0.2rem" }}>{overdueCount}</h3>
        </div>
      </div>

      {/* Loans Table */}
      <h2 style={{ marginBottom: "0.75rem" }}>Loans</h2>
      <div className="table-wrap" style={{ marginBottom: "2rem" }}>
        <table>
          <thead>
            <tr>
              <th>Loan ID</th>
              <th>Member</th>
              <th>Copy</th>
              <th>Librarian</th>
              <th>Due Date</th>
              <th>Status</th>
              <th>Fine</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {state.loans.map((loan) => {
              const isOverdue = loan.status === LoanStatus.OVERDUE;
              const fineInput = fineAmounts[loan.loanId] ?? "4";
              return (
                <tr key={loan.loanId}>
                  <td>
                    <strong>{loan.loanId}</strong>
                  </td>
                  <td>{loan.memberId}</td>
                  <td>#{loan.copyId}</td>
                  <td>{loan.librarianId || "Unassigned (0)"}</td>
                  <td>{loan.dueDate || "—"}</td>
                  <td>
                    <StatusBadge status={loan.status} />
                  </td>
                  <td>{loan.fine ? `$${loan.fine.amount.toFixed(2)}` : "$0.00"}</td>
                  <td>
                    <div style={{ display: "flex", gap: "0.4rem", alignItems: "center", flexWrap: "wrap" }}>
                      {loan.status === LoanStatus.PENDING && (
                        <>
                          <button
                            type="button"
                            className="btn btn-success btn-sm"
                            onClick={() => confirmLoan(loan.loanId)}
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => rejectLoan(loan.loanId)}
                          >
                            Reject
                          </button>
                        </>
                      )}

                      {isOverdue && !loan.fine && (
                        <>
                          <input
                            type="number"
                            min="0.5"
                            step="0.5"
                            style={{ width: "76px", padding: "0.3rem 0.5rem" }}
                            value={fineInput}
                            onChange={(e) =>
                              setFineAmounts((prev) => ({ ...prev, [loan.loanId]: e.target.value }))
                            }
                          />
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => applyFine(loan.loanId, fineInput)}
                          >
                            Apply Fine
                          </button>
                        </>
                      )}

                      {!isOverdue && loan.status !== LoanStatus.PENDING && (
                        <span style={{ color: "var(--muted)", fontSize: "0.82rem" }}>
                          {loan.status === LoanStatus.CONFIRMED ? "Not overdue" : "—"}
                        </span>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Members Table */}
      <h2 style={{ marginBottom: "0.75rem" }}>Members</h2>
      <div className="table-wrap" style={{ marginBottom: "2rem" }}>
        <table>
          <thead>
            <tr>
              <th>Member</th>
              <th>Email</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {state.members.map((m) => (
              <tr key={m.id}>
                <td>
                  <strong>{m.name}</strong> ({m.id})
                </td>
                <td>{m.email}</td>
                <td>
                  <StatusBadge status={m.status} />
                </td>
                <td>
                  <div style={{ display: "flex", gap: "0.4rem" }}>
                    <button
                      type="button"
                      className="btn btn-success btn-sm"
                      disabled={m.status === MemberStatus.ACTIVE}
                      onClick={() => updateMemberStatus(m.id, MemberStatus.ACTIVE)}
                    >
                      Activate
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      disabled={m.status === MemberStatus.SUSPENDED}
                      onClick={() => updateMemberStatus(m.id, MemberStatus.SUSPENDED)}
                    >
                      Suspend
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add Book Form */}
      <h2 style={{ marginBottom: "0.75rem" }}>Add Book</h2>
      <form
        onSubmit={handleAddBook}
        className="card"
        style={{ marginBottom: "1.5rem", display: "flex", gap: "0.6rem", flexWrap: "wrap" }}
      >
        <input
          placeholder="Title"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          required
        />
        <input
          placeholder="Author"
          value={form.author}
          onChange={(e) => setForm({ ...form, author: e.target.value })}
          required
        />
        <input
          placeholder="ISBN (e.g. 978-0132350884)"
          value={form.isbn}
          onChange={(e) => setForm({ ...form, isbn: e.target.value })}
          required
        />
        <input
          placeholder="Category"
          value={form.category}
          onChange={(e) => setForm({ ...form, category: e.target.value })}
          required
        />
        <input
          type="number"
          min="1"
          max="50"
          style={{ width: "85px" }}
          value={form.copiesCount}
          onChange={(e) => setForm({ ...form, copiesCount: Number(e.target.value) })}
          required
        />
        <button type="submit" className="btn">
          Add Book
        </button>
      </form>

      {/* Catalog & Copies Management */}
      <h2 style={{ marginBottom: "0.75rem" }}>Catalog &amp; Copies</h2>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Title</th>
              <th>ISBN</th>
              <th>Category</th>
              <th>Copies</th>
              <th>Add Copies</th>
              <th>Remove Bad Copy</th>
              <th>Book Action</th>
            </tr>
          </thead>
          <tbody>
            {state.books.map((b) => {
              const availCount = b.copies.filter((c) => c.status === CopyStatus.AVAILABLE).length;
              const addCount = copyAddCounts[b.id] ?? 1;
              const removableCopies =
                b.copies.length > 1
                  ? b.copies.filter(
                      (c) =>
                        c.status === CopyStatus.AVAILABLE &&
                        !state.loans.some((l) => l.copyId === c.copyId)
                    )
                  : [];
              const selectedCopyId = selectedBadCopies[b.id] ?? removableCopies[0]?.copyId ?? "";

              return (
                <tr key={b.id}>
                  <td>
                    <strong>{b.title}</strong>
                    <div style={{ color: "var(--muted)", fontSize: "0.8rem" }}>{b.author}</div>
                  </td>
                  <td>{b.isbn}</td>
                  <td>{b.category}</td>
                  <td>
                    <strong>{b.copies.length}</strong> total
                    <div style={{ color: "var(--muted)", fontSize: "0.8rem" }}>
                      {availCount} available
                    </div>
                  </td>
                  <td>
                    <div style={{ display: "flex", gap: "0.35rem", alignItems: "center" }}>
                      <input
                        type="number"
                        min="1"
                        max="50"
                        style={{ width: "68px", padding: "0.3rem 0.45rem" }}
                        value={addCount}
                        onChange={(e) =>
                          setCopyAddCounts((prev) => ({
                            ...prev,
                            [b.id]: e.target.value,
                          }))
                        }
                      />
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => handleAddCopies(b.id)}
                      >
                        + Copies
                      </button>
                    </div>
                  </td>
                  <td>
                    {removableCopies.length > 0 ? (
                      <div style={{ display: "flex", gap: "0.35rem", alignItems: "center" }}>
                        <select
                          style={{ padding: "0.3rem 0.45rem" }}
                          value={selectedCopyId}
                          onChange={(e) =>
                            setSelectedBadCopies((prev) => ({
                              ...prev,
                              [b.id]: e.target.value,
                            }))
                          }
                        >
                          {removableCopies.map((c) => (
                            <option key={c.copyId} value={c.copyId}>
                              Copy #{c.copyId}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => handleRemoveBadCopy(b.id, removableCopies)}
                        >
                          Remove Copy
                        </button>
                      </div>
                    ) : (
                      <span style={{ color: "var(--muted)", fontSize: "0.82rem" }}>
                        No removable copy
                      </span>
                    )}
                  </td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => removeBook(b.id)}
                    >
                      Remove Book
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
