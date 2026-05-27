//settings.js
//This is the settings page UI
//It allows logged in users to update their Display name, Profile photo URL, Reading goal and timeframe, and Notification preference (on/off)
//Relies on getUserSettings() and updateUserSettings() from src/firebase-backend/settings.js to read and write to Firestore.
import {getUserSettings, updateUserSettings} from "../firebase-backend/settings.js";
import {auth} from "../firebase_backend/firebase.js";
//renderSettingsPage()
//Called by the router in main.js when the user navigates to /settings.
//Renders teh full settings form into the passed-in container element.
export async function renderSettingsPage(container)
{
    if(!auth.currentUser)
    {
        container.innerHTML = `
        <main class="page-background">
            <section class = "settings-page">
                <p class = "settings-error">You must be logged in to view settings</p>
                <button id = "go-to-login" class = "primary-button">Go to Login</button>
            </section>
        </main>
        `;

        document.getElementById("go-to-login").addEventListener("click", () => {
            window.history.pushState([], "","/login");
            window.dispatchEvent(new Event("rout-change"));
        });
        return;
    }

    container.innerHTML = `
    <main class = "page-background">
        <section class = "settings-page">
            <h1>Settings</h1>
            <form id = "settings-form" class = "settings-form">
                <!-- Display Name -->
                <label for = "displayName">Display Name</label>
                <input id = "displayName" type = "text" value = "${settings.displayName || ""}" placeholder = "Your display name"
                />
            </form>
        </section>
    </main>
    `;
}