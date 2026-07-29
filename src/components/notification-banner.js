//notification-banner.js
//Dropdown banner when the user reaches their reading goal
//In document.body so it persists across page navigation
//Only active if the user has banner notifications enabled

import {getUserSettings} from "../firebase-backend/settings.js";
import {watchMyBooks} from "../firebase-backend/books.js";
import {watchAuth} from "../firebase-backend/auth.js";

let bannerEl = null;
let unsubscribeBooks = null;

function getPeriodStart(tf)
{
    //Finds most recent Monday
    const now = new Date();
    if(tf === "week")
    {
        const day = now.getDay();
        const diff = day === 0 ? -6 : 1 - day;
        const monday = new Date(now);
        monday.setDate(now.getDate() + diff);
        monday.setHours(0,0,0,0);
        return monday;
    }
    if (tf === "month") return new Date(now.getFullYear(), now.getMonth(), 1);
    return new Date(now.getFullYear(), 0, 1);
}

function teardownBanner()
{
    if (unsubscribeBooks) { unsubscribeBooks(); unsubscribeBooks = null; }
    if (bannerEl) { bannerEl.remove(); bannerEl = null; }
}

// startWatching(settings)
// (Re)starts the books listener using the given settings snapshot.
// Pulled out of setupBanner() so refreshBanner() can re-run it with fresh
// settings without recreating the banner element itself.
function startWatching(settings)
{
    if (unsubscribeBooks) { unsubscribeBooks(); unsubscribeBooks = null; }

    if (!settings.notifications?.banner) return;

    const goal = settings.readingGoal || 0;
    if (goal === 0) return;

    const timeframe = settings.readingGoalTimeframe || "year";
    const periodStart = getPeriodStart(timeframe);
    let prevCount = null;

    unsubscribeBooks = watchMyBooks((books) =>
    {
        const booksRead = books.filter((book) =>
        {
            if (book.status !== "read" || !book.endDate) return false;
            return new Date(book.endDate) >= periodStart;
        }).length;

        if (prevCount !== null && prevCount < goal && booksRead >= goal)
        {
            const message = bannerEl.querySelector("#banner-message");
            if (message) message.textContent = `You've reached your reading goal of ${goal} books this ${timeframe}!`;
            bannerEl.classList.remove("hidden");
        }

        prevCount = booksRead;
    });
}

function setupBanner()
{
    if (bannerEl) return;

    bannerEl = document.createElement("div");
    bannerEl.id = "notification-banner";
    bannerEl.className = "notification-banner hidden";
    bannerEl.innerHTML = `
        <span id="banner-message"></span>
        <button id="banner-dismiss" class="banner-dismiss" aria-label="Dismiss">x</button>
    `;
    document.body.prepend(bannerEl);

    bannerEl.querySelector("#banner-dismiss").addEventListener("click", () => {
        bannerEl.classList.add("hidden");
    });

    getUserSettings().then(startWatching);
}

// refreshBanner()
// Re-fetches settings and restarts the goal-tracking listener with the new
// goal/timeframe. Call this after saving a goal change so the banner's
// "did you cross the goal" check uses the goal you just saved.
export function refreshBanner()
{
    if (!bannerEl) return;
    getUserSettings().then(startWatching);
}

export function initNotificationBanner()
{
    watchAuth((user) =>
    {
        if (user) setupBanner();
        else teardownBanner();
    });
}
