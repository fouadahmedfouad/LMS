import React from "react";
import { Link, useParams } from "react-router-dom";
import { useLibrary } from "../context/LibraryContext";
import { CopyStatus } from "../models/domain";
import StatusBadge from "../components/StatusBadge";

export default function BookDetailsPage() {
  const { bookId } = useParams();
  const { state, requestLoan } = useLibrary();
  const book = state.books.find((b) => b.id === Number(bookId));
  const isMember = state.role === "MEMBER";

  if (!book) {
    return <div className="card"><p>Book not found.</p></div>;
  }

  const availCount = book.copies.filter((c) => c.status === CopyStatus.AVAILABLE).length;

  return (
    <>
      <Link to="/catalog" className="btn btn-outline btn-sm" style={{ marginBottom: "1rem" }}>
        &larr; Back to Catalog
      </Link>

      <div className="card" style={{ marginBottom: "1.5rem" }}>
        <h1>{book.title}</h1>
        <p style={{ color: "var(--muted)", margin: "0.4rem 0 1rem" }}>
          Author: <strong>{book.author}</strong> &bull; ISBN: {book.isbn} &bull; Category: {book.category}
        </p>
        <p style={{ marginBottom: isMember ? "1rem" : 0 }}>
          Available Copies: <strong>{availCount} of {book.copies.length}</strong>
        </p>
        {isMember && (
          <button className="btn" disabled={availCount === 0} onClick={() => requestLoan(book.id)}>
            Request to Borrow
          </button>
        )}
      </div>

      <h2 style={{ marginBottom: "0.75rem" }}>Physical Copies</h2>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Copy ID</th><th>Status</th></tr></thead>
          <tbody>
            {book.copies.map((copy) => (
              <tr key={copy.copyId}>
                <td>#{copy.copyId}</td>
                <td><StatusBadge status={copy.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
