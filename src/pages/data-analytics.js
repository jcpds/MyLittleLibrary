//data-analytics.js
//This is the Data Analytics page UI
//Will show logged in users stats about their reading habits (books per month, genres, etc.) — coming soon
import { auth } from "../firebase-backend/firebase.js";
//Imported to add the universal site header to this page
import { renderHeader, setupHeaderNavigation } from "../components/header.js";

//renderDataAnalyticsPage()
//Called by the router in main.js when the user navigates to /data-analytics
//Renders the data analytics page into the passed-in container element
export async function renderDataAnalyticsPage(container) {
    await auth.authStateReady();
    if (!auth.currentUser) {
        container.innerHTML = `
        <main class="page-background">
            ${renderHeader("data-analytics")}
            <section class="settings-page">
                <p class="settings-error">You must be logged in to view data analytics</p>
                <button id="go-to-login" class="primary-button">Go to Login</button>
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

    container.innerHTML = `
    <main class="page-background">
        ${renderHeader("data-analytics")}
        <section class="settings-page">
            <h1>Data Analytics</h1>
            <div class="settings-form">
                <p class="settings-error" style="color: var(--brown);">Coming soon — your reading stats and analytics will live here.</p>
            </div>
        </section>
    </main>
    `;

    setupHeaderNavigation();
}
