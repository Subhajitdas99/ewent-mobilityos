import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AuthProvider, useAuth } from "../context/AuthContext";
import type { User } from "../types/auth";

const apiMocks = vi.hoisted(() => ({
  restoreSession: vi.fn(),
  getCurrentUser: vi.fn(),
  login: vi.fn(),
  logout: vi.fn(),
  clearAccessToken: vi.fn(),
}));

vi.mock("../lib/api", () => ({ api: apiMocks }));

const adminUser: User = {
  id: "44444444-4444-4444-4444-444444444444",
  email: "admin@test.com",
  full_name: "Admin User",
  role: "admin",
  is_active: true,
  created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-01T00:00:00Z",
  last_login_at: null,
};

function Consumer() {
  const { user, is_authenticated, is_loading, logout } = useAuth();

  if (is_loading) {
    return <div>Loading auth...</div>;
  }

  if (!is_authenticated || !user) {
    return <div>Signed out</div>;
  }

  return (
    <div>
      <p>{user.full_name}</p>
      <p>{user.role}</p>
      <button onClick={() => void logout()}>Sign out</button>
    </div>
  );
}

function renderConsumer() {
  return render(
    <AuthProvider>
      <Consumer />
    </AuthProvider>
  );
}

describe("AuthContext", () => {
  beforeEach(() => {
    apiMocks.restoreSession.mockReset();
    apiMocks.getCurrentUser.mockReset();
    apiMocks.logout.mockReset();
    apiMocks.logout.mockResolvedValue(undefined);
  });

  it("restores an existing session and exposes the authenticated user", async () => {
    apiMocks.restoreSession.mockResolvedValue(true);
    apiMocks.getCurrentUser.mockResolvedValue(adminUser);

    renderConsumer();

    expect(await screen.findByText("Admin User")).toBeInTheDocument();
    expect(screen.getByText("admin")).toBeInTheDocument();
  });

  it("treats an invalid or expired session as signed out", async () => {
    apiMocks.restoreSession.mockResolvedValue(false);

    renderConsumer();

    expect(await screen.findByText("Signed out")).toBeInTheDocument();
    expect(apiMocks.getCurrentUser).not.toHaveBeenCalled();
  });

  it("clears authenticated state on logout", async () => {
    apiMocks.restoreSession.mockResolvedValue(true);
    apiMocks.getCurrentUser.mockResolvedValue(adminUser);

    renderConsumer();

    await userEvent.click(await screen.findByRole("button", { name: /sign out/i }));

    expect(apiMocks.logout).toHaveBeenCalledTimes(1);
    expect(await screen.findByText("Signed out")).toBeInTheDocument();
  });
});
