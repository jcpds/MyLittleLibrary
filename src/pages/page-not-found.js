import "../styles/page-not-found.css";
import { renderFooter } from "../components/footer.js";

export function renderPageNotFound(container) {
  container.innerHTML = `
    <main class="page-background">
      <section class="page-not-found">
        <div class="page-not-found-card">
          <div class="page-not-found-icon" aria-hidden="true"></div>
          
          <p class="page-not-found-code">404</p>
        
          <h1>Oops! This page<br> is off the shelf.</h1>
          
          <p class="page-not-found-message">
            <span>We could not find this page in My Little Library.</span>
            <span>It might be waiting on another shelf.</span>
          </p>
          
          <p class="page-not-found-fact">
            <strong>Fun fact:</strong> Rereading a favorite book can feel different because you may notice new details each time.
          </p>
          
          <button id="landing-button" class="signup-button page-not-found-button">
            Return to Landing Page
          </button>
        </div>
      </section>
      
      ${renderFooter()}
    </main>
  `;

  const landingButton = document.getElementById('landing-button');

  landingButton.addEventListener('click', () => {
    window.history.pushState({}, '', '/landing');
    window.dispatchEvent(new Event('route-change'));
  });
}