import { renderHeader, setupHeaderNavigation } from "../components/header.js";
import { renderFooter } from "../components/footer.js";

export function renderLandingPage(container) {
  container.innerHTML = `
    <main class="page-background">
    	${renderHeader()}
    	
      <section class="landing-page">
        <div class="landing-hero">
          <div class="landing-content">
            <h1>My Little Library</h1>

            <p class="landing-tagline">
              Build your own digital bookshelf
            </p>

            <p class="landing-description">
              Track what you read, save your thoughts, and organize your stories in a library that grows with you!
            </p>

            <div class="landing-actions">
              <button id="signup-button" class="signup-button">Sign Up</button>
              <button id="login-button" class="login-button">Log In</button>
              <button id="test-backend-button" class="login-button">Test Backend</button>
            </div>
          </div>

          <div class="landing-preview">
            <div class="bookshelf">
              <div class="shelf-books">
                <span class="book book-red tall"></span>
                <span class="book book-gold medium"></span>
                <span class="book book-brown short"></span>
                <span class="book book-green tall"></span>
                <span class="book book-red medium"></span>
                <span class="book book-gold short"></span>
              </div>
              <div class="shelf-board"></div>
            </div>
          </div>
        </div>
      </section>

      ${renderFooter()}
    </main>
  `;

  setupHeaderNavigation();

  const signupButton = document.getElementById('signup-button');
  const loginButton = document.getElementById('login-button');
  const testBackendButton = document.getElementById('test-backend-button');

  function navigateTo(path) {
    window.history.pushState({}, '', path);
    window.dispatchEvent(new Event('route-change'));
  }

  signupButton.addEventListener('click', () => {
    navigateTo('/signup');
  });

  loginButton.addEventListener('click', () => {
    navigateTo('/login');
  });

  testBackendButton.addEventListener('click', () => {
    window.location.href = '/test-backend/';
  });
}