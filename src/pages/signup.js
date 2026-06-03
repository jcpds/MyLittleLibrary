import { renderHeader, setupHeaderNavigation } from "../components/header.js";

export function renderSignupPage(container) {
    container.innerHTML = `
      <main class="page-background">
        ${renderHeader("login")}
        
        <section>
          <h1>Sign Up</h1>
        </section>
            
      </main>
    `;

    setupHeaderNavigation();
}