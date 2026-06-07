import { auth } from '../firebase-backend/firebase.js'

export function renderStatisticsPage(container) {
  if (!auth.currentUser) {
    container.innerHTML = `
      <main class="page-background">
        <section>
          <h1>Statistics</h1>
          <p class = "settings-error">You must be logged in to view statistics</p>
          <button id = "go-to-login" class = "primary-button">Go to Login</button>
        </section>
      </main>
    `;

    document.getElementById("go-to-login").addEventListener("click", () => {
      window.history.pushState([], "", "/login");
      window.dispatchEvent(new Event("route-change"));
    });
    return;
  }

  container.innerHTML = `
      <main class="page-background">
        <section>
          <h1>Statistics</h1>
          <p>You are logged in. Statistics will go here.</p
        </section>
      </main>
    `;
}