import "../styles/statistics.css";
import { auth } from "../firebase-backend/firebase.js";
import { getMyBooks } from "../firebase-backend/books.js";
import { renderHeader, setupHeaderNavigation } from "../components/header.js";

const PERIODS = {
  month: { label: "Past Month", days: 30 },
  threeMonths: { label: "Past 3 Months", days: 90 },
  sixMonths: { label: "Past 6 Months", days: 180 },
  year: { label: "Past Year", days: 365 },
  all: { label: "All Time", days: null }
};

const GRAPH = {
  width: 800,
  topPadding: 20,
  floorLine: 100,
  leftPadding: 0,
  rightPadding: 0
};

let allBooks = [];
let currentPeriodKey = "month";
let readingTimeSortOrder = "shortest";

export async function renderStatisticsPage(container) {
  if (!auth.currentUser) {
    renderLoggedOutView(container);
    return;
  }

  const profilePhoto = localStorage.getItem("mll_profile_photo") || auth.currentUser?.photoURL || null;

  container.innerHTML = `
    <main class="page-background statistics-background">
      ${renderHeader("statistics", profilePhoto)}
      <section class="library-page statistics-page">
        <section class="library-card library-list-card">
          <div class="statistics-card-header">
            <h2>Summary</h2>

            <div class="statistics-filter-row">
              <label for="statistics-period">Time Period</label>
              <select id="statistics-period">
                ${renderPeriodOptions()}
              </select>
            </div>

            <button id="export-report" class="darker-button" type="button">
              Export Report
            </button>
          </div>

          <div id="statistics-content">
            <p class="muted">Loading your statistics...</p>
          </div>
        </section>
      </section>

      <div id="export-options-modal" class="export-options-modal" hidden>
        <div
          class="export-options-dialog"
          role="dialog"
          aria-modal="true"
          aria-labelledby="export-options-title"
        >
          <h2 id="export-options-title">Choose what to export</h2>

          <label class="export-option">
            <input type="radio" name="export-type" value="statistics">
            <span>Statistics only</span>
          </label>

          <label class="export-option">
            <input type="radio" name="export-type" value="catalog">
            <span>Catalog only</span>
          </label>

          <label class="export-option">
            <input type="radio" name="export-type" value="both" checked>
            <span>Statistics and Catalog</span>
          </label>

          <div class="export-options-actions">
            <button id="cancel-export" class="lighter-button" type="button">
              Cancel
            </button>

            <button id="confirm-export" class="darker-button" type="button">
              Export
            </button>
          </div>
        </div>
      </div>
    </main>
  `;

  setupHeaderNavigation();

  document.getElementById("export-report").addEventListener("click", openExportOptions);
  document.getElementById("cancel-export").addEventListener("click", closeExportOptions);
  document.getElementById("confirm-export").addEventListener("click", confirmExport);
  document.getElementById("export-options-modal").addEventListener("click", handleExportModalClick);

  document.getElementById("statistics-content").addEventListener("click", handleStatisticsClick);

  try {
    allBooks = await getMyBooks();

    renderStatistics(currentPeriodKey);

    document.getElementById("statistics-period").addEventListener("change", (event) => {
      currentPeriodKey = event.target.value;
      renderStatistics(currentPeriodKey);
    });
  } catch (error) {
    document.getElementById("statistics-content").innerHTML = `
      <p class="statistics-error">Failed to load statistics: ${escapeHtml(error.message)}</p>
    `;
  }
}

function handleStatisticsClick(event) {
  const sortButton = event.target.closest("#reading-time-sort-toggle");

  if (sortButton) {
    readingTimeSortOrder = readingTimeSortOrder === "shortest" ? "longest" : "shortest";
    renderStatistics(currentPeriodKey);
    return;
  }

  handleTimelineClick(event);
}

function handleTimelineClick(event) {
  const content = event.currentTarget;
  const point = event.target.closest(".timeline-point");
  const selection = content.querySelector(".timeline-selection");

  if (!selection) {
    return;
  }

  if (!point) {
    clearTimelineSelection(content, selection);
    return;
  }

  const wasSelected = point.classList.contains("is-selected");

  content.querySelectorAll(".timeline-point").forEach((otherPoint) => {
    otherPoint.classList.remove("is-selected");
  });

  if (wasSelected) {
    resetTimelineSelection(selection);
    return;
  }

  point.classList.add("is-selected");
  updateTimelineSelection(selection, point.dataset.total, point.dataset.label);
}

function clearTimelineSelection(content, selection) {
  content.querySelectorAll(".timeline-point").forEach((point) => {
    point.classList.remove("is-selected");
  });

  resetTimelineSelection(selection);
}

function resetTimelineSelection(selection) {
  selection.innerHTML = `<span>Select a point</span>`;
  selection.classList.remove("has-selection");
}

function updateTimelineSelection(selection, totalValue, label) {
  const total = Number(totalValue);
  const word = total === 1 ? "book" : "books";

  selection.innerHTML = `
    <strong>${total}</strong>
    <span>${word}</span>
    <em>${escapeHtml(label)}</em>
  `;

  selection.classList.add("has-selection");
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
  const unreadBooks = getUnreadBooksByAddedDate(books);
  const averageDays = getAverageDays(readingTimes);
  const averageRating = getAverageRating(books);
  const startedBooks = getStartedBookBuckets(books, periodKey, period);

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

    <section class="statistics-inner-card unread-card">
      <div class="unread-card-header">
        <div>
          <h2>Unread Books</h2>
          <p class="muted">Listed by the order they were added.</p>
        </div>

        <strong>${unreadBooks.length} unread</strong>
      </div>

      ${renderUnreadBooks(unreadBooks)}
    </section>

    <section class="statistics-inner-card reading-time-card">
      <div class="reading-time-header">
        <h2>Reading Time Comparison</h2>

        <button id="reading-time-sort-toggle" class="reading-time-sort-button" type="button">
          ${readingTimeSortOrder === "shortest" ? "Longest First" : "Shortest First"}
        </button>
      </div>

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

function getUnreadBooksByAddedDate(books) {
  return books
    .filter((book) => {
      const status = String(book.status || "unread").toLowerCase();
      return status === "unread";
    })
    .map((book) => {
      const addedDate = parseDate(book.createdAt);

      return {
        title: book.title || "Untitled Book",
        author: book.author || "Unknown author",
        addedDate,
        addedLabel: addedDate ? formatLongDate(addedDate) : "No date found",
        daysAgo: getDaysAgo(addedDate)
      };
    })
    .sort((first, second) => {
      if (!first.addedDate && !second.addedDate) {
        return 0;
      }

      if (!first.addedDate) {
        return 1;
      }

      if (!second.addedDate) {
        return -1;
      }

      return first.addedDate - second.addedDate;
    });
}

function getStartedBookBuckets(books, periodKey, period) {
  const bucketsByDate = {};
  const startedDates = getStartedDates(books);

  if (startedDates.length === 0) {
    return [];
  }

  let currentBucketDate = getBucketInfo(getFirstBucketDate(startedDates, period), periodKey).date;
  const todayBucketDate = getBucketInfo(new Date(), periodKey).date;

  while (currentBucketDate <= todayBucketDate) {
    const bucket = getBucketInfo(currentBucketDate, periodKey);
    const key = getDateKey(bucket.date);

    bucketsByDate[key] = {
      date: bucket.date,
      label: bucket.label,
      total: 0
    };

    currentBucketDate = getNextBucketDate(currentBucketDate, periodKey);
  }

  startedDates.forEach((date) => {
    const bucket = getBucketInfo(date, periodKey);
    const key = getDateKey(bucket.date);

    if (!bucketsByDate[key]) {
      bucketsByDate[key] = {
        date: bucket.date,
        label: bucket.label,
        total: 0
      };
    }

    bucketsByDate[key].total += 1;
  });

  return Object.values(bucketsByDate).sort((first, second) => {
    return first.date - second.date;
  });
}

function getStartedDates(books) {
  return books
    .map((book) => {
      const status = String(book.status || "unread").toLowerCase();
      const date = parseDate(book.startDate);

      if ((status === "read" || status === "reading") && date) {
        return date;
      }

      return null;
    })
    .filter(Boolean);
}

function getFirstBucketDate(startedDates, period) {
  if (period.days === null) {
    return new Date(Math.min(...startedDates.map((date) => date.getTime())));
  }

  const firstDate = new Date();
  firstDate.setHours(0, 0, 0, 0);
  firstDate.setDate(firstDate.getDate() - period.days);

  return firstDate;
}

function getBucketInfo(date, periodKey) {
  let bucketDate;
  let label;

  if (periodKey === "month") {
    bucketDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    label = formatLongDate(bucketDate);
  } else if (periodKey === "threeMonths" || periodKey === "sixMonths") {
    bucketDate = new Date(date);
    bucketDate.setDate(bucketDate.getDate() - bucketDate.getDay());
    bucketDate.setHours(0, 0, 0, 0);
    label = `Week of ${formatLongDate(bucketDate)}`;
  } else if (periodKey === "year") {
    bucketDate = new Date(date.getFullYear(), date.getMonth(), 1);
    label = bucketDate.toLocaleDateString("en-US", {
      month: "long",
      year: "numeric"
    });
  } else {
    bucketDate = new Date(date.getFullYear(), 0, 1);
    label = String(date.getFullYear());
  }

  return { date: bucketDate, label };
}

function getNextBucketDate(date, periodKey) {
  const nextDate = new Date(date);

  if (periodKey === "month") {
    nextDate.setDate(nextDate.getDate() + 1);
  } else if (periodKey === "threeMonths" || periodKey === "sixMonths") {
    nextDate.setDate(nextDate.getDate() + 7);
  } else if (periodKey === "year") {
    nextDate.setMonth(nextDate.getMonth() + 1);
  } else {
    nextDate.setFullYear(nextDate.getFullYear() + 1);
  }

  return getBucketInfo(nextDate, periodKey).date;
}

function getDateKey(date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0")
  ].join("/");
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

  const total = ratings.reduce((sum, rating) => {
    return sum + rating;
  }, 0);

  return (total / ratings.length).toFixed(1);
}

function getReadingTimes(books) {
  const readingTimes = books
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
    .filter(Boolean);

  return readingTimes.sort((first, second) => {
    if (readingTimeSortOrder === "longest") {
      return second.days - first.days;
    }

    return first.days - second.days;
  });
}

function getDaysBetween(startDate, endDate) {
  const millisecondsPerDay = 1000 * 60 * 60 * 24;
  return Math.max(1, Math.round((endDate - startDate) / millisecondsPerDay));
}

function getDaysAgo(date) {
  if (!date) {
    return null;
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const pastDate = new Date(date);
  pastDate.setHours(0, 0, 0, 0);

  const millisecondsPerDay = 1000 * 60 * 60 * 24;
  return Math.max(0, Math.round((today - pastDate) / millisecondsPerDay));
}

function getAverageDays(readingTimes) {
  if (readingTimes.length === 0) {
    return null;
  }

  const total = readingTimes.reduce((sum, book) => {
    return sum + book.days;
  }, 0);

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
              <span class="stars">${stars(rating)}</span>
              <strong>${counts[rating]}</strong>
            </div>
          `;
        })
        .join("")}
    </div>
  `;
}

function renderUnreadBooks(books) {
  if (books.length === 0) {
    return `
      <p class="muted">No unread books found for this period.</p>
    `;
  }

  return `
    <div class="unread-book-list">
      ${books
        .map((book) => {
          return `
            <article class="unread-book-item">
              <div>
                <h3>${escapeHtml(book.title)}</h3>
                <p class="muted">by ${escapeHtml(book.author)}</p>
              </div>

              <strong>${getAddedDateText(book)}</strong>
            </article>
          `;
        })
        .join("")}
    </div>
  `;
}

function getAddedDateText(book) {
  if (book.daysAgo === null) {
    return `Added ${escapeHtml(book.addedLabel)}`;
  }

  if (book.daysAgo === 0) {
    return `Added ${escapeHtml(book.addedLabel)}, today`;
  }

  if (book.daysAgo === 1) {
    return `Added ${escapeHtml(book.addedLabel)}, 1 day ago`;
  }

  return `Added ${escapeHtml(book.addedLabel)}, ${book.daysAgo} days ago`;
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
  const selectedIndex = getDefaultSelectedPointIndex(graph.points);
  const selectedPoint = graph.points[selectedIndex];
  const selectedWord = selectedPoint.total === 1 ? "book" : "books";

  return `
    <div class="timeline-graph">
      <svg
        class="timeline-svg"
        viewBox="0 0 ${GRAPH.width} 132"
        role="img"
        aria-label="Books started over time"
      >
        <line
          class="timeline-axis"
          x1="0"
          y1="${GRAPH.floorLine}"
          x2="${GRAPH.width}"
          y2="${GRAPH.floorLine}"
        ></line>

        ${graph.fillPath ? `<path class="timeline-fill" d="${graph.fillPath}"></path>` : ""}
        ${graph.linePath ? `<path class="timeline-line" d="${graph.linePath}"></path>` : ""}

        ${graph.points
          .map((point, index) => {
            if (point.isPlaceholder) {
              return "";
            }

            const isSelected = index === selectedIndex;

            return `
              <g
                class="timeline-point ${isSelected ? "is-selected" : ""}"
                data-label="${escapeHtml(point.label)}"
                data-total="${point.total}"
              >
                <circle class="timeline-hit-area" cx="${point.x}" cy="${point.y}" r="18"></circle>
                <line
                  class="timeline-focus-line"
                  x1="${point.x}"
                  y1="${point.y}"
                  x2="${point.x}"
                  y2="${GRAPH.floorLine}"
                ></line>
                <circle class="timeline-focus-ring" cx="${point.x}" cy="${point.y}" r="9"></circle>
                <circle class="timeline-focus-dot" cx="${point.x}" cy="${point.y}" r="4.5"></circle>
              </g>
            `;
          })
          .join("")}
      </svg>

      <div class="timeline-footer">
        <span>${escapeHtml(graph.startLabel)}</span>

        <p class="timeline-selection has-selection">
          <strong>${selectedPoint.total}</strong>
          <span>${selectedWord}</span>
          <em>${escapeHtml(selectedPoint.label)}</em>
        </p>

        <span>${escapeHtml(graph.endLabel)}</span>
      </div>
    </div>
  `;
}

function getDefaultSelectedPointIndex(points) {
  for (let index = points.length - 1; index >= 0; index -= 1) {
    if (!points[index].isPlaceholder && points[index].total > 0) {
      return index;
    }
  }

  return points.findIndex((point) => {
    return !point.isPlaceholder;
  });
}

function buildStartedBooksGraph(startedBooks) {
  if (startedBooks.length === 1) {
    return buildSingleBucketGraph(startedBooks[0]);
  }

  const chartWidth = GRAPH.width - GRAPH.leftPadding - GRAPH.rightPadding;
  const maxTotal = Math.max(...startedBooks.map((item) => item.total), 0);

  const points = startedBooks.map((item, index) => {
    const x = GRAPH.leftPadding + (index / (startedBooks.length - 1)) * chartWidth;
    const heightRatio = maxTotal === 0 ? 0 : item.total / maxTotal;

    const y = item.total === 0
      ? GRAPH.floorLine
      : GRAPH.floorLine - Math.max(14, heightRatio * (GRAPH.floorLine - GRAPH.topPadding));

    return {
      x: Math.round(x),
      y: Math.round(y),
      total: item.total,
      label: item.label || formatLongDate(item.date),
      isPlaceholder: false
    };
  });

  const linePath = getSmoothPath(points);
  const firstPoint = points[0];
  const lastPoint = points[points.length - 1];

  return {
    points,
    startLabel: startedBooks[0].label || formatShortDate(startedBooks[0].date),
    endLabel: "Today",
    linePath,
    fillPath: `${linePath} L ${lastPoint.x} ${GRAPH.floorLine} L ${firstPoint.x} ${GRAPH.floorLine} Z`
  };
}

function buildSingleBucketGraph(startedBook) {
  const label = startedBook.label || formatLongDate(startedBook.date);

  const realPoint = {
    x: Math.round(GRAPH.width / 2),
    y: GRAPH.topPadding,
    total: startedBook.total,
    label,
    isPlaceholder: false
  };

  const points = [
    {
      x: GRAPH.leftPadding,
      y: GRAPH.floorLine,
      total: 0,
      label,
      isPlaceholder: true
    },
    realPoint,
    {
      x: GRAPH.width - GRAPH.rightPadding,
      y: GRAPH.floorLine,
      total: 0,
      label: "Today",
      isPlaceholder: true
    }
  ];

  const linePath = getSmoothPath(points);
  const firstPoint = points[0];
  const lastPoint = points[points.length - 1];

  return {
    points,
    startLabel: label,
    endLabel: "Today",
    linePath,
    fillPath: `${linePath} L ${lastPoint.x} ${GRAPH.floorLine} L ${firstPoint.x} ${GRAPH.floorLine} Z`
  };
}

function getSmoothPath(points) {
  if (points.length === 0) {
    return "";
  }

  if (points.length === 1) {
    return `M ${points[0].x} ${points[0].y}`;
  }

  let path = `M ${points[0].x} ${points[0].y}`;

  for (let index = 1; index < points.length; index += 1) {
    const previous = points[index - 1];
    const current = points[index];
    const controlOffset = (current.x - previous.x) * 0.35;

    path += ` C ${previous.x + controlOffset} ${previous.y} ${current.x - controlOffset} ${current.y} ${current.x} ${current.y}`;
  }

  return path;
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

function openExportOptions() {
  document.getElementById("export-options-modal").hidden = false;
}

function closeExportOptions() {
  document.getElementById("export-options-modal").hidden = true;
}

function confirmExport() {
  const selectedOption = document.querySelector('input[name="export-type"]:checked');

  closeExportOptions();
  exportStatisticsReport(selectedOption.value);
}

function handleExportModalClick(event) {
  if (event.target.id === "export-options-modal") {
    closeExportOptions();
  }
}

function exportStatisticsReport(exportType) {
  if (allBooks.length === 0) {
    window.alert("There are no books to export.");
    return;
  }

  const period = PERIODS[currentPeriodKey] || PERIODS.month;
  const books = filterBooksByPeriod(allBooks, period);

  if (books.length === 0) {
    window.alert("There are no books to export for the selected time period.");
    return;
  }

  const statusCounts = getStatusCounts(books);
  const ratingCounts = getRatingCounts(books);
  const readingTimes = getReadingTimes(books);
  const unreadBooks = getUnreadBooksByAddedDate(books);
  const averageDays = getAverageDays(readingTimes);
  const averageRating = getAverageRating(books);
  const startedBooks = getStartedBookBuckets(books, currentPeriodKey, period);

  const periodFileName = period.label
    .toLowerCase()
    .replaceAll(" ", "-");

  const reportHtml = buildExportReport({
    exportType,
    period,
    books,
    statusCounts,
    ratingCounts,
    readingTimes,
    unreadBooks,
    averageDays,
    averageRating,
    startedBooks
  });

  const reportFile = new Blob([reportHtml], {
    type: "text/html;charset=utf-8"
  });

  const downloadUrl = URL.createObjectURL(reportFile);
  const downloadLink = document.createElement("a");

    const exportFileType = 
    exportType === "catalog"
    ? "catalog"
    : exportType === "statistics"
      ? "statistics"
      : "report";

  downloadLink.href = downloadUrl;
  downloadLink.download =
    `my-little-library-${periodFileName}-${exportFileType}-${todayIsoDate()}.html`;

  document.body.appendChild(downloadLink);
  downloadLink.click();
  downloadLink.remove();

  URL.revokeObjectURL(downloadUrl);
}

function buildExportReport(report) {
  const includeStatistics =
    report.exportType === "statistics" ||
    report.exportType === "both";

  const includeCatalog =
    report.exportType === "catalog" ||
    report.exportType === "both";

  const exportedAt = new Date().toLocaleString("en-US", {
    dateStyle: "long",
    timeStyle: "short"
  });

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>My Little Library Report</title>

  <style>
    :root {
      --cream: #fffaf2;
      --tan: #efe3d0;
      --paper: #fffdf8;
      --brown-dark: #3b2416;
      --brown: #704522;
      --red-brown: #8f2b2b;
      --gold: #d8a24a;
    }

    * {
      box-sizing: border-box;
    }

    body {
      margin: 0;
      background: linear-gradient(135deg, var(--cream), var(--tan));
      color: var(--brown-dark);
      font-family: Arial, sans-serif;
    }

    main {
      width: 100%;
      max-width: 1150px;
      margin: 0 auto;
      padding: 2rem;
    }

    .report-topbar {
      align-items: center;
      display: flex;
      justify-content: space-between;
      gap: 1rem;
      margin-bottom: 1.5rem;
    }

    .report-topbar h1 {
      margin: 0 0 0.35rem;
      color: var(--brown-dark);
      font-size: 2.15rem;
    }

    .report-topbar p {
      margin: 0;
    }

    .report-period {
      background: rgba(255, 250, 242, 0.9);
      border: 1px solid rgba(216, 162, 74, 0.5);
      border-radius: 999px;
      color: var(--brown);
      font-size: 0.85rem;
      font-weight: 800;
      padding: 0.45rem 0.8rem;
      white-space: nowrap;
    }

    .report-card {
      background: var(--paper);
      border: 1px solid rgba(59, 36, 22, 0.14);
      border-radius: 20px;
      box-shadow: 0 12px 28px rgba(59, 36, 22, 0.12);
      padding: 1.5rem;
    }

    .report-section {
      background: rgba(255, 253, 248, 0.86);
      border: 1px solid rgba(59, 36, 22, 0.14);
      border-radius: 16px;
      margin-bottom: 1rem;
      padding: 1rem 1.25rem;
    }

    .report-section:last-child {
      margin-bottom: 0;
    }

    .report-section h2 {
      margin: 0 0 0.85rem;
      color: var(--brown-dark);
      font-size: 1.35rem;
    }

    .muted {
      color: var(--brown);
    }

    .summary-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 1rem;
      margin-bottom: 1rem;
    }

    .summary-card {
      background: rgba(255, 253, 248, 0.86);
      border: 1px solid rgba(59, 36, 22, 0.14);
      border-radius: 16px;
      padding: 1rem;
    }

    .summary-card span {
      color: var(--brown);
      display: block;
      font-weight: 800;
      margin-bottom: 0.4rem;
    }

    .summary-card strong {
      color: var(--brown-dark);
      font-size: 2rem;
    }

    .two-column {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 1rem;
      margin-bottom: 1rem;
    }

    .two-column .report-section {
      margin-bottom: 0;
    }

    .table-wrapper {
      overflow-x: auto;
    }

    table {
      width: 100%;
      border: 1px solid rgba(59, 36, 22, 0.22);
      border-collapse: collapse;
    }

    th,
    td {
      border-bottom: 1px solid rgba(59, 36, 22, 0.2);
      border-right: 1px solid rgba(59, 36, 22, 0.16);
      padding: 0.7rem;
      text-align: left;
      vertical-align: top;
    }

    th {
      background: rgba(239, 227, 208, 0.9);
      color: var(--brown-dark);
      font-weight: 800;
    }

    td {
      background: rgba(255, 253, 248, 0.7);
      color: var(--brown);
    }

    td:first-child {
      color: var(--brown-dark);
      font-weight: 700;
    }

    th:last-child,
    td:last-child {
      border-right: 0;
    }

    tbody tr:last-child td {
      border-bottom: 0;
    }

    tbody tr:nth-child(even) td {
      background: rgba(239, 227, 208, 0.22);
    }

    tbody tr:hover td {
      background: rgba(239, 227, 208, 0.48);
    }

    .two-column table {
      border: 0;
    }

    .two-column td {
      background: transparent;
      border-bottom: 1px solid rgba(59, 36, 22, 0.14);
      border-right: 0;
      color: var(--brown);
      padding: 0.65rem 0;
    }

    .two-column td:first-child {
      color: var(--brown-dark);
      font-weight: 400;
    }

    .two-column td:last-child {
      text-align: right;
    }

    .two-column tbody tr:nth-child(even) td,
    .two-column tbody tr:hover td {
      background: transparent;
    }

    .two-column tbody tr:last-child td {
      border-bottom: 0;
    }

    .catalog-table {
      min-width: 1100px;
    }

    .empty {
      color: var(--brown);
      font-style: italic;
    }

    @media (max-width: 700px) {
      main {
        padding: 1rem;
      }

      .report-topbar {
        align-items: flex-start;
        flex-direction: column;
      }

      .summary-grid,
      .two-column {
        grid-template-columns: 1fr;
      }
    }

    @media print {
      body {
        background: white;
      }

      main {
        max-width: none;
        margin: 0;
        padding: 0;
      }

      .report-card,
      .report-section,
      .summary-card {
        box-shadow: none;
      }

      .report-section,
      .summary-card {
        break-inside: avoid;
      }

      .table-wrapper {
        overflow: visible;
      }

      tbody tr:hover td {
        background: inherit;
      }

      .two-column tbody tr:hover td {
        background: transparent;
      }

      .catalog-table {
        min-width: 0;
        font-size: 0.72rem;
      }
    }
  </style>
</head>

<body>
  <main>
    <header class="report-topbar">
      <div>
        <h1>My Little Library Report</h1>
        <p class="muted">Exported: ${escapeHtml(exportedAt)}</p>
      </div>

      <span class="report-period">
        ${escapeHtml(report.period.label)}
      </span>
    </header>

    <section class="report-card">
      ${includeStatistics ? `
        <div class="summary-grid">
          <article class="summary-card">
            <span>Total Books in Period</span>
            <strong>${report.books.length}</strong>
          </article>

          <article class="summary-card">
            <span>Average Days to Read</span>
            <strong>${report.averageDays ?? "N/A"}</strong>
          </article>

          <article class="summary-card">
            <span>Average Rating</span>
            <strong>${report.averageRating ?? "N/A"}</strong>
          </article>
        </div>

        <div class="two-column">
          <section class="report-section">
            <h2>Status Breakdown</h2>

            ${buildSimpleTable([
              ["Read", report.statusCounts.read],
              ["Reading", report.statusCounts.reading],
              ["Unread", report.statusCounts.unread]
            ])}
          </section>

          <section class="report-section">
            <h2>Rating Breakdown</h2>

            ${buildSimpleTable(
              [5, 4, 3, 2, 1].map((rating) => [
                `${rating} ${rating === 1 ? "star" : "stars"}`,
                report.ratingCounts[rating]
              ])
            )}
          </section>
        </div>

        <section class="report-section">
          <h2>Books Started Over Time</h2>
          ${buildStartedBooksExportTable(report.startedBooks)}
        </section>

        <section class="report-section">
          <h2>Unread Books</h2>
          ${buildUnreadBooksExportTable(report.unreadBooks)}
        </section>

        <section class="report-section">
          <h2>Reading Time Comparison</h2>
          ${buildReadingTimesExportTable(report.readingTimes)}
        </section>
      ` : ""}

      ${includeCatalog ? `
        <section class="report-section">
          <h2>Book Catalog</h2>
          <p class="muted">Includes books from the selected time period.</p>
          ${buildCatalogExportTable(report.books)}
        </section>
      ` : ""}
    </section>
  </main>
</body>
</html>`;
}

function buildSimpleTable(rows) {
  return `
    <table>
      <tbody>
        ${rows
          .map(([label, value]) => {
            return `
              <tr>
                <td>${escapeHtml(label)}</td>
                <td><strong>${escapeHtml(value)}</strong></td>
              </tr>
            `;
          })
          .join("")}
      </tbody>
    </table>
  `;
}

function buildStartedBooksExportTable(startedBooks) {
  if (startedBooks.length === 0) {
    return `<p class="empty">No books with start dates were found for this period.</p>`;
  }

  return `
    <div class="table-wrapper">
      <table>
        <thead>
          <tr>
            <th>Period</th>
            <th>Books Started</th>
          </tr>
        </thead>

        <tbody>
          ${startedBooks
            .map((item) => {
              return `
                <tr>
                  <td>${escapeHtml(item.label)}</td>
                  <td>${item.total}</td>
                </tr>
              `;
            })
            .join("")}
        </tbody>
      </table>
    </div>
  `;
}

function buildUnreadBooksExportTable(unreadBooks) {
  if (unreadBooks.length === 0) {
    return `<p class="empty">No unread books were found for this period.</p>`;
  }

  return `
    <div class="table-wrapper">
      <table>
        <thead>
          <tr>
            <th>Title</th>
            <th>Author</th>
            <th>Date Added</th>
          </tr>
        </thead>

        <tbody>
          ${unreadBooks
            .map((book) => {
              return `
                <tr>
                  <td>${escapeHtml(book.title)}</td>
                  <td>${escapeHtml(book.author)}</td>
                  <td>${escapeHtml(book.addedLabel)}</td>
                </tr>
              `;
            })
            .join("")}
        </tbody>
      </table>
    </div>
  `;
}

function buildReadingTimesExportTable(readingTimes) {
  if (readingTimes.length === 0) {
    return `<p class="empty">No completed books with valid start and end dates were found for this period.</p>`;
  }

  return `
    <div class="table-wrapper">
      <table>
        <thead>
          <tr>
            <th>Title</th>
            <th>Author</th>
            <th>Reading Time</th>
          </tr>
        </thead>

        <tbody>
          ${readingTimes
            .map((book) => {
              return `
                <tr>
                  <td>${escapeHtml(book.title)}</td>
                  <td>${escapeHtml(book.author)}</td>
                  <td>${book.days} ${book.days === 1 ? "day" : "days"}</td>
                </tr>
              `;
            })
            .join("")}
        </tbody>
      </table>
    </div>
  `;
}

function buildCatalogExportTable(books) {
  if (books.length === 0) {
    return `<p class="empty">No books were found.</p>`;
  }

  return `
    <div class="table-wrapper">
      <table class="catalog-table">
        <thead>
          <tr>
            <th>Title</th>
            <th>Author</th>
            <th>Year</th>
            <th>Genre</th>
            <th>Status</th>
            <th>Rating</th>
            <th>Start Date</th>
            <th>End Date</th>
            <th>Tags</th>
            <th>Synopsis</th>
            <th>Notes</th>
          </tr>
        </thead>

        <tbody>
          ${books
            .map((book) => {
              return `
                <tr>
                  <td>${escapeHtml(book.title || "Untitled Book")}</td>
                  <td>${escapeHtml(book.author || "Unknown author")}</td>
                  <td>${escapeHtml(book.year || "")}</td>
                  <td>${escapeHtml(book.genre || "Other")}</td>
                  <td>${escapeHtml(book.status || "unread")}</td>
                  <td>${escapeHtml(book.rating || 0)}</td>
                  <td>${escapeHtml(book.startDate || "N/A")}</td>
                  <td>${escapeHtml(book.endDate || "N/A")}</td>
                  <td>${escapeHtml(book.tags || "")}</td>
                  <td>${escapeHtml(book.synopsis || "")}</td>
                  <td>${escapeHtml(book.notes || "")}</td>
                </tr>
              `;
            })
            .join("")}
        </tbody>
      </table>
    </div>
  `;
}

function todayIsoDate() {
  return new Date().toISOString().slice(0, 10);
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