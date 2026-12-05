import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useLibrary } from "../context/LibraryContext";
import { CopyStatus } from "../models/domain";
import StatusBadge from "../components/StatusBadge";

export default function BookCatalogPage() {
  const { state, requestLoan } = useLibrary();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");

  const categories = [...new Set(state.books.map((b) => b.category))];
  const filteredBooks = state.books.filter((b) => {
    const q = query.trim().toLowerCase();
    const matchQuery = !q || b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q) || b.isbn.toLowerCase().includes(q);
    const matchCat = !category || b.category === category;
    return matchQuery && matchCat;
  });

  return (
    <>
      <div className="page-header">
        <h1>Book Catalog</h1>
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          <input
            type="search"
            placeholder="Search title, author, ISBN..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid">
        {filteredBooks.map((book) => {
          const avail = book.copies.filter((c) => c.status === CopyStatus.AVAILABLE).length;
          return (
            <div key={book.id} className="card">
              <div style={{ display: "flex", justifyContent: "space-between", gap: "0.5rem" }}>
                <h3>{book.title}</h3>
                <StatusBadge status={avail > 0 ? CopyStatus.AVAILABLE : CopyStatus.BORROWED} />
              </div>
              <p style={{ color: "var(--muted)", fontSize: "0.9rem", margin: "0.35rem 0" }}>by {book.author}</p>
              <p style={{ fontSize: "0.85rem" }}>Category: <strong>{book.category}</strong></p>
              <p style={{ fontSize: "0.85rem", marginBottom: "1rem" }}>Available Copies: <strong>{avail}</strong></p>
              <div style={{ display: "flex", gap: "0.5rem" }}>
                <Link to={`/books/${book.id}`} className="btn btn-outline btn-sm">Details</Link>
                <button className="btn btn-sm" disabled={avail === 0} onClick={() => requestLoan(book.id)}>
                  Request Loan
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
