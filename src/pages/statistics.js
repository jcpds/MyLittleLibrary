import "../styles/statistics.css";
import { auth } from "../firebase-backend/firebase.js";
import { getMyBooks } from "../firebase-backend/books.js";

const PERIODS = {
  month: { label: "Past Month", days: 30 },
  threeMonths: { label: "Past 3 Months", days: 90 },
  sixMonths: { label: "Past 6 Months", days: 180 },
  year: { label: "Past Year", days: 365 },
  all: { label: "All Time", days: null }
};

let allBooks = [];

export async function renderStatisticsPage(container) {
  if (!auth.currentUser) {
    renderLoggedOutView(container);
    return;
  }

  container.innerHTML = `
    <main class="page-background statistics-background">
      <section class="library-page statistics-page">
        <header class="library-topbar">
          <div>
            <h1>Statistics</h1>
            <p class="muted">Review your reading progress and ratings.</p>
          </div>

          <div class="library-actions-main">
            <button id="back-to-library" class="lighter-button" type="button">Back to Library</button>
          </div>
        </header>

        <section class="library-card library-list-card">
          <div class="statistics-card-header">
            <h2>Summary</h2>

            <div class="statistics-filter-row">
              <label for="statistics-period">Time Period</label>
              <select id="statistics-period">
                ${renderPeriodOptions()}
              </select>
            </div>

            <div></div>
          </div>

          <div id="statistics-content">
            <p class="muted">Loading your statistics...</p>
          </div>
        </section>
      </section>
    </main>
  `;

  document.getElementById("back-to-library").addEventListener("click", () => {
    navigateTo("/library");
  });

  try {
    allBooks = await getMyBooks();

    renderStatistics("month");

    document.getElementById("statistics-period").addEventListener("change", (event) => {
      renderStatistics(event.target.value);
    });
  } catch (error) {
    document.getElementById("statistics-content").innerHTML = `
      <p class="statistics-error">Failed to load statistics: ${escapeHtml(error.message)}</p>
    `;
  }
}

function renderLoggedOutView(container) {
  container.innerHTML = `
    <main class="page-background statistics-background">
      <section class="library-page statistics-page">
        <div class="library-card center-card">
          <h1>Statistics</h1>
          <p class="settings-error">You must be logged in to view statistics.</p>
          <button id="go-to-login" class="darker-button" type="button">Go to Login</button>
        </div>
      </section>
    </main>
  `;

  document.getElementById("go-to-login").addEventListener("click", () => {
    navigateTo("/login");
  });
}

function renderStatistics(periodKey) {
  const period = PERIODS[periodKey] || PERIODS.month;
  const books = filterBooksByPeriod(allBooks, period);
  const content = document.getElementById("statistics-content");

  if (allBooks.length === 0) {
    content.innerHTML = `
      <div class="empty-statistics">
        <h2>No books found</h2>
        <p class="muted">Add books in your Library first.</p>
      </div>
    `;
    return;
  }

  if (books.length === 0) {
    content.innerHTML = `
      <div class="empty-statistics">
        <h2>No books found for this period</h2>
        <p class="muted">Try selecting a longer time period.</p>
      </div>
    `;
    return;
  }

  const statusCounts = getStatusCounts(books);
  const ratingCounts = getRatingCounts(books);
  const readingTimes = getReadingTimes(books);
  const averageDays = getAverageDays(readingTimes);
  const averageRating = getAverageRating(books);

  content.innerHTML = `
    <div class="statistics-summary-grid">
      <article class="stat-box">
        <span>Total Books in Period</span>
        <strong>${books.length}</strong>
      </article>

      <article class="stat-box">
        <span>Average Days to Read</span>
        <strong>${averageDays ?? "N/A"}</strong>
      </article>

      <article class="stat-box">
        <span>Average Rating</span>
        <strong>${averageRating ?? "N/A"}</strong>
      </article>
    </div>

    <div class="statistics-grid">
      <section class="statistics-inner-card">
        <h2>Status Breakdown</h2>
        ${renderStatusBreakdown(statusCounts)}
      </section>

      <section class="statistics-inner-card">
        <h2>Rating Breakdown</h2>
        ${renderRatingBreakdown(ratingCounts)}
      </section>
    </div>

    <section class="statistics-inner-card">
      <h2>Reading Time Comparison</h2>
      ${renderReadingTimeComparison(readingTimes)}
    </section>
  `;
}

function renderPeriodOptions() {
  return Object.entries(PERIODS)
    .map(([value, period]) => {
      return `<option value="${value}">${period.label}</option>`;
    })
    .join("");
}

function filterBooksByPeriod(books, period) {
  if (period.days === null) {
    return books;
  }

  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - period.days);

  return books.filter((book) => {
    const date = getBookActivityDate(book);
    return date && date >= cutoff;
  });
}

function getBookActivityDate(book) {
  const status = String(book.status || "unread").toLowerCase();

  if (status === "read") {
    return parseDate(book.endDate);
  }

  if (status === "reading") {
    return parseDate(book.startDate);
  }

  return parseDate(book.createdAt);
}

function getStatusCounts(books) {
  const counts = {
    read: 0,
    reading: 0,
    unread: 0
  };

  books.forEach((book) => {
    const status = String(book.status || "unread").toLowerCase();

    if (status === "read") {
      counts.read += 1;
    } else if (status === "reading") {
      counts.reading += 1;
    } else {
      counts.unread += 1;
    }
  });

  return counts;
}

function getRatingCounts(books) {
  const counts = {
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0
  };

  books.forEach((book) => {
    const rating = Number(book.rating);

    if (rating >= 1 && rating <= 5) {
      counts[rating] += 1;
    }
  });

  return counts;
}

function getAverageRating(books) {
  const ratings = books
    .map((book) => Number(book.rating))
    .filter((rating) => rating >= 1 && rating <= 5);

  if (ratings.length === 0) {
    return null;
  }

  const total = ratings.reduce((sum, rating) => sum + rating, 0);
  return (total / ratings.length).toFixed(1);
}

function getReadingTimes(books) {
  return books
    .filter((book) => book.startDate && book.endDate)
    .map((book) => {
      const startDate = parseDate(book.startDate);
      const endDate = parseDate(book.endDate);

      if (!startDate || !endDate || endDate < startDate) {
        return null;
      }

      return {
        title: book.title || "Untitled Book",
        author: book.author || "Unknown author",
        days: getDaysBetween(startDate, endDate)
      };
    })
    .filter(Boolean)
    .sort((first, second) => first.days - second.days);
}

function getDaysBetween(startDate, endDate) {
  const millisecondsPerDay = 1000 * 60 * 60 * 24;
  return Math.max(1, Math.round((endDate - startDate) / millisecondsPerDay));
}

function getAverageDays(readingTimes) {
  if (readingTimes.length === 0) {
    return null;
  }

  const total = readingTimes.reduce((sum, book) => sum + book.days, 0);
  return Math.round(total / readingTimes.length);
}

function renderStatusBreakdown(counts) {
  return `
    <div class="stat-list">
      <div><span>Read</span><strong>${counts.read}</strong></div>
      <div><span>Reading</span><strong>${counts.reading}</strong></div>
      <div><span>Unread</span><strong>${counts.unread}</strong></div>
    </div>
  `;
}

function renderRatingBreakdown(counts) {
  return `
    <div class="stat-list">
      ${[5, 4, 3, 2, 1]
        .map((rating) => {
          return `
            <div>
              <span>${stars(rating)}</span>
              <strong>${counts[rating]}</strong>
            </div>
          `;
        })
        .join("")}
    </div>
  `;
}

function renderReadingTimeComparison(readingTimes) {
  if (readingTimes.length === 0) {
    return `
      <p class="muted">No completed books with both start and end dates found for this period.</p>
    `;
  }

  return `
    <div class="reading-time-list">
      ${readingTimes
        .map((book) => {
          return `
            <article class="reading-time-item">
              <div>
                <h3>${escapeHtml(book.title)}</h3>
                <p class="muted">by ${escapeHtml(book.author)}</p>
              </div>

              <strong>${book.days} ${book.days === 1 ? "day" : "days"}</strong>
            </article>
          `;
        })
        .join("")}
    </div>
  `;
}

function parseDate(value) {
  if (!value) {
    return null;
  }

  if (typeof value.toDate === "function") {
    return value.toDate();
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return date;
}

function stars(rating) {
  return "★".repeat(rating) + "☆".repeat(5 - rating);
}

function navigateTo(path) {
  window.history.pushState({}, "", path);
  window.dispatchEvent(new Event("route-change"));
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}