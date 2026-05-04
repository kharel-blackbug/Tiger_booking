/**
 * config.js — Deployment configuration
 *
 * This file is loaded before api.js in all HTML pages.
 * Replace the apiBase URL with your deployed backend URL.
 *
 * For local development, leave as-is (localhost:3001).
 * For production (Render / Railway / etc.), update the URL below
 * — OR let your CI/CD pipeline replace it automatically.
 */
window.APP_CONFIG = {
  apiBase: 'http://localhost:3001/api',
  // apiBase: 'https://your-backend.onrender.com/api',  // ← uncomment + fill in for production
};
