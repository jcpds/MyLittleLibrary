import "../styles/library.css";
import { logoutUser, watchAuth } from "../firebase-backend/auth.js";
import { addBook, updateBook, deleteBook, watchMyBooks, BOOK_GENRES } from "../firebase-backend/books.js";

const DEFAULT_BOOK_COVER = "/assets/default-book-cover.svg";

let unsubscribeBooks = null;
let currentBooks = [];
let activeBook = null;
let activeMode = "closed";
let selectedCoverDataUrl = "";
let librarySearchQuery = "";
let libraryFilters = {
  genre: "all",
  status: "all",
  rating: "all"
};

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

function closeLibraryDropdown(event) {
  const menuWrapper = document.querySelector(".library-menu-wrapper");
  const menuButton = document.querySelector("#library-menu-button");
  const dropdown = document.querySelector("#library-dropdown");

  if (!menuWrapper || !menuButton || !dropdown || menuWrapper.contains(event.target)) {
    return;
  }

  dropdown.classList.remove("open");
  dropdown.setAttribute("aria-hidden", "true");
  menuButton.setAttribute("aria-expanded", "false");
}

function renderLibrary(container, user) {
  activeBook = null;
  activeMode = "closed";
  selectedCoverDataUrl = "";

  const profilePhoto = localStorage.getItem("mll_profile_photo") || user.photoURL || "";

  container.innerHTML = `
    <main class="page-background">
      <section class="library-page">
        <header class="library-topbar">
          <div>
            <h1>My Little Library</h1>
            <p class="muted">Logged in as ${escapeHtml(user.displayName || user.email)}</p>
          </div>

          <div class="library-actions-main">
            <button id="add-book-open" class="darker-button" type="button">Add Book</button>

            <button
              id="profile-settings"
              class="library-avatar-button"
              type="button"
              aria-label="Edit profile photo"
            >
              ${profilePhoto
                ? `<img src="${profilePhoto.replace(/"/g, "&quot;")}" class="library-avatar" alt="Profile photo" />`
                : ""}
            </button>

            <div class="library-menu-wrapper">
              <button
                id="library-menu-button"
                class="library-menu-button"
                type="button"
                aria-label="Open navigation menu"
                aria-expanded="false"
                aria-haspopup="true"
              >
                <span class="library-menu-line"></span>
                <span class="library-menu-line"></span>
                <span class="library-menu-line"></span>
              </button>

              <div
                id="library-dropdown"
                class="library-dropdown"
                role="menu"
                aria-hidden="true"
              >
                <button type="button" data-library-path="/customization" role="menuitem">
                  Customization
                </button>

                <button type="button" data-library-path="/reading-goal" role="menuitem">
                  Reading Goal
                </button>

                <button type="button" data-library-path="/settings" role="menuitem">
                  Settings
                </button>

                <button type="button" data-library-path="/statistics" role="menuitem">
                  Statistics
                </button>

                <button type="button" data-library-path="/import-export-books" role="menuitem">
                  Import / Export Books
                </button>

                <button id="logout" type="button" role="menuitem">
                  Logout
                </button>
              </div>
            </div>
          </div>
        </header>

        <section id="library-content" class="library-card library-list-card">
          <div class="list-heading-row">
            <div>
              <h2>Your Books</h2>
              <p class="muted small">Click a book title to view details, edit, or remove it.</p>
            </div>
          </div>

          <div class="library-search-filter-bar">
            <label class="library-search-box" for="library-search">
              <span class="library-search-icon" aria-hidden="true">⌕</span>
              <input
                id="library-search"
                type="search"
                placeholder="Search title, author, genre, tags, notes..."
                autocomplete="off"
              />
            </label>

            <div class="library-filter-wrap">
              <button
                id="library-filter-toggle"
                class="library-filter-toggle"
                type="button"
                aria-expanded="false"
                aria-controls="library-filter-panel"
              >
                <span aria-hidden="true">☷</span>
                Filters
              </button>

              <div id="library-filter-panel" class="library-filter-panel" hidden>
                <label>
                  Genre
                  <select id="library-filter-genre">
                    <option value="all">All genres</option>
                    ${BOOK_GENRES.map((genre) => `<option value="${escapeAttribute(genre)}">${escapeHtml(genre)}</option>`).join("")}
                  </select>
                </label>

                <label>
                  Status
                  <select id="library-filter-status">
                    <option value="all">All statuses</option>
                    <option value="unread">Unread</option>
                    <option value="reading">Reading</option>
                    <option value="read">Read</option>
                  </select>
                </label>

                <label>
                  Rating
                  <select id="library-filter-rating">
                    <option value="all">Any rating</option>
                    <option value="4">4 stars & up</option>
                    <option value="3">3 stars & up</option>
                    <option value="2">2 stars & up</option>
                    <option value="1">1 star & up</option>
                  </select>
                </label>

                <button id="library-clear-filters" class="library-clear-filters" type="button">
                  Clear filters
                </button>
              </div>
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

  const addBookButton = container.querySelector("#add-book-open");
  const profileSettingsButton = container.querySelector("#profile-settings");
  const menuButton = container.querySelector("#library-menu-button");
  const dropdown = container.querySelector("#library-dropdown");
  const logoutButton = container.querySelector("#logout");
  const bookList = container.querySelector("#book-list");
  const searchInput = container.querySelector("#library-search");
  const filterToggle = container.querySelector("#library-filter-toggle");
  const filterPanel = container.querySelector("#library-filter-panel");
  const genreFilter = container.querySelector("#library-filter-genre");
  const statusFilter = container.querySelector("#library-filter-status");
  const ratingFilter = container.querySelector("#library-filter-rating");
  const clearFiltersButton = container.querySelector("#library-clear-filters");
  const modal = container.querySelector("#book-modal");
  const backdrop = container.querySelector("#book-modal-backdrop");

  searchInput.addEventListener("input", () => {
    librarySearchQuery = searchInput.value;
    renderFilteredBookList(bookList);
  });

  filterToggle.addEventListener("click", () => {
    const opening = filterPanel.hidden;
    filterPanel.hidden = !opening;
    filterToggle.setAttribute("aria-expanded", String(opening));
  });

  genreFilter.addEventListener("change", () => {
    libraryFilters.genre = genreFilter.value;
    renderFilteredBookList(bookList);
  });

  statusFilter.addEventListener("change", () => {
    libraryFilters.status = statusFilter.value;
    renderFilteredBookList(bookList);
  });

  ratingFilter.addEventListener("change", () => {
    libraryFilters.rating = ratingFilter.value;
    renderFilteredBookList(bookList);
  });

  clearFiltersButton.addEventListener("click", () => {
    librarySearchQuery = "";
    libraryFilters = { genre: "all", status: "all", rating: "all" };
    searchInput.value = "";
    genreFilter.value = "all";
    statusFilter.value = "all";
    ratingFilter.value = "all";
    renderFilteredBookList(bookList);
  });

  addBookButton.addEventListener("click", () => openAddModal(container));
  profileSettingsButton.addEventListener("click", () => navigateTo("/settings"));
  backdrop.addEventListener("click", () => closeModal(container));
  menuButton.addEventListener("click", (event) => {
    event.stopPropagation();

    const isOpen = dropdown.classList.toggle("open");

    menuButton.setAttribute("aria-expanded", String(isOpen));
    dropdown.setAttribute("aria-hidden", String(!isOpen));
  });

  dropdown.addEventListener("click", (event) => {
    event.stopPropagation();

    const navigationButton = event.target.closest("[data-library-path]");

    if (navigationButton) {
      navigateTo(navigationButton.dataset.libraryPath);
    }
  });

  document.removeEventListener("click", closeLibraryDropdown);
  document.addEventListener("click", closeLibraryDropdown);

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
    renderFilteredBookList(bookList);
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

    book.coverImageDataUrl = selectedCoverDataUrl || activeBook?.coverImageDataUrl || "";
    book.coverImageName = form.dataset.coverImageName || activeBook?.coverImageName || "";

    if (book.status === "unread") {
      book.startDate = "N/A";
      book.endDate = "N/A";
      book.rating = "0";
    } else if (book.status === "reading") {
      book.endDate = "N/A";
      book.rating = "0";
    }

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

  modal.addEventListener("change", (event) => {
    const target = event.target;

    if (target instanceof HTMLSelectElement && target.name === "status") {
      applyStatusLockedFields(modal.querySelector("#book-form"));
    }

    if (target instanceof HTMLInputElement && target.name === "coverImageFile") {
      const file = target.files?.[0];
      if (file) {
        handleCoverFile(file, modal.querySelector("#book-form"));
      }
    }
  });

  modal.addEventListener("dragover", (event) => {
    const dropZone = event.target instanceof HTMLElement
      ? event.target.closest(".cover-drop-zone")
      : null;

    if (dropZone) {
      event.preventDefault();
      dropZone.classList.add("is-dragging");
    }
  });

  modal.addEventListener("dragleave", (event) => {
    const dropZone = event.target instanceof HTMLElement
      ? event.target.closest(".cover-drop-zone")
      : null;

    if (dropZone) {
      dropZone.classList.remove("is-dragging");
    }
  });

  modal.addEventListener("drop", (event) => {
    const dropZone = event.target instanceof HTMLElement
      ? event.target.closest(".cover-drop-zone")
      : null;

    if (!dropZone) {
      return;
    }

    event.preventDefault();
    dropZone.classList.remove("is-dragging");
    const file = event.dataTransfer?.files?.[0];
    if (file) {
      handleCoverFile(file, modal.querySelector("#book-form"));
    }
  });
}

function normalizeSearchValue(value) {
  return String(value ?? "").toLowerCase().trim();
}

function bookMatchesLibrarySearch(book) {
  const query = normalizeSearchValue(librarySearchQuery);

  if (!query) {
    return true;
  }

  const searchableText = [
    book.title,
    book.author,
    book.synopsis,
    book.tags,
    book.genre,
    book.status,
    book.notes,
    book.year
  ]
    .map(normalizeSearchValue)
    .join(" ");

  return searchableText.includes(query);
}

function bookMatchesLibraryFilters(book) {
  if (libraryFilters.genre !== "all" && book.genre !== libraryFilters.genre) {
    return false;
  }

  if (libraryFilters.status !== "all" && book.status !== libraryFilters.status) {
    return false;
  }

  if (libraryFilters.rating !== "all") {
    const minimumRating = Number(libraryFilters.rating);
    const bookRating = Number(book.rating || 0);

    if (bookRating < minimumRating) {
      return false;
    }
  }

  return true;
}

function renderFilteredBookList(bookList) {
  const filteredBooks = currentBooks.filter((book) =>
    bookMatchesLibrarySearch(book) && bookMatchesLibraryFilters(book)
  );

  if (currentBooks.length > 0 && filteredBooks.length === 0) {
    bookList.innerHTML = `
      <div class="empty-library">
        <h3>No matching books</h3>
        <p class="muted">Try changing your search or clearing one of the filters.</p>
      </div>
    `;
    return;
  }

  renderBookList(bookList, filteredBooks);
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
        <div class="book-list-left">
          <img class="book-cover-thumb" src="${escapeAttribute(book.coverImageDataUrl || DEFAULT_BOOK_COVER)}" alt="${escapeAttribute((book.title || "Book") + " cover")}" />
          <div>
            <button class="book-title-button" data-view-id="${escapeHtml(book.id)}" type="button">
              ${escapeHtml(book.title || "Untitled Book")}
            </button>
            <p class="muted">by ${escapeHtml(book.author || "Unknown author")}</p>
          </div>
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
  selectedCoverDataUrl = "";
  setModalContent(container, renderBookForm("add"));
  showModal(container);
  initializeModalForm(container);
}

function openViewModal(container, book) {
  activeBook = book;
  activeMode = "view";
  selectedCoverDataUrl = book.coverImageDataUrl || "";
  setModalContent(container, renderBookForm("view", book));
  showModal(container);
  initializeModalForm(container);
}

function openEditModal(container, book) {
  activeBook = book;
  activeMode = "edit";
  selectedCoverDataUrl = book.coverImageDataUrl || "";
  setModalContent(container, renderBookForm("edit", book));
  showModal(container);
  initializeModalForm(container);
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
  selectedCoverDataUrl = "";
}

function initializeModalForm(container) {
  const form = container.querySelector("#book-form");
  if (!form) return;
  applyStatusLockedFields(form);
}

function renderBookForm(mode, book = {}) {
  const today = todayIsoDate();
  const isView = mode === "view";
  const isEdit = mode === "edit";
  const isAdd = mode === "add";
  const disabled = isView ? "disabled" : "";
  const title = isAdd ? "Add a Book" : isEdit ? "Edit Book" : "Book Details";
  const status = book.status || "unread";
  const isUnread = status === "unread";
  const isReading = status === "reading";
  const startDateValue = isUnread ? "N/A" : (book.startDate || "");
  const endDateValue = (isUnread || isReading) ? "N/A" : (book.endDate || "");
  const ratingValue = status === "read" ? Number(book.rating || 1) : 0;
  const ratingLocked = isView || status !== "read";
  const coverImage = book.coverImageDataUrl || DEFAULT_BOOK_COVER;

  return `
    <form id="book-form" class="library-form modal-form" data-cover-image-name="${escapeAttribute(book.coverImageName || "")}">
      <div class="modal-header-row">
        <div>
          <h2 id="modal-title">${title}</h2>
          <p class="muted small">${isView ? "Viewing saved book information." : "Fill in the book information below."}</p>
        </div>
        <button class="modal-close" data-close-modal type="button" aria-label="Close">×</button>
      </div>

      <div class="cover-field">
        <span class="cover-label">Book Cover</span>
        <div class="cover-control-row">
          <img id="cover-preview" class="cover-preview" src="${escapeAttribute(coverImage)}" alt="Book cover preview" />
          <label class="cover-drop-zone ${isView ? "is-readonly" : ""}">
            <input name="coverImageFile" type="file" accept="image/*" ${disabled} />
            <span>${isView ? "Cover image" : "Drag and drop a cover image here, or click to choose one."}</span>
            <small>${isView ? "The default icon is shown if no cover was uploaded." : "PNG/JPG/WebP/GIF accepted. Small images work best."}</small>
          </label>
        </div>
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
          ${statusOption("unread", "Unread", status)}
          ${statusOption("reading", "Reading", status)}
          ${statusOption("read", "Read", status)}
        </select>
      </label>

      <label>
        Notes
        <textarea name="notes" rows="3" maxlength="3000" ${disabled}>${escapeHtml(book.notes || "")}</textarea>
      </label>

      <label>
        Rating
        <select name="rating" ${ratingLocked ? "disabled" : ""}>
          ${status !== "read" ? `<option value="0" selected>Not available until book is marked Read</option>` : ""}
          ${ratingOption(1, "★☆☆☆☆ - 1 star", ratingValue)}
          ${ratingOption(2, "★★☆☆☆ - 2 stars", ratingValue)}
          ${ratingOption(3, "★★★☆☆ - 3 stars", ratingValue)}
          ${ratingOption(4, "★★★★☆ - 4 stars", ratingValue)}
          ${ratingOption(5, "★★★★★ - 5 stars", ratingValue)}
        </select>
        <small class="muted">Rating is available only after the book is marked Read.</small>
      </label>

      <div class="two-cols">
        <label>
          Start Date
          <input name="startDate" data-date-field="startDate" type="${isUnread ? "text" : "date"}" max="${today}" value="${escapeAttribute(startDateValue)}" ${isUnread || isView ? "disabled" : ""} />
        </label>

        <label>
          End Date
          <input name="endDate" data-date-field="endDate" type="${(isUnread || isReading) ? "text" : "date"}" max="${today}" value="${escapeAttribute(endDateValue)}" ${isUnread || isReading || isView ? "disabled" : ""} />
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

function applyStatusLockedFields(form) {
  if (!form) return;

  const status = form.elements.status?.value || "unread";
  const startInput = form.elements.startDate;
  const endInput = form.elements.endDate;
  const ratingSelect = form.elements.rating;
  const isView = activeMode === "view";

  if (startInput instanceof HTMLInputElement) {
    if (status === "unread") {
      startInput.type = "text";
      startInput.value = "N/A";
      startInput.disabled = true;
      startInput.classList.add("date-na");
    } else {
      startInput.type = "date";
      startInput.disabled = isView;
      startInput.classList.remove("date-na");
      if (startInput.value === "N/A") startInput.value = "";
    }
  }

  if (endInput instanceof HTMLInputElement) {
    if (status === "unread" || status === "reading") {
      endInput.type = "text";
      endInput.value = "N/A";
      endInput.disabled = true;
      endInput.classList.add("date-na");
    } else {
      endInput.type = "date";
      endInput.disabled = isView;
      endInput.classList.remove("date-na");
      if (endInput.value === "N/A") endInput.value = "";
    }
  }

  if (ratingSelect instanceof HTMLSelectElement) {
    if (status !== "read") {
      ratingSelect.value = "0";
      ratingSelect.disabled = true;
    } else {
      if (ratingSelect.value === "0") ratingSelect.value = "1";
      ratingSelect.disabled = isView;
    }
  }
}

async function handleCoverFile(file, form) {
  const message = form?.querySelector(".message");

  if (!file.type.startsWith("image/")) {
    const text = "Please choose an image file for the book cover.";
    if (message) message.textContent = text;
    showToast(text, "error");
    return;
  }

  const maxBytes = 700 * 1024;
  if (file.size > maxBytes) {
    const text = "Cover image is too large. Please use an image under 700 KB.";
    if (message) message.textContent = text;
    showToast(text, "error");
    return;
  }

  const dataUrl = await readFileAsDataUrl(file);
  selectedCoverDataUrl = dataUrl;

  if (form) {
    form.dataset.coverImageName = file.name;
  }

  const preview = document.querySelector("#cover-preview");
  if (preview instanceof HTMLImageElement) {
    preview.src = dataUrl;
  }

  if (message) message.textContent = "Cover image ready.";
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Could not read the selected cover image."));
    reader.readAsDataURL(file);
  });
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
  if (value < 1) return "Not rated";
  return "★".repeat(value) + "☆".repeat(5 - value);
}

function ratingOption(value, label, selectedRating = 1) {
  const selected = Number(selectedRating || 1) === value ? "selected" : "";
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
