const TOKEN_KEY = "aetheris_auth_token";
const API_BASE = import.meta.env.VITE_API_URL || "";

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

async function request(endpoint, options = {}) {
  const token = getStoredToken();
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers,
    });
  } catch {
    const err = new Error(
      "Unable to reach the backend server. Make sure the Node.js server is running on port 5000."
    );
    err.status = 0;
    throw err;
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const err = new Error(data.error || "Something went wrong. Please try again.");
    err.status = response.status;
    err.fieldErrors = data.fieldErrors || null;
    throw err;
  }

  return data;
}

export const api = {
  login: (identifier, password) =>
    request("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ identifier, password }),
    }),
  getMe: () => request("/api/auth/me"),
  logout: () => request("/api/auth/logout", { method: "POST" }),
  getServices: () => request("/api/services"),
  submitContact: (payload) =>
    request("/api/contact", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getAdminLogs: () => request("/api/admin/login-logs"),
  getAdminStats: () => request("/api/admin/stats"),
};
