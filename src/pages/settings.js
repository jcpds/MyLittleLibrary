//settings.js
//This is the settings page UI
//It allows logged in users to update their Display name, Profile photo URL, Reading goal and timeframe, and Notification preference (on/off)
//Relies on getUserSettings() and updateUserSettings() from src/firebase-backend/settings.js to read and write to Firestore.
import {getUserSettings, updateUserSettings} from "../firebase-backend/settings.js";
import {auth} from "../firebase-backend/firebase.js";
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

    let settings;
    try
    {
        settings = await getUserSettings();
    } 
    catch (error)
    {
        container.innerHTML = `
        <main class = "page-background">
            <section class = "settings-page">
                <p class = "settings-error">Failed to load settings: ${error.message}</p>
            </section>
        </main>
        `;
        return;
    }

    container.innerHTML = `
    <main class="page-background">
      <section class="settings-page">
        <h1>Settings</h1>
        <form id="settings-form" class="settings-form">

          <!-- Display Name -->
          <label for="displayName">Display Name</label>
          <input
            id="displayName"
            type="text"
            value="${settings.displayName || ""}"
            placeholder="Your display name"
          />

          <!-- Profile Photo URL (Full upload coming in a later sprint)-->
          <label for = "photoURL">Profile Photo URL</label>
          <input
            id="photoURL"
            type = "url"
            value = "${settings.photoURL || ""}"
            placeholder = "https://example.com/your-photo.jpg"
          />

          <!-- Reading Goal -->
          <label for = "readingGoal">Reading Goal</label>
          <div class = "reading-goal-row">
          <input
          id = "readingGoal"
          type = "number"
          min = "0"
          value = "{settings.readingGoal || 0}"
          placeholder = "0"
          />
          <select id = "readingGoalTimeframe">
          <option value = "week" ${settings.readingGoalTimeframe === "week" ? "selected" : ""}>Per Week</option>
          <option value = "month" ${settings.readingGoalTimeframe === "month" ? "selected" : ""}>Per Month</option>
          <option value = "year" ${settings.readingGoalTimeframe === "year" ? "selected" : ""}>Per Year</option>
          </select>
          </div>

          <!-- Notifications Toggle  (Logic will be built in a different Sprint) -->
          <div class = "notifications-toggle">
          label for = "notoifications">Notifications</label>
          <input
            id = "notifications"
            type = "checkbox"
            ${settings.notifications ? "checked" : ""}
            />
          </div>

          <!-- Submit Button and Status -->
          <button type = "submit" class = "primary-button"> Save Settings</button>
          <p id = "settings - message" class = "settings-message"></p>
          </form>
        </section>
        </main>
        `;

document.getElementById("settings-form").addEventListener("submit", async (event) => 
    {
    event.preventDefault();

    const message = document.getElementById("settings-message");
    message.textContent = "Saving...";
    
    const updateSettings = {
        displayName: document.getElementById("displayName").ariaValueMax.trim(),
        photoURL: document.getElementById("photoURL").vaulue.trim(),
        readingGoal: Number(document.getElementById("readingGoal").value),
        readingGoalTimeframe: document.getElementById("readingGoalTimeframe").value,
        notifications: document.getElementById("notifications").checked, 
    };

    try{
        await updateUserSettings(updatedSettings);
        message.textContent = "Settings saved";
    }
    catch (error)
    {
        message.textContent = "Error saving settings: " + error.message;
    }
    });
}