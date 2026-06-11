import "../styles/auth.css";
import { renderHeader, setupHeaderNavigation } from "../components/header.js";
import { renderFooter } from "../components/footer.js";
import { registerUser, loginWithGoogle, watchAuth } from "../firebase-backend/auth.js";

export function renderSignupPage(container) {
  const unsubscribe = watchAuth((user) => {
    unsubscribe();

    if (user) {
      navigateTo("/settings");
      return;
    }

    renderSignupForm(container);
  });
}

function renderSignupForm(container) {
  container.innerHTML = `
    <main class="page-background auth-page">
      ${renderHeader("signup")}

      <section class="auth-section">
        <div class="auth-card">
          <h1>Create Account</h1>

          <form id="signup-form" class="auth-form">
            <label>
              Full name
              <input id="signup-name" type="text" autocomplete="name" required />
            </label>

            <label>
              Email
              <input id="signup-email" type="email" autocomplete="email" required />
            </label>

            <label>
              Password
              <input id="signup-password" type="password" autocomplete="new-password" minlength="6" required />
            </label>

            <label>
              Confirm password
              <input id="signup-confirm-password" type="password" autocomplete="new-password" minlength="6" required />
            </label>

            <button id="signup-submit" class="signup-button" type="submit">
              Sign Up
            </button>
          </form>

          <button id="google-signup" class="login-button" type="button">
            Sign Up with Google
          </button>

          <p class="auth-switch">
            Already have an account?
            <button id="go-to-login" type="button">Log In</button>
          </p>

          <p id="signup-message" class="auth-message"></p>
        </div>
      </section>

      ${renderFooter()}
    </main>
  `;

  setupHeaderNavigation();

  const signupForm = document.getElementById("signup-form");
  const signupSubmit = document.getElementById("signup-submit");
  const signupMessage = document.getElementById("signup-message");
  const googleSignup = document.getElementById("google-signup");
  const goToLogin = document.getElementById("go-to-login");

  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const name = document.getElementById("signup-name").value.trim();
    const email = document.getElementById("signup-email").value.trim();
    const password = document.getElementById("signup-password").value;
    const confirmPassword = document.getElementById("signup-confirm-password").value;

    if (password !== confirmPassword) {
      setMessage(signupMessage, "Passwords do not match.", "error");
      return;
    }

    try {
      signupSubmit.disabled = true;
      setMessage(signupMessage, "Creating account...");

      await registerUser(name, email, password);

      navigateTo("/settings");
    } catch (error) {
      setMessage(signupMessage, error.message, "error");
    } finally {
      signupSubmit.disabled = false;
    }
  });

  googleSignup.addEventListener("click", async () => {
    try {
      googleSignup.disabled = true;
      setMessage(signupMessage, "Opening Google sign up...");

      await loginWithGoogle();

      navigateTo("/settings");
    } catch (error) {
      setMessage(signupMessage, error.message, "error");
    } finally {
      googleSignup.disabled = false;
    }
  });

  goToLogin.addEventListener("click", () => {
    navigateTo("/login");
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