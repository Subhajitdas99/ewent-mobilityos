import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { ProtectedRoute } from "../components/ProtectedRoute";
import type { User, UserRole } from "../types/auth";

const auth = vi.hoisted(() => ({
  current: {
    user: null as User | null,
    is_authenticated: false,
    is_loading: false,
    login: vi.fn(),
    logout: vi.fn(),
  },
}));

vi.mock("../context/AuthContext", () => ({ useAuth: () => auth.current }));

function makeUser(role: UserRole): User {
  return {
    id: "22222222-2222-2222-2222-222222222222",
    email: "user@test.com",
    full_name: "Test User",
    role,
    is_active: true,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
    last_login_at: null,
  };
}

function renderProtected(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/login" element={<div>Login Page</div>} />
        <Route path="/" element={<div>Dashboard Home</div>} />
        <Route
          path="/fleet"
          element={
            <ProtectedRoute
              requiredPermission={{ module: "fleet", action: "view" }}
            >
              <div>Fleet Content</div>
            </ProtectedRoute>
          }
        />
        <Route
          path="/settings"
          element={
            <ProtectedRoute
              requiredPermission={{ module: "settings", action: "view" }}
            >
              <div>Settings Content</div>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin-only"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <div>Admin Content</div>
            </ProtectedRoute>
          }
        />
      </Routes>
    </MemoryRouter>
  );
}

describe("ProtectedRoute", () => {
  beforeEach(() => {
    auth.current = {
      user: null,
      is_authenticated: false,
      is_loading: false,
      login: vi.fn(),
      logout: vi.fn(),
    };
  });

  it("redirects unauthenticated users to the login page", () => {
    renderProtected("/fleet");
    expect(screen.getByText("Login Page")).toBeInTheDocument();
    expect(screen.queryByText("Fleet Content")).not.toBeInTheDocument();
  });

  it("shows a loading state while restoring the session", () => {
    auth.current.is_loading = true;
    renderProtected("/fleet");
    expect(screen.getByText("Loading...")).toBeInTheDocument();
  });

  it("renders content when the role has the required permission", () => {
    auth.current = {
      ...auth.current,
      user: makeUser("fleet_manager"),
      is_authenticated: true,
    };
    renderProtected("/fleet");
    expect(screen.getByText("Fleet Content")).toBeInTheDocument();
  });

  it("shows Access Denied when the role lacks the permission", () => {
    auth.current = {
      ...auth.current,
      user: makeUser("viewer"),
      is_authenticated: true,
    };
    renderProtected("/settings");
    expect(screen.getByText("Access Denied")).toBeInTheDocument();
    expect(screen.queryByText("Settings Content")).not.toBeInTheDocument();
  });

  it("shows Access Denied when the role is not in allowedRoles", () => {
    auth.current = {
      ...auth.current,
      user: makeUser("operations_staff"),
      is_authenticated: true,
    };
    renderProtected("/admin-only");
    expect(screen.getByText("Access Denied")).toBeInTheDocument();
    expect(screen.queryByText("Admin Content")).not.toBeInTheDocument();
  });

  it("allows an admin to access an admin-only route", () => {
    auth.current = {
      ...auth.current,
      user: makeUser("admin"),
      is_authenticated: true,
    };
    renderProtected("/admin-only");
    expect(screen.getByText("Admin Content")).toBeInTheDocument();
  });
});
