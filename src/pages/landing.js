import { renderHeader, setupHeaderNavigation } from "../components/header.js";
import { renderFooter } from "../components/footer.js";
import { renderLandingPreviews } from "../components/landing-previews.js";
import { auth } from "../firebase-backend/firebase.js";

export function renderLandingPage(container) {
  const isAuthenticated = Boolean(auth.currentUser);

  const profilePhoto =
    localStorage.getItem("mll_profile_photo") ||
    auth.currentUser?.photoURL ||
    "";

  container.innerHTML = `
    <main class="page-background">
      ${renderHeader("landing", profilePhoto)}
    	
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
              ${isAuthenticated ? `
                <button id="library-button" class="darker-button">
                  Open Your Library
                </button>
              ` : `
                <button id="try-now-button" class="darker-button">
                  Get Started
                </button>
              `}

              <!--
              <button id="test-backend-button" class="lighter-button">
                Test Backend
              </button>
              -->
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

      ${renderLandingPreviews(isAuthenticated)}

      <section id="about-section" class="landing-info-section">
        <div class="landing-info-card">
          <h2>About Us</h2>
          
          <p>
            My Little Library was created by a team of FIU Computer Science students who wanted
            to build a more personal way to track reading. Our goal is to give users a private
            digital library where they can organize their books, save notes, write reviews,
            and follow their reading progress in one place.
          </p>

          <p>
            The app is designed to feel like more than a simple book list. As users add stories
            to their collection, their library grows with them through a bookshelf-style experience.
            Whether someone reads novels, short stories, manga, comic, or anything in between, 
            My Little Library gives them a space to keep their reading journey organized 
            and easy to revisit.
          </p>
        </div>
      </section>

      <section id="faq-section" class="landing-info-section">
        <div class="landing-info-card">
          <h2>FAQ</h2>

          <div class="faq-item">
            <h3>What can I track?</h3>

            <p>
              You can track books, notes, reviews, reading dates, tags, and reading status.
            </p>
          </div>

          <div class="faq-item">
            <h3>Do I need an account?</h3>

            <p>
              Yes. Creating an account keeps your library connected to your personal profile.
            </p>
          </div>

          <div class="faq-item">
            <h3>Can I customize my library?</h3>

            <p>
              The goal is to let users personalize their digital library experience.
            </p>
          </div>
        </div>
      </section>

      ${renderFooter()}
    </main>
  `;

  setupHeaderNavigation();

  const sectionId = window.location.hash.replace("#", "");

  if (sectionId) {
    const section = document.getElementById(sectionId);

    if (section) {
      section.scrollIntoView({ behavior: "smooth" });
    }
  }

  const tryNowButton = document.getElementById("try-now-button");
  const libraryButton = document.getElementById("library-button");
  const previewSignupButton = document.getElementById("preview-signup-button");

  // const testBackendButton = document.getElementById("test-backend-button");

  function navigateTo(path) {
    window.history.pushState({}, "", path);
    window.dispatchEvent(new Event("route-change"));
  }

  tryNowButton?.addEventListener("click", () => {
    navigateTo("/signup");
  });

  libraryButton?.addEventListener("click", () => {
    navigateTo("/library");
  });

  previewSignupButton?.addEventListener("click", () => {
    navigateTo("/signup");
  });

  /*
  testBackendButton?.addEventListener("click", () => {
    window.location.href = "/test-backend/";
  });
  */
}