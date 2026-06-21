import "../styles/library.css";
import { logoutUser, watchAuth } from "../firebase-backend/auth.js";
import { addBook, updateBook, deleteBook, watchMyBooks, BOOK_GENRES } from "../firebase-backend/books.js";

let unsubscribeBooks = null;
let currentBooks = [];
let activeBook = null;
let activeMode = "closed";

export function renderLibraryPage(container) {
  const unsubscribe = watchAuth((user) => {
    unsubscribe();

    if (!user) {
      if (unsubscribeBooks) {
        unsubscribeBooks();
        unsubscribeBooks = null;
      }

      navigateTo("/login");
      return;
    }

    renderLibrary(container, user);
  });
}

function renderLibrary(container, user) {
  activeBook = null;
  activeMode = "closed";

  container.innerHTML = `
    <main class="page-background">
      <section class="library-page">
        <header class="library-topbar">
          <div>
            <h1>My Little Library</h1>
            <p class="muted">Logged in as ${escapeHtml(user.displayName || user.email)}</p>
          </div>
          <div class="library-actions-main">
            <button id="statistics-open" class="library-stats-button" type="button">Statistics</button>
            <button id="add-book-open" class="darker-button" type="button">Add Book</button>
            <button id="logout" class="lighter-button" type="button">Logout</button>
          </div>
        </header>

        <section id="library-content" class="library-card library-list-card">
          <div class="list-heading-row">
            <div>
              <h2>Your Books</h2>
              <p class="muted small">Click a book title to view details, edit, or remove it.</p>
            </div>
          </div>
          <div id="book-list" class="book-list">Loading...</div>
        </section>

        <div id="book-modal" class="book-modal hidden" aria-hidden="true">
          <div id="book-modal-backdrop" class="book-modal-backdrop"></div>
          <section class="book-modal-panel" role="dialog" aria-modal="true" aria-labelledby="modal-title">
            <div id="modal-content"></div>
          </section>
        </div>
      </section>
    </main>
  `;

  const statisticsButton = container.querySelector("#statistics-open");
  const addBookButton = container.querySelector("#add-book-open");
  const logoutButton = container.querySelector("#logout");
  const bookList = container.querySelector("#book-list");
  const modal = container.querySelector("#book-modal");
  const modalContent = container.querySelector("#modal-content");
  const backdrop = container.querySelector("#book-modal-backdrop");

  statisticsButton.addEventListener("click", () => { navigateTo("/statistics")});
  addBookButton.addEventListener("click", () => openAddModal(container));
  backdrop.addEventListener("click", () => closeModal(container));

  logoutButton.addEventListener("click", async () => {
    if (unsubscribeBooks) {
      unsubscribeBooks();
      unsubscribeBooks = null;
    }

    await logoutUser();
    navigateTo("/login");
  });

  if (unsubscribeBooks) {
    unsubscribeBooks();
  }

  unsubscribeBooks = watchMyBooks((books) => {
    currentBooks = books;
    renderBookList(bookList, books);
  }, (error) => {
    bookList.innerHTML = `<p class="message">${escapeHtml(error.message)}</p>`;
    showToast(error.message, "error");
  });

  modal.addEventListener("click", async (event) => {
    const target = event.target;

    if (!(target instanceof HTMLElement)) {
      return;
    }

    if (target.matches("[data-close-modal]")) {
      closeModal(container);
      return;
    }

    if (target.matches("[data-edit-book]")) {
      if (activeBook) {
        openEditModal(container, activeBook);
      }
      return;
    }

    if (target.matches("[data-view-cancel]")) {
      if (activeBook) {
        openViewModal(container, activeBook);
      }
      return;
    }

    if (target.matches("[data-delete-book]")) {
      if (!activeBook) {
        return;
      }

      const confirmed = window.confirm(`Delete "${activeBook.title || "this book"}"?`);

      if (!confirmed) {
        return;
      }

      try {
        await deleteBook(activeBook.id, activeBook.duplicateKey || "");
        closeModal(container);
        showToast("Book removed.", "success");
      } catch (error) {
        showToast(error.message, "error");
      }
    }
  });

  modal.addEventListener("submit", async (event) => {
    event.preventDefault();

    const form = event.target;

    if (!(form instanceof HTMLFormElement) || !form.matches("#book-form")) {
      return;
    }

    const message = form.querySelector(".message");
    const yearInput = form.elements.year;

    if (!validateYearInput(yearInput, message)) {
      return;
    }

    const formData = new FormData(form);
    const book = Object.fromEntries(formData.entries());

    try {
      if (activeMode === "add") {
        if (message) message.textContent = "Adding book...";
        await addBook(book);
        closeModal(container);
        showToast("Book added.", "success");
        return;
      }

      if (activeMode === "edit" && activeBook) {
        if (message) message.textContent = "Saving changes...";
        await updateBook(activeBook.id, book);
        const updatedBook = { ...activeBook, ...book };
        showToast("Book updated.", "success");
        openViewModal(container, updatedBook);
      }
    } catch (error) {
      if (message) message.textContent = error.message;
      showToast(error.message, "error");
    }
  });

  modal.addEventListener("input", (event) => {
    const target = event.target;

    if (target instanceof HTMLInputElement && target.name === "year") {
      target.value = target.value.replace(/\D/g, "").slice(0, 4);
      const message = modal.querySelector(".message");
      if (message) message.textContent = "";
    }
  });
}

function renderBookList(bookList, books) {
  if (books.length === 0) {
    bookList.innerHTML = `
      <div class="empty-library">
        <h3>No books yet</h3>
        <p class="muted">Use the Add Book button above to create your first book.</p>
      </div>
    `;
    return;
  }

  bookList.innerHTML = books.map((book) => `
    <article class="library-book" style="border-left-color: ${escapeHtml(book.color || "#4f46e5")}">
      <div class="book-summary-row">
        <div>
          <button class="book-title-button" data-view-id="${escapeHtml(book.id)}" type="button">
            ${escapeHtml(book.title || "Untitled Book")}
          </button>
          <p class="muted">by ${escapeHtml(book.author || "Unknown author")}</p>
        </div>
        <div class="book-meta-right">
          <span class="status-pill">${escapeHtml(book.status || "unread")}</span>
          <span class="stars" aria-label="${Number(book.rating || 0)} out of 5 stars">${stars(book.rating)}</span>
        </div>
      </div>
      <div class="book-detail-grid">
        <span><strong>Year:</strong> ${escapeHtml(book.year || "Not set")}</span>
        <span><strong>Genre:</strong> ${escapeHtml(book.genre || "Other")}</span>
        <span><strong>Tags:</strong> ${escapeHtml(book.tags || "None")}</span>
      </div>
    </article>
  `).join("");

  bookList.querySelectorAll("[data-view-id]").forEach((button) => {
    button.addEventListener("click", () => {
      const book = currentBooks.find((item) => item.id === button.dataset.viewId);

      if (book) {
        const page = document.querySelector("#app");
        openViewModal(page, book);
      }
    });
  });
}

function openAddModal(container) {
  activeBook = null;
  activeMode = "add";
  setModalContent(container, renderBookForm("add"));
  showModal(container);
}

function openViewModal(container, book) {
  activeBook = book;
  activeMode = "view";
  setModalContent(container, renderBookForm("view", book));
  showModal(container);
}

function openEditModal(container, book) {
  activeBook = book;
  activeMode = "edit";
  setModalContent(container, renderBookForm("edit", book));
  showModal(container);
}

function setModalContent(container, html) {
  const modalContent = container.querySelector("#modal-content");
  modalContent.innerHTML = html;
}

function showModal(container) {
  const modal = container.querySelector("#book-modal");
  modal.classList.remove("hidden");
  modal.setAttribute("aria-hidden", "false");
  document.body.classList.add("modal-open");
}

function closeModal(container) {
  const modal = container.querySelector("#book-modal");
  modal.classList.add("hidden");
  modal.setAttribute("aria-hidden", "true");
  document.body.classList.remove("modal-open");
  activeBook = null;
  activeMode = "closed";
}

function renderBookForm(mode, book = {}) {
  const today = todayIsoDate();
  const isView = mode === "view";
  const isEdit = mode === "edit";
  const isAdd = mode === "add";
  const disabled = isView ? "disabled" : "";
  const title = isAdd ? "Add a Book" : isEdit ? "Edit Book" : "Book Details";

  return `
    <form id="book-form" class="library-form modal-form">
      <div class="modal-header-row">
        <div>
          <h2 id="modal-title">${title}</h2>
          <p class="muted small">${isView ? "Viewing saved book information." : "Fill in the book information below."}</p>
        </div>
        <button class="modal-close" data-close-modal type="button" aria-label="Close">×</button>
      </div>

      <label>
        Title
        <input name="title" type="text" maxlength="200" value="${escapeAttribute(book.title || "")}" ${disabled} required />
      </label>

      <label>
        Author
        <input name="author" type="text" maxlength="200" value="${escapeAttribute(book.author || "")}" ${disabled} required />
      </label>

      <label>
        Publication Year
        <input name="year" type="text" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" placeholder="1965" value="${escapeAttribute(book.year || "")}" ${disabled} required />
      </label>

      <label>
        Genre
        <select name="genre" ${disabled} required>
          ${genreOptions(BOOK_GENRES.includes(book.genre) ? book.genre : "Other")}
        </select>
      </label>

      <label>
        Synopsis
        <textarea name="synopsis" rows="3" maxlength="3000" ${disabled}>${escapeHtml(book.synopsis || "")}</textarea>
      </label>

      <label>
        Tags
        <input name="tags" type="text" placeholder="fantasy, school, favorite" maxlength="500" value="${escapeAttribute(book.tags || "")}" ${disabled} />
      </label>

      <label>
        Status
        <select name="status" ${disabled}>
          ${statusOption("unread", "Unread", book.status || "unread")}
          ${statusOption("reading", "Reading", book.status || "unread")}
          ${statusOption("read", "Read", book.status || "unread")}
        </select>
      </label>

      <label>
        Notes
        <textarea name="notes" rows="3" maxlength="3000" ${disabled}>${escapeHtml(book.notes || "")}</textarea>
      </label>

      <label>
        Rating
        <select name="rating" ${disabled}>
          ${ratingOption(0, "☆☆☆☆☆ - 0 stars", book.rating)}
          ${ratingOption(1, "★☆☆☆☆ - 1 star", book.rating)}
          ${ratingOption(2, "★★☆☆☆ - 2 stars", book.rating)}
          ${ratingOption(3, "★★★☆☆ - 3 stars", book.rating)}
          ${ratingOption(4, "★★★★☆ - 4 stars", book.rating)}
          ${ratingOption(5, "★★★★★ - 5 stars", book.rating)}
        </select>
      </label>

      <div class="two-cols">
        <label>
          Start Date
          <input name="startDate" type="date" max="${today}" value="${escapeAttribute(book.startDate || "")}" ${disabled} />
        </label>

        <label>
          End Date
          <input name="endDate" type="date" max="${today}" value="${escapeAttribute(book.endDate || "")}" ${disabled} />
        </label>
      </div>

      <label>
        Color
        <input name="color" type="color" value="${escapeAttribute(book.color || "#4f46e5")}" ${disabled} />
      </label>

      <p class="message"></p>

      <div class="modal-button-row">
        ${isAdd ? `<button class="darker-button" type="submit">Add Book</button><button class="lighter-button" data-close-modal type="button">Cancel</button>` : ""}
        ${isView ? `<button class="danger" data-delete-book type="button">Remove</button><button class="darker-button" data-edit-book type="button">Edit</button>` : ""}
        ${isEdit ? `<button class="lighter-button" data-view-cancel type="button">Cancel</button><button class="darker-button" type="submit">OK</button>` : ""}
      </div>
    </form>
  `;
}

function validateYearInput(yearInput, message) {
  const yearText = String(yearInput.value || "").trim();
  const yearNumber = Number(yearText);

  if (!/^[0-9]{4}$/.test(yearText) || yearNumber > 2026) {
    const text = "Publication year must be a 4-digit year from 0000 to 2026.";
    if (message) message.textContent = text;
    showToast(text, "error");
    yearInput.focus();
    return false;
  }

  return true;
}

function stars(rating) {
  const value = Number(rating || 0);
  return "★".repeat(value) + "☆".repeat(5 - value);
}

function ratingOption(value, label, selectedRating = 0) {
  const selected = Number(selectedRating || 0) === value ? "selected" : "";
  return `<option value="${value}" ${selected}>${label}</option>`;
}

function statusOption(value, label, selectedStatus) {
  const selected = selectedStatus === value ? "selected" : "";
  return `<option value="${value}" ${selected}>${label}</option>`;
}

function showToast(message, type = "info") {
  let toast = document.querySelector("#toast");

  if (!toast) {
    toast = document.createElement("div");
    toast.id = "toast";
    document.body.appendChild(toast);
  }

  toast.className = `toast ${type}`;
  toast.textContent = message;

  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => {
    toast.className = "toast";
    toast.textContent = "";
  }, 4500);
}

function todayIsoDate() {
  return new Date().toISOString().slice(0, 10);
}

function genreOptions(selectedGenre = "Other") {
  return BOOK_GENRES.map((genre) => `
    <option value="${escapeAttribute(genre)}" ${genre === selectedGenre ? "selected" : ""}>${escapeHtml(genre)}</option>
  `).join("");
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function escapeAttribute(value) {
  return escapeHtml(value);
}

function navigateTo(path) {
  window.history.pushState({}, "", path);
  window.dispatchEvent(new Event("route-change"));
}
