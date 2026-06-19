import './styles/main.css';
import { renderLandingPage } from './pages/landing.js';
import { renderSignupPage } from './pages/signup.js';
import { renderLoginPage } from './pages/login.js';
import { renderLibraryPage } from './pages/library.js';
import { renderStatisticsPage } from './pages/statistics.js';
import { renderSettingsPage } from './pages/settings.js';
import { renderReadingGoalPage } from './pages/reading-goal.js';
import { renderCustomizationPage } from './pages/customization.js';
import { renderDataAnalyticsPage } from './pages/data-analytics.js';
import { renderPageNotFound } from './pages/page-not-found.js';
import { initNotificationBanner } from './components/notification-banner.js';
import { watchAuth } from './firebase-backend/auth.js';
import { initReadingGoalProgress } from './components/reading-goal-progress.js';

const app = document.getElementById('app');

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

    case '/data-analytics':
      renderDataAnalyticsPage(app);
      break;

    default:
      renderPageNotFound(app);
      break;
  }

}

window.addEventListener('route-change', handleNavigation);
window.addEventListener('popstate', handleNavigation);

watchAuth(() => {
  handleNavigation();
  initNotificationBanner();
  initReadingGoalProgress();
});
