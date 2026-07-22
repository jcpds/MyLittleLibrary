import './styles/main.css';
import { renderLandingPage } from './pages/landing.js';
import { renderSignupPage } from './pages/signup.js';
import { renderLoginPage } from './pages/login.js';
import { renderLibraryPage } from './pages/library.js';
import { renderStatisticsPage } from './pages/statistics.js';
import { renderSettingsPage } from './pages/settings.js';
import { renderReadingGoalPage } from './pages/reading-goal.js';
import { renderCustomizationPage } from './pages/customization.js';
import { renderImportExportBooksPage } from './pages/import-export-books.js';
import { renderPageNotFound } from './pages/page-not-found.js';
import { initNotificationBanner } from './components/notification-banner.js';
import { watchAuth } from './firebase-backend/auth.js';
import { initReadingGoalProgress } from './components/reading-goal-progress.js';
import { getUserSettings } from './firebase-backend/settings.js';
import { initTheme } from './components/theme.js';

// Apply the saved theme immediately so every page renders in the right colors
initTheme();

const app = document.getElementById('app');

// Renders the correct page based on the current URL path
function handleNavigation() {
  const path = window.location.pathname;

  switch (path) {
    case '/':
    case '/landing':
      renderLandingPage(app);
      break;

    case '/signup':
      renderSignupPage(app);
      break;

    case '/login':
      renderLoginPage(app);
      break;

    case '/library':
      renderLibraryPage(app);
      break;

    case '/statistics':
      renderStatisticsPage(app);
      break;

    case '/settings':
      renderSettingsPage(app);
      break;

    case '/reading-goal':
      renderReadingGoalPage(app);
      break;

    case '/customization':
      renderCustomizationPage(app);
      break;

    case '/import-export-books':
      renderImportExportBooksPage(app);
      break;

    default:
      renderPageNotFound(app);
      break;
  }
}

window.addEventListener('route-change', handleNavigation);
window.addEventListener('popstate', handleNavigation);

// Runs whenever the user's login state changes (on page load, login, or logout)
watchAuth(async (user) => {
  if (!user) {
    // Clear the cached profile photo when the user logs out so the next person who
    // logs in on this device doesn't see someone else's photo
    localStorage.removeItem("mll_profile_photo");
  } else if (!localStorage.getItem("mll_profile_photo")) {
    // If there's no photo cached yet (e.g. first load after clearing the browser),
    // fetch it from Firestore and cache it so all pages can show it immediately
    try {
      const settings = await getUserSettings();

      if (settings.photoURL) {
        localStorage.setItem("mll_profile_photo", settings.photoURL);
      }
    } catch {
      // Continue rendering even if the profile photo cannot be loaded
    }
  }

  handleNavigation();
  initNotificationBanner();
});

initReadingGoalProgress();
