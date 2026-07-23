// customization.js
// The Customization page  lets logged-in users personalize their experience.
// Currently supports light/dark theme switching. More options can be added here later.

import { auth } from "../firebase-backend/firebase.js";
import { renderHeader, setupHeaderNavigation } from "../components/header.js";
import { getTheme, applyTheme } from "../components/theme.js";

export async function renderCustomizationPage(container) {
    // The photo passed to renderHeader comes from localStorage rather than Firebase Auth
    // because custom uploaded photos are stored in Firestore/localStorage, not in the Auth profile
    await auth.authStateReady();
    if (!auth.currentUser) {
        container.innerHTML = `
        <main class="page-background">
            ${renderHeader("customization", localStorage.getItem("mll_profile_photo") || auth.currentUser?.photoURL)}
            <section class="settings-page">
                <p class="settings-error">You must be logged in to view customization</p>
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

    const currentTheme = getTheme();

    container.innerHTML = `
    <main class="page-background">
        ${renderHeader("customization", localStorage.getItem("mll_profile_photo") || auth.currentUser?.photoURL)}
        <section class="settings-page">
            <h1>Customization</h1>
            <div class="settings-form theme-form">
                <label>Theme</label>
                <div class="theme-options">
                    <button class="theme-btn ${currentTheme === "light" ? "active" : ""}" data-theme="light">
                        <div class="theme-swatch theme-swatch-light"></div>
                        Light
                    </button>
                    <button class="theme-btn ${currentTheme === "dark" ? "active" : ""}" data-theme="dark">
                        <div class="theme-swatch theme-swatch-dark"></div>
                        Dark
                    </button>
                    <button class="theme-btn ${currentTheme === "summer" ? "active" : ""}" data-theme="summer">
                        <div class="theme-swatch theme-swatch-summer"></div>
                        Summer
                    </button>
                    <button class="theme-btn ${currentTheme === "autumn" ? "active" : ""}" data-theme="autumn">
                        <div class="theme-swatch theme-swatch-autumn"></div>
                        Autumn
                    </button>
                    <button class="theme-btn ${currentTheme === "winter" ? "active" : ""}" data-theme="winter">
                        <div class="theme-swatch theme-swatch-winter"></div>
                        Winter
                    </button>
                    <button class="theme-btn ${currentTheme === "spring" ? "active" : ""}" data-theme="spring">
                        <div class="theme-swatch theme-swatch-spring"></div>
                        Spring
                    </button>
                </div>
            </div>
        </section>
    </main>
    `;

    setupHeaderNavigation();

    // When the user clicks a theme button, apply it immediately and update which button looks active
    document.querySelectorAll(".theme-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
            const chosen = btn.dataset.theme;
            applyTheme(chosen);
            document.querySelectorAll(".theme-btn").forEach((b) => b.classList.remove("active"));
            btn.classList.add("active");
        });
    });
}
