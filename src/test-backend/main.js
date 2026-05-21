import { registerUser, loginUser, loginWithGoogle, logoutUser, watchAuth } from "../firebase-backend/auth.js";
import { addBook, deleteBook, watchMyBooks } from "../firebase-backend/books.js";
import "./styles.css";

const app = document.querySelector("#app");
let unsubscribeBooks = null;

function stars(rating) {
  const value = Number(rating || 0);
  return "★".repeat(value) + "☆".repeat(5 - value);
}

function renderLogin() {
  if (unsubscribeBooks) {
    unsubscribeBooks();
    unsubscribeBooks = null;
  }

  app.innerHTML = `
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
        <p id="auth-message" class="message"></p>
      </section>
    </main>
  `;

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
    }
  });

  document.querySelector("#google-login").addEventListener("click", async () => {
    authMessage.textContent = "Opening Google login...";
    try {
      await loginWithGoogle();
    } catch (error) {
      authMessage.textContent = error.message;
    }
  });
}

function renderLibrary(user) {
  app.innerHTML = `
    <main class="container">
      <header class="topbar">
        <div>
          <h1>My Little Library</h1>
          <p class="muted">Logged in as ${user.displayName || user.email}</p>
        </div>
        <button id="logout" class="secondary" type="button">Logout</button>
      </header>

      <section class="grid">
        <form id="book-form" class="card form">
          <h2>Add a Book</h2>

          <label>
            Title
            <input name="title" type="text" required />
          </label>

          <label>
            Author
            <input name="author" type="text" required />
          </label>

          <label>
            Synopsis
            <textarea name="synopsis" rows="3"></textarea>
          </label>

          <label>
            Tags
            <input name="tags" type="text" placeholder="fantasy, school, favorite" />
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
            <textarea name="notes" rows="3"></textarea>
          </label>

          <label>
            Rating
            <select name="rating">
              <option value="1">★☆☆☆☆</option>
              <option value="2">★★☆☆☆</option>
              <option value="3">★★★☆☆</option>
              <option value="4">★★★★☆</option>
              <option value="5" selected>★★★★★</option>
            </select>
          </label>

          <div class="two-cols">
            <label>
              Start Date
              <input name="startDate" type="date" />
            </label>

            <label>
              End Date
              <input name="endDate" type="date" />
            </label>
          </div>

          <label>
            Color
            <input name="color" type="color" value="#4f46e5" />
          </label>

          <button type="submit">Add Book</button>
          <p id="book-message" class="message"></p>
        </form>

        <section class="card">
          <h2>Your Books</h2>
          <div id="book-list" class="book-list">Loading...</div>
        </section>
      </section>
    </main>
  `;

  document.querySelector("#logout").addEventListener("click", logoutUser);

  document.querySelector("#book-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const message = document.querySelector("#book-message");
    const formData = new FormData(event.currentTarget);

    const book = Object.fromEntries(formData.entries());

    try {
      message.textContent = "Adding book...";
      await addBook(book);
      event.currentTarget.reset();
      event.currentTarget.color.value = "#4f46e5";
      event.currentTarget.rating.value = "5";
      message.textContent = "Book added.";
    } catch (error) {
      message.textContent = error.message;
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
      <article class="book" style="border-left-color: ${book.color || "#4f46e5"}">
        <div class="book-header">
          <div>
            <h3>${escapeHtml(book.title)}</h3>
            <p class="muted">by ${escapeHtml(book.author)}</p>
          </div>
          <button class="danger" data-delete-id="${book.id}" type="button">Delete</button>
        </div>
        <p><strong>Status:</strong> ${escapeHtml(book.status)}</p>
        <p><strong>Rating:</strong> <span class="stars">${stars(book.rating)}</span></p>
        <p><strong>Tags:</strong> ${escapeHtml(book.tags || "None")}</p>
        <p><strong>Dates:</strong> ${escapeHtml(book.startDate || "-")} to ${escapeHtml(book.endDate || "-")}</p>
        <p><strong>Synopsis:</strong> ${escapeHtml(book.synopsis || "")}</p>
        <p><strong>Notes:</strong> ${escapeHtml(book.notes || "")}</p>
      </article>
    `).join("");

    document.querySelectorAll("[data-delete-id]").forEach((button) => {
      button.addEventListener("click", async () => {
        await deleteBook(button.dataset.deleteId);
      });
    });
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

watchAuth((user) => {
  if (user) {
    renderLibrary(user);
  } else {
    renderLogin();
  }
});
