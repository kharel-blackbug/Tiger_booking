/**
 * api.js — Shared API client
 * Reads API_BASE from config or falls back to localhost.
 * Token is automatically injected from localStorage for admin routes.
 */
const API_BASE = window.APP_CONFIG?.apiBase || 'http://localhost:3001/api';

const api = {
  _headers(extra = {}) {
    const h = { 'Content-Type': 'application/json', ...extra };
    const token = localStorage.getItem('admin_token');
    if (token) h['Authorization'] = `Bearer ${token}`;
    return h;
  },

  async _handle(res) {
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || `HTTP ${res.status}`);
    return data;
  },

  get(path) {
    return fetch(API_BASE + path, { headers: this._headers() }).then(r => this._handle(r));
  },

  post(path, body) {
    return fetch(API_BASE + path, {
      method: 'POST',
      headers: this._headers(),
      body: JSON.stringify(body)
    }).then(r => this._handle(r));
  },

  put(path, body) {
    return fetch(API_BASE + path, {
      method: 'PUT',
      headers: this._headers(),
      body: JSON.stringify(body)
    }).then(r => this._handle(r));
  },

  del(path) {
    return fetch(API_BASE + path, {
      method: 'DELETE',
      headers: this._headers()
    }).then(r => this._handle(r));
  }
};
