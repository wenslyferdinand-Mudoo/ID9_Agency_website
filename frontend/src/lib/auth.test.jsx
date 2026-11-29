import React, { act } from "react";
import { createRoot } from "react-dom/client";
import api from "./api";
import { AuthProvider, useAuth } from "./auth";

jest.mock("./api", () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn(),
  },
  formatApiError: (detail) => detail || "Something went wrong. Please try again.",
}));

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

let exposedLogin;

function AuthProbe() {
  const auth = useAuth();
  exposedLogin = auth.login;
  return <output data-testid="auth-user">{auth.user?.email || "signed-out"}</output>;
}

describe("AuthProvider session bootstrap", () => {
  let container;
  let root;

  beforeEach(() => {
    localStorage.clear();
    jest.clearAllMocks();
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    exposedLogin = null;
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
  });

  test("a stale initial /auth/me failure cannot erase a successful login", async () => {
    localStorage.setItem("id9_token", "expired-token");
    const bootstrap = deferred();
    api.get.mockReturnValue(bootstrap.promise);
    api.post.mockResolvedValue({
      data: {
        access_token: "fresh-access-token",
        user: { id: "admin-1", email: "admin@example.com", role: "admin" },
      },
    });

    await act(async () => {
      root.render(
        <AuthProvider>
          <AuthProbe />
        </AuthProvider>
      );
    });

    expect(api.get).toHaveBeenCalledWith("/auth/me");

    await act(async () => {
      const result = await exposedLogin("admin@example.com", "test-password");
      expect(result).toEqual({ ok: true });
    });

    expect(localStorage.getItem("id9_token")).toBe("fresh-access-token");
    expect(container.textContent).toBe("admin@example.com");

    await act(async () => {
      bootstrap.reject(new Error("stale session rejected"));
      await Promise.resolve();
    });

    expect(localStorage.getItem("id9_token")).toBe("fresh-access-token");
    expect(container.textContent).toBe("admin@example.com");
  });

  test("transient bootstrap failures preserve the stored access token", async () => {
    localStorage.setItem("id9_token", "valid-token-during-outage");
    api.get.mockRejectedValue(new Error("Network Error"));

    await act(async () => {
      root.render(
        <AuthProvider>
          <AuthProbe />
        </AuthProvider>
      );
    });

    expect(localStorage.getItem("id9_token")).toBe("valid-token-during-outage");
    expect(container.textContent).toBe("signed-out");
  });

  test("an explicit unauthorized bootstrap response clears the invalid token", async () => {
    localStorage.setItem("id9_token", "expired-token");
    api.get.mockRejectedValue({ response: { status: 401 } });

    await act(async () => {
      root.render(
        <AuthProvider>
          <AuthProbe />
        </AuthProvider>
      );
    });

    expect(localStorage.getItem("id9_token")).toBeNull();
    expect(container.textContent).toBe("signed-out");
  });

  test("login reports actionable authentication errors instead of a generic message", async () => {
    api.get.mockResolvedValue({ data: null });
    api.post.mockRejectedValue({ response: { status: 401, data: { detail: "Invalid credentials" } } });

    await act(async () => {
      root.render(
        <AuthProvider>
          <AuthProbe />
        </AuthProvider>
      );
    });

    let result;
    await act(async () => {
      result = await exposedLogin("admin@example.com", "wrong-password");
    });

    expect(result).toEqual({ ok: false, error: "Email or password is incorrect." });
    expect(localStorage.getItem("id9_token")).toBeNull();
  });

  test("login never falls back to the generic message for an HTTP error without detail", async () => {
    api.get.mockResolvedValue({ data: null });
    api.post.mockRejectedValue({ response: { status: 400, data: {} } });

    await act(async () => {
      root.render(
        <AuthProvider>
          <AuthProbe />
        </AuthProvider>
      );
    });

    let result;
    await act(async () => {
      result = await exposedLogin("admin@example.com", "test-password");
    });

    expect(result).toEqual({
      ok: false,
      error: "Sign-in failed (HTTP 400). Please try again.",
    });
  });

  test("login identifies a missing deployment API configuration", async () => {
    api.get.mockResolvedValue({ data: null });
    api.post.mockRejectedValue(new Error(
      "Backend URL is not configured. Set REACT_APP_API_URL or REACT_APP_BACKEND_URL."
    ));

    await act(async () => {
      root.render(
        <AuthProvider>
          <AuthProbe />
        </AuthProvider>
      );
    });

    let result;
    await act(async () => {
      result = await exposedLogin("admin@example.com", "test-password");
    });

    expect(result).toEqual({
      ok: false,
      error: "Authentication is not configured for this deployment. Contact the site administrator.",
    });
  });
});
