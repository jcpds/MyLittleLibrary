//reading-goal-progress.js
//Shows the user's reading goal progress as a bar and count (e.g. "3 / 10 books this year").
//
//Two ways to use this:
//  1. mountGoalProgressInto(el) — populates any existing element with a live progress bar.
//     Use this to embed progress inline on a page (e.g. the settings page, test backend).
//  2. initReadingGoalProgress() — creates a small floating widget fixed to the bottom-right
//     corner of the screen. Call this once on app startup. It shows/hides automatically
//     based on whether the user is logged in and has a reading goal set.

import { getUserSettings } from "../firebase-backend/settings.js";
import { watchMyBooks } from "../firebase-backend/books.js";
import { watchAuth } from "../firebase-backend/auth.js";

// Module-level references for the persistent floating widget.
// Kept here so teardownWidget() can remove the element and stop the Firestore listener.
let widgetEl = null;
let unsubscribeWidget = null;
let isInitialized = false;

// Returns the start date of the current period based on the timeframe setting.
// "week" starts on Monday, "month" on the 1st, "year" on January 1st.
// Used to filter the book list so we only count books finished in the current period.
function getPeriodStart(tf) {
    const now = new Date();
    if (tf === "week") {
        const day = now.getDay();
        const diff = day === 0 ? -6 : 1 - day;
        const monday = new Date(now);
        monday.setDate(now.getDate() + diff);
        monday.setHours(0, 0, 0, 0);
        return monday;
    }
    if (tf === "month") return new Date(now.getFullYear(), now.getMonth(), 1);
    return new Date(now.getFullYear(), 0, 1);
}

// mountGoalProgressInto(el)
// Fills the given DOM element with a live-updating reading goal progress bar.
// Fetches the user's goal from Firestore, then opens a real-time listener on their
// books so the bar updates whenever a book is added, edited, or deleted.
//
// Returns an unsubscribe function — call it to stop the live listener if needed.
// The listener also self-stops if the element is removed from the DOM (el.isConnected).
export function mountGoalProgressInto(el) {
    el.innerHTML = `<span class="rgp-label">Loading goal...</span>`;

    let unsub = null;

    getUserSettings().then((settings) => {
        const goal = settings.readingGoal || 0;

        // If no goal is set, show a placeholder instead of an empty bar.
        if (goal === 0) {
            el.innerHTML = `<span class="rgp-count">No reading goal set.</span>`;
            return;
        }

        const timeframe = settings.readingGoalTimeframe || "year";
        const periodStart = getPeriodStart(timeframe);

        // watchMyBooks fires immediately with the current list, then again on any change.
        unsub = watchMyBooks((books) => {
            // Stop the listener if the element was removed from the page (e.g. navigation).
            if (!el.isConnected) { unsub?.(); return; }

            // Count only books with status "read" that were finished within the current period.
            const count = books.filter((b) => {
                if (b.status !== "read" || !b.endDate) return false;
                return new Date(b.endDate) >= periodStart;
            }).length;

            const pct = Math.min(100, Math.round((count / goal) * 100));
            const done = count >= goal;

            // The bar fill width is set inline so it can animate via CSS transition.
            // The "complete" class turns the bar green when the goal is reached.
            el.innerHTML = `
                <span class="rgp-label">Reading Goal</span>
                <div class="rgp-bar-track" role="progressbar" aria-valuenow="${count}" aria-valuemin="0" aria-valuemax="${goal}" aria-label="Reading progress">
                    <div class="rgp-bar-fill${done ? " complete" : ""}" style="width: ${pct}%"></div>
                </div>
                <span class="rgp-count">${count} / ${goal} books this ${timeframe}${done ? " — Goal reached!" : ""}</span>
            `;
        });
    });

    return () => { if (unsub) unsub(); };
}

// refreshGoalWidget()
// Re-fetches settings and restarts the floating widget's listener.
// Call this after saving a new goal/timeframe so the widget picks up the change
// instead of continuing to use whatever settings it was first mounted with.
export function refreshGoalWidget() {
    if (!widgetEl) return;
    if (unsubscribeWidget) { unsubscribeWidget(); unsubscribeWidget = null; }
    unsubscribeWidget = mountGoalProgressInto(widgetEl);
}

// Stops the live listener and removes the floating widget from the DOM.
// Called automatically when the user logs out.
function teardownWidget() {
    if (unsubscribeWidget) { unsubscribeWidget(); unsubscribeWidget = null; }
    if (widgetEl) { widgetEl.remove(); widgetEl = null; }
}

// Creates the floating widget and appends it to the page body.
// Skips creating the widget if the user has no reading goal set,
// so the widget only appears for users who have actually set a goal.
async function setupWidget() {
    if (widgetEl) return;

    let settings;
    try { settings = await getUserSettings(); } catch { return; }
    if ((settings.readingGoal || 0) === 0) return;

    widgetEl = document.createElement("div");
    widgetEl.id = "reading-goal-widget";
    widgetEl.className = "reading-goal-widget";
    document.body.appendChild(widgetEl);
    unsubscribeWidget = mountGoalProgressInto(widgetEl);
}

// initReadingGoalProgress()
// Call once on app startup (in main.js).
// Watches for login/logout and shows or hides the floating progress widget accordingly.
export function initReadingGoalProgress() {
    if (isInitialized) return;

    isInitialized = true;

    watchAuth((user) => {
        if (user) setupWidget();
        else teardownWidget();
    });
}
