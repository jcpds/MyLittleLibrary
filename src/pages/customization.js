//customization.js
//This is the Customization page UI
//Will let logged in users personalize their experience (theme, layout, etc.) — coming soon
import { auth } from "../firebase-backend/firebase.js";
//Imported to add the universal site header to this page
import { renderHeader, setupHeaderNavigation } from "../components/header.js";

//renderCustomizationPage()
//Called by the router in main.js when the user navigates to /customization
//Renders the customization page into the passed-in container element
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
        ${renderHeader("customization", localStorage.getItem("mll_profile_photo") || auth.currentUser?.photoURL)}
        <section class="settings-page">
            <h1>Customization</h1>
            <div class="settings-form">
                <p class="settings-error" style="color: var(--brown);">Coming soon — customization options will live here.</p>
            </div>
        </section>
    </main>
    `;

    setupHeaderNavigation();
}
