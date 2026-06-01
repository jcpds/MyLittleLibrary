import "../styles/header.css";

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
      label: "Sign Up",
      path: "/signup",
      page: "signup",
      className: "signup-button"
    },
    {
      label: "Log In",
      path: "/login",
      page: "login",
      className: "login-button"
    }
  ];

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
      </nav>
    </header>
  `;
}

export function setupHeaderNavigation() {
  const pageLinks = document.querySelectorAll("[data-path]");
  const sectionLinks = document.querySelectorAll("[data-section-id]");

  pageLinks.forEach((link) => {
    link.addEventListener("click", () => {
      const path = link.dataset.path;

      window.history.pushState({}, "", path);
      window.dispatchEvent(new Event("route-change"));
    });
  });

  sectionLinks.forEach((link) => {
    link.addEventListener("click", () => {
      const sectionId = link.dataset.sectionId;
      const section = document.getElementById(sectionId);

      if (section) {
        section.scrollIntoView({behavior: "smooth"});
        return;
      }

      window.history.pushState({}, "", "/landing");
      window.dispatchEvent(new Event("route-change"));
    });
  });
}