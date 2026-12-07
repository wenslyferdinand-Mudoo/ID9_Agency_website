import React, { act } from "react";
import { createRoot } from "react-dom/client";
import api from "@/lib/api";
import { toast } from "sonner";
import AdminPortfolio from "./AdminPortfolio";

jest.mock("@/lib/api", () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    delete: jest.fn(),
  },
  safeArray: (value) => (Array.isArray(value) ? value : []),
  formatApiError: (detail) => (typeof detail === "string" ? detail : "Something went wrong. Please try again."),
}));

jest.mock("sonner", () => ({
  toast: { success: jest.fn(), error: jest.fn() },
}));

jest.mock("lucide-react", () => ({
  Pencil: () => null,
  Trash2: () => null,
  Plus: () => null,
  X: () => null,
}));

const project = {
  id: "project-1",
  slug: "sample-project",
  title: "Sample project",
  category: "branding",
  year: "2026",
  summary: "A representative project summary",
  cover_image: "https://example.test/cover.jpg",
};

describe("AdminPortfolio operational states", () => {
  let container;
  let root;
  let originalConfirm;

  beforeEach(() => {
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    originalConfirm = window.confirm;
    window.confirm = jest.fn(() => true);
    api.get.mockReset();
    api.post.mockReset();
    api.put.mockReset();
    api.delete.mockReset();
    toast.success.mockReset();
    toast.error.mockReset();
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
    window.confirm = originalConfirm;
  });

  async function renderPage() {
    await act(async () => root.render(<AdminPortfolio />));
  }

  it("shows a loading state while the Portfolio request is pending", async () => {
    let resolveRequest;
    api.get.mockReturnValue(new Promise((resolve) => { resolveRequest = resolve; }));
    await renderPage();

    expect(container.querySelector('[role="status"]')?.textContent).toContain("Loading Portfolio");

    await act(async () => resolveRequest({ data: [] }));
    expect(container.textContent).toContain("No Portfolio projects yet");
  });

  it("distinguishes an empty Portfolio from a loading state", async () => {
    api.get.mockResolvedValue({ data: [] });
    await renderPage();

    expect(container.textContent).toContain("No Portfolio projects yet");
    expect(container.querySelector('[role="status"]')).toBeNull();
  });

  it("shows a retry action when the Portfolio request fails", async () => {
    api.get.mockRejectedValueOnce({ response: { data: { detail: "Service unavailable" } } });
    await renderPage();

    expect(container.querySelector('[role="alert"]')?.textContent).toContain("Service unavailable");
    expect(container.textContent).toContain("Retry");

    api.get.mockResolvedValueOnce({ data: [project] });
    const retry = Array.from(container.querySelectorAll("button")).find((button) => button.textContent.includes("Retry"));
    await act(async () => retry.click());

    expect(container.textContent).toContain("Sample project");
  });

  it("reports a failed delete and keeps the project visible", async () => {
    api.get.mockResolvedValue({ data: [project] });
    api.delete.mockRejectedValue({ response: { data: { detail: "Delete rejected" } } });
    await renderPage();

    const deleteButton = container.querySelector('[data-testid="admin-delete-sample-project"]');
    await act(async () => deleteButton.click());

    expect(window.confirm).toHaveBeenCalledTimes(1);
    expect(api.delete).toHaveBeenCalledWith("/portfolio/project-1");
    expect(toast.error).toHaveBeenCalledWith("Delete rejected");
    expect(container.textContent).toContain("Sample project");
  });
});
