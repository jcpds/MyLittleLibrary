import { auth } from "../firebase-backend/firebase.js";
import { getMyBooks } from "../firebase-backend/books.js";

export async function renderStatisticsPage(container) {
  if (!auth.currentUser) {
    container.innerHTML = `
      <main class="page-background">
        <section>
          <h1>Statistics</h1>
          <p class = "settings-error">You must be logged in to view statistics</p>
          <button id = "go-to-login" class = "primary-button">Go to Login</button>
        </section>
      </main>
    `;

    document.getElementById("go-to-login").addEventListener("click", () => {
      window.history.pushState([], "", "/login");
      window.dispatchEvent(new Event("route-change"));
    });
    return;
  }

  container.innerHTML = `
    <main class="page-background">
      <section>
        <h1>Statistics</h1>
        <p>Loading your books...</p>
        <div id="statistics-book-list"></div>
      </section>
    </main>
  `;

  try {
    const books = await getMyBooks();
    renderBookList(books);
  } catch (error) {
    document.getElementById("statistics-book-list").innerHTML = `
      <p>Failed to load books: ${error.message}</p>
    `;
  }
}

function renderBookList(books) {
  const bookList = document.getElementById("statistics-book-list");

  if (books.length === 0) {
    bookList.innerHTML = `
      <p>No books found. Add books through the test backend first.</p>
    `;
    return;
  }

  bookList.innerHTML = `
    <h2>Books Found: ${books.length}</h2>

    ${books
      .map((book) => {
        return `
          <article>
            <h3>${escapeHtml(book.title || "Untitled")}</h3>
            <p><strong>Author:</strong> ${escapeHtml(book.author || "Unknown")}</p>
            <p><strong>Status:</strong> ${escapeHtml(book.status || "No status")}</p>
            <p><strong>Rating:</strong> ${escapeHtml(book.rating || "No rating")}</p>
            <p><strong>Start Date:</strong> ${escapeHtml(book.startDate || "No start date")}</p>
            <p><strong>End Date:</strong> ${escapeHtml(book.endDate || "No end date")}</p>
          </article>
        `;
      })
      .join("")}
  `;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}