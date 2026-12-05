import React from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useLibrary } from "../context/LibraryContext";

export default function Navbar() {
  const { state, switchSession, resetDemo } = useLibrary();
  const navigate = useNavigate();

  const currentSession =
    state.role === "MEMBER"
      ? `MEMBER:${state.activeMemberId}`
      : `LIBRARIAN:${state.activeLibrarianId}`;

  const handleSessionChange = (e) => {
    const next = e.target.value;
    switchSession(next);
    navigate(next.startsWith("LIBRARIAN") ? "/librarian" : "/catalog");
  };

  return (
    <header className="navbar">
      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
        <Link to="/" className="brand">LMS</Link>
        <span className={`badge ${state.role === "LIBRARIAN" ? "badge-yellow" : "badge-green"}`}>
          {state.role === "LIBRARIAN" ? "Librarian Desk" : "Member Portal"}
        </span>
      </div>

      <nav className="nav-links">
        <NavLink to="/catalog">Book Catalog</NavLink>
        {state.role === "MEMBER" ? (
          <>
            <NavLink to="/member">My Dashboard</NavLink>
            <NavLink to="/history">Borrowing History</NavLink>
          </>
        ) : (
          <NavLink to="/librarian">Administration</NavLink>
        )}
      </nav>

      <div className="role-switcher">
        <label htmlFor="sessionSelect">Acting as:</label>
        <select id="sessionSelect" value={currentSession} onChange={handleSessionChange}>
          <optgroup label="Library Members">
            {state.members.map((m) => (
              <option key={m.id} value={`MEMBER:${m.id}`}>
                {m.name} ({m.status})
              </option>
            ))}
          </optgroup>
          <optgroup label="Librarians">
            {state.librarians.map((l) => (
              <option key={l.id} value={`LIBRARIAN:${l.id}`}>
                {l.name} ({l.employeeId})
              </option>
            ))}
          </optgroup>
        </select>
        <button onClick={resetDemo} className="btn btn-outline btn-sm">Reset</button>
      </div>
    </header>
  );
}
