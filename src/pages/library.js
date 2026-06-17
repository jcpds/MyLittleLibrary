import "../styles/library.css";
import { logoutUser, watchAuth } from "../firebase-backend/auth.js";
import { addBook, updateBook, deleteBook, watchMyBooks, BOOK_GENRES } from "../firebase-backend/books.js";

let unsubscribeBooks = null;
let currentEditingBookId = "";
let currentEditingDuplicateKey = "";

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
  const today = todayIsoDate();
  currentEditingBookId = "";
  currentEditingDuplicateKey = "";

  container.innerHTML = `
    <main class="page-background">
      <section class="library-page">
        <header class="topbar">
          <div>
            <h1>My Little Library</h1>
            <p class="muted">Logged in as ${escapeHtml(user.displayName || user.email)}</p>
          </div>
          <button id="logout" class="secondary" type="button">Logout</button>
        </header>

        <section class="library-grid">
          <form id="book-form" class="library-card library-form">
            <h2 id="form-title">Add a Book</h2>

            <label>
              Title
              <input name="title" type="text" maxlength="200" required />
            </label>

            <label>
              Author
              <input name="author" type="text" maxlength="200" required />
            </label>

            <label>
              Publication Year
              <input name="year" type="text" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" placeholder="1965" required />
            </label>

            <label>
              Genre
              <select name="genre" required>
                ${genreOptions("Other")}
              </select>
            </label>

            <label>
              Synopsis
              <textarea name="synopsis" rows="3" maxlength="3000"></textarea>
            </label>

            <label>
              Tags
              <input name="tags" type="text" placeholder="fantasy, school, favorite" maxlength="500" />
            </label>

            <label>
              Status
              <select name="status">
                <option value="unread">Unread</option>
                <option value="reading">Reading</option>
                <option value="read">Read</option>
              </select>
            </label>

            <label>
              Notes
              <textarea name="notes" rows="3" maxlength="3000"></textarea>
            </label>

            <label>
              Rating
              <select name="rating">
                <option value="0" selected>☆☆☆☆☆ - 0 stars</option>
                <option value="1">★☆☆☆☆ - 1 star</option>
                <option value="2">★★☆☆☆ - 2 stars</option>
                <option value="3">★★★☆☆ - 3 stars</option>
                <option value="4">★★★★☆ - 4 stars</option>
                <option value="5">★★★★★ - 5 stars</option>
              </select>
            </label>

            <div class="two-cols">
              <label>
                Start Date
                <input name="startDate" type="date" max="${today}" />
              </label>

              <label>
                End Date
                <input name="endDate" type="date" max="${today}" />
              </label>
            </div>

            <label>
              Color
              <input name="color" type="color" value="#4f46e5" />
            </label>

            <div class="button-row">
              <button id="save-book" type="submit">Add Book</button>
              <button id="cancel-edit" class="secondary hidden" type="button">Cancel Edit</button>
            </div>

            <p id="book-message" class="message"></p>
          </form>

          <section class="library-card">
            <h2>Your Books</h2>
            <div id="book-list" class="book-list">Loading...</div>
          </section>
        </section>
      </section>
    </main>
  `;

  const form = document.querySelector("#book-form");
  const message = document.querySelector("#book-message");
  const formTitle = document.querySelector("#form-title");
  const saveButton = document.querySelector("#save-book");
  const cancelEditButton = document.querySelector("#cancel-edit");
  const yearInput = form.year;

  yearInput.addEventListener("input", () => {
    yearInput.value = yearInput.value.replace(/\D/g, "").slice(0, 4);
    message.textContent = "";
  });

  document.querySelector("#logout").addEventListener("click", async () => {
    if (unsubscribeBooks) {
      unsubscribeBooks();
      unsubscribeBooks = null;
    }

    await logoutUser();
    navigateTo("/login");
  });

  function resetForm() {
    currentEditingBookId = "";
    currentEditingDuplicateKey = "";
    form.reset();
    form.color.value = "#4f46e5";
    form.rating.value = "0";
    form.genre.value = "Other";
    formTitle.textContent = "Add a Book";
    saveButton.textContent = "Add Book";
    cancelEditButton.classList.add("hidden");
  }

  cancelEditButton.addEventListener("click", () => {
    resetForm();
    message.textContent = "Edit cancelled.";
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const yearText = form.year.value.trim();
    const yearNumber = Number(yearText);

    if (!/^[0-9]{4}$/.test(yearText) || yearNumber > 2026) {
      message.textContent = "Publication year must be a 4-digit year from 0000 to 2026.";
      showToast("Publication year must be a 4-digit year from 0000 to 2026.", "error");
      form.year.focus();
      return;
    }

    const formData = new FormData(event.currentTarget);
    const book = Object.fromEntries(formData.entries());

    try {
      message.textContent = currentEditingBookId ? "Saving changes..." : "Adding book...";

      if (currentEditingBookId) {
        await updateBook(currentEditingBookId, book);
        message.textContent = "Book updated.";
        showToast("Book updated.", "success");
      } else {
        await addBook(book);
        message.textContent = "Book added.";
        showToast("Book added.", "success");
      }

      resetForm();
    } catch (error) {
      message.textContent = error.message;
      showToast(error.message, "error");
    }
  });

  const bookList = document.querySelector("#book-list");

  if (unsubscribeBooks) {
    unsubscribeBooks();
  }

  unsubscribeBooks = watchMyBooks((books) => {
    if (books.length === 0) {
      bookList.innerHTML = `<p class="muted">No books yet. Add one on the left.</p>`;
      return;
    }

    bookList.innerHTML = books.map((book) => `
      <article class="library-book" style="border-left-color: ${escapeHtml(book.color || "#4f46e5")}">
        <div class="book-header">
          <div>
            <h3>${escapeHtml(book.title)}</h3>
            <p class="muted">by ${escapeHtml(book.author)}</p>
          </div>
          <div class="book-actions">
            <button class="secondary" data-edit-id="${escapeHtml(book.id)}" type="button">Edit</button>
            <button class="danger" data-delete-id="${escapeHtml(book.id)}" data-duplicate-key="${escapeHtml(book.duplicateKey || "")}" type="button">Delete</button>
          </div>
        </div>
        <p><strong>Year:</strong> ${escapeHtml(book.year || "Not set")}</p>
        <p><strong>Genre:</strong> ${escapeHtml(book.genre || "Other")}</p>
        <p><strong>Status:</strong> ${escapeHtml(book.status)}</p>
        <p><strong>Rating:</strong> <span class="stars">${stars(book.rating)}</span> <span class="muted">(${Number(book.rating || 0)}/5)</span></p>
        <p><strong>Tags:</strong> ${escapeHtml(book.tags || "None")}</p>
        <p><strong>Dates:</strong> ${escapeHtml(book.startDate || "-")} to ${escapeHtml(book.endDate || "-")}</p>
        <p><strong>Synopsis:</strong> ${escapeHtml(book.synopsis || "")}</p>
        <p><strong>Notes:</strong> ${escapeHtml(book.notes || "")}</p>
      </article>
    `).join("");

    document.querySelectorAll("[data-delete-id]").forEach((button) => {
      button.addEventListener("click", async () => {
        const confirmed = window.confirm("Delete this book?");

        if (!confirmed) {
          return;
        }

        try {
          await deleteBook(button.dataset.deleteId, button.dataset.duplicateKey);
          showToast("Book deleted.", "success");
        } catch (error) {
          showToast(error.message, "error");
        }
      });
    });

    document.querySelectorAll("[data-edit-id]").forEach((button) => {
      button.addEventListener("click", () => {
        const book = books.find((item) => item.id === button.dataset.editId);

        if (!book) {
          return;
        }

        currentEditingBookId = book.id;
        currentEditingDuplicateKey = book.duplicateKey || "";
        form.title.value = book.title || "";
        form.author.value = book.author || "";
        form.year.value = book.year || "";
        form.genre.value = BOOK_GENRES.includes(book.genre) ? book.genre : "Other";
        form.synopsis.value = book.synopsis || "";
        form.tags.value = book.tags || "";
        form.status.value = book.status || "unread";
        form.notes.value = book.notes || "";
        form.rating.value = String(Number(book.rating || 0));
        form.startDate.value = book.startDate || "";
        form.endDate.value = book.endDate || "";
        form.color.value = book.color || "#4f46e5";

        formTitle.textContent = "Edit Book";
        saveButton.textContent = "Save Changes";
        cancelEditButton.classList.remove("hidden");
        message.textContent = "Editing selected book.";
        form.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });
  }, (error) => {
    bookList.innerHTML = `<p class="message">${escapeHtml(error.message)}</p>`;
    showToast(error.message, "error");
  });
}

function stars(rating) {
  const value = Number(rating || 0);
  return "★".repeat(value) + "☆".repeat(5 - value);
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
    <option value="${escapeHtml(genre)}" ${genre === selectedGenre ? "selected" : ""}>${escapeHtml(genre)}</option>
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

function navigateTo(path) {
  window.history.pushState({}, "", path);
  window.dispatchEvent(new Event("route-change"));
}