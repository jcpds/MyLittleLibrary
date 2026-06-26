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
  const startedBooks = getStartedBooksByDate(books);

  content.innerHTML = `
    <section class="statistics-inner-card timeline-card">
      <div class="timeline-header">
        <div>
          <h2>Books Started Over Time</h2>
          <p class="muted">Includes books marked as Read or Reading, based on start date.</p>
        </div>

        <strong>${getStartedBooksTotal(startedBooks)} started</strong>
      </div>

      ${renderStartedBooksGraph(startedBooks)}
    </section>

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
  cutoff.setHours(0, 0, 0, 0);
  cutoff.setDate(cutoff.getDate() - period.days);

  return books.filter((book) => {
    const date = getBookActivityDate(book);
    return date && date >= cutoff;
  });
}

function getBookActivityDate(book) {
  const status = String(book.status || "unread").toLowerCase();

  if (status === "read") {
    return parseDate(book.endDate) || parseDate(book.startDate);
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

function getStartedBooksByDate(books) {
  const countsByDate = {};

  books.forEach((book) => {
    const status = String(book.status || "unread").toLowerCase();

    if (status !== "read" && status !== "reading") {
      return;
    }

    if (!book.startDate) {
      return;
    }

    if (!countsByDate[book.startDate]) {
      countsByDate[book.startDate] = {
        date: book.startDate,
        total: 0
      };
    }

    countsByDate[book.startDate].total += 1;
  });

  return Object.values(countsByDate).sort((first, second) => {
    return parseDate(first.date) - parseDate(second.date);
  });
}

function getStartedBooksTotal(startedBooks) {
  return startedBooks.reduce((sum, item) => {
    return sum + item.total;
  }, 0);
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

function renderStartedBooksGraph(startedBooks) {
  if (startedBooks.length === 0) {
    return `
      <div class="empty-timeline">
        <p class="muted">No read or reading books with start dates found for this period.</p>
      </div>
    `;
  }

  const graph = buildStartedBooksGraph(startedBooks);

  return `
    <div class="timeline-graph">
      <svg class="timeline-svg" viewBox="0 0 760 150" role="img" aria-label="Books started over time">
        <line class="timeline-axis" x1="32" y1="110" x2="728" y2="110"></line>

        ${graph.linePath ? `<path class="timeline-line" d="${graph.linePath}"></path>` : ""}

        ${graph.points
          .map((point) => {
            return `
              <g>
                <title>${escapeHtml(point.label)}: ${point.total} started</title>
                <circle class="timeline-dot" cx="${point.x}" cy="${point.y}" r="5"></circle>
              </g>
            `;
          })
          .join("")}
      </svg>

      <div class="timeline-dates">
        <span>${escapeHtml(graph.startLabel)}</span>
        <span>${escapeHtml(graph.endLabel)}</span>
      </div>
    </div>
  `;
}

function buildStartedBooksGraph(startedBooks) {
  const width = 760;
  const leftPadding = 32;
  const rightPadding = 32;
  const topPadding = 26;
  const baseline = 110;
  const chartWidth = width - leftPadding - rightPadding;
  const maxTotal = Math.max(...startedBooks.map((item) => item.total));

  const points = startedBooks.map((item, index) => {
    const x = startedBooks.length === 1
      ? width / 2
      : leftPadding + (index / (startedBooks.length - 1)) * chartWidth;

    const heightRatio = maxTotal === 0 ? 0 : item.total / maxTotal;
    const y = baseline - Math.max(10, heightRatio * (baseline - topPadding));

    return {
      x: Math.round(x),
      y: Math.round(y),
      total: item.total,
      label: formatLongDate(item.date)
    };
  });

  if (points.length === 1) {
    const point = points[0];

    return {
      points,
      startLabel: formatShortDate(startedBooks[0].date),
      endLabel: "Today",
      linePath: `M ${point.x - 85} ${baseline} L ${point.x} ${point.y} L ${point.x + 85} ${baseline}`
    };
  }

  const linePath = points
    .map((point, index) => {
      return `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`;
    })
    .join(" ");

  return {
    points,
    startLabel: formatShortDate(startedBooks[0].date),
    endLabel: "Today",
    linePath
  };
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

function formatShortDate(value) {
  const date = parseDate(value);

  if (!date) {
    return "No date";
  }

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric"
  });
}

function formatLongDate(value) {
  const date = parseDate(value);

  if (!date) {
    return "No date";
  }

  return date.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric"
  });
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