import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AuthProvider } from "../context/AuthContext";
import { LoginPage } from "../pages/LoginPage";
import type { TokenResponse, User } from "../types/auth";

const apiMocks = vi.hoisted(() => ({
  restoreSession: vi.fn(),
  login: vi.fn(),
  getCurrentUser: vi.fn(),
  logout: vi.fn(),
  clearAccessToken: vi.fn(),
}));

vi.mock("../lib/api", () => ({ api: apiMocks }));

const adminUser: User = {
  id: "11111111-1111-1111-1111-111111111111",
  email: "admin@test.com",
  full_name: "Admin User",
  role: "admin",
  is_active: true,
  created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-01T00:00:00Z",
  last_login_at: null,
};

function renderLogin() {
  return render(
    <MemoryRouter initialEntries={["/login"]}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<div>Dashboard Home</div>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>
  );
}

async function fillForm(email: string, password: string) {
  const emailInput = await screen.findByLabelText(/email address/i);
  await userEvent.type(emailInput, email);
  await userEvent.type(screen.getByLabelText(/^password$/i), password);
}

describe("LoginPage", () => {
  beforeEach(() => {
    apiMocks.restoreSession.mockResolvedValue(false);
    apiMocks.login.mockReset();
    apiMocks.getCurrentUser.mockReset();
  });

  it("renders the form and disables submit until populated", async () => {
    renderLogin();

    expect(
      await screen.findByRole("heading", { name: /sign in to your account/i })
    ).toBeInTheDocument();

    const submit = screen.getByRole("button", { name: /sign in/i });
    expect(submit).toBeDisabled();

    await fillForm("admin@test.com", "password123");
    expect(submit).toBeEnabled();
  });

  it("validates the email before calling the API", async () => {
    renderLogin();
    await fillForm("not-an-email", "password123");

    await userEvent.click(screen.getByRole("button", { name: /sign in/i }));

    expect(
      await screen.findByText("Enter a valid email address.")
    ).toBeInTheDocument();
    expect(apiMocks.login).not.toHaveBeenCalled();
  });

  it("shows a loading state while signing in", async () => {
    apiMocks.login.mockReturnValue(new Promise(() => {}));
    renderLogin();
    await fillForm("admin@test.com", "password123");

    await userEvent.click(screen.getByRole("button", { name: /sign in/i }));

    const pending = await screen.findByRole("button", { name: /signing in/i });
    expect(pending).toBeDisabled();
  });

  it("logs in successfully and redirects to the dashboard", async () => {
    const tokens: TokenResponse = {
      access_token: "access-token",
      token_type: "bearer",
      expires_in: 1800,
    };
    apiMocks.login.mockResolvedValue(tokens);
    apiMocks.getCurrentUser.mockResolvedValue(adminUser);
    renderLogin();
    await fillForm("  admin@test.com ", "password123");

    await userEvent.click(screen.getByRole("button", { name: /sign in/i }));

    expect(await screen.findByText("Dashboard Home")).toBeInTheDocument();
    expect(apiMocks.login).toHaveBeenCalledWith({
      email: "admin@test.com",
      password: "password123",
    });
    expect(localStorage.getItem("ewent_access_token")).toBeNull();
    expect(localStorage.getItem("ewent_refresh_token")).toBeNull();
  });

  it("shows the server error on failed login", async () => {
    apiMocks.login.mockRejectedValue(new Error("Invalid email or password"));
    renderLogin();
    await fillForm("admin@test.com", "wrongpassword");

    await userEvent.click(screen.getByRole("button", { name: /sign in/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Invalid email or password"
    );
    expect(screen.queryByText("Dashboard Home")).not.toBeInTheDocument();
  });
});
