import { registerUser, loginUser, loginWithGoogle, logoutUser, watchAuth } from "../firebase-backend/auth.js";
import { addBook, updateBook, deleteBook, watchMyBooks, BOOK_GENRES } from "../firebase-backend/books.js";
import { initNotificationBanner } from "../components/notification-banner.js";
import "./styles.css";
import "../styles/main.css";

const app = document.querySelector("#app");
let unsubscribeBooks = null;
let currentEditingBookId = "";
let currentEditingDuplicateKey = "";

//SVG gear icon used for the settings button in both the login and library views.
//Stored as a string so it can be injected into innerHTML in both renderLogin() and renderLibrary().
const settingsGearSvg = `<svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M11.49 3.17c-.38-1.56-2.6-1.56-2.98 0a1.532 1.532 0 01-2.286.948c-1.372-.836-2.942.734-2.106 2.106.54.886.061 2.042-.947 2.287-1.561.379-1.561 2.6 0 2.978a1.532 1.532 0 01.947 2.287c-.836 1.372.734 2.942 2.106 2.106a1.532 1.532 0 012.287.947c.379 1.561 2.6 1.561 2.978 0a1.533 1.533 0 012.287-.947c1.372.836 2.942-.734 2.106-2.106a1.533 1.533 0 01.947-2.287c1.561-.379 1.561-2.6 0-2.978a1.532 1.532 0 01-.947-2.287c.836-1.372-.734-2.942-2.106-2.106a1.532 1.532 0 01-2.287-.947zM10 13a3 3 0 100-6 3 3 0 000 6z" clip-rule="evenodd" /></svg>`;

//navigateToSettings()
//Used by the settings button in both views.
//Uses a full page navigation instead of the SPA route-change event because this is a separate entry point from the main app.
function navigateToSettings() {
  window.location.href = "/settings";
}

function stars(rating) {
  const value = Number(rating || 0);
  if (value < 1) return "Not rated";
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

function renderLogin() {
  if (unsubscribeBooks) {
    unsubscribeBooks();
    unsubscribeBooks = null;
  }

  app.innerHTML = `
    <div class="login-topbar">
      <button id="settings-btn" class="tb-settings-btn" aria-label="Settings">${settingsGearSvg}</button>
    </div>
    <main class="container narrow">
      <section class="card">
        <h1>My Little Library</h1>
        <p class="muted">Firebase login + Firestore book test website.</p>

        <div class="tabs">
          <button id="show-login" class="tab active">Login</button>
          <button id="show-register" class="tab">Register</button>
        </div>

        <form id="auth-form" class="form">
          <label id="name-row" class="hidden">
            Name
            <input id="name" type="text" autocomplete="name" />
          </label>

          <label>
            Email
            <input id="email" type="email" autocomplete="email" required />
          </label>

          <label>
            Password
            <input id="password" type="password" autocomplete="current-password" minlength="6" required />
          </label>

          <button id="auth-submit" type="submit">Login</button>
        </form>

        <button id="google-login" class="secondary" type="button">Login with Google</button>
        <p class="muted small">For Google login, Firebase Authentication must have Google enabled and localhost authorized.</p>
        <p id="auth-message" class="message"></p>
      </section>
    </main>
  `;

  document.querySelector("#settings-btn").addEventListener("click", navigateToSettings);

  let mode = "login";
  const nameRow = document.querySelector("#name-row");
  const authSubmit = document.querySelector("#auth-submit");
  const authMessage = document.querySelector("#auth-message");
  const showLogin = document.querySelector("#show-login");
  const showRegister = document.querySelector("#show-register");

  function setMode(nextMode) {
    mode = nextMode;
    nameRow.classList.toggle("hidden", mode !== "register");
    authSubmit.textContent = mode === "register" ? "Register" : "Login";
    showLogin.classList.toggle("active", mode === "login");
    showRegister.classList.toggle("active", mode === "register");
    authMessage.textContent = "";
  }

  showLogin.addEventListener("click", () => setMode("login"));
  showRegister.addEventListener("click", () => setMode("register"));

  document.querySelector("#auth-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    authMessage.textContent = "Working...";

    const name = document.querySelector("#name").value;
    const email = document.querySelector("#email").value;
    const password = document.querySelector("#password").value;

    try {
      if (mode === "register") {
        await registerUser(name, email, password);
      } else {
        await loginUser(email, password);
      }
    } catch (error) {
      authMessage.textContent = error.message;
      showToast(error.message, "error");
    }
  });

  document.querySelector("#google-login").addEventListener("click", async () => {
    authMessage.textContent = "Opening Google login...";
    try {
      await loginWithGoogle();
    } catch (error) {
      authMessage.textContent = error.message;
      showToast(error.message, "error");
    }
  });
}

function renderLibrary(user) {
  const today = todayIsoDate();
  currentEditingBookId = "";
  currentEditingDuplicateKey = "";

  app.innerHTML = `
    <main class="container">
      <header class="topbar">
        <div>
          <h1>My Little Library</h1>
          <p class="muted">Logged in as ${escapeHtml(user.displayName || user.email)}</p>
        </div>
        <div class="topbar-right">
          <button id="settings-btn" class="tb-settings-btn" aria-label="Settings">${settingsGearSvg}</button>
          <button id="logout" class="secondary" type="button">Logout</button>
        </div>
      </header>

      <section class="grid">
        <form id="book-form" class="card form">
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
              <option value="0" selected>Not available until book is marked Read</option>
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

        <section class="card">
          <h2>Your Books</h2>
          <div id="book-list" class="book-list">Loading...</div>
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

  function applyStatusLockedFields() {
    const status = form.status.value || "unread";
    if (status === "unread") {
      form.startDate.type = "text";
      form.startDate.value = "N/A";
      form.startDate.disabled = true;
      form.endDate.type = "text";
      form.endDate.value = "N/A";
      form.endDate.disabled = true;
      form.rating.value = "0";
      form.rating.disabled = true;
    } else if (status === "reading") {
      form.startDate.type = "date";
      form.startDate.disabled = false;
      if (form.startDate.value === "N/A") form.startDate.value = "";
      form.endDate.type = "text";
      form.endDate.value = "N/A";
      form.endDate.disabled = true;
      form.rating.value = "0";
      form.rating.disabled = true;
    } else {
      form.startDate.type = "date";
      form.startDate.disabled = false;
      if (form.startDate.value === "N/A") form.startDate.value = "";
      form.endDate.type = "date";
      form.endDate.disabled = false;
      if (form.endDate.value === "N/A") form.endDate.value = "";
      form.rating.disabled = false;
      if (form.rating.value === "0") form.rating.value = "1";
    }
  }

  form.status.addEventListener("change", applyStatusLockedFields);
  applyStatusLockedFields();


  document.querySelector("#settings-btn").addEventListener("click", navigateToSettings);
  document.querySelector("#logout").addEventListener("click", logoutUser);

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
      <article class="book" style="border-left-color: ${escapeHtml(book.color || "#4f46e5")}">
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
        applyStatusLockedFields();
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

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

app.innerHTML = `<main class="container narrow"><section class="card"><h1>Loading Firebase...</h1></section></main>`;

initNotificationBanner();

watchAuth((user) => {
  if (user) {
    renderLibrary(user);
  } else {
    renderLogin();
  }
});
