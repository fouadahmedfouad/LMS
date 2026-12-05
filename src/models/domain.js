export const CopyStatus = {
  AVAILABLE: "AVAILABLE",
  RESERVED: "RESERVED",
  BORROWED: "BORROWED",
};

export const MemberStatus = {
  ACTIVE: "ACTIVE",
  SUSPENDED: "SUSPENDED",
  PENDING_SUSPENSION: "PENDING_SUSPENSION",
};

export const LoanStatus = {
  PENDING: "PENDING",
  CONFIRMED: "CONFIRMED",
  ACTIVE: "CONFIRMED",
  OVERDUE: "OVERDUE",
  REJECTED: "REJECTED",
  RETURNED: "RETURNED",
};

export class DomainInvariantError extends Error {
  constructor(message) {
    super(message);
    this.name = "DomainInvariantError";
  }
}

export function assertInvariant(condition, message) {
  if (!condition) {
    throw new DomainInvariantError(message);
  }
}

// Base User
export class User {
  constructor(id, name, email = "", role = "") {
    assertInvariant(Boolean(String(id ?? "").trim()), "User id is required.");
    assertInvariant(Boolean(String(name ?? "").trim()), "User name is required.");

    this.id = id;
    this.name = String(name).trim();
    this.email = String(email ?? "").trim();
    this.role = role;
  }
}

// Member
export class Member extends User {
  constructor(id, name, email = "", status = MemberStatus.ACTIVE) {
    super(id, name, email, "MEMBER");
    assertInvariant(
      Object.values(MemberStatus).includes(status),
      `Invalid MemberStatus: ${status}`
    );
    this.username = String(name ?? "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_");
    this.status = status;
    this.loans = [];
    this.totalFines = 0;
  }

  canBorrow() {
    return this.status === MemberStatus.ACTIVE;
  }

  flagForSuspension() {
    if (this.status === MemberStatus.ACTIVE) {
      this.status = MemberStatus.PENDING_SUSPENSION;
    }
  }

  suspend() {
    assertInvariant(this.status !== MemberStatus.SUSPENDED, "Member is already suspended.");
    this.status = MemberStatus.SUSPENDED;
  }

  activate() {
    assertInvariant(this.status !== MemberStatus.ACTIVE, "Member is already active.");
    this.status = MemberStatus.ACTIVE;
  }
}

// Librarian
export class Librarian extends User {
  constructor(id, name, email = "", employeeId = "") {
    super(id, name, email, "LIBRARIAN");
    this.employeeId = employeeId || `EMP-${id}`;
    this.loans = [];
  }

  getEmployeeId() {
    return this.employeeId;
  }

  addLoan(loan) {
    if (loan.librarianId && loan.librarianId !== this.id) {
      throw new Error("Loan already assigned to another librarian");
    }

    loan.librarianId = this.id;

    if (!this.loans.includes(loan.id)) {
      this.loans.push(loan.id);
    }
  }

  removeLoan(loan) {
    this.loans = this.loans.filter((id) => id !== loan.id);

    if (loan.librarianId === this.id) {
      loan.librarianId = null;
    }
  }
}

// Book
export class Book {
  constructor(id, title, author = "", isbn = "", category = "General") {
    assertInvariant(Boolean(String(title ?? "").trim()), "Book title is required.");

    this.id = id;
    this.title = String(title).trim();
    this.author = String(author ?? "").trim() || "Unknown Author";
    this.isbn = String(isbn ?? "").trim() || `978-000000000${id}`;
    this.category = String(category ?? "").trim() || "General";
    this.bookCopies = [];
  }

  addBookCopy(copy) {
    if (!this.bookCopies.includes(copy.id)) {
      this.bookCopies.push(copy.id);
    }

    copy.bookId = this.id;
  }

  removeBookCopy(copy) {
    this.bookCopies = this.bookCopies.filter((id) => id !== copy.id);

    if (copy.bookId === this.id) {
      copy.bookId = null;
    }
  }
}

// BookCopy
export class BookCopy {
  constructor(id, bookId = null, status = CopyStatus.AVAILABLE) {
    assertInvariant(
      Object.values(CopyStatus).includes(status),
      `Invalid CopyStatus: ${status}`
    );

    this.id = id;
    this.bookId = bookId;
    this.status = status;
  }

  reserve() {
    assertInvariant(
      this.status === CopyStatus.AVAILABLE,
      `Copy #${this.id} cannot be reserved from ${this.status}.`
    );
    this.status = CopyStatus.RESERVED;
  }

  borrow() {
    assertInvariant(
      this.status === CopyStatus.RESERVED,
      `Copy #${this.id} must be RESERVED before borrowing.`
    );
    this.status = CopyStatus.BORROWED;
  }

  setAvailable() {
    assertInvariant(
      this.status === CopyStatus.RESERVED || this.status === CopyStatus.BORROWED,
      `Copy #${this.id} is already AVAILABLE.`
    );
    this.status = CopyStatus.AVAILABLE;
  }
}

// Loan
export class Loan {
  constructor(id, memberId, bookId, bookCopyId, status = LoanStatus.PENDING) {
    assertInvariant(Boolean(id), "Loan id is required.");
    assertInvariant(Boolean(memberId), "Member id is required.");
    assertInvariant(Boolean(bookCopyId), "Book copy id is required.");
    assertInvariant(
      Object.values(LoanStatus).includes(status),
      `Invalid LoanStatus: ${status}`
    );

    this.id = id;
    this.memberId = memberId;
    this.bookId = bookId;
    this.bookCopyId = bookCopyId;
    this.status = status;

    // No librarian while the loan is pending
    this.librarianId = null;

    this.requestDate = new Date().toISOString();
    this.issueDate = null;
    this.dueDate = null;
    this.returnDate = null;
    this.fineId = null;
  }

  assignLibrarian(librarian) {
    if (this.librarianId && this.librarianId !== librarian.id) {
      throw new Error("Loan already has a librarian");
    }

    librarian.addLoan(this);
  }
}

// Fine
export class Fine {
  constructor(id, amount, loanId, memberId) {
    const numericAmount = Number(amount);
    assertInvariant(
      Number.isFinite(numericAmount) && numericAmount > 0 && numericAmount <= 500,
      "Fine amount must be greater than $0.00 and at most $500.00."
    );

    this.id = id;
    this.amount = Number(numericAmount.toFixed(2));
    this.loanId = loanId;
    this.memberId = memberId;
    this.createdAt = new Date().toISOString();
    this.paid = false;
  }
}
