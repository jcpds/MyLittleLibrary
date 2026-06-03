//notification-banner.js
//Dropdown banner when the user reaches their reading goal
//In document.body so it persists across page navigation
//Only active if the user has banner notifications enabled

import {getUserSettings} from "../firebase-backend/settings.js";
import {watchMyBooks} from "../firebase-backend/books.js";
import {auth} from "../firebase-backend/firebase.js";

let initialized = false;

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

//initNotificationBanner()
// Called once from main.js
//Will make sure it only runs once
export function initNotificationBanner()
{
    if (initialized || !auth.currentUser) return;
    initialized = true;

    const banner = document.createElement("div");
    banner.id = "notification-banner";
    banner.className = "notification-banner hidden";
    banner.innerHTML = `
        <span id = "banner-message"></span>
        <button id = "banner-dismiss" class = "banner-dismiss" aria-label = "Dismiss">x</button>
    `;
    document.body.prepend(banner);

    document.getElementById("banner-dismiss").addEventListener("click", () => {
        banner.classList.add("hidden");
    });

    // Load settings then start watching books for goal completion
    getUserSettings().then((settings) =>
    {
        // Do nothing if banner notifications are turned off
        if (!settings.notifications?.banner) return;

        const goal = settings.readingGoal || 0;
        //No goal set - nothing to notify about
        if (goal === 0) return;

        const timeframe = settings.readingGoalTimeframe || "year";
        const periodStart = getPeriodStart(timeframe);

        //null on first snapshot so banner doesn't show on page load
        let prevCount = null;

        watchMyBooks((books) =>
        {
            const booksRead = books.filter((book) => 
            {
                if(book.status!== "read" || !book.endDate) return false;
                return new Date(book.endDate) >= periodStart;
            }).length;

            //Only show banner at the moment the goal is crossed not on every load
            if (prevCount !== null && prevCount < goal && booksRead >= goal)
            {
                const message = document.getElementById("banner-message");
                if(message) message.textContent = `You've reached your reading goal of ${goal} books this ${timeframe}!`;
                banner.classList.remove("hidden");
            }

            prevCount = booksRead;
        });
    });
}