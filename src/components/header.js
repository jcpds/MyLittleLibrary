//header.js
//Renders the shared site header and sets up its navigation listeners.
//Used by landing.js, login.js, signup.js, and settings.js.
import "../styles/header.css";

//renderHeader(currentPage)
//Builds and returns the header HTML string.
//Pass the current page name (e.g. "login", "settings") so the matching nav button gets the active style.
//Defaults to "landing" when no argument is given.
//On any page except landing, a gear icon settings button is added to the top right.
export function renderHeader(currentPage = "landing") {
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

  //Settings button is hidden on the landing page since it has its own Sign Up / Log In actions.
  //On all other pages it links to /settings and gets the active style when already on that page.
  const isLanding = currentPage === "landing";

  return `
    <header class="site-header">
      <button class="header-brand" data-path="/landing" aria-label="Go to landing page">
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
        ${!isLanding ? `
          <button class="header-settings-button ${currentPage === "settings" ? "active" : ""}" data-path="/settings" aria-label="Settings">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path fill-rule="evenodd" d="M11.49 3.17c-.38-1.56-2.6-1.56-2.98 0a1.532 1.532 0 01-2.286.948c-1.372-.836-2.942.734-2.106 2.106.54.886.061 2.042-.947 2.287-1.561.379-1.561 2.6 0 2.978a1.532 1.532 0 01.947 2.287c-.836 1.372.734 2.942 2.106 2.106a1.532 1.532 0 012.287.947c.379 1.561 2.6 1.561 2.978 0a1.533 1.533 0 012.287-.947c1.372.836 2.942-.734 2.106-2.106a1.533 1.533 0 01.947-2.287c1.561-.379 1.561-2.6 0-2.978a1.532 1.532 0 01-.947-2.287c.836-1.372-.734-2.942-2.106-2.106a1.532 1.532 0 01-2.287-.947zM10 13a3 3 0 100-6 3 3 0 000 6z" clip-rule="evenodd" />
            </svg>
          </button>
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