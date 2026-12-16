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
  Calendar,
  Truck,
  User,
  MapPin,
  Eye,
  ChevronDown,
  AlertTriangle,
  CheckCircle,
  Clock,
  Play,
  RotateCcw,
} from "lucide-react";
import { formatDate, formatCurrency, cn } from "../lib/utils";
import { MODEL_WEEKLY_REFERENCE, PRICING_NOTICE, HUB_DEFINITIONS } from "../lib/demo-data";
import { Rental, RentalStatus, RentalPlan, PaymentStatus, Vehicle, Customer } from "../types/demo";
import { useAuth } from "../context/AuthContext";
import { hasPermission } from "../types/auth";
import { useRentals, useCustomers, useVehicles, useCreateRental, useStartRental, useReturnRental } from "../hooks/useOperations";

const STATUS_CONFIG: Record<RentalStatus, { label: string; variant: BadgeProps["variant"]; icon: React.ComponentType<{ className?: string }> }> = {
  active: { label: "Active", variant: "info", icon: Calendar },
  upcoming: { label: "Upcoming", variant: "default", icon: Clock },
  completed: { label: "Completed", variant: "success", icon: CheckCircle },
  overdue: { label: "Overdue", variant: "danger", icon: AlertTriangle },
};

const PAYMENT_CONFIG: Record<PaymentStatus, { label: string; variant: BadgeProps["variant"] }> = {
  paid: { label: "Paid", variant: "success" },
  pending: { label: "Pending", variant: "warning" },
  failed: { label: "Failed", variant: "danger" },
  refunded: { label: "Refunded", variant: "default" },
};

const PLAN_CONFIG: Record<RentalPlan, { label: string; color: string }> = {
  hourly: { label: "Hourly", color: "text-blue-400" },
  daily: { label: "Daily", color: "text-emerald-400" },
  weekly: { label: "Weekly", color: "text-accent-400" },
  monthly: { label: "Monthly", color: "text-amber-400" },
};

function StatusBadge({ status }: { status: RentalStatus }) {
  const _config = STATUS_CONFIG[status];
  const Icon = _config.icon;
  return (
    <Badge variant={_config.variant} className="gap-1 capitalize">
      <Icon className="h-3 w-3" />
      {_config.label}
    </Badge>
  );
}

function PaymentBadge({ status }: { status: PaymentStatus }) {
  const _config = PAYMENT_CONFIG[status];
  return <Badge variant={_config.variant}>{_config.label}</Badge>;
}

function PlanBadge({ plan }: { plan: RentalPlan }) {
  const _config = PLAN_CONFIG[plan];
  return (
    <Badge variant="outline" className={_config.color}>
      {_config.label}
    </Badge>
  );
}

function RentalRow({
  rental,
  canManage,
  onView,
  onStart,
  onReturn,
}: {
  rental: Rental;
  canManage: boolean;
  onView: (_r: Rental) => void;
  onStart: (_r: Rental) => void;
  onReturn: (_r: Rental) => void;
}) {
  return (
    <TableRow className="hover:bg-navy-800/50 cursor-pointer" onClick={() => onView(rental)}>
      <TableCell className="font-mono text-sm font-medium text-navy-50">{rental.bookingReference ?? rental.code}</TableCell>
      <TableCell>
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg bg-navy-800 flex items-center justify-center">
            <Truck className="h-5 w-5 text-navy-400" />
          </div>
          <div>
            <p className="font-medium text-navy-50">{rental.vehicleModel}</p>
            <p className="text-xs text-navy-500 font-mono">{rental.vehicleCode ?? rental.vehicleId}</p>
          </div>
        </div>
      </TableCell>
      <TableCell>
        <div>
          <p className="font-medium text-navy-50">{rental.customerName}</p>
          <p className="text-xs text-navy-500">{rental.customerEmail}</p>
        </div>
      </TableCell>
      <TableCell><StatusBadge status={rental.status} /></TableCell>
      <TableCell><PlanBadge plan={rental.plan} /></TableCell>
      <TableCell>
        <div className="space-y-1 text-sm">
          <div className="flex items-center gap-1.5 text-navy-300">
            <Calendar className="h-3.5 w-3.5" />
            <span>{formatDate(rental.startDate)}</span>
          </div>
          <div className="flex items-center gap-1.5 text-navy-300">
            <Calendar className="h-3.5 w-3.5" />
            <span>{formatDate(rental.endDate)}</span>
          </div>
        </div>
      </TableCell>
      <TableCell className="font-medium text-navy-50">{formatCurrency(rental.totalAmount)}</TableCell>
      <TableCell><PaymentBadge status={rental.paymentStatus} /></TableCell>
      <TableCell>
        <div className="flex items-center gap-1.5 text-sm text-navy-300">
          <MapPin className="h-3.5 w-3.5" />
          {rental.hub}
        </div>
      </TableCell>
      <TableCell>
        <div className="flex items-center justify-end gap-1">
          <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); onView(rental); }} aria-label="View details">
            <Eye className="h-4 w-4" />
          </Button>
          {canManage && rental.status === "upcoming" && (
            <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); onStart(rental); }} aria-label="Start rental">
              <Play className="h-4 w-4" />
            </Button>
          )}
          {canManage && (rental.status === "active" || rental.status === "overdue") && (
            <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); onReturn(rental); }} aria-label="Return rental">
              <RotateCcw className="h-4 w-4" />
            </Button>
          )}
        </div>
      </TableCell>
    </TableRow>
  );
}

const RENTAL_COLUMNS = [
  { key: "bookingReference", label: "Booking Ref" },
  { key: "vehicle", label: "Vehicle" },
  { key: "customer", label: "Customer" },
  { key: "status", label: "Status" },
  { key: "plan", label: "Plan" },
  { key: "dates", label: "Dates" },
  { key: "amount", label: "Amount" },
  { key: "payment", label: "Payment" },
  { key: "hub", label: "Pickup Location" },
] as const;

export function RentalsPage() {
  const { user } = useAuth();
  const canManage = user ? hasPermission(user.role, "rentals", "manage") : false;
  const { data: rentalsData } = useRentals();
  const { data: customersData } = useCustomers(canManage);
  const { data: vehiclesData } = useVehicles();
  const rentals = useMemo(() => rentalsData?.rentals ?? [], [rentalsData]);
  const customers = useMemo(() => customersData?.customers ?? [], [customersData]);
  const vehicles = useMemo(() => vehiclesData?.vehicles ?? [], [vehiclesData]);

  const startRental = useStartRental();
  const returnRental = useReturnRental();

  const [searchQuery, setSearchQuery] = useState("");
  const [planFilter, setPlanFilter] = useState<RentalPlan | "all">("all");
  const [paymentFilter, setPaymentFilter] = useState<PaymentStatus | "all">("all");
  const [hubFilter, setHubFilter] = useState("");
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: "asc" | "desc" }>({ key: "startDate", direction: "desc" });
  const [selectedRental, setSelectedRental] = useState<Rental | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("all");

  const filteredRentals = useMemo(() => {
    let result = rentals;

    if (activeTab !== "all") {
      result = result.filter((r) => r.status === activeTab);
    }

    result = result.filter((rental) => {
      const matchesSearch =
        (rental.bookingReference ?? rental.code ?? "").toLowerCase().includes(searchQuery.toLowerCase()) ||
        rental.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        rental.vehicleModel.toLowerCase().includes(searchQuery.toLowerCase()) ||
        rental.vehicleCode?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        rental.vehicleId.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesPlan = planFilter === "all" || rental.plan === planFilter;
      const matchesPayment = paymentFilter === "all" || rental.paymentStatus === paymentFilter;
      const matchesHub = !hubFilter || rental.hub === hubFilter;
      return matchesSearch && matchesPlan && matchesPayment && matchesHub;
    });

    return [...result].sort((a, b) => {
      const aVal = a[sortConfig.key as keyof Rental];
      const bVal = b[sortConfig.key as keyof Rental];
      if (aVal == null && bVal == null) return 0;
      if (aVal == null) return 1;
      if (bVal == null) return -1;
      if (aVal < bVal) return sortConfig.direction === "asc" ? -1 : 1;
      if (aVal > bVal) return sortConfig.direction === "asc" ? 1 : -1;
      return 0;
    });
  }, [rentals, searchQuery, planFilter, paymentFilter, hubFilter, sortConfig, activeTab]);

  const plans = useMemo(() => [...new Set(rentals.map((r) => r.plan))].sort() as RentalPlan[], [rentals]);
  const hubs = useMemo(() => HUB_DEFINITIONS.map((hub) => hub.name), []);

  const statusTabs = useMemo(
    () => [
      { value: "all", label: "All", count: rentals.length },
      { value: "active", label: "Active", count: rentals.filter(r => r.status === "active").length },
      { value: "upcoming", label: "Upcoming", count: rentals.filter(r => r.status === "upcoming").length },
      { value: "completed", label: "Completed", count: rentals.filter(r => r.status === "completed").length },
      { value: "overdue", label: "Overdue", count: rentals.filter(r => r.status === "overdue").length },
    ],
    [rentals]
  );

  const handleSort = useCallback((key: string) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === "asc" ? "desc" : "asc",
    }));
  }, []);

  const handleViewRental = useCallback((rental: Rental) => {
    setSelectedRental(rental);
    setIsDrawerOpen(true);
  }, []);

  const handleStartRental = useCallback((rental: Rental) => {
    if (!canManage) return;
    startRental.mutate(rental.id);
  }, [canManage, startRental]);

  const handleReturnRental = useCallback((rental: Rental) => {
    if (!canManage) return;
    returnRental.mutate(rental.id);
  }, [canManage, returnRental]);

  const handleAddRental = useCallback(() => {
    if (!canManage) return;
    setSelectedRental(null);
    setIsFormOpen(true);
  }, [canManage]);

  return (
    <div className="section animate-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Rental Operations</h1>
          <p className="page-subtitle">Manage rental bookings and reservations</p>
        </div>
        <div className="flex items-center gap-2">
          {canManage && (
            <Button variant="primary" onClick={handleAddRental}>
              <Plus className="h-4 w-4 mr-2" />
              New Rental
            </Button>
          )}
        </div>
      </div>

      <Card className="mt-4">
        <CardContent className="p-4">
          <p className="text-sm text-navy-300">
            <strong className="text-navy-100">Publicly listed website reference pricing:</strong>{" "}
            {Object.entries(MODEL_WEEKLY_REFERENCE).map(([model, weekly]) => (
              <span key={model} className="mr-3">
                {model} — {formatCurrency(weekly)} / week
              </span>
            ))}
          </p>
          <p className="mt-1 text-xs text-navy-500">{PRICING_NOTICE}</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <CardTitle>All Rentals</CardTitle>
            <CardDescription>{filteredRentals.length} rentals</CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-500" />
              <Input
                placeholder="Search rentals..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-10 w-64 pl-10"
              />
            </div>
            <Select
              value={planFilter}
              onValueChange={(v) => setPlanFilter(v as RentalPlan | "all")}
              className="w-40"
            >
              <option value="all">All Plans</option>
              {plans.map((plan) => (
                <option key={plan} value={plan}>{PLAN_CONFIG[plan].label}</option>
              ))}
            </Select>
            <Select
              value={paymentFilter}
              onValueChange={(v) => setPaymentFilter(v as PaymentStatus | "all")}
              className="w-40"
            >
              <option value="all">All Payments</option>
              <option value="paid">Paid</option>
              <option value="pending">Pending</option>
              <option value="failed">Failed</option>
              <option value="refunded">Refunded</option>
            </Select>
            <Select
              value={hubFilter}
              onValueChange={setHubFilter}
              className="w-40"
            >
              <option value="">All Pickup Locations</option>
              {hubs.map((hub) => (
                <option key={hub} value={hub}>{hub}</option>
              ))}
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue={activeTab} onValueChange={setActiveTab} className="space-y-4">
            <TabsList className="grid w-full grid-cols-5 bg-navy-800/50 p-1 rounded-lg">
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
              <RentalTable rentals={filteredRentals} canManage={canManage} onView={handleViewRental} onStart={handleStartRental} onReturn={handleReturnRental} sortConfig={sortConfig} onSort={handleSort} />
            </TabsContent>
            <TabsContent value="active">
              <RentalTable rentals={filteredRentals} canManage={canManage} onView={handleViewRental} onStart={handleStartRental} onReturn={handleReturnRental} sortConfig={sortConfig} onSort={handleSort} />
            </TabsContent>
            <TabsContent value="upcoming">
              <RentalTable rentals={filteredRentals} canManage={canManage} onView={handleViewRental} onStart={handleStartRental} onReturn={handleReturnRental} sortConfig={sortConfig} onSort={handleSort} />
            </TabsContent>
            <TabsContent value="completed">
              <RentalTable rentals={filteredRentals} canManage={canManage} onView={handleViewRental} onStart={handleStartRental} onReturn={handleReturnRental} sortConfig={sortConfig} onSort={handleSort} />
            </TabsContent>
            <TabsContent value="overdue">
              <RentalTable rentals={filteredRentals} canManage={canManage} onView={handleViewRental} onStart={handleStartRental} onReturn={handleReturnRental} sortConfig={sortConfig} onSort={handleSort} />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Rental Detail Drawer */}
      <Drawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        title="Rental Details"
        size="lg"
      >
        {selectedRental && <RentalDetailDrawer rental={selectedRental} canManage={canManage} onClose={() => setIsDrawerOpen(false)} onStart={handleStartRental} onReturn={handleReturnRental} />}
      </Drawer>

      {/* Rental Form Drawer */}
      <Drawer
        isOpen={isFormOpen}
        onClose={() => { setIsFormOpen(false); setSelectedRental(null); }}
        title="New Rental"
        size="lg"
      >
        <RentalFormDrawer
          customers={customers}
          vehicles={vehicles}
          onClose={() => { setIsFormOpen(false); setSelectedRental(null); }}
        />
      </Drawer>

      <DemoNotice showPricingNotice />
    </div>
  );
}

function RentalTable({ rentals, canManage, onView, onStart, onReturn, sortConfig, onSort }: { rentals: Rental[]; canManage: boolean; onView: (_r: Rental) => void; onStart: (_r: Rental) => void; onReturn: (_r: Rental) => void; sortConfig: { key: string; direction: "asc" | "desc" }; onSort: (_key: string) => void }) {
  if (rentals.length === 0) {
    return (
      <div className="py-12 text-center text-navy-500">
        No rentals found matching your criteria
      </div>
    );
  }

  return (
    <div className="table-container">
      <Table>
        <TableHeader>
          <TableRow>
            {RENTAL_COLUMNS.map((col) => (
              <TableHead
                key={col.key}
                className={cn("cursor-pointer", col.key !== "vehicle" && col.key !== "customer" && col.key !== "dates" && "select-none")}
                onClick={() => col.key !== "vehicle" && col.key !== "customer" && col.key !== "dates" && onSort(col.key)}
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
            {rentals.map((rental) => (
              <RentalRow key={rental.id} rental={rental} canManage={canManage} onView={onView} onStart={onStart} onReturn={onReturn} />
            ))}
        </TableBody>
      </Table>
    </div>
  );
}

interface RentalDetailDrawerProps {
  rental: Rental;
  canManage: boolean;
  onClose: () => void;
  onStart: (_r: Rental) => void;
  onReturn: (_r: Rental) => void;
}

function RentalDetailDrawer({ rental, canManage, onClose, onStart, onReturn }: RentalDetailDrawerProps) {
  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-navy-400">Booking Reference</p>
          <p className="font-mono text-lg font-medium text-navy-50">{rental.bookingReference}</p>
        </div>
        <StatusBadge status={rental.status} />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-1">
          <p className="text-xs text-navy-500 uppercase tracking-wider">Vehicle</p>
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-navy-800 flex items-center justify-center">
              <Truck className="h-5 w-5 text-navy-400" />
            </div>
            <div>
              <p className="font-medium text-navy-50">{rental.vehicleModel}</p>
              <p className="text-xs text-navy-500 font-mono">{rental.vehicleId}</p>
            </div>
          </div>
        </div>
        <div className="space-y-1">
          <p className="text-xs text-navy-500 uppercase tracking-wider">Customer</p>
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-navy-800 flex items-center justify-center">
              <User className="h-5 w-5 text-navy-400" />
            </div>
            <div>
              <p className="font-medium text-navy-50">{rental.customerName}</p>
              <p className="text-xs text-navy-500">{rental.customerEmail}</p>
            </div>
          </div>
        </div>
        <div className="space-y-1">
          <p className="text-xs text-navy-500 uppercase tracking-wider">Rental Plan</p>
          <PlanBadge plan={rental.plan} />
        </div>
        <div className="space-y-1">
          <p className="text-xs text-navy-500 uppercase tracking-wider">Dates</p>
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sm text-navy-300">
              <Calendar className="h-4 w-4" />
              <span>Start: {formatDate(rental.startDate)}</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-navy-300">
              <Calendar className="h-4 w-4" />
              <span>End: {formatDate(rental.endDate)}</span>
            </div>
            {rental.actualReturn && (
              <div className="flex items-center gap-2 text-sm text-emerald-400">
                <CheckCircle className="h-4 w-4" />
                <span>Returned: {formatDate(rental.actualReturn)}</span>
              </div>
            )}
          </div>
        </div>
        <div className="space-y-1">
          <p className="text-xs text-navy-500 uppercase tracking-wider">Amount</p>
          <p className="font-bold text-lg text-navy-50">{formatCurrency(rental.totalAmount)}</p>
        </div>
        <div className="space-y-1">
          <p className="text-xs text-navy-500 uppercase tracking-wider">Payment Status</p>
          <PaymentBadge status={rental.paymentStatus} />
        </div>
        <div className="space-y-1">
          <p className="text-xs text-navy-500 uppercase tracking-wider">Pickup Location (Synthetic Demo)</p>
          <div className="flex items-center gap-1.5 text-sm text-navy-300">
            <MapPin className="h-3.5 w-3.5" />
            {rental.pickupLocation}
          </div>
        </div>
        <div className="space-y-1">
          <p className="text-xs text-navy-500 uppercase tracking-wider">Return Location (Synthetic Demo)</p>
          <div className="flex items-center gap-1.5 text-sm text-navy-300">
            <MapPin className="h-3.5 w-3.5" />
            {rental.returnLocation}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 pt-4 border-t border-navy-800">
        <Button variant="secondary" onClick={onClose}>Close</Button>
        {canManage && rental.status === "upcoming" && (
          <Button variant="primary" onClick={() => { onClose(); onStart(rental); }}>
            <Play className="h-4 w-4 mr-2" />
            Start Rental
          </Button>
        )}
        {canManage && (rental.status === "active" || rental.status === "overdue") && (
          <Button variant="primary" onClick={() => { onClose(); onReturn(rental); }}>
            <RotateCcw className="h-4 w-4 mr-2" />
            Return Vehicle
          </Button>
        )}
      </div>
    </div>
  );
}

function RentalFormDrawer({
  customers,
  vehicles,
  onClose,
}: {
  customers: Customer[];
  vehicles: Vehicle[];
  onClose: () => void;
}) {
  const createRental = useCreateRental();
  const isSaving = createRental.isPending;
  const [formError, setFormError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    customerId: customers[0]?.id || "",
    vehicleId: vehicles[0]?.id || "",
    plan: "weekly" as RentalPlan,
    startDate: new Date().toISOString().split("T")[0],
    endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    pickupLocation: "",
    returnLocation: "",
    paymentStatus: "pending" as PaymentStatus,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const availableVehicles = useMemo(() => vehicles.filter(v => v.status === "available"), [vehicles]);
  const activeCustomers = useMemo(() => customers.filter(c => c.status === "active"), [customers]);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.customerId) newErrors.customerId = "Customer is required";
    if (!formData.vehicleId) newErrors.vehicleId = "Vehicle is required";
    if (!formData.startDate) newErrors.startDate = "Start date is required";
    if (!formData.endDate) newErrors.endDate = "End date is required";
    if (formData.startDate && formData.endDate && formData.endDate < formData.startDate) {
      newErrors.endDate = "End date cannot be before start date";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    setFormError(null);
    try {
      await createRental.mutateAsync(formData);
      onClose();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Unable to create rental");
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
          <label htmlFor="customerId" className="label">Customer</label>
          <Select
            id="customerId"
            value={formData.customerId}
            onValueChange={(v) => setFormData((prev) => ({ ...prev, customerId: v }))}
            required
            error={errors.customerId}
          >
            {activeCustomers.map((customer) => (
              <option key={customer.id} value={customer.id}>
                {customer.name} ({customer.code ?? customer.id})
              </option>
            ))}
          </Select>
          {errors.customerId && <p className="form-error">{errors.customerId}</p>}
        </div>
        <div className="form-field">
          <label htmlFor="vehicleId" className="label">Vehicle</label>
          <Select
            id="vehicleId"
            value={formData.vehicleId}
            onValueChange={(v) => setFormData((prev) => ({ ...prev, vehicleId: v }))}
            required
            error={errors.vehicleId}
          >
            {availableVehicles.map((vehicle) => (
              <option key={vehicle.id} value={vehicle.id}>
                {vehicle.code ?? vehicle.id} - {vehicle.model} ({vehicle.licensePlate})
              </option>
            ))}
          </Select>
          {errors.vehicleId && <p className="form-error">{errors.vehicleId}</p>}
        </div>
        <div className="form-field">
          <label htmlFor="plan" className="label">Rental Plan</label>
          <Select
            id="plan"
            value={formData.plan}
            onValueChange={(v) => setFormData((prev) => ({ ...prev, plan: v as RentalPlan }))}
          >
            <option value="hourly">Hourly</option>
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
          </Select>
        </div>
        <div className="form-field">
          <label htmlFor="paymentStatus" className="label">Payment Status</label>
          <Select
            id="paymentStatus"
            value={formData.paymentStatus}
            onValueChange={(v) => setFormData((prev) => ({ ...prev, paymentStatus: v as PaymentStatus }))}
          >
            <option value="pending">Pending</option>
            <option value="paid">Paid</option>
          </Select>
        </div>
        <div className="form-field">
          <label htmlFor="startDate" className="label">Start Date</label>
          <Input
            id="startDate"
            type="date"
            value={formData.startDate}
            onChange={(e) => setFormData((prev) => ({ ...prev, startDate: e.target.value }))}
            required
            error={errors.startDate}
          />
          {errors.startDate && <p className="form-error">{errors.startDate}</p>}
        </div>
        <div className="form-field">
          <label htmlFor="endDate" className="label">End Date</label>
          <Input
            id="endDate"
            type="date"
            value={formData.endDate}
            onChange={(e) => setFormData((prev) => ({ ...prev, endDate: e.target.value }))}
            required
            error={errors.endDate}
          />
          {errors.endDate && <p className="form-error">{errors.endDate}</p>}
        </div>
        <div className="form-field md:col-span-2">
          <label htmlFor="pickupLocation" className="label">Pickup Location</label>
          <Select
            id="pickupLocation"
            value={formData.pickupLocation}
            onValueChange={(v) => setFormData((prev) => ({ ...prev, pickupLocation: v }))}
          >
            <option value="">Select pickup location</option>
            {HUB_DEFINITIONS.map((hub) => (
              <option key={hub.name} value={hub.name}>{hub.name}</option>
            ))}
          </Select>
        </div>
        <div className="form-field md:col-span-2">
          <label htmlFor="returnLocation" className="label">Return Location</label>
          <Select
            id="returnLocation"
            value={formData.returnLocation}
            onValueChange={(v) => setFormData((prev) => ({ ...prev, returnLocation: v }))}
          >
            <option value="">Select return location</option>
            {HUB_DEFINITIONS.map((hub) => (
              <option key={hub.name} value={hub.name}>{hub.name}</option>
            ))}
          </Select>
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 pt-4 border-t border-navy-800">
        <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
        <Button type="submit" variant="primary" loading={isSaving}>
          Create Rental
        </Button>
      </div>
    </form>
  );
}