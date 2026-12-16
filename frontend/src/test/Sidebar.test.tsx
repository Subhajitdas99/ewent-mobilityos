import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { Sidebar, SidebarProvider } from "../components/Sidebar";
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

const baseUser: User = {
  id: "33333333-3333-3333-3333-333333333333",
  email: "nav@test.com",
  full_name: "Nav User",
  role: "viewer",
  is_active: true,
  created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-01T00:00:00Z",
  last_login_at: null,
};

function renderSidebar(role: UserRole) {
  auth.current = {
    user: { ...baseUser, role },
    is_authenticated: true,
    is_loading: false,
    login: vi.fn(),
    logout: vi.fn(),
  };

  return render(
    <MemoryRouter>
      <SidebarProvider>
        <Sidebar />
      </SidebarProvider>
    </MemoryRouter>
  );
}

function linkNames() {
  return screen
    .getAllByRole("link")
    .map((link) => link.textContent?.trim() ?? "");
}

describe("Sidebar navigation by role", () => {
  it("shows read-only modules to viewers but not admin navigation", () => {
    renderSidebar("viewer");
    const names = linkNames();
    expect(names).toEqual(
      expect.arrayContaining([
        "Dashboard",
        "Fleet",
        "Rentals",
        "Customers",
        "Maintenance",
        "Analytics",
      ])
    );
    expect(names).not.toContain("Settings");
    expect(names).not.toContain("Users");
  });

  it("shows fleet modules to fleet managers", () => {
    renderSidebar("fleet_manager");
    const names = linkNames();
    expect(names).toEqual(
      expect.arrayContaining([
        "Dashboard",
        "Fleet",
        "Rentals",
        "Maintenance",
        "Analytics",
      ])
    );
    expect(names).not.toContain("Customers");
    expect(names).not.toContain("Settings");
    expect(names).not.toContain("Users");
  });

  it("shows rental and customer modules to operations staff", () => {
    renderSidebar("operations_staff");
    const names = linkNames();
    expect(names).toEqual(
      expect.arrayContaining(["Dashboard", "Fleet", "Rentals", "Customers"])
    );
    expect(names).not.toContain("Maintenance");
    expect(names).not.toContain("Analytics");
    expect(names).not.toContain("Settings");
    expect(names).not.toContain("Users");
  });

  it("shows maintenance modules to maintenance staff", () => {
    renderSidebar("maintenance_staff");
    const names = linkNames();
    expect(names).toEqual(
      expect.arrayContaining(["Dashboard", "Fleet", "Maintenance"])
    );
    expect(names).not.toContain("Rentals");
    expect(names).not.toContain("Customers");
    expect(names).not.toContain("Analytics");
    expect(names).not.toContain("Settings");
    expect(names).not.toContain("Users");
  });

  it("shows all navigation including admin items to admins", () => {
    renderSidebar("admin");
    const names = linkNames();
    expect(names).toEqual(
      expect.arrayContaining([
        "Dashboard",
        "Fleet",
        "Rentals",
        "Customers",
        "Maintenance",
        "Analytics",
        "Settings",
        "Users",
      ])
    );
  });
});
