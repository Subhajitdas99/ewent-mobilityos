export type UserRole =
  | "admin"
  | "fleet_manager"
  | "operations_staff"
  | "maintenance_staff"
  | "viewer";

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  last_login_at: string | null;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
}

export interface AuthState {
  user: User | null;
  is_authenticated: boolean;
  is_loading: boolean;
}

export interface UserCreate {
  email: string;
  full_name: string;
  password: string;
  role: UserRole;
  is_active: boolean;
}

export interface UserUpdate {
  full_name?: string;
  role?: UserRole;
  is_active?: boolean;
  password?: string;
}

export interface UserListResponse {
  users: User[];
  total: number;
  page: number;
  page_size: number;
}

export const PERMISSIONS = {
  users: {
    list: ["admin"],
    create: ["admin"],
    read: ["admin"],
    update: ["admin"],
    delete: ["admin"],
    toggle_status: ["admin"],
  },
  dashboard: {
    view: ["admin", "fleet_manager", "operations_staff", "maintenance_staff", "viewer"],
  },
  fleet: {
    view: ["admin", "fleet_manager", "operations_staff", "maintenance_staff", "viewer"],
    manage: ["admin", "fleet_manager"],
  },
  rentals: {
    view: ["admin", "fleet_manager", "operations_staff", "viewer"],
    manage: ["admin", "operations_staff"],
  },
  customers: {
    view: ["admin", "operations_staff", "viewer"],
    manage: ["admin", "operations_staff"],
  },
  maintenance: {
    view: ["admin", "fleet_manager", "maintenance_staff", "viewer"],
    manage: ["admin", "maintenance_staff"],
  },
  analytics: {
    view: ["admin", "fleet_manager", "viewer"],
  },
  settings: {
    view: ["admin"],
    manage: ["admin"],
  },
} as const satisfies Record<string, Record<string, readonly UserRole[]>>;

export type PermissionModule = keyof typeof PERMISSIONS;
export type PermissionAction =
  | "view"
  | "manage"
  | "list"
  | "create"
  | "read"
  | "update"
  | "delete"
  | "toggle_status";

export function hasPermission(
  userRole: UserRole,
  module: PermissionModule,
  action: PermissionAction
): boolean {
  const modulePermissions = PERMISSIONS[module] as Record<string, readonly UserRole[]>;
  const allowedRoles = modulePermissions[action];
  if (!allowedRoles) return false;
  return allowedRoles.includes(userRole);
}

export function getAllowedNavItems(userRole: UserRole): string[] {
  const allowed: string[] = [];

  if (hasPermission(userRole, "fleet", "view")) allowed.push("/fleet");
  if (hasPermission(userRole, "rentals", "view")) allowed.push("/rentals");
  if (hasPermission(userRole, "customers", "view")) allowed.push("/customers");
  if (hasPermission(userRole, "maintenance", "view")) allowed.push("/maintenance");
  if (hasPermission(userRole, "analytics", "view")) allowed.push("/analytics");
  if (hasPermission(userRole, "settings", "view")) allowed.push("/settings");
  if (hasPermission(userRole, "users", "list")) allowed.push("/users");

  return allowed;
}
