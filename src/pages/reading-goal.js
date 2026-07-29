//reading-goal.js
//This is the Reading Goal page UI
//Lets logged in users set how many books they want to read and over what timeframe (week, month, or year)
//Also shows a live progress bar so they can see how close they are to their goal
//Relies on getUserSettings() and updateUserSettings() from src/firebase-backend/settings.js to read and write to Firestore
import { getUserSettings, updateUserSettings } from "../firebase-backend/settings.js";
import { auth } from "../firebase-backend/firebase.js";
//Imported to add the universal site header to this page
import { renderHeader, setupHeaderNavigation } from "../components/header.js";
//Imported to show a live progress bar toward the reading goal
import { mountGoalProgressInto, refreshGoalWidget } from "../components/reading-goal-progress.js";
//Imported so the goal-reached banner picks up a saved goal/timeframe change immediately
import { refreshBanner } from "../components/notification-banner.js";

//renderReadingGoalPage()
//Called by the router in main.js when the user navigates to /reading-goal
//Renders the reading goal form into the passed-in container element
export async function renderReadingGoalPage(container) {
    // The photo passed to renderHeader comes from localStorage rather than Firebase Auth
    // because custom uploaded photos are stored in Firestore/localStorage, not in the Auth profile
    await auth.authStateReady();
    if (!auth.currentUser) {
        container.innerHTML = `
        <main class="page-background">
            ${renderHeader("reading-goal", localStorage.getItem("mll_profile_photo") || auth.currentUser?.photoURL)}
            <section class="settings-page">
                <p class="settings-error">You must be logged in to view your reading goal</p>
                <button id="go-to-login" class="darker-button">Go to Login</button>
            </section>
        </main>
        `;
        setupHeaderNavigation();
        document.getElementById("go-to-login").addEventListener("click", () => {
            window.history.pushState([], "", "/login");
            window.dispatchEvent(new Event("route-change"));
        });
        return;
    }

    let settings;
    try {
        settings = await getUserSettings();
    } catch (error) {
        container.innerHTML = `
        <main class="page-background">
            ${renderHeader("reading-goal", localStorage.getItem("mll_profile_photo") || auth.currentUser?.photoURL)}
            <section class="settings-page">
                <p class="settings-error">Failed to load reading goal: ${error.message}</p>
            </section>
        </main>
        `;
        setupHeaderNavigation();
        return;
    }

    container.innerHTML = `
    <main class="page-background">
        ${renderHeader("reading-goal", localStorage.getItem("mll_profile_photo") || auth.currentUser?.photoURL)}
        <section class="settings-page">
            <h1>Reading Goal</h1>
            <form id="reading-goal-form" class="settings-form">
                <label for="readingGoal">How many books do you want to read?</label>
                <div class="reading-goal-row">
                    <input
                        id="readingGoal"
                        type="number"
                        min="0"
                        value="${settings.readingGoal || 0}"
                        placeholder="0"
                    />
                    <select id="readingGoalTimeframe">
                        <option value="week" ${settings.readingGoalTimeframe === "week" ? "selected" : ""}>Per Week</option>
                        <option value="month" ${settings.readingGoalTimeframe === "month" ? "selected" : ""}>Per Month</option>
                        <option value="year" ${settings.readingGoalTimeframe === "year" ? "selected" : ""}>Per Year</option>
                    </select>
                </div>

                <div id="goal-progress" class="reading-goal-card"></div>

                <button type="submit" class="darker-button">Save Goal</button>
                <p id="goal-message" class="settings-message"></p>
            </form>
        </section>
    </main>
    `;

    setupHeaderNavigation();
    let unsubscribeGoalProgress = mountGoalProgressInto(document.getElementById("goal-progress"));

    document.getElementById("reading-goal-form").addEventListener("submit", async (event) => {
        event.preventDefault();
        const message = document.getElementById("goal-message");
        message.textContent = "Saving...";

        try {
            await updateUserSettings({
                readingGoal: Number(document.getElementById("readingGoal").value),
                readingGoalTimeframe: document.getElementById("readingGoalTimeframe").value,
            });
            message.textContent = "Goal saved";

            // Everything that shows goal progress (this page's own bar, the floating
            // widget, and the goal-reached banner) fetched settings once when it first
            // mounted, so none of them would otherwise notice this save. Refresh them all.
            unsubscribeGoalProgress?.();
            unsubscribeGoalProgress = mountGoalProgressInto(document.getElementById("goal-progress"));
            refreshGoalWidget();
            refreshBanner();
        } catch (error) {
            message.textContent = "Error saving goal: " + error.message;
        }
    });
}
