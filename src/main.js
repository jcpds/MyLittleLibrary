import { renderLandingPage } from './pages/landing.js';

if (window.location.pathname === '/') {
  window.history.replaceState({}, '', '/landing');
}

const app = document.getElementById('app');

// Render the landing page when the app loads
renderLandingPage(app);