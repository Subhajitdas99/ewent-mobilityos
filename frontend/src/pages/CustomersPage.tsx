import { useState, useMemo, useCallback } from "react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardDescription,
} from "../components/ui";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { Select } from "../components/ui/Select";
import { Badge, type BadgeProps } from "../components/ui/Badge";
import { DemoNotice } from "../components/DemoNotice";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "../components/ui/Table";
import { Drawer } from "../components/ui/Drawer";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "../components/ui/Tabs";
import {
  Plus,
  Search,
  User,
  Mail,
  Phone,
  DollarSign,
  Calendar,
  Eye,
  Edit,
  ChevronDown,
  CheckCircle,
  TrendingUp,
  TrendingDown,
} from "lucide-react";
import { formatDate, formatCurrency, cn } from "../lib/utils";
import { Customer } from "../types/demo";
import { useAuth } from "../context/AuthContext";
import { hasPermission } from "../types/auth";
import {
  useCreateCustomer,
  useCustomers,
  useUpdateCustomer,
} from "../hooks/useOperations";

const STATUS_CONFIG: Record<Customer["status"], { label: string; variant: BadgeProps["variant"] }> = {
  active: { label: "Active", variant: "success" },
  inactive: { label: "Inactive", variant: "default" },
  blocked: { label: "Blocked", variant: "danger" },
};

function StatusBadge({ status }: { status: Customer["status"] }) {
  const config = STATUS_CONFIG[status];
  return <Badge variant={config.variant}>{config.label}</Badge>;
}

function CustomerRow({
  customer,
  canManage,
  onView,
  onEdit,
}: {
  customer: Customer;
  canManage: boolean;
  onView: (_c: Customer) => void;
  onEdit: (_c: Customer) => void;
}) {
  const customerCode = customer.code ?? customer.id;
  return (
    <TableRow className="hover:bg-navy-800/50 cursor-pointer" onClick={() => onView(customer)}>
      <TableCell className="font-mono text-sm font-medium text-navy-50">{customerCode}</TableCell>
      <TableCell>
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-full bg-accent-500 flex items-center justify-center font-medium text-navy-950">
            {customer.name.split(" ").map(n => n[0]).join("").toUpperCase()}
          </div>
          <div>
            <p className="font-medium text-navy-50">{customer.name}</p>
            <p className="text-xs text-navy-500 font-mono">{customerCode}</p>
          </div>
        </div>
      </TableCell>
      <TableCell>
        <div>
          <p className="text-sm text-navy-300">{customer.email}</p>
          <p className="text-xs text-navy-500">{customer.phone}</p>
        </div>
      </TableCell>
      <TableCell><StatusBadge status={customer.status} /></TableCell>
      <TableCell className="font-medium text-navy-50">{customer.totalRentals}</TableCell>
      <TableCell className="font-medium text-navy-50">{formatCurrency(customer.totalSpent)}</TableCell>
      <TableCell className="text-sm text-navy-400">
        {customer.lastRentalDate ? formatDate(customer.lastRentalDate) : "—"}
      </TableCell>
      <TableCell className="text-sm text-navy-400">{formatDate(customer.joinedDate)}</TableCell>
      <TableCell>
        <div className="flex items-center justify-end gap-1">
          <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); onView(customer); }} aria-label="View details">
            <Eye className="h-4 w-4" />
          </Button>
          {canManage && (
            <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); onEdit(customer); }} aria-label="Edit">
              <Edit className="h-4 w-4" />
            </Button>
          )}
        </div>
      </TableCell>
    </TableRow>
  );
}

const CUSTOMER_COLUMNS = [
  { key: "id", label: "ID" },
  { key: "name", label: "Customer" },
  { key: "contact", label: "Contact" },
  { key: "status", label: "Status" },
  { key: "totalRentals", label: "Rentals" },
  { key: "totalSpent", label: "Total Spent" },
  { key: "lastRentalDate", label: "Last Rental" },
  { key: "joinedDate", label: "Joined" },
] as const;

export function CustomersPage() {
  const { user } = useAuth();
  const canManage = user ? hasPermission(user.role, "customers", "manage") : false;
  const { data } = useCustomers();
  const customers = useMemo(() => data?.customers ?? [], [data]);
  const statusTabs = useMemo(
    () => [
      { value: "all", label: "All", count: customers.length },
      { value: "active", label: "Active", count: customers.filter((c) => c.status === "active").length },
      { value: "inactive", label: "Inactive", count: customers.filter((c) => c.status === "inactive").length },
      { value: "blocked", label: "Blocked", count: customers.filter((c) => c.status === "blocked").length },
    ],
    [customers]
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<Customer["status"] | "all">("all");
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: "asc" | "desc" }>({ key: "totalSpent", direction: "desc" });
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("all");

  const filteredCustomers = useMemo(() => {
    let result = customers;

    if (activeTab !== "all") {
      result = result.filter((c) => c.status === activeTab);
    } else if (statusFilter !== "all") {
      result = result.filter((c) => c.status === statusFilter);
    }

    result = result.filter((customer) => {
      const code = customer.code ?? customer.id;
      const matchesSearch =
        customer.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        customer.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        code.toLowerCase().includes(searchQuery.toLowerCase()) ||
        customer.phone.includes(searchQuery);
      return matchesSearch;
    });

    return [...result].sort((a, b) => {
      const aVal = a[sortConfig.key as keyof Customer];
      const bVal = b[sortConfig.key as keyof Customer];
      if (aVal == null && bVal == null) return 0;
      if (aVal == null) return 1;
      if (bVal == null) return -1;
      if (aVal < bVal) return sortConfig.direction === "asc" ? -1 : 1;
      if (aVal > bVal) return sortConfig.direction === "asc" ? 1 : -1;
      return 0;
    });
  }, [customers, searchQuery, statusFilter, sortConfig, activeTab]);

  const handleSort = useCallback((key: string) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === "asc" ? "desc" : "asc",
    }));
  }, []);

  const handleViewCustomer = useCallback((customer: Customer) => {
    setSelectedCustomer(customer);
    setIsDrawerOpen(true);
  }, []);

  const handleAddCustomer = useCallback(() => {
    if (!canManage) return;
    setSelectedCustomer(null);
    setIsFormOpen(true);
  }, [canManage]);

  const handleEditCustomer = useCallback((customer: Customer) => {
    if (!canManage) return;
    setSelectedCustomer(customer);
    setIsFormOpen(true);
  }, [canManage]);

  const stats = [
    { label: "Total Customers", value: customers.length, icon: User, color: "text-blue-500", bg: "bg-blue-500/10", trend: `${customers.length} total`, trendUp: true },
    { label: "Active", value: customers.filter(c => c.status === "active").length, icon: CheckCircle, color: "text-emerald-500", bg: "bg-emerald-500/10", trend: `${customers.filter(c => c.status === "active").length} active`, trendUp: true },
    { label: "Blocked", value: customers.filter(c => c.status === "blocked").length, icon: User, color: "text-accent-500", bg: "bg-accent-500/10", trend: "Cannot book", trendUp: false },
    { label: "Total Revenue", value: formatCurrency(customers.reduce((sum, c) => sum + c.totalSpent, 0)), icon: DollarSign, color: "text-amber-500", bg: "bg-amber-500/10", trend: "Synthetic demo", trendUp: true },
  ];

  return (
    <div className="section animate-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Customers</h1>
          <p className="page-subtitle">Manage customer accounts and profiles</p>
        </div>
        <div className="flex items-center gap-2">
          {canManage && (
            <Button variant="primary" onClick={handleAddCustomer}>
              <Plus className="h-4 w-4 mr-2" />
              New Customer
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat, index) => (
          <Card key={index} className="stat-card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="stat-card-label">{stat.label}</p>
                  <p className="stat-card-value">{stat.value}</p>
                  <div className="stat-card-trend">
                    {stat.trendUp ? <TrendingUp className="h-3 w-3 text-emerald-500" /> : <TrendingDown className="h-3 w-3 text-red-500" />}
                    <span className={cn("text-xs font-medium", stat.trendUp ? "text-emerald-500" : "text-red-500")}>{stat.trend}</span>
                    <span className="text-xs text-navy-500">vs last month</span>
                  </div>
                </div>
                <div className={cn("stat-card-icon", stat.bg)}>
                  <stat.icon className={cn("h-6 w-6", stat.color)} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <CardTitle>All Customers</CardTitle>
            <CardDescription>{filteredCustomers.length} of {customers.length} customers</CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-500" />
              <Input
                placeholder="Search customers..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-10 w-64 pl-10"
              />
            </div>
            <Select
              value={statusFilter}
              onValueChange={(v) => setStatusFilter(v as Customer["status"] | "all")}
              className="w-40"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="blocked">Blocked</option>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue={activeTab} onValueChange={setActiveTab} className="space-y-4">
            <TabsList className="grid w-full grid-cols-4 bg-navy-800/50 p-1 rounded-lg">
              {statusTabs.map((tab) => (
                <TabsTrigger key={tab.value} value={tab.value}>
                  {tab.label}
                  <span className={cn("ml-2 px-1.5 py-0.5 text-xs rounded-full bg-navy-700", activeTab === tab.value ? "bg-accent-500 text-navy-950" : "text-navy-400")}>
                    {tab.count}
                  </span>
                </TabsTrigger>
              ))}
            </TabsList>

            <TabsContent value="all">
              <CustomerTable customers={filteredCustomers} canManage={canManage} onView={handleViewCustomer} onEdit={handleEditCustomer} sortConfig={sortConfig} onSort={handleSort} />
            </TabsContent>
            <TabsContent value="active">
              <CustomerTable customers={filteredCustomers} canManage={canManage} onView={handleViewCustomer} onEdit={handleEditCustomer} sortConfig={sortConfig} onSort={handleSort} />
            </TabsContent>
            <TabsContent value="inactive">
              <CustomerTable customers={filteredCustomers} canManage={canManage} onView={handleViewCustomer} onEdit={handleEditCustomer} sortConfig={sortConfig} onSort={handleSort} />
            </TabsContent>
            <TabsContent value="blocked">
              <CustomerTable customers={filteredCustomers} canManage={canManage} onView={handleViewCustomer} onEdit={handleEditCustomer} sortConfig={sortConfig} onSort={handleSort} />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Customer Detail Drawer */}
      <Drawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        title="Customer Details"
        size="lg"
      >
        {selectedCustomer && <CustomerDetailDrawer customer={selectedCustomer} canManage={canManage} onClose={() => setIsDrawerOpen(false)} onEdit={handleEditCustomer} />}
      </Drawer>

      {/* Customer Form Drawer */}
      <Drawer
        isOpen={isFormOpen}
        onClose={() => { setIsFormOpen(false); setSelectedCustomer(null); }}
        title={selectedCustomer ? "Edit Customer" : "New Customer"}
        size="lg"
      >
        <CustomerFormDrawer customer={selectedCustomer} onClose={() => { setIsFormOpen(false); setSelectedCustomer(null); }} />
      </Drawer>

      <DemoNotice />
    </div>
  );
}

function CustomerTable({ customers, canManage, onView, onEdit, sortConfig, onSort }: { customers: Customer[]; canManage: boolean; onView: (_c: Customer) => void; onEdit: (_c: Customer) => void; sortConfig: { key: string; direction: "asc" | "desc" }; onSort: (_key: string) => void }) {
  if (customers.length === 0) {
    return (
      <div className="py-12 text-center text-navy-500">
        No customers found matching your criteria
      </div>
    );
  }

  return (
    <div className="table-container">
      <Table>
        <TableHeader>
          <TableRow>
            {CUSTOMER_COLUMNS.map((col) => (
              <TableHead
                key={col.key}
                className={cn("cursor-pointer", col.key !== "name" && col.key !== "contact" && "select-none")}
                onClick={() => col.key !== "name" && col.key !== "contact" && onSort(col.key)}
              >
                <div className="flex items-center gap-1">
                  {col.label}
                  {sortConfig.key === col.key && (
                    sortConfig.direction === "asc" ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5 rotate-180" />
                  )}
                </div>
              </TableHead>
            ))}
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
            {customers.map((customer) => (
              <CustomerRow key={customer.id} customer={customer} canManage={canManage} onView={onView} onEdit={onEdit} />
            ))}
        </TableBody>
      </Table>
    </div>
  );
}

interface CustomerDetailDrawerProps {
  customer: Customer;
  canManage: boolean;
  onClose: () => void;
  onEdit: (_customer: Customer) => void;
}

function CustomerDetailDrawer({ customer, canManage, onClose, onEdit }: CustomerDetailDrawerProps) {
  const config = STATUS_CONFIG[customer.status];

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-4">
          <div className="h-16 w-16 rounded-full bg-accent-500 flex items-center justify-center font-bold text-2xl text-navy-950">
            {customer.name.split(" ").map(n => n[0]).join("").toUpperCase()}
          </div>
          <div>
            <p className="text-sm text-navy-400">Customer ID</p>
            <p className="font-mono text-lg font-medium text-navy-50">{customer.id}</p>
          </div>
        </div>
        <Badge variant={config.variant}>{config.label}</Badge>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-1">
          <p className="text-xs text-navy-500 uppercase tracking-wider">Full Name</p>
          <p className="font-medium text-lg text-navy-50">{customer.name}</p>
        </div>
        <div className="space-y-1">
          <p className="text-xs text-navy-500 uppercase tracking-wider">Email</p>
          <div className="flex items-center gap-2 text-sm text-navy-300">
            <Mail className="h-4 w-4" />
            <a href={`mailto:${customer.email}`} className="hover:text-accent-500">{customer.email}</a>
          </div>
        </div>
        <div className="space-y-1">
          <p className="text-xs text-navy-500 uppercase tracking-wider">Phone</p>
          <div className="flex items-center gap-2 text-sm text-navy-300">
            <Phone className="h-4 w-4" />
            <a href={`tel:${customer.phone}`} className="hover:text-accent-500">{customer.phone}</a>
          </div>
        </div>
        <div className="space-y-1">
          <p className="text-xs text-navy-500 uppercase tracking-wider">Status</p>
          <StatusBadge status={customer.status} />
        </div>
        <div className="space-y-1">
          <p className="text-xs text-navy-500 uppercase tracking-wider">Fictional Demo License ID</p>
          <p className="font-mono text-sm text-navy-50">{customer.licenseNumber}</p>
        </div>
        <div className="space-y-1">
          <p className="text-xs text-navy-500 uppercase tracking-wider">Address</p>
          <p className="text-sm text-navy-300">{customer.address}</p>
        </div>
        <div className="space-y-1">
          <p className="text-xs text-navy-500 uppercase tracking-wider">Total Rentals</p>
          <p className="font-bold text-2xl text-navy-50">{customer.totalRentals}</p>
        </div>
        <div className="space-y-1">
          <p className="text-xs text-navy-500 uppercase tracking-wider">Total Spent</p>
          <p className="font-bold text-2xl text-navy-50">{formatCurrency(customer.totalSpent)}</p>
        </div>
        <div className="space-y-1">
          <p className="text-xs text-navy-500 uppercase tracking-wider">Last Rental</p>
          <div className="flex items-center gap-2 text-sm text-navy-300">
            <Calendar className="h-4 w-4" />
            <span>{customer.lastRentalDate ? formatDate(customer.lastRentalDate) : "—"}</span>
          </div>
        </div>
        <div className="space-y-1">
          <p className="text-xs text-navy-500 uppercase tracking-wider">Member Since</p>
          <div className="flex items-center gap-2 text-sm text-navy-300">
            <Calendar className="h-4 w-4" />
            <span>{formatDate(customer.joinedDate)}</span>
          </div>
        </div>
      </div>

      <div className="pt-4 border-t border-navy-800">
        <h3 className="text-lg font-semibold text-navy-50 mb-4">Rental History</h3>
        <p className="text-sm text-navy-400">Rental history would be displayed here in a production implementation.</p>
      </div>

      <div className="flex items-center justify-end gap-2 pt-4 border-t border-navy-800">
        <Button variant="secondary" onClick={onClose}>Close</Button>
        {canManage && (
          <Button variant="primary" onClick={() => { onClose(); setTimeout(() => onEdit(customer), 0); }}>
            <Edit className="h-4 w-4 mr-2" />
            Edit Customer
          </Button>
        )}
      </div>
    </div>
  );
}

function CustomerFormDrawer({ customer, onClose }: { customer: Customer | null; onClose: () => void }) {
  const createCustomer = useCreateCustomer();
  const updateCustomer = useUpdateCustomer();
  const isSaving = createCustomer.isPending || updateCustomer.isPending;
  const [formError, setFormError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: customer?.name || "",
    email: customer?.email || "",
    phone: customer?.phone || "",
    status: customer?.status || "active",
    licenseNumber: customer?.licenseNumber || "",
    address: customer?.address || "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.name) newErrors.name = "Name is required";
    if (!formData.email) newErrors.email = "Email is required";
    if (!formData.phone) newErrors.phone = "Phone is required";
    if (!formData.licenseNumber) newErrors.licenseNumber = "License number is required";
    if (!formData.address) newErrors.address = "Address is required";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    setFormError(null);
    try {
      if (customer) {
        await updateCustomer.mutateAsync({
          customerId: customer.id,
          payload: formData,
        });
      } else {
        await createCustomer.mutateAsync(formData);
      }
      onClose();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Unable to save customer");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {formError && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
          {formError}
        </div>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="form-field">
          <label htmlFor="name" className="label">Full Name</label>
          <Input
            id="name"
            value={formData.name}
            onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
            required
            error={errors.name}
          />
          {errors.name && <p className="form-error">{errors.name}</p>}
        </div>
        <div className="form-field">
          <label htmlFor="email" className="label">Email</label>
          <Input
            id="email"
            type="email"
            value={formData.email}
            onChange={(e) => setFormData((prev) => ({ ...prev, email: e.target.value }))}
            required
            error={errors.email}
          />
          {errors.email && <p className="form-error">{errors.email}</p>}
        </div>
        <div className="form-field">
          <label htmlFor="phone" className="label">Phone</label>
          <Input
            id="phone"
            value={formData.phone}
            onChange={(e) => setFormData((prev) => ({ ...prev, phone: e.target.value }))}
            required
            error={errors.phone}
          />
          {errors.phone && <p className="form-error">{errors.phone}</p>}
        </div>
        <div className="form-field">
          <label htmlFor="status" className="label">Status</label>
          <Select
            id="status"
            value={formData.status}
            onValueChange={(v) => setFormData((prev) => ({ ...prev, status: v as "active" | "inactive" | "blocked" }))}
            error={errors.status}
          >
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="blocked">Blocked</option>
          </Select>
        </div>
        <div className="form-field md:col-span-2">
          <label htmlFor="licenseNumber" className="label">License Number</label>
          <Input
            id="licenseNumber"
            value={formData.licenseNumber}
            onChange={(e) => setFormData((prev) => ({ ...prev, licenseNumber: e.target.value }))}
            required
            error={errors.licenseNumber}
          />
          {errors.licenseNumber && <p className="form-error">{errors.licenseNumber}</p>}
        </div>
        <div className="form-field md:col-span-2">
          <label htmlFor="address" className="label">Address</label>
          <Input
            id="address"
            value={formData.address}
            onChange={(e) => setFormData((prev) => ({ ...prev, address: e.target.value }))}
            required
            error={errors.address}
          />
          {errors.address && <p className="form-error">{errors.address}</p>}
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 pt-4 border-t border-navy-800">
        <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
        <Button type="submit" variant="primary" loading={isSaving}>
          {customer ? "Save Changes" : "Create Customer"}
        </Button>
      </div>
    </form>
  );
}