//header.js
//Renders the shared site header and sets up its navigation listeners.
//Used by landing.js, login.js, signup.js, and settings.js.
import "../styles/header.css";

function escapeHtml(value) {
  return String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

//renderHeader(currentPage, userPhotoURL, userName)
//Builds and returns the header HTML string.
//Pass currentPage so the matching dropdown item gets the active style.
//Pass userPhotoURL to show the user's photo. Pass userName to render the logged-in
//topbar style (matching the library page) instead of the landing/auth header style.
export function renderHeader(currentPage = "landing", userPhotoURL = null, userName = null) {
  // Logged-in pages use the same large-title topbar as the library page
  if (userName !== null) {
    const photo = userPhotoURL ? userPhotoURL.replace(/"/g, "&quot;") : null;
    return `
      <header class="loggedin-topbar">
        <button class="loggedin-brand" data-path="/library" aria-label="Go to library">
          <h1>My Little Library</h1>
          <p class="muted">Logged in as ${escapeHtml(userName)}</p>
        </button>
        <div class="loggedin-actions">
          ${photo ? `<img src="${photo}" class="loggedin-avatar" alt="Profile photo" onerror="this.remove();" />` : ""}
          <div class="header-menu-wrapper">
            <button class="header-menu-button" aria-label="Open menu" aria-expanded="false" aria-haspopup="true">
              <span class="hamburger-line"></span>
              <span class="hamburger-line"></span>
              <span class="hamburger-line"></span>
            </button>
            <div class="header-dropdown" role="menu" aria-hidden="true">
              <button class="header-dropdown-item ${currentPage === "customization" ? "active" : ""}" data-path="/customization" role="menuitem">Customization</button>
              <button class="header-dropdown-item ${currentPage === "reading-goal" ? "active" : ""}" data-path="/reading-goal" role="menuitem">Reading Goal</button>
              <button class="header-dropdown-item ${currentPage === "settings" ? "active" : ""}" data-path="/settings" role="menuitem">Settings</button>
              <button class="header-dropdown-item ${currentPage === "statistics" ? "active" : ""}" data-path="/statistics" role="menuitem">Statistics</button>
            </div>
          </div>
        </div>
      </header>
    `;
  }

  const sectionLinks = [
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

  const isLanding = currentPage === "landing";

  // Logged-in pages go back to the library; pre-auth pages go back to landing
  const loggedInPages = ["settings", "customization", "reading-goal", "statistics", "library"];
  const homePath = loggedInPages.includes(currentPage) ? "/library" : "/landing";

  return `
    <header class="site-header">
      <button class="header-brand" data-path="${homePath}" aria-label="${homePath === "/library" ? "Go to library" : "Go to landing page"}">
        <span class="header-brand-book" aria-hidden="true"></span>
        <span class="header-brand-text">My Little Library</span>
      </button>

      <nav class="header-sections" aria-label="Landing page sections">
        ${sectionLinks.map((link) => {
    return `
            <button class="header-link" data-section-id="${link.sectionId}">
              ${link.label}
            </button>
          `;
  }).join("")}
      </nav>

      <nav class="header-actions" aria-label="Account navigation">
        ${actionLinks.map((link) => {
    const activeClass = currentPage === link.page ? "active" : "";

    return `
            <button class="header-action-button ${activeClass} ${link.className}" data-path="${link.path}">
              ${link.label}
            </button>
          `;
  }).join("")}
        ${/* CHANGED: Replaced the single gear icon button with a hamburger menu + dropdown.
             The dropdown holds the four main user destinations: Customization, Reading Goal,
             Settings, and Data Analytics. Hidden on the landing page (isLanding check) because
             the landing page uses Sign Up / Log In as its primary actions instead. */ ""}
        ${!isLanding && currentPage !== "login" && currentPage !== "signup" ? `
          <div class="header-menu-wrapper">
            <!-- Profile photo circle — always visible on logged-in pages. Shows the user's photo
                 if they've uploaded one, or a plain tan circle if they haven't.
                 Clicking it takes the user to Settings where they can upload a photo. -->
            <button class="header-avatar-btn" data-path="/settings" aria-label="Edit profile photo">
              ${userPhotoURL ? `<img src="${userPhotoURL.replace(/"/g, "&quot;")}" class="header-avatar" alt="Profile photo" onerror="this.remove();" />` : ""}
            </button>
            <button class="header-menu-button" aria-label="Open menu" aria-expanded="false" aria-haspopup="true">
              <span class="hamburger-line"></span>
              <span class="hamburger-line"></span>
              <span class="hamburger-line"></span>
            </button>
            <div class="header-dropdown" role="menu" aria-hidden="true">
              <button class="header-dropdown-item" data-path="/customization" role="menuitem">Customization</button>
              <button class="header-dropdown-item" data-path="/reading-goal" role="menuitem">Reading Goal</button>
              <button class="header-dropdown-item ${currentPage === "settings" ? "active" : ""}" data-path="/settings" role="menuitem">Settings</button>
              <button class="header-dropdown-item ${currentPage === "statistics" ? "active" : ""}" data-path="/statistics" role="menuitem">Statistics</button>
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
      menuButton.setAttribute("aria-expanded", isOpen);
      dropdown.setAttribute("aria-hidden", !isOpen);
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

  const currentSectionId = window.location.hash.replace("#", "");

  if (currentSectionId) {
    updateActiveSectionLink(currentSectionId);
  }
}