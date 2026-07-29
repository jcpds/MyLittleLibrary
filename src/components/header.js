//header.js
//Renders the shared site header and sets up its navigation listeners.
//Used by landing.js, login.js, signup.js, and settings.js.
import "../styles/header.css";
import { auth } from "../firebase-backend/firebase.js";
import { logoutUser } from "../firebase-backend/auth.js";

//renderHeader(currentPage, userPhotoURL)
//Builds and returns the header HTML string.
//Pass the current page name (e.g. "login", "settings") so the matching nav button gets the active style.
//Defaults to "landing" when no argument is given.
//Pass userPhotoURL to show the user's profile photo to the left of the hamburger menu.
export function renderHeader(currentPage = "landing", userPhotoURL = null) {
  const sectionLinks = [
    {
      label: "Features",
      sectionId: "features-section"
    },
    {
      label: "About Us",
      sectionId: "about-section"
    },
    {
      label: "FAQ",
      sectionId: "faq-section"
    }
  ];

  const actionLinks = [
    {
      label: "Log In",
      path: "/login",
      page: "login",
      className: "lighter-button"
    },
    {
      label: "Sign Up",
      path: "/signup",
      page: "signup",
      className: "darker-button"
    }
  ];

  const isAuthenticated = Boolean(auth.currentUser);

  return `
    <header class="site-header">
      <button class="header-brand" data-path="${isAuthenticated ? "/library" : "/landing"}" aria-label="${isAuthenticated ? "Go to your library" : "Go to landing page"}">
        <span class="header-brand-book" aria-hidden="true"></span>
        <span class="header-brand-text">My Little Library</span>
      </button>

      ${currentPage === "landing" ? `
        <nav class="header-sections" aria-label="Landing page sections">
          ${sectionLinks.map((link) => {
            return `
              <button class="header-link" data-section-id="${link.sectionId}">
                ${link.label}
              </button>
            `;
          }).join("")}
        </nav>
      ` : ""}

      <nav class="header-actions" aria-label="Account navigation">
        ${!isAuthenticated ? actionLinks.map((link) => {
          const activeClass = currentPage === link.page ? "active" : "";

          return `
            <button
              class="header-action-button ${activeClass} ${link.className}"
              data-path="${link.path}"
            >
              ${link.label}
            </button>
          `;
        }).join("") : ""}

        ${isAuthenticated ? `
          <div class="header-menu-wrapper">
            <button class="header-avatar-btn" data-path="/settings" aria-label="Edit profile photo">
              ${userPhotoURL ? `<img src="${userPhotoURL.replace(/"/g, "&quot;")}" class="header-avatar" alt="Profile photo" onerror="this.remove();" />` : ""}
            </button>

            <button class="header-menu-button" aria-label="Open menu" aria-expanded="false" aria-haspopup="true">
              <span class="hamburger-line"></span>
              <span class="hamburger-line"></span>
              <span class="hamburger-line"></span>
            </button>

            <div class="header-dropdown" role="menu" aria-hidden="true">
              <button
                class="header-dropdown-item"
                data-path="/library"
                role="menuitem"
              >
                Library
              </button>

              <button
                class="header-dropdown-item ${currentPage === "customization" ? "active" : ""}"
                data-path="/customization"
                role="menuitem"
              >
                Customization
              </button>

              <button
                class="header-dropdown-item ${currentPage === "reading-goal" ? "active" : ""}"
                data-path="/reading-goal"
                role="menuitem"
              >
                Reading Goal
              </button>

              <button
                class="header-dropdown-item ${currentPage === "settings" ? "active" : ""}"
                data-path="/settings"
                role="menuitem"
              >
                Settings
              </button>

              <button
                class="header-dropdown-item ${currentPage === "statistics" ? "active" : ""}"
                data-path="/statistics"
                role="menuitem"
              >
                Statistics
              </button>

              <button
                class="header-dropdown-item ${currentPage === "import-export-books" ? "active" : ""}"
                data-path="/import-export-books"
                role="menuitem"
              >
                Import / Export Books
              </button>

              <button
                id="header-logout"
                class="header-dropdown-item"
                type="button"
                role="menuitem"
              >
                Logout
              </button>
            </div>
          </div>
        ` : ""}
      </nav>
    </header>
  `;
}

//setupHeaderNavigation()
//Attaches click listeners to all [data-path] and [data-section-id] buttons in the header.
//Must be called after the header HTML has been injected into the DOM.
//Handles both SPA page navigation and smooth scroll to landing page sections.
export function setupHeaderNavigation() {
  const menuButton = document.querySelector(".header-menu-button");
  const dropdown = document.querySelector(".header-dropdown");

  //CHANGED: Added toggle logic for the new hamburger dropdown.
  //The button click opens/closes the menu. A document-level click closes it when
  //the user clicks anywhere outside, which is standard dropdown behavior.
  //aria-expanded and aria-hidden are kept in sync for screen reader accessibility.
  if (menuButton && dropdown) {
    menuButton.addEventListener("click", (e) => {
      e.stopPropagation();

      const isOpen = dropdown.classList.toggle("open");

      menuButton.setAttribute("aria-expanded", String(isOpen));
      dropdown.setAttribute("aria-hidden", String(!isOpen));
    });

    document.addEventListener("click", () => {
      if (dropdown.classList.contains("open")) {
        dropdown.classList.remove("open");
        menuButton.setAttribute("aria-expanded", "false");
        dropdown.setAttribute("aria-hidden", "true");
      }
    });
  }

  const pageLinks = document.querySelectorAll("[data-path]");
  const sectionLinks = document.querySelectorAll("[data-section-id]");
  const logoutButton = document.getElementById("header-logout");

  function updateActiveSectionLink(sectionId) {
    sectionLinks.forEach((sectionLink) => {
      sectionLink.classList.remove("active");

      if (sectionLink.dataset.sectionId === sectionId) {
        sectionLink.classList.add("active");
      }
    });
  }

  function clearActiveSectionLinks() {
    sectionLinks.forEach((sectionLink) => {
      sectionLink.classList.remove("active");
    });
  }

  pageLinks.forEach((link) => {
    link.addEventListener("click", () => {
      const path = link.dataset.path;
      const currentPath = window.location.pathname;

      clearActiveSectionLinks();
      window.history.pushState({}, "", path);

      if (path === "/landing" && currentPath === "/landing") {
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }

      window.dispatchEvent(new Event("route-change"));
    });
  });

  sectionLinks.forEach((link) => {
    link.addEventListener("click", () => {
      const sectionId = link.dataset.sectionId;
      const section = document.getElementById(sectionId);

      window.history.pushState({}, "", `/landing#${sectionId}`);
      updateActiveSectionLink(sectionId);

      if (section) {
        section.scrollIntoView({ behavior: "smooth" });
        return;
      }

      window.dispatchEvent(new Event("route-change"));
    });
  });

  logoutButton?.addEventListener("click", async () => {
    const currentPath = window.location.pathname;
    const destination =
      currentPath === "/" || currentPath === "/landing"
        ? "/landing"
        : "/login";

    try {
      await logoutUser();
    } finally {
      window.location.replace(destination);
    }
  });

  const currentSectionId = window.location.hash.replace("#", "");

  if (currentSectionId) {
    updateActiveSectionLink(currentSectionId);
  }
}