import './styles/main.css';
import { renderLandingPage } from './pages/landing.js';
import { renderSignupPage } from './pages/signup.js';
import { renderLoginPage } from './pages/login.js';
import { renderSettingsPage } from './pages/settings.js';
import { renderPageNotFound } from './pages/page-not-found.js';
import { renderSettingsPage } from './pages/settings.js';
import { initNotificationBanner } from './components/notification-banner.js';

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

    case '/settings':
      renderSettingsPage(app);
      break;  

    default:
      renderPageNotFound(app);
      break;
  }
  //Initialize the notification banner once the user is logged in
  initNotificationBanner();
}

window.addEventListener('route-change', handleNavigation);
window.addEventListener('popstate', handleNavigation);

handleNavigation();