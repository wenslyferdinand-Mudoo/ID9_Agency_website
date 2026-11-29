import axios from "axios";

// Support both the documented legacy variable and the Vercel project variable.
const configuredBackendUrl =
  process.env.REACT_APP_BACKEND_URL || process.env.REACT_APP_API_URL || "";
const BACKEND_URL = configuredBackendUrl.trim().replace(/\/+$/, "").replace(/\/api$/i, "");
export const API_BASE = BACKEND_URL
  ? BACKEND_URL.endsWith("/api")
    ? BACKEND_URL
    : BACKEND_URL + "/api"
  : null;

const api = axios.create({ baseURL: API_BASE, withCredentials: true });

api.interceptors.request.use((config) => {
  if (!BACKEND_URL) {
    return Promise.reject(
      new Error(
        "Backend URL is not configured. Set REACT_APP_API_URL or REACT_APP_BACKEND_URL."
      )
    );
  }

  const token = localStorage.getItem("id9_token");
  // Bind the request to the credential actually used, preventing a late 401
  // from invalidating a newer login/session.
  config._id9TokenAtRequest = token;
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = "Bearer " + token;
  }
  return config;
});

// Share refresh work within this browser tab. The refresh credential is an
// HttpOnly cookie and is never read by JavaScript.
let refreshPromise = null;
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const url = original?.url || "";
    const isAuthEndpoint = /\/auth\/(login|refresh|logout)/.test(url);
    if (
      error.response?.status !== 401 ||
      !original ||
      original._retry ||
      original.skipAuthRefresh ||
      isAuthEndpoint ||
      !localStorage.getItem("id9_token")
    ) {
      return Promise.reject(error);
    }

    original._retry = true;
    const requestToken =
      original._id9TokenAtRequest ||
      original.headers?.Authorization?.replace(/^Bearer\s+/i, "") ||
      null;

    try {
      const performRefresh = async () => {
        const currentToken = localStorage.getItem("id9_token");
        // A newer login or another tab already rotated the access token.
        if (currentToken && currentToken !== requestToken) return currentToken;

        const response = await api.post("/auth/refresh", {}, { skipAuthRefresh: true });
        // Do not overwrite a token installed by a login while refresh was pending.
        const tokenAfterRefresh = localStorage.getItem("id9_token");
        if (tokenAfterRefresh !== requestToken) return tokenAfterRefresh;
        const nextAccessToken = response.data?.access_token;
        if (!nextAccessToken) {
          throw new Error("Refresh response did not include an access token.");
        }

        localStorage.setItem("id9_token", nextAccessToken);
        return nextAccessToken;
      };

      let nextToken;
      if (navigator.locks?.request) {
        nextToken = await navigator.locks.request("id9-auth-refresh", performRefresh);
      } else {
        if (!refreshPromise) {
          refreshPromise = performRefresh().finally(() => {
            refreshPromise = null;
          });
        }
        nextToken = await refreshPromise;
      }

      if (!nextToken) throw new Error("No active authentication token remains.");
      original.headers = original.headers || {};
      original.headers.Authorization = "Bearer " + nextToken;
      original._id9TokenAtRequest = nextToken;
      return api(original);
    } catch (refreshError) {
      // Only an explicit authorization rejection proves the refresh session is invalid.
      // A network/CORS/5xx failure is transient; preserve the credential for retry.
      const refreshStatus = refreshError?.response?.status;
      if (
        (refreshStatus === 401 || refreshStatus === 403) &&
        localStorage.getItem("id9_token") === requestToken
      ) {
        localStorage.removeItem("id9_token");
        window.dispatchEvent(new Event("id9:auth-expired"));
      }
      return Promise.reject(refreshError);
    }
  }
);

export default api;

/**
 * Guarantees an array from any API response.
 * Protects against crashes when a backend/CDN returns HTML, an object,
 * null, or is unreachable (e.g. CORS blocked on Vercel).
 */
export function safeArray(value) {
  return Array.isArray(value) ? value : [];
}

export function formatApiError(detail) {
  if (detail == null) return "Something went wrong. Please try again.";
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail))
    return detail.map((e) => (e && typeof e.msg === "string" ? e.msg : JSON.stringify(e))).join(" ");
  if (detail && typeof detail.msg === "string") return detail.msg;
  return String(detail);
}
