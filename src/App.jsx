import React from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import Navbar from "./components/Navbar";
import Toast from "./components/Toast";
import { useLibrary } from "./context/LibraryContext";
import BookCatalogPage from "./pages/BookCatalogPage";
import BookDetailsPage from "./pages/BookDetailsPage";
import MemberDashboardPage from "./pages/MemberDashboardPage";
import BorrowingHistoryPage from "./pages/BorrowingHistoryPage";
import LibrarianDashboardPage from "./pages/LibrarianDashboardPage";

function RequireRole({ role, children }) {
  const { state } = useLibrary();
  if (state.role !== role) {
    return <Navigate to={state.role === "LIBRARIAN" ? "/librarian" : "/catalog"} replace />;
  }
  return children;
}

export default function App() {
  const { state } = useLibrary();
  const defaultPath = state.role === "LIBRARIAN" ? "/librarian" : "/catalog";

  return (
    <>
      <Navbar />
      <main className="container">
        <Routes>
          <Route path="/" element={<Navigate to={defaultPath} replace />} />
          <Route path="/catalog" element={<BookCatalogPage />} />
          <Route path="/books/:bookId" element={<BookDetailsPage />} />

          <Route
            path="/member"
            element={
              <RequireRole role="MEMBER">
                <MemberDashboardPage />
              </RequireRole>
            }
          />
          <Route
            path="/history"
            element={
              <RequireRole role="MEMBER">
                <BorrowingHistoryPage />
              </RequireRole>
            }
          />
          <Route
            path="/librarian"
            element={
              <RequireRole role="LIBRARIAN">
                <LibrarianDashboardPage />
              </RequireRole>
            }
          />

          <Route path="*" element={<Navigate to={defaultPath} replace />} />
        </Routes>
      </main>
      <Toast />
    </>
  );
}
