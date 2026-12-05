import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  Book,
  BookCopy,
  Member,
  Librarian,
  Loan,
  Fine,
  CopyStatus,
  MemberStatus,
  LoanStatus,
  DomainInvariantError,
  assertInvariant,
} from "../models/domain";

const LibraryContext = createContext(null);

const STORAGE_KEY = "libraryData_v2";
export const FINE_RATE_PER_DAY = 2.0;
export const FINE_THRESHOLD = 15.0;
export const MAX_ACTIVE_LOANS = 3;

function isoOffset(days = 0) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString();
}

function isValidISBN(isbn) {
  const normalized = String(isbn ?? "").replace(/[-\s]/g, "");
  return /^(?:\d{9}[\dX]|\d{13})$/i.test(normalized);
}

function createDemoData() {
  const b1 = new Book(1, "Clean Code", "Robert C. Martin", "978-0132350884", "Software Engineering");
  const b2 = new Book(2, "Design Patterns", "Erich Gamma", "978-0201633610", "Architecture");
  const b3 = new Book(3, "Effective Java", "Joshua Bloch", "978-0134685991", "Programming");
  const b4 = new Book(4, "Introduction to Algorithms", "Thomas H. Cormen", "978-0262033848", "Computer Science");

  const books = [b1, b2, b3, b4];

  const bookCopies = [
    new BookCopy(101, 1, CopyStatus.AVAILABLE),
    new BookCopy(102, 1, CopyStatus.BORROWED),
    new BookCopy(103, 2, CopyStatus.AVAILABLE),
    new BookCopy(104, 3, CopyStatus.RESERVED),
    new BookCopy(105, 4, CopyStatus.AVAILABLE),
    new BookCopy(106, 4, CopyStatus.AVAILABLE),
  ];

  books.forEach((book) => {
    book.bookCopies = bookCopies
      .filter((copy) => copy.bookId === book.id)
      .map((copy) => copy.id);
  });

  const overdueLoan = new Loan("LN-1001", 1, 1, 102, LoanStatus.OVERDUE);
  overdueLoan.librarianId = 1;
  overdueLoan.issueDate = isoOffset(-16);
  overdueLoan.dueDate = isoOffset(-2);

  const pendingLoan = new Loan("LN-1002", 1, 3, 104, LoanStatus.PENDING);

  return {
    role: "MEMBER",
    activeMemberId: 1,
    activeLibrarianId: 1,
    books,
    bookCopies,
    members: [
      new Member(1, "Sara Hassan", "sara@library.edu", MemberStatus.ACTIVE),
      new Member(2, "Omar Adel", "omar@library.edu", MemberStatus.PENDING_SUSPENSION),
    ],
    librarians: [
      new Librarian(1, "Nadia Kamal", "nadia@library.edu", "EMP-101"),
    ],
    loans: [overdueLoan, pendingLoan],
    fines: [],
  };
}

function syncOverdue(loans, nowIso = new Date().toISOString()) {
  return loans.map((loan) => {
    if (loan.status === LoanStatus.CONFIRMED && loan.dueDate && nowIso > loan.dueDate) {
      return { ...loan, status: LoanStatus.OVERDUE };
    }
    return loan;
  });
}

function loadInitialData() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      const base = createDemoData();
      return {
        ...base,
        ...parsed,
        loans: syncOverdue(Array.isArray(parsed.loans) ? parsed.loans : base.loans),
      };
    }
  } catch (error) {
    console.error("Could not load library data:", error);
  }

  return createDemoData();
}

export function LibraryProvider({ children }) {
  const [data, setData] = useState(loadInitialData);
  const [toast, setToast] = useState(null);

  const showToast = (message) => {
    setToast(message);
    setTimeout(() => {
      setToast((current) => (current === message ? null : current));
    }, 3500);
  };

  const clearToast = () => setToast(null);

  const fail = (message) => {
    showToast(message);
    return false;
  };

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage errors
    }
  }, [data]);

  const switchSession = (sessionKey) => {
    const [role, rawId] = String(sessionKey ?? "").split(":");
    const id = Number(rawId);

    if (role === "MEMBER") {
      const member = data.members.find((m) => m.id === id);
      if (!member) return fail("Member not found.");
      setData((prev) => ({
        ...prev,
        role: "MEMBER",
        activeMemberId: id,
        loans: syncOverdue(prev.loans),
      }));
      showToast(`Signed in as Member (${member.name})`);
      return true;
    }

    if (role === "LIBRARIAN") {
      const librarian = data.librarians.find((l) => l.id === id);
      if (!librarian) return fail("Librarian not found.");
      setData((prev) => ({
        ...prev,
        role: "LIBRARIAN",
        activeLibrarianId: id,
        loans: syncOverdue(prev.loans),
      }));
      showToast(`Signed in as Librarian (${librarian.name})`);
      return true;
    }

    return fail("Invalid session selection.");
  };

  const checkBookAvailability = (bookId) => {
    return data.bookCopies.some(
      (copy) => copy.bookId === Number(bookId) && copy.status === CopyStatus.AVAILABLE
    );
  };

  const requestLoan = (bookIdOrMemberId, maybeBookId) => {
    try {
      assertInvariant(data.role === "MEMBER", "Only Members can request loans.");

      const memberId = maybeBookId !== undefined ? Number(bookIdOrMemberId) : Number(data.activeMemberId);
      const bookId = Number(maybeBookId !== undefined ? maybeBookId : bookIdOrMemberId);

      const member = data.members.find((item) => item.id === memberId);
      assertInvariant(Boolean(member), "Member not found.");

      if (member.status === MemberStatus.SUSPENDED) {
        return fail("Member is SUSPENDED.");
      }
      if (member.status === MemberStatus.PENDING_SUSPENSION) {
        return fail("Member is PENDING_SUSPENSION due to fines.");
      }

      const currentFines = data.fines
        .filter((f) => f.memberId === member.id && !f.paid)
        .reduce((sum, f) => sum + Number(f.amount), 0);
      assertInvariant(currentFines < FINE_THRESHOLD, "Unpaid fines reached suspension threshold.");

      const syncedLoans = syncOverdue(data.loans);
      const openLoans = syncedLoans.filter(
        (l) =>
          l.memberId === member.id &&
          [LoanStatus.PENDING, LoanStatus.CONFIRMED, LoanStatus.OVERDUE].includes(l.status)
      );
      assertInvariant(openLoans.length < MAX_ACTIVE_LOANS, `Max active/pending loans (${MAX_ACTIVE_LOANS}) reached.`);

      const book = data.books.find((b) => b.id === bookId);
      assertInvariant(Boolean(book), "Book not found.");

      const bookCopyIds = new Set(data.bookCopies.filter((c) => c.bookId === book.id).map((c) => c.id));
      const alreadyHolding = openLoans.some((l) => bookCopyIds.has(l.bookCopyId));
      assertInvariant(!alreadyHolding, `You already have an active or pending loan for "${book.title}".`);

      const copy = data.bookCopies.find(
        (item) => item.bookId === book.id && item.status === CopyStatus.AVAILABLE
      );
      assertInvariant(Boolean(copy), "No available copies.");

      const loanId = `LN-${Math.floor(1000 + Math.random() * 9000)}`;
      const loan = new Loan(loanId, member.id, book.id, copy.id, LoanStatus.PENDING);

      setData((prev) => ({
        ...prev,
        bookCopies: prev.bookCopies.map((item) =>
          item.id === copy.id ? { ...item, status: CopyStatus.RESERVED } : item
        ),
        loans: [loan, ...syncOverdue(prev.loans)],
      }));

      showToast(`Loan ${loanId} requested (Copy #${copy.id} reserved).`);
      return loan;
    } catch (err) {
      showToast(err instanceof DomainInvariantError ? err.message : "Unable to request loan.");
      return null;
    }
  };

  const assignLibrarian = (loan, librarianId) => {
    if (loan.librarianId !== null && loan.librarianId !== undefined) {
      throw new Error("Loan already has a librarian");
    }

    const librarian = data.librarians.find((item) => item.id === Number(librarianId));
    if (!librarian) {
      throw new Error("Librarian not found");
    }

    return librarian;
  };

  const confirmLoan = (loanId, librarianId = data.activeLibrarianId) => {
    try {
      assertInvariant(data.role === "LIBRARIAN", "Librarian role required.");
      const loan = data.loans.find((item) => item.id === loanId);
      assertInvariant(Boolean(loan) && loan.status === LoanStatus.PENDING, "Pending loan not found.");

      const member = data.members.find((m) => m.id === loan.memberId);
      assertInvariant(Boolean(member) && member.status !== MemberStatus.SUSPENDED, "Member is SUSPENDED.");

      const librarian = assignLibrarian(loan, librarianId);
      const now = new Date();
      const due = new Date();
      due.setDate(due.getDate() + 14);

      setData((prev) => ({
        ...prev,
        loans: syncOverdue(prev.loans).map((item) =>
          item.id === loanId
            ? {
                ...item,
                librarianId: librarian.id,
                status: LoanStatus.CONFIRMED,
                issueDate: now.toISOString(),
                dueDate: due.toISOString(),
              }
            : item
        ),
        librarians: prev.librarians.map((item) =>
          item.id === librarian.id
            ? { ...item, loans: item.loans.includes(loanId) ? item.loans : [...item.loans, loanId] }
            : item
        ),
        bookCopies: prev.bookCopies.map((copy) =>
          copy.id === loan.bookCopyId ? { ...copy, status: CopyStatus.BORROWED } : copy
        ),
      }));

      showToast("Loan confirmed successfully");
      return true;
    } catch (err) {
      return fail(err instanceof DomainInvariantError ? err.message : err.message);
    }
  };

  const rejectLoan = (loanId, librarianId = data.activeLibrarianId) => {
    try {
      assertInvariant(data.role === "LIBRARIAN", "Librarian role required.");
      const loan = data.loans.find((item) => item.id === loanId);
      assertInvariant(Boolean(loan) && loan.status === LoanStatus.PENDING, "Pending loan not found.");

      const librarian = assignLibrarian(loan, librarianId);

      setData((prev) => ({
        ...prev,
        loans: syncOverdue(prev.loans).map((item) =>
          item.id === loanId
            ? { ...item, librarianId: librarian.id, status: LoanStatus.REJECTED }
            : item
        ),
        librarians: prev.librarians.map((item) =>
          item.id === librarian.id
            ? { ...item, loans: item.loans.includes(loanId) ? item.loans : [...item.loans, loanId] }
            : item
        ),
        bookCopies: prev.bookCopies.map((copy) =>
          copy.id === loan.bookCopyId ? { ...copy, status: CopyStatus.AVAILABLE } : copy
        ),
      }));

      showToast("Loan rejected");
      return true;
    } catch (err) {
      return fail(err instanceof DomainInvariantError ? err.message : err.message);
    }
  };

  const returnLoan = (loanId) => {
    try {
      assertInvariant(data.role === "MEMBER", "Only Members can return loans.");
      const synced = syncOverdue(data.loans);
      const loan = synced.find((item) => item.id === loanId);
      assertInvariant(Boolean(loan), "Loan not found.");
      assertInvariant(loan.memberId === data.activeMemberId, "You can only return your own loans.");
      assertInvariant(
        loan.status === LoanStatus.CONFIRMED || loan.status === LoanStatus.OVERDUE,
        "Active or overdue loan not found."
      );

      const returnDate = new Date().toISOString();
      let newFine = null;

      if (loan.dueDate && returnDate > loan.dueDate && !loan.fineId) {
        const overdueDays = Math.max(
          1,
          Math.ceil((new Date(returnDate) - new Date(loan.dueDate)) / 86400000)
        );
        newFine = new Fine(`FN-${Math.floor(100 + Math.random() * 900)}`, overdueDays * FINE_RATE_PER_DAY, loan.id, loan.memberId);
      }

      setData((prev) => {
        const updatedLoans = syncOverdue(prev.loans).map((item) =>
          item.id === loanId
            ? {
                ...item,
                status: LoanStatus.RETURNED,
                returnDate,
                fineId: newFine ? newFine.id : item.fineId,
              }
            : item
        );

        const updatedFines = newFine ? [...prev.fines, newFine] : prev.fines;
        const memberFineTotal = updatedFines
          .filter((f) => f.memberId === loan.memberId && !f.paid)
          .reduce((sum, f) => sum + Number(f.amount), 0);

        return {
          ...prev,
          loans: updatedLoans,
          fines: updatedFines,
          bookCopies: prev.bookCopies.map((copy) =>
            copy.id === loan.bookCopyId ? { ...copy, status: CopyStatus.AVAILABLE } : copy
          ),
          members: prev.members.map((m) =>
            m.id === loan.memberId && m.status === MemberStatus.ACTIVE && memberFineTotal >= FINE_THRESHOLD
              ? { ...m, status: MemberStatus.PENDING_SUSPENSION, totalFines: memberFineTotal }
              : m.id === loan.memberId
                ? { ...m, totalFines: memberFineTotal }
                : m
          ),
        };
      });

      showToast(
        newFine
          ? `Book returned overdue. Fine of $${newFine.amount.toFixed(2)} applied.`
          : "Book returned successfully"
      );
      return true;
    } catch (err) {
      return fail(err instanceof DomainInvariantError ? err.message : "Unable to return loan.");
    }
  };

  // Fines apply ONLY to OVERDUE loans
  const applyFine = (loanId, amount) => {
    try {
      assertInvariant(data.role === "LIBRARIAN", "Librarian role required.");
      const synced = syncOverdue(data.loans);
      const loan = synced.find((item) => item.id === loanId);
      assertInvariant(Boolean(loan), "Loan not found.");
      assertInvariant(
        loan.status === LoanStatus.OVERDUE,
        `Fines can only be applied to OVERDUE loans (current: ${loan.status}).`
      );
      assertInvariant(!loan.fineId, "Fine already applied to this loan.");

      const fine = new Fine(`FN-${Math.floor(100 + Math.random() * 900)}`, Number(amount), loanId, loan.memberId);

      setData((prev) => {
        const updatedFines = [...prev.fines, fine];
        const newTotal = updatedFines
          .filter((item) => item.memberId === loan.memberId && !item.paid)
          .reduce((total, item) => total + Number(item.amount), 0);

        const targetMember = prev.members.find((m) => m.id === loan.memberId);
        const flagged = targetMember?.status === MemberStatus.ACTIVE && newTotal >= FINE_THRESHOLD;

        if (flagged) {
          showToast("Fine applied. Member pending suspension");
        } else {
          showToast("Fine applied successfully");
        }

        return {
          ...prev,
          fines: updatedFines,
          loans: syncOverdue(prev.loans).map((item) =>
            item.id === loanId ? { ...item, fineId: fine.id } : item
          ),
          members: prev.members.map((item) =>
            item.id === loan.memberId
              ? {
                  ...item,
                  status: flagged ? MemberStatus.PENDING_SUSPENSION : item.status,
                  totalFines: newTotal,
                }
              : item
          ),
        };
      });

      return fine;
    } catch (err) {
      showToast(err instanceof DomainInvariantError ? err.message : "Invalid fine.");
      return null;
    }
  };

  const addBook = ({ title, author, isbn, category, copiesCount = 1 }) => {
    try {
      assertInvariant(data.role === "LIBRARIAN", "Librarian role required.");
      const cleanTitle = String(title ?? "").trim();
      const cleanAuthor = String(author ?? "").trim();
      const cleanIsbn = String(isbn ?? "").trim();
      const cleanCategory = String(category ?? "").trim();
      const count = Number(copiesCount);

      assertInvariant(Boolean(cleanTitle) && Boolean(cleanAuthor) && Boolean(cleanIsbn) && Boolean(cleanCategory), "All book fields are required.");
      assertInvariant(isValidISBN(cleanIsbn), "Invalid ISBN (use 10 or 13 digits).");
      assertInvariant(Number.isInteger(count) && count >= 1 && count <= 50, "Copies count must be between 1 and 50.");

      const normalizedIsbn = cleanIsbn.replace(/[-\s]/g, "").toLowerCase();
      const duplicate = data.books.some((b) => b.isbn.replace(/[-\s]/g, "").toLowerCase() === normalizedIsbn);
      assertInvariant(!duplicate, `ISBN ${cleanIsbn} already exists.`);

      const nextBookId = Math.max(0, ...data.books.map((b) => b.id)) + 1;
      const maxCopyId = Math.max(100, ...data.bookCopies.map((c) => c.id));

      const book = new Book(nextBookId, cleanTitle, cleanAuthor, cleanIsbn, cleanCategory);
      const newCopies = Array.from({ length: count }, (_, idx) => {
        const copy = new BookCopy(maxCopyId + idx + 1, nextBookId, CopyStatus.AVAILABLE);
        book.addBookCopy(copy);
        return copy;
      });

      setData((prev) => ({
        ...prev,
        books: [...prev.books, book],
        bookCopies: [...prev.bookCopies, ...newCopies],
      }));

      showToast(`Added "${cleanTitle}" (${count} copies).`);
      return true;
    } catch (err) {
      return fail(err instanceof DomainInvariantError ? err.message : "Unable to add book.");
    }
  };

  const removeBook = (bookId) => {
    try {
      assertInvariant(data.role === "LIBRARIAN", "Librarian role required.");
      const book = data.books.find((b) => b.id === Number(bookId));
      assertInvariant(Boolean(book), "Book not found.");

      const copiesForBook = data.bookCopies.filter((c) => c.bookId === book.id);
      assertInvariant(
        copiesForBook.every((c) => c.status === CopyStatus.AVAILABLE),
        `Cannot remove "${book.title}" while copies are reserved or borrowed.`
      );

      const copyIds = new Set(copiesForBook.map((c) => c.id));
      assertInvariant(
        !data.loans.some((l) => copyIds.has(l.bookCopyId)),
        `Cannot remove "${book.title}" because copies have loan records.`
      );

      setData((prev) => ({
        ...prev,
        books: prev.books.filter((b) => b.id !== book.id),
        bookCopies: prev.bookCopies.filter((c) => c.bookId !== book.id),
      }));

      showToast(`Removed "${book.title}".`);
      return true;
    } catch (err) {
      return fail(err instanceof DomainInvariantError ? err.message : "Unable to remove book.");
    }
  };

  const addCopyToBook = (bookId, count = 1) => {
    try {
      assertInvariant(data.role === "LIBRARIAN", "Librarian role required.");
      const numCount = Number(count);
      assertInvariant(Number.isInteger(numCount) && numCount >= 1 && numCount <= 50, "Copy count must be 1..50.");

      const book = data.books.find((b) => b.id === Number(bookId));
      assertInvariant(Boolean(book), "Book not found.");

      const maxCopyId = Math.max(100, ...data.bookCopies.map((c) => c.id));
      const added = Array.from({ length: numCount }, (_, idx) => new BookCopy(maxCopyId + idx + 1, book.id, CopyStatus.AVAILABLE));

      setData((prev) => ({
        ...prev,
        books: prev.books.map((b) =>
          b.id === book.id ? { ...b, bookCopies: [...b.bookCopies, ...added.map((c) => c.id)] } : b
        ),
        bookCopies: [...prev.bookCopies, ...added],
      }));

      showToast(`Added ${numCount} copy/copies to "${book.title}".`);
      return true;
    } catch (err) {
      return fail(err instanceof DomainInvariantError ? err.message : "Unable to add copies.");
    }
  };

  const removeBookCopy = (bookId, copyId) => {
    try {
      assertInvariant(data.role === "LIBRARIAN", "Librarian role required.");
      const book = data.books.find((b) => b.id === Number(bookId));
      assertInvariant(Boolean(book), "Book not found.");

      const bookCopyList = data.bookCopies.filter((c) => c.bookId === book.id);
      assertInvariant(bookCopyList.length > 1, `Cannot remove the last copy of "${book.title}".`);

      const copy = bookCopyList.find((c) => c.id === Number(copyId));
      assertInvariant(Boolean(copy), `Copy #${copyId} not found.`);
      assertInvariant(copy.status === CopyStatus.AVAILABLE, `Copy #${copyId} is not AVAILABLE.`);
      assertInvariant(!data.loans.some((l) => l.bookCopyId === copy.id), `Copy #${copyId} has loan history.`);

      setData((prev) => ({
        ...prev,
        books: prev.books.map((b) =>
          b.id === book.id ? { ...b, bookCopies: b.bookCopies.filter((id) => id !== copy.id) } : b
        ),
        bookCopies: prev.bookCopies.filter((c) => c.id !== copy.id),
      }));

      showToast(`Removed Copy #${copy.id} from "${book.title}".`);
      return true;
    } catch (err) {
      return fail(err instanceof DomainInvariantError ? err.message : "Unable to remove copy.");
    }
  };

  const updateMemberStatus = (memberId, nextStatus) => {
    try {
      assertInvariant(data.role === "LIBRARIAN", "Librarian role required.");
      const member = data.members.find((m) => m.id === Number(memberId));
      assertInvariant(Boolean(member), "Member not found.");

      if (nextStatus === MemberStatus.ACTIVE) {
        const unpaid = data.fines
          .filter((f) => f.memberId === member.id && !f.paid)
          .reduce((sum, f) => sum + Number(f.amount), 0);
        assertInvariant(unpaid < FINE_THRESHOLD, `Unpaid fines ($${unpaid.toFixed(2)}) reach $${FINE_THRESHOLD.toFixed(2)} limit.`);
      }

      setData((prev) => ({
        ...prev,
        members: prev.members.map((m) => (m.id === member.id ? { ...m, status: nextStatus } : m)),
      }));

      showToast(`Member ${member.name} updated to ${nextStatus}.`);
      return true;
    } catch (err) {
      return fail(err instanceof DomainInvariantError ? err.message : "Unable to update member.");
    }
  };

  const resetDemo = () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
    const freshData = createDemoData();
    setData(freshData);
    showToast("Demo data has been reset");
  };

  // Expose normalized `state` with `copies` on each book and `copyId`/`loanId` aliases so all pages work seamlessly
  const state = useMemo(() => {
    const hydratedBooks = data.books.map((b) => {
      const copies = data.bookCopies
        .filter((c) => c.bookId === b.id)
        .map((c) => ({ ...c, copyId: c.id }));
      return { ...b, copies };
    });

    const hydratedLoans = data.loans.map((l) => {
      const fineObj = l.fineId ? data.fines.find((f) => f.id === l.fineId) || null : null;
      return {
        ...l,
        loanId: l.id,
        copyId: l.bookCopyId,
        issueDate: l.issueDate ? l.issueDate.slice(0, 10) : null,
        dueDate: l.dueDate ? l.dueDate.slice(0, 10) : null,
        returnDate: l.returnDate ? l.returnDate.slice(0, 10) : null,
        fine: fineObj,
      };
    });

    const hydratedMembers = data.members.map((m) => ({
      ...m,
      username: m.username || String(m.name).toLowerCase().replace(/[^a-z0-9]+/g, "_"),
    }));

    return {
      role: data.role,
      activeMemberId: data.activeMemberId,
      activeLibrarianId: data.activeLibrarianId,
      books: hydratedBooks,
      bookCopies: data.bookCopies,
      members: hydratedMembers,
      librarians: data.librarians,
      loans: hydratedLoans,
      fines: data.fines,
    };
  }, [data]);

  const value = useMemo(
    () => ({
      ...data,
      state,
      toast,
      showToast,
      clearToast,
      setData,
      switchSession,
      checkBookAvailability,
      requestLoan,
      confirmLoan,
      rejectLoan,
      returnLoan,
      applyFine,
      addBook,
      removeBook,
      addCopyToBook,
      removeBookCopy,
      updateMemberStatus,
      resetDemo,
    }),
    [data, state, toast]
  );

  return (
    <LibraryContext.Provider value={value}>
      {children}
    </LibraryContext.Provider>
  );
}

export function useLibrary() {
  const context = useContext(LibraryContext);

  if (!context) {
    throw new Error("useLibrary must be used inside LibraryProvider");
  }

  return context;
}
