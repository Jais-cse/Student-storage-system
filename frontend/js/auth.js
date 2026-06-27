// ─── Auth helpers ─────────────────────────────────────────────────────────────
// This file manages Cognito token storage and login/signup via the REST API.
// For production, replace the direct calls below with Amplify JS or the
// Cognito Hosted UI for a fully managed, secure auth flow.

const API_BASE = "http://localhost:3000"; // Change to your EC2/ALB URL in prod

// ── Token storage (sessionStorage so tokens clear on tab close) ───────────────
export function saveToken(token) { sessionStorage.setItem("id_token", token); }
export function getToken()      { return sessionStorage.getItem("id_token"); }
export function clearToken()    { sessionStorage.removeItem("id_token"); }

export function isLoggedIn() { return !!getToken(); }

export function logout() {
  clearToken();
  window.location.href = "index.html";
}

// ── API helper with auth header ───────────────────────────────────────────────
export async function apiFetch(path, options = {}) {
  const token = getToken();
  const headers = {
    ...(options.headers || {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `HTTP ${res.status}`);
  }
  return res.json();
}

// ── Redirect unauthenticated users away from dashboard ───────────────────────
export function requireAuth() {
  if (!isLoggedIn()) {
    window.location.href = "index.html";
  }
}
