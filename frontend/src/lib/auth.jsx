import { createContext, useContext, useEffect, useState, useCallback, useRef } from "react";
import api, { formatApiError } from "./api";

const AuthCtx = createContext(null);

function getLoginError(error) {
  const status = error?.response?.status;
  const detail = error?.response?.data?.detail;

  if (status === 401) return "Email or password is incorrect.";
  if (status === 403) return "This account does not have administrator access.";
  if (status === 404) return "The authentication endpoint was not found. Contact the site administrator.";
  if (status === 408) return "The sign-in request timed out. Please try again.";
  if (status === 429) return "Too many login attempts. Please wait before trying again.";
  if (status >= 500) return "The authentication service is temporarily unavailable. Please try again later.";

  if (status) {
    const hasUsefulDetail =
      (typeof detail === "string" && detail.trim().length > 0) ||
      (Array.isArray(detail) && detail.length > 0);
    return hasUsefulDetail
      ? formatApiError(detail)
      : `Sign-in failed (HTTP ${status}). Please try again.`;
  }

  if (error?.message?.includes("Backend URL is not configured")) {
    return "Authentication is not configured for this deployment. Contact the site administrator.";
  }
  if (error?.message?.includes("incomplete sign-in response")) {
    return "The authentication service returned an incomplete response. Contact the site administrator.";
  }
  return "Unable to reach the authentication service. Check your connection and try again.";
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  // Invalidates older bootstrap/refresh work when login or logout starts.
  const authOperationRef = useRef(0);

  const refresh = useCallback(async () => {
    const tokenAtStart = localStorage.getItem("id9_token");
    if (!tokenAtStart) {
      authOperationRef.current += 1;
      setUser(null);
      setLoading(false);
      return;
    }

    const operation = ++authOperationRef.current;
    try {
      const { data } = await api.get("/auth/me");
      // A login/logout may have completed while this request was in flight.
      if (authOperationRef.current === operation) setUser(data);
    } catch (error) {
      // Only an explicit authorization rejection proves the stored session is invalid.
      // Network, CORS and 5xx failures are transient and must not destroy a valid token.
      const status = error?.response?.status;
      if (
        authOperationRef.current === operation &&
        localStorage.getItem("id9_token") === tokenAtStart &&
        (status === 401 || status === 403)
      ) {
        localStorage.removeItem("id9_token");
        setUser(null);
      }
    } finally {
      if (authOperationRef.current === operation) setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    const expire = () => {
      authOperationRef.current += 1;
      setUser(null);
      setLoading(false);
    };
    window.addEventListener("id9:auth-expired", expire);
    return () => window.removeEventListener("id9:auth-expired", expire);
  }, [refresh]);

  const login = async (email, password) => {
    // Invalidate any initial /auth/me request before starting a new sign-in.
    const operation = ++authOperationRef.current;
    setLoading(false);
    try {
      const { data } = await api.post("/auth/login", { email, password });
      if (authOperationRef.current !== operation) {
        return { ok: false, error: "This sign-in attempt was superseded. Please try again." };
      }
      if (!data?.access_token || !data?.user) {
        throw new Error("The authentication service returned an incomplete sign-in response.");
      }
      localStorage.setItem("id9_token", data.access_token);
      setUser(data.user);
      return { ok: true };
    } catch (error) {
      return { ok: false, error: getLoginError(error) };
    }
  };

  const logout = async () => {
    authOperationRef.current += 1;
    try {
      await api.post("/auth/logout", {}, { skipAuthRefresh: true });
    } catch {
      // Local logout still proceeds if the backend is unreachable.
    } finally {
      localStorage.removeItem("id9_token");
      setUser(null);
      setLoading(false);
    }
  };

  return (
    <AuthCtx.Provider value={{ user, loading, login, logout, refresh }}>{children}</AuthCtx.Provider>
  );
}

export const useAuth = () => useContext(AuthCtx);
