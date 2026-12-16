import { useState, useEffect, useCallback } from "react";
import {
  Plus,
  Search,
  MoreVertical,
  Edit,
  UserX,
  UserCheck,
  Loader2,
} from "lucide-react";
import { api } from "../lib/api";
import { formatDate } from "../lib/utils";
import type {
  User,
  UserCreate,
  UserUpdate,
  UserListResponse,
  UserRole,
} from "../types/auth";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { Label } from "../components/ui/Label";
import { Select } from "../components/ui/Select";
import { Modal } from "../components/ui/Modal";
import { Card } from "../components/ui/Card";
import { Badge } from "../components/ui/Badge";
import {
  DropdownMenu,
  DropdownMenuItem,
} from "../components/ui/DropdownMenu";
import { Pagination } from "../components/ui/Pagination";

const ROLE_OPTIONS: { value: UserRole; label: string }[] = [
  { value: "admin", label: "Admin" },
  { value: "fleet_manager", label: "Fleet Manager" },
  { value: "operations_staff", label: "Operations Staff" },
  { value: "maintenance_staff", label: "Maintenance Staff" },
  { value: "viewer", label: "Viewer" },
];

const ROLE_BADGE_VARIANTS: Record<
  UserRole,
  "default" | "success" | "warning" | "danger" | "info" | "outline"
> = {
  admin: "danger",
  fleet_manager: "default",
  operations_staff: "info",
  maintenance_staff: "warning",
  viewer: "outline",
};

type StatusFilter = "all" | "active" | "inactive";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function formatRole(role: UserRole): string {
  return role
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<UserRole | "all">("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    email: "",
    full_name: "",
    password: "",
    role: "viewer" as UserRole,
    is_active: true,
  });

  const fetchUsers = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params: {
        page: number;
        page_size: number;
        search?: string;
        role?: string;
        is_active?: boolean;
      } = { page, page_size: pageSize };

      if (search.trim()) params.search = search.trim();
      if (roleFilter !== "all") params.role = roleFilter;
      if (statusFilter !== "all") params.is_active = statusFilter === "active";

      const response: UserListResponse = await api.listUsers(params);
      setUsers(response.users);
      setTotal(response.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch users");
    } finally {
      setIsLoading(false);
    }
  }, [page, pageSize, search, roleFilter, statusFilter]);

  useEffect(() => {
    void fetchUsers();
  }, [fetchUsers]);

  const handleSearch = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const handleRoleFilterChange = (value: string) => {
    setRoleFilter(value as UserRole | "all");
    setPage(1);
  };

  const handleStatusFilterChange = (value: string) => {
    setStatusFilter(value as StatusFilter);
    setPage(1);
  };

  const openCreateModal = () => {
    setFormData({
      email: "",
      full_name: "",
      password: "",
      role: "viewer",
      is_active: true,
    });
    setFormError(null);
    setIsCreateModalOpen(true);
  };

  const openEditModal = (user: User) => {
    setEditingUser(user);
    setFormData({
      email: user.email,
      full_name: user.full_name,
      password: "",
      role: user.role,
      is_active: user.is_active,
    });
    setFormError(null);
    setIsEditModalOpen(true);
  };

  const closeModals = () => {
    setIsCreateModalOpen(false);
    setIsEditModalOpen(false);
    setEditingUser(null);
    setFormError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const trimmedEmail = formData.email.trim();
    const trimmedName = formData.full_name.trim();

    if (!trimmedName) {
      setFormError("Full name is required.");
      return;
    }

    if (!isEditModalOpen) {
      if (!EMAIL_PATTERN.test(trimmedEmail)) {
        setFormError("Enter a valid email address.");
        return;
      }
      if (formData.password.length < 8) {
        setFormError("Password must be at least 8 characters.");
        return;
      }
    } else if (formData.password && formData.password.length < 8) {
      setFormError("New password must be at least 8 characters.");
      return;
    }

    if (isEditModalOpen && editingUser && editingUser.role !== formData.role) {
      const confirmed = window.confirm(
        `Change ${editingUser.full_name}'s role from ${formatRole(
          editingUser.role
        )} to ${formatRole(formData.role)}?`
      );
      if (!confirmed) {
        return;
      }
    }

    setIsSubmitting(true);
    try {
      if (isEditModalOpen && editingUser) {
        const updateData: UserUpdate = {
          full_name: trimmedName,
          role: formData.role,
          is_active: formData.is_active,
        };
        if (formData.password) {
          updateData.password = formData.password;
        }
        await api.updateUser(editingUser.id, updateData);
      } else {
        const createData: UserCreate = {
          email: trimmedEmail,
          full_name: trimmedName,
          password: formData.password,
          role: formData.role,
          is_active: formData.is_active,
        };
        await api.createUser(createData);
      }
      closeModals();
      await fetchUsers();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Operation failed");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleStatus = async (user: User) => {
    const action = user.is_active ? "deactivate" : "activate";
    if (
      !window.confirm(
        `Are you sure you want to ${action} ${user.full_name} (${user.email})?`
      )
    ) {
      return;
    }

    try {
      await api.toggleUserStatus(user.id, !user.is_active);
      await fetchUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update user status");
    }
  };

  const getRoleBadge = (role: UserRole) => (
    <Badge variant={ROLE_BADGE_VARIANTS[role]} className="text-xs">
      {formatRole(role)}
    </Badge>
  );

  const getStatusBadge = (isActive: boolean) => (
    <Badge variant={isActive ? "success" : "outline"} className="text-xs">
      {isActive ? "Active" : "Inactive"}
    </Badge>
  );

  const renderRoleSelect = (
    value: UserRole,
    onChange: (value: UserRole) => void,
    disabled: boolean
  ) => (
    <Select
      value={value}
      onValueChange={(v) => onChange(v as UserRole)}
      disabled={disabled}
      className="bg-navy-800/50 border-navy-700"
    >
      {ROLE_OPTIONS.map((role) => (
        <option key={role.value} value={role.value}>
          {role.label}
        </option>
      ))}
    </Select>
  );

  return (
    <div className="space-y-6 animate-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-navy-50">User Management</h1>
          <p className="text-navy-400 mt-1">Manage user accounts and permissions</p>
        </div>
        <Button onClick={openCreateModal} size="lg">
          <Plus className="h-4 w-4 mr-2" />
          Add User
        </Button>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-3 p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400"
        >
          <p className="text-sm">{error}</p>
        </div>
      )}

      <Card className="bg-navy-900 border-navy-800">
        <div className="p-4 border-b border-navy-800 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
          <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-500" />
              <Input
                placeholder="Search users..."
                aria-label="Search users"
                value={search}
                onChange={(e) => handleSearch(e.target.value)}
                className="pl-10 w-64 bg-navy-800/50 border-navy-700"
              />
            </div>
            <Select
              value={roleFilter}
              onValueChange={handleRoleFilterChange}
              className="w-48"
              aria-label="Filter by role"
            >
              <option value="all">All Roles</option>
              {ROLE_OPTIONS.map((role) => (
                <option key={role.value} value={role.value}>
                  {role.label}
                </option>
              ))}
            </Select>
            <Select
              value={statusFilter}
              onValueChange={handleStatusFilterChange}
              className="w-40"
              aria-label="Filter by status"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </Select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-navy-800">
                <th className="text-left p-4 font-medium text-navy-300">User</th>
                <th className="text-left p-4 font-medium text-navy-300 hidden md:table-cell">Role</th>
                <th className="text-left p-4 font-medium text-navy-300 hidden lg:table-cell">Status</th>
                <th className="text-left p-4 font-medium text-navy-300 hidden xl:table-cell">Last Login</th>
                <th className="text-left p-4 font-medium text-navy-300">Created</th>
                <th className="text-right p-4 font-medium text-navy-300">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-800">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-navy-400">
                    <div className="flex items-center justify-center gap-2">
                      <Loader2 className="h-5 w-5 animate-spin text-accent-500" />
                      <span>Loading users...</span>
                    </div>
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-navy-400">
                    No users found
                  </td>
                </tr>
              ) : (
                users.map((user) => (
                  <tr key={user.id} className="hover:bg-navy-800/50 transition-colors">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 rounded-full bg-accent-500 flex items-center justify-center font-medium text-navy-950">
                          {user.full_name
                            .split(" ")
                            .map((n) => n[0])
                            .join("")
                            .toUpperCase()
                            .slice(0, 2)}
                        </div>
                        <div>
                          <p className="font-medium text-navy-50">{user.full_name}</p>
                          <p className="text-sm text-navy-400">{user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-4 hidden md:table-cell">{getRoleBadge(user.role)}</td>
                    <td className="p-4 hidden lg:table-cell">
                      {getStatusBadge(user.is_active)}
                    </td>
                    <td className="p-4 hidden xl:table-cell text-navy-400 text-sm">
                      {user.last_login_at ? formatDate(user.last_login_at) : "Never"}
                    </td>
                    <td className="p-4 text-navy-400 text-sm">
                      {formatDate(user.created_at)}
                    </td>
                    <td className="p-4 text-right">
                      <DropdownMenu
                        trigger={
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            aria-label={`Actions for ${user.full_name}`}
                          >
                            <MoreVertical className="h-4 w-4 text-navy-400" />
                          </Button>
                        }
                      >
                        <DropdownMenuItem
                          onClick={() => openEditModal(user)}
                          icon={<Edit className="h-4 w-4" />}
                        >
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => handleToggleStatus(user)}
                          destructive={user.is_active}
                          icon={
                            user.is_active ? (
                              <UserX className="h-4 w-4" />
                            ) : (
                              <UserCheck className="h-4 w-4" />
                            )
                          }
                        >
                          {user.is_active ? "Deactivate" : "Activate"}
                        </DropdownMenuItem>
                      </DropdownMenu>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {total > pageSize && (
          <div className="p-4 border-t border-navy-800">
            <Pagination
              currentPage={page}
              totalPages={Math.ceil(total / pageSize)}
              onPageChange={setPage}
              showPageSize
              pageSize={pageSize}
              onPageSizeChange={(size) => {
                setPageSize(size);
                setPage(1);
              }}
            />
          </div>
        )}
      </Card>

      {/* Create User Modal */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={closeModals}
        title="Create User"
        description="Fill in the details below to create a new user account."
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {formError && (
            <div
              role="alert"
              className="flex items-center gap-2 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm"
            >
              {formError}
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="email" className="text-navy-300">
                Email
              </Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="user@example.com"
                className="bg-navy-800/50 border-navy-700"
                required
                disabled={isSubmitting}
              />
            </div>
            <div>
              <Label htmlFor="full_name" className="text-navy-300">
                Full Name
              </Label>
              <Input
                id="full_name"
                value={formData.full_name}
                onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                placeholder="John Doe"
                className="bg-navy-800/50 border-navy-700"
                required
                disabled={isSubmitting}
              />
            </div>
          </div>
          <div>
            <Label htmlFor="password" className="text-navy-300">
              Password
            </Label>
            <Input
              id="password"
              type="password"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              placeholder="Minimum 8 characters"
              className="bg-navy-800/50 border-navy-700"
              required
              disabled={isSubmitting}
              minLength={8}
              autoComplete="new-password"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="role" className="text-navy-300">
                Role
              </Label>
              {renderRoleSelect(
                formData.role,
                (v) => setFormData({ ...formData, role: v }),
                isSubmitting
              )}
            </div>
            <div className="flex items-end">
              <Label className="flex items-center gap-2 cursor-pointer text-navy-300">
                <input
                  type="checkbox"
                  checked={formData.is_active}
                  onChange={(e) =>
                    setFormData({ ...formData, is_active: e.target.checked })
                  }
                  className="h-4 w-4 rounded border-navy-700 bg-navy-800 text-accent-500 focus:ring-accent-500"
                  disabled={isSubmitting}
                />
                <span className="text-sm">Active</span>
              </Label>
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-navy-800">
            <Button
              type="button"
              variant="secondary"
              onClick={closeModals}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Creating...
                </>
              ) : (
                "Create User"
              )}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit User Modal */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={closeModals}
        title="Edit User"
        description="Update the user's details below. Leave password blank to keep the current password."
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {formError && (
            <div
              role="alert"
              className="flex items-center gap-2 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm"
            >
              {formError}
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="edit_email" className="text-navy-300">
                Email
              </Label>
              <Input
                id="edit_email"
                type="email"
                value={formData.email}
                className="bg-navy-800/50 border-navy-700"
                disabled
              />
              <p className="text-xs text-navy-500 mt-1">Email cannot be changed</p>
            </div>
            <div>
              <Label htmlFor="edit_full_name" className="text-navy-300">
                Full Name
              </Label>
              <Input
                id="edit_full_name"
                value={formData.full_name}
                onChange={(e) =>
                  setFormData({ ...formData, full_name: e.target.value })
                }
                className="bg-navy-800/50 border-navy-700"
                required
                disabled={isSubmitting}
              />
            </div>
          </div>
          <div>
            <Label htmlFor="edit_password" className="text-navy-300">
              New Password (optional)
            </Label>
            <Input
              id="edit_password"
              type="password"
              value={formData.password}
              onChange={(e) =>
                setFormData({ ...formData, password: e.target.value })
              }
              placeholder="Leave blank to keep current password"
              className="bg-navy-800/50 border-navy-700"
              disabled={isSubmitting}
              minLength={8}
              autoComplete="new-password"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="edit_role" className="text-navy-300">
                Role
              </Label>
              {renderRoleSelect(
                formData.role,
                (v) => setFormData({ ...formData, role: v }),
                isSubmitting
              )}
            </div>
            <div className="flex items-end">
              <Label className="flex items-center gap-2 cursor-pointer text-navy-300">
                <input
                  type="checkbox"
                  checked={formData.is_active}
                  onChange={(e) =>
                    setFormData({ ...formData, is_active: e.target.checked })
                  }
                  className="h-4 w-4 rounded border-navy-700 bg-navy-800 text-accent-500 focus:ring-accent-500"
                  disabled={isSubmitting}
                />
                <span className="text-sm">Active</span>
              </Label>
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-navy-800">
            <Button
              type="button"
              variant="secondary"
              onClick={closeModals}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Saving...
                </>
              ) : (
                "Save Changes"
              )}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
