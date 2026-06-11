import "../styles/auth.css";
import { renderHeader, setupHeaderNavigation } from "../components/header.js";
import { renderFooter } from "../components/footer.js";
import { loginUser, loginWithGoogle, watchAuth } from "../firebase-backend/auth.js";

export function renderLoginPage(container) {
  const unsubscribe = watchAuth((user) => {
    unsubscribe();

    if (user) {
      navigateTo("/settings");
      return;
    }

    renderLoginForm(container);
  });
}

function renderLoginForm(container) {
  container.innerHTML = `
    <main class="page-background auth-page">
      ${renderHeader("login")}

      <section class="auth-section">
        <div class="auth-card">
          <h1>Log In</h1>

          <form id="login-form" class="auth-form">
            <label>
              Email
              <input id="login-email" type="email" autocomplete="email" required />
            </label>

            <label>
              Password
              <input id="login-password" type="password" autocomplete="current-password" minlength="6" required />
            </label>

            <button id="login-submit" class="signup-button" type="submit">
              Log In
            </button>
          </form>

          <button id="google-login" class="login-button" type="button">
            Log In with Google
          </button>

          <p class="auth-switch">
            Don't have an account?
            <button id="go-to-signup" type="button">Sign Up</button>
          </p>

          <p id="login-message" class="auth-message"></p>
        </div>
      </section>

      ${renderFooter()}
    </main>
  `;

  setupHeaderNavigation();

  const loginForm = document.getElementById("login-form");
  const loginSubmit = document.getElementById("login-submit");
  const loginMessage = document.getElementById("login-message");
  const googleLogin = document.getElementById("google-login");
  const goToSignup = document.getElementById("go-to-signup");

  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("login-email").value.trim();
    const password = document.getElementById("login-password").value;

    try {
      loginSubmit.disabled = true;
      setMessage(loginMessage, "Logging in...");

      await loginUser(email, password);

      navigateTo("/settings");
    } catch (error) {
      setMessage(loginMessage, error.message, "error");
    } finally {
      loginSubmit.disabled = false;
    }
  });

  googleLogin.addEventListener("click", async () => {
    try {
      googleLogin.disabled = true;
      setMessage(loginMessage, "Opening Google login...");

      await loginWithGoogle();

      navigateTo("/settings");
    } catch (error) {
      setMessage(loginMessage, error.message, "error");
    } finally {
      googleLogin.disabled = false;
    }
  });

  goToSignup.addEventListener("click", () => {
    navigateTo("/signup");
  });
}

function setMessage(messageElement, message, type = "") {
  messageElement.textContent = message;
  messageElement.className = `auth-message ${type}`;
}

function navigateTo(path) {
  window.history.pushState({}, "", path);
  window.dispatchEvent(new Event("route-change"));
}