import { renderHeader, setupHeaderNavigation } from "../components/header.js";

export function renderLoginPage(container) {
    container.innerHTML = `
      <main class="page-background">
        ${renderHeader("login")}
        
        <section>
          <h1>Log In</h1>
        </section>
            
      </main>
    `;

    setupHeaderNavigation();
}