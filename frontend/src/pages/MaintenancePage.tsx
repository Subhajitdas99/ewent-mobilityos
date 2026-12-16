import { useState, useMemo, useCallback } from "react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardDescription,
} from "../components/ui";
import { Button } from "../components/ui/Button";
import { Badge, type BadgeProps } from "../components/ui/Badge";
import { DemoNotice } from "../components/DemoNotice";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "../components/ui/Table";
import { Drawer } from "../components/ui/Drawer";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "../components/ui/Tabs";
import { Select } from "../components/ui/Select";
import { Input } from "../components/ui/Input";
import {
  Plus,
  Wrench,
  Truck,
  MapPin,
  Calendar,
  Eye,
  ChevronDown,
  AlertTriangle,
  CheckCircle,
  Clock,
  Activity,
  Play,
  RotateCcw,
} from "lucide-react";
import { formatDate, formatCurrency, cn } from "../lib/utils";
import { MAINTENANCE_TYPES, MAINTENANCE_LABELS, TECHNICIANS } from "../lib/demo-data";
import { MaintenanceRecord, MaintenanceStatus, MaintenanceType, Vehicle } from "../types/demo";
import { useAuth } from "../context/AuthContext";
import { hasPermission } from "../types/auth";
import { useMaintenance, useVehicles, useCreateMaintenance, useStartMaintenance, useCompleteMaintenance } from "../hooks/useOperations";

const STATUS_CONFIG: Record<MaintenanceStatus, { label: string; variant: BadgeProps["variant"]; icon: React.ComponentType<{ className?: string }> }> = {
  scheduled: { label: "Scheduled", variant: "default", icon: Calendar },
  in_progress: { label: "In Progress", variant: "info", icon: Activity },
  completed: { label: "Completed", variant: "success", icon: CheckCircle },
  overdue: { label: "Overdue", variant: "danger", icon: AlertTriangle },
};

const TYPE_CONFIG: Record<MaintenanceRecord["type"], { label: string; color: string; icon: React.ComponentType<{ className?: string }> }> = {
  battery_inspection: { label: "Battery Inspection", color: "text-amber-400", icon: Activity },
  brake_inspection: { label: "Brake Inspection", color: "text-red-400", icon: Wrench },
  tyre_inspection: { label: "Tyre Inspection", color: "text-slate-400", icon: Wrench },
  electrical_inspection: { label: "Electrical Inspection", color: "text-blue-400", icon: Activity },
  general_servicing: { label: "General Servicing", color: "text-emerald-400", icon: Wrench },
  safety_inspection: { label: "Safety Inspection", color: "text-purple-400", icon: Activity },
};

function StatusBadge({ status }: { status: MaintenanceStatus }) {
  const _config = STATUS_CONFIG[status];
  const Icon = _config.icon;
  return (
    <Badge variant={_config.variant} className="gap-1 capitalize">
      <Icon className="h-3 w-3" />
      {_config.label}
    </Badge>
  );
}

function TypeBadge({ type }: { type: MaintenanceRecord["type"] }) {
  const config = TYPE_CONFIG[type];
  const Icon = config.icon;
  return (
    <Badge variant="outline" className={cn("gap-1", config.color)}>
      <Icon className="h-3 w-3" />
      {config.label}
    </Badge>
  );
}

function MaintenanceRow({
  record,
  canManage,
  onView,
  onStart,
  onComplete,
}: {
  record: MaintenanceRecord;
  canManage: boolean;
  onView: (_r: MaintenanceRecord) => void;
  onStart: (_r: MaintenanceRecord) => void;
  onComplete: (_r: MaintenanceRecord) => void;
}) {
  return (
    <TableRow className="hover:bg-navy-800/50 cursor-pointer" onClick={() => onView(record)}>
      <TableCell className="font-mono text-sm font-medium text-navy-50">{record.code ?? record.id}</TableCell>
      <TableCell>
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg bg-navy-800 flex items-center justify-center">
            <Truck className="h-5 w-5 text-navy-400" />
          </div>
          <div>
            <p className="font-medium text-navy-50">{record.vehicleModel}</p>
            <p className="text-xs text-navy-500 font-mono">{record.vehicleCode ?? record.vehicleId}</p>
          </div>
        </div>
      </TableCell>
      <TableCell><TypeBadge type={record.type} /></TableCell>
      <TableCell><StatusBadge status={record.status} /></TableCell>
      <TableCell>
        <div className="space-y-1 text-sm">
          <div className="flex items-center gap-1.5 text-navy-300">
            <Calendar className="h-3.5 w-3.5" />
            <span>Scheduled: {formatDate(record.scheduledDate)}</span>
          </div>
          {record.completedDate && (
            <div className="flex items-center gap-1.5 text-emerald-400">
              <CheckCircle className="h-3.5 w-3.5" />
              <span>Completed: {formatDate(record.completedDate)}</span>
            </div>
          )}
        </div>
      </TableCell>
      <TableCell className="font-medium text-navy-50">{formatCurrency(record.cost)}</TableCell>
      <TableCell>
        <div className="flex items-center gap-1.5 text-sm text-navy-300">
          <MapPin className="h-3.5 w-3.5" />
          {record.hub}
        </div>
      </TableCell>
      <TableCell className="text-sm text-navy-400 max-w-xs truncate">{record.description}</TableCell>
      <TableCell className="text-sm text-navy-400">{record.technician}</TableCell>
      <TableCell>
        <div className="flex items-center justify-end gap-1">
          <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); onView(record); }} aria-label="View details">
            <Eye className="h-4 w-4" />
          </Button>
          {canManage && (record.status === "scheduled" || record.status === "overdue") && (
            <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); onStart(record); }} aria-label="Start maintenance">
              <Play className="h-4 w-4" />
            </Button>
          )}
          {canManage && (record.status === "in_progress" || record.status === "overdue") && (
            <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); onComplete(record); }} aria-label="Complete maintenance">
              <RotateCcw className="h-4 w-4" />
            </Button>
          )}
        </div>
      </TableCell>
    </TableRow>
  );
}

const MAINTENANCE_COLUMNS = [
  { key: "id", label: "ID" },
  { key: "vehicle", label: "Vehicle" },
  { key: "type", label: "Type" },
  { key: "status", label: "Status" },
  { key: "dates", label: "Dates" },
  { key: "cost", label: "Cost" },
  { key: "hub", label: "Demo Location" },
  { key: "description", label: "Description" },
  { key: "technician", label: "Technician" },
] as const;

export function MaintenancePage() {
  const { user } = useAuth();
  const canManage = user ? hasPermission(user.role, "maintenance", "manage") : false;
  const { data: maintenanceData } = useMaintenance();
  const { data: vehiclesData } = useVehicles();
  const records = useMemo(() => maintenanceData?.maintenance ?? [], [maintenanceData]);
  const vehicles = useMemo(() => vehiclesData?.vehicles ?? [], [vehiclesData]);

  const statusTabs = useMemo(
    () => [
      { value: "all", label: "All", count: records.length },
      { value: "overdue", label: "Overdue", count: records.filter(m => m.status === "overdue").length },
      { value: "scheduled", label: "Scheduled", count: records.filter(m => m.status === "scheduled").length },
      { value: "in_progress", label: "In Progress", count: records.filter(m => m.status === "in_progress").length },
      { value: "completed", label: "Completed", count: records.filter(m => m.status === "completed").length },
    ],
    [records]
  );

  const startMaintenance = useStartMaintenance();
  const completeMaintenance = useCompleteMaintenance();

  const [sortConfig, setSortConfig] = useState<{ key: string; direction: "asc" | "desc" }>({ key: "scheduledDate", direction: "asc" });
  const [selectedRecord, setSelectedRecord] = useState<MaintenanceRecord | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("all");

  const filteredRecords = useMemo(() => {
    let result = records;

    if (activeTab !== "all") {
      result = result.filter((m) => m.status === activeTab);
    }

    return [...result].sort((a, b) => {
      const aVal = a[sortConfig.key as keyof MaintenanceRecord];
      const bVal = b[sortConfig.key as keyof MaintenanceRecord];
      if (aVal == null && bVal == null) return 0;
      if (aVal == null) return 1;
      if (bVal == null) return -1;
      if (aVal < bVal) return sortConfig.direction === "asc" ? -1 : 1;
      if (aVal > bVal) return sortConfig.direction === "asc" ? 1 : -1;
      return 0;
    });
  }, [records, sortConfig, activeTab]);

  const handleSort = useCallback((key: string) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === "asc" ? "desc" : "asc",
    }));
  }, []);

  const handleViewRecord = useCallback((record: MaintenanceRecord) => {
    setSelectedRecord(record);
    setIsDrawerOpen(true);
  }, []);

  const handleStartMaintenance = useCallback((record: MaintenanceRecord) => {
    if (!canManage) return;
    startMaintenance.mutate(record.id);
  }, [canManage, startMaintenance]);

  const handleCompleteMaintenance = useCallback((record: MaintenanceRecord) => {
    if (!canManage) return;
    completeMaintenance.mutate(record.id);
  }, [canManage, completeMaintenance]);

  const handleAddRecord = useCallback(() => {
    if (!canManage) return;
    setSelectedRecord(null);
    setIsFormOpen(true);
  }, [canManage]);

  const stats = [
    { label: "Overdue", value: records.filter(m => m.status === "overdue").length, icon: AlertTriangle, color: "text-red-500", bg: "bg-red-500/10" },
    { label: "Due Soon", value: records.filter(m => m.status === "scheduled").length, icon: Clock, color: "text-amber-500", bg: "bg-amber-500/10" },
    { label: "In Progress", value: records.filter(m => m.status === "in_progress").length, icon: Activity, color: "text-blue-500", bg: "bg-blue-500/10" },
    { label: "Completed", value: records.filter(m => m.status === "completed").length, icon: CheckCircle, color: "text-emerald-500", bg: "bg-emerald-500/10" },
  ];

  const upcomingMaintenance = records
    .filter(m => m.status === "scheduled" || m.status === "overdue")
    .sort((a, b) => new Date(a.scheduledDate).getTime() - new Date(b.scheduledDate).getTime())
    .slice(0, 5);

  const recentCompleted = records
    .filter(m => m.status === "completed")
    .sort((a, b) => new Date(b.completedDate || "").getTime() - new Date(a.completedDate || "").getTime())
    .slice(0, 5);

  return (
    <div className="section animate-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Maintenance</h1>
          <p className="page-subtitle">Track and schedule vehicle maintenance</p>
        </div>
        <div className="flex items-center gap-2">
          {canManage && (
            <Button variant="primary" onClick={handleAddRecord}>
              <Plus className="h-4 w-4 mr-2" />
              Schedule Maintenance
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
                </div>
                <div className={cn("stat-card-icon", stat.bg)}>
                  <stat.icon className={cn("h-6 w-6", stat.color)} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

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
          <MaintenanceTable records={filteredRecords} canManage={canManage} onView={handleViewRecord} onStart={handleStartMaintenance} onComplete={handleCompleteMaintenance} sortConfig={sortConfig} onSort={handleSort} />
        </TabsContent>
        <TabsContent value="overdue">
          <MaintenanceTable records={filteredRecords} canManage={canManage} onView={handleViewRecord} onStart={handleStartMaintenance} onComplete={handleCompleteMaintenance} sortConfig={sortConfig} onSort={handleSort} />
        </TabsContent>
        <TabsContent value="scheduled">
          <MaintenanceTable records={filteredRecords} canManage={canManage} onView={handleViewRecord} onStart={handleStartMaintenance} onComplete={handleCompleteMaintenance} sortConfig={sortConfig} onSort={handleSort} />
        </TabsContent>
        <TabsContent value="in_progress">
          <MaintenanceTable records={filteredRecords} canManage={canManage} onView={handleViewRecord} onStart={handleStartMaintenance} onComplete={handleCompleteMaintenance} sortConfig={sortConfig} onSort={handleSort} />
        </TabsContent>
        <TabsContent value="completed">
          <MaintenanceTable records={filteredRecords} canManage={canManage} onView={handleViewRecord} onStart={handleStartMaintenance} onComplete={handleCompleteMaintenance} sortConfig={sortConfig} onSort={handleSort} />
        </TabsContent>
      </Tabs>

      {/* Upcoming & Recent Section */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="chart-card">
          <CardHeader className="chart-card-header">
            <CardTitle>Upcoming Maintenance</CardTitle>
            <CardDescription>Next 5 scheduled maintenance tasks</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="data-list">
              {upcomingMaintenance.map((record) => (
                <div key={record.id} className="data-list-item">
                  <div className={cn(
                    "data-list-item-icon",
                    record.status === "overdue" && "bg-red-500/20 text-red-500",
                    record.status === "scheduled" && "bg-amber-500/20 text-amber-500",
                  )}>
                    <Wrench className="h-5 w-5" />
                  </div>
                  <div className="data-list-item-content">
                    <p className="data-list-item-title">{record.vehicleModel} <span className="font-mono text-navy-500">({record.vehicleId})</span></p>
                    <p className="data-list-item-meta flex items-center gap-2">
                      <TypeBadge type={record.type} />
                      <span>{formatDate(record.scheduledDate)} • {record.hub}</span>
                    </p>
                  </div>
                  <StatusBadge status={record.status} />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="chart-card">
          <CardHeader className="chart-card-header">
            <CardTitle>Recent Completed</CardTitle>
            <CardDescription>Last 5 completed maintenance tasks</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="data-list">
              {recentCompleted.map((record) => (
                <div key={record.id} className="data-list-item">
                  <div className="data-list-item-icon bg-emerald-500/20 text-emerald-500">
                    <CheckCircle className="h-5 w-5" />
                  </div>
                  <div className="data-list-item-content">
                    <p className="data-list-item-title">{record.vehicleModel} <span className="font-mono text-navy-500">({record.vehicleId})</span></p>
                    <p className="data-list-item-meta flex items-center gap-2">
                      <TypeBadge type={record.type} />
                      <span>Completed: {formatDate(record.completedDate || "")} • {record.hub}</span>
                    </p>
                  </div>
                  <Badge variant="success" size="sm">{formatCurrency(record.cost)}</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Maintenance Detail Drawer */}
      <Drawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        title="Maintenance Details"
        size="lg"
      >
        {selectedRecord && <MaintenanceDetailDrawer record={selectedRecord} canManage={canManage} onClose={() => setIsDrawerOpen(false)} onStart={handleStartMaintenance} onComplete={handleCompleteMaintenance} />}
      </Drawer>

      {/* Maintenance Form Drawer */}
      <Drawer
        isOpen={isFormOpen}
        onClose={() => { setIsFormOpen(false); setSelectedRecord(null); }}
        title="Schedule Maintenance"
        size="lg"
      >
        <MaintenanceFormDrawer vehicles={vehicles} onClose={() => { setIsFormOpen(false); setSelectedRecord(null); }} />
      </Drawer>

      <DemoNotice showPricingNotice />
    </div>
  );
}

function MaintenanceTable({ records, canManage, onView, onStart, onComplete, sortConfig, onSort }: { records: MaintenanceRecord[]; canManage: boolean; onView: (_r: MaintenanceRecord) => void; onStart: (_r: MaintenanceRecord) => void; onComplete: (_r: MaintenanceRecord) => void; sortConfig: { key: string; direction: "asc" | "desc" }; onSort: (_key: string) => void }) {
  if (records.length === 0) {
    return (
      <div className="py-12 text-center text-navy-500">
        No maintenance records found matching your criteria
      </div>
    );
  }

  return (
    <div className="table-container">
      <Table>
        <TableHeader>
          <TableRow>
            {MAINTENANCE_COLUMNS.map((col) => (
              <TableHead
                key={col.key}
                className={cn("cursor-pointer", col.key !== "vehicle" && col.key !== "dates" && col.key !== "description" && "select-none")}
                onClick={() => col.key !== "vehicle" && col.key !== "dates" && col.key !== "description" && onSort(col.key)}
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
            {records.map((record) => (
              <MaintenanceRow key={record.id} record={record} canManage={canManage} onView={onView} onStart={onStart} onComplete={onComplete} />
            ))}
        </TableBody>
      </Table>
    </div>
  );
}

interface MaintenanceDetailDrawerProps {
  record: MaintenanceRecord;
  canManage: boolean;
  onClose: () => void;
  onStart: (_r: MaintenanceRecord) => void;
  onComplete: (_r: MaintenanceRecord) => void;
}

function MaintenanceDetailDrawer({ record, canManage, onClose, onStart, onComplete }: MaintenanceDetailDrawerProps) {
  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-navy-400">Maintenance ID</p>
          <p className="font-mono text-lg font-medium text-navy-50">{record.id}</p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge status={record.status} />
          <TypeBadge type={record.type} />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-1">
          <p className="text-xs text-navy-500 uppercase tracking-wider">Vehicle</p>
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-navy-800 flex items-center justify-center">
              <Truck className="h-5 w-5 text-navy-400" />
            </div>
            <div>
              <p className="font-medium text-navy-50">{record.vehicleModel}</p>
              <p className="text-xs text-navy-500 font-mono">{record.vehicleId}</p>
            </div>
          </div>
        </div>
        <div className="space-y-1">
          <p className="text-xs text-navy-500 uppercase tracking-wider">Type</p>
          <TypeBadge type={record.type} />
        </div>
        <div className="space-y-1">
          <p className="text-xs text-navy-500 uppercase tracking-wider">Status</p>
          <StatusBadge status={record.status} />
        </div>
        <div className="space-y-1">
          <p className="text-xs text-navy-500 uppercase tracking-wider">Scheduled Date</p>
          <div className="flex items-center gap-2 text-sm text-navy-300">
            <Calendar className="h-4 w-4" />
            <span>{formatDate(record.scheduledDate)}</span>
          </div>
        </div>
        {record.completedDate && (
          <div className="space-y-1">
            <p className="text-xs text-navy-500 uppercase tracking-wider">Completed Date</p>
            <div className="flex items-center gap-2 text-sm text-emerald-400">
              <CheckCircle className="h-4 w-4" />
              <span>{formatDate(record.completedDate)}</span>
            </div>
          </div>
        )}
        <div className="space-y-1">
          <p className="text-xs text-navy-500 uppercase tracking-wider">Cost (Illustrative Demo Pricing)</p>
          <p className="font-bold text-xl text-navy-50">{formatCurrency(record.cost)}</p>
        </div>
        <div className="space-y-1">
          <p className="text-xs text-navy-500 uppercase tracking-wider">Demo Location (Synthetic)</p>
          <div className="flex items-center gap-1.5 text-sm text-navy-300">
            <MapPin className="h-3.5 w-3.5" />
            {record.hub}
          </div>
        </div>
        <div className="space-y-1">
          <p className="text-xs text-navy-500 uppercase tracking-wider">Technician</p>
          <p className="font-medium text-navy-50">{record.technician}</p>
        </div>
        <div className="md:col-span-2 space-y-1">
          <p className="text-xs text-navy-500 uppercase tracking-wider">Description</p>
          <p className="text-sm text-navy-300">{record.description}</p>
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 pt-4 border-t border-navy-800">
        <Button variant="secondary" onClick={onClose}>Close</Button>
        {canManage && (record.status === "scheduled" || record.status === "overdue") && (
          <Button variant="primary" onClick={() => { onClose(); onStart(record); }}>
            <Play className="h-4 w-4 mr-2" />
            Start Maintenance
          </Button>
        )}
        {canManage && (record.status === "in_progress" || record.status === "overdue") && (
          <Button variant="primary" onClick={() => { onClose(); onComplete(record); }}>
            <RotateCcw className="h-4 w-4 mr-2" />
            Complete Maintenance
          </Button>
        )}
      </div>
    </div>
  );
}

function MaintenanceFormDrawer({
  vehicles,
  onClose,
}: {
  vehicles: Vehicle[];
  onClose: () => void;
}) {
  const createMaintenance = useCreateMaintenance();
  const isSaving = createMaintenance.isPending;
  const [formError, setFormError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    vehicleId: vehicles[0]?.id || "",
    type: "general_servicing" as MaintenanceType,
    scheduledDate: new Date().toISOString().split("T")[0],
    cost: 0,
    description: "",
    technician: TECHNICIANS[0],
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const availableVehicles = useMemo(() => vehicles.filter(v => v.status === "available" || v.status === "offline"), [vehicles]);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.vehicleId) newErrors.vehicleId = "Vehicle is required";
    if (!formData.scheduledDate) newErrors.scheduledDate = "Scheduled date is required";
    if (formData.cost < 0) newErrors.cost = "Cost cannot be negative";
    if (!formData.description) newErrors.description = "Description is required";
    if (!formData.technician) newErrors.technician = "Technician is required";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    setFormError(null);
    try {
      await createMaintenance.mutateAsync(formData);
      onClose();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Unable to schedule maintenance");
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
                {vehicle.code ?? vehicle.id} - {vehicle.model} ({vehicle.licensePlate}) [{vehicle.hub}]
              </option>
            ))}
          </Select>
          {errors.vehicleId && <p className="form-error">{errors.vehicleId}</p>}
        </div>
        <div className="form-field">
          <label htmlFor="type" className="label">Maintenance Type</label>
          <Select
            id="type"
            value={formData.type}
            onValueChange={(v) => setFormData((prev) => ({ ...prev, type: v as MaintenanceType }))}
          >
            {MAINTENANCE_TYPES.map((type) => (
              <option key={type} value={type}>{MAINTENANCE_LABELS[type]}</option>
            ))}
          </Select>
        </div>
        <div className="form-field">
          <label htmlFor="scheduledDate" className="label">Scheduled Date</label>
          <Input
            id="scheduledDate"
            type="date"
            value={formData.scheduledDate}
            onChange={(e) => setFormData((prev) => ({ ...prev, scheduledDate: e.target.value }))}
            required
            error={errors.scheduledDate}
          />
          {errors.scheduledDate && <p className="form-error">{errors.scheduledDate}</p>}
        </div>
        <div className="form-field">
          <label htmlFor="cost" className="label">Estimated Cost (INR)</label>
          <Input
            id="cost"
            type="number"
            min="0"
            value={formData.cost}
            onChange={(e) => setFormData((prev) => ({ ...prev, cost: Number(e.target.value) }))}
            error={errors.cost}
          />
          {errors.cost && <p className="form-error">{errors.cost}</p>}
        </div>
        <div className="form-field md:col-span-2">
          <label htmlFor="description" className="label">Description</label>
          <Input
            id="description"
            value={formData.description}
            onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
            required
            error={errors.description}
            placeholder="e.g., Battery inspection for Maki at Salt Lake Sector V (synthetic demo)"
          />
          {errors.description && <p className="form-error">{errors.description}</p>}
        </div>
        <div className="form-field md:col-span-2">
          <label htmlFor="technician" className="label">Technician</label>
          <Select
            id="technician"
            value={formData.technician}
            onValueChange={(v) => setFormData((prev) => ({ ...prev, technician: v }))}
            required
            error={errors.technician}
          >
            {TECHNICIANS.map((tech) => (
              <option key={tech} value={tech}>{tech}</option>
            ))}
          </Select>
          {errors.technician && <p className="form-error">{errors.technician}</p>}
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 pt-4 border-t border-navy-800">
        <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
        <Button type="submit" variant="primary" loading={isSaving}>
          Schedule Maintenance
        </Button>
      </div>
    </form>
  );
}