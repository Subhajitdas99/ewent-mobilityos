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
import {
  Plus,
  Search,
  ChevronDown,
  Truck,
  MapPin,
  Calendar,
  Eye,
  Edit,
  Wrench,
  Download,
  RotateCcw,
} from "lucide-react";
import { formatNumber, formatDate, cn } from "../lib/utils";
import { HUB_DEFINITIONS, MODEL_WEEKLY_REFERENCE } from "../lib/demo-data";
import { Vehicle, VehicleStatus } from "../types/demo";
import { useAuth } from "../context/AuthContext";
import { hasPermission } from "../types/auth";
import { useCreateVehicle, useUpdateVehicle, useVehicles } from "../hooks/useOperations";

const STATUS_CONFIG: Record<VehicleStatus, { label: string; variant: BadgeProps["variant"] }> = {
  available: { label: "Available", variant: "success" },
  rented: { label: "Rented", variant: "info" },
  maintenance: { label: "Maintenance", variant: "warning" },
  offline: { label: "Offline", variant: "default" },
}

function BatteryIndicator({ level }: { level: number }) {
  const color = level > 50 ? "bg-emerald-500" : level > 20 ? "bg-amber-500" : "bg-red-500";
  return (
    <div className="flex items-center gap-2">
      <div className="relative h-5 w-12">
        <div className="absolute inset-0 border border-navy-600 rounded" />
        <div
          className={cn("absolute inset-1 rounded h-full transition-all duration-300", color)}
          style={{ width: `${level}%` }}
        />
        <div className="absolute right-0 top-1/2 -translate-y-1/2 w-1.5 h-3 bg-navy-600 rounded-r" />
      </div>
      <span className="font-mono text-sm text-navy-300">{level}%</span>
    </div>
  );
}

function VehicleRow({
  vehicle,
  canManage,
  onView,
  onEdit,
}: {
  vehicle: Vehicle;
  canManage: boolean;
  onView: (_v: Vehicle) => void;
  onEdit: (_v: Vehicle) => void;
}) {
  const config = STATUS_CONFIG[vehicle.status];
  return (
    <TableRow className="hover:bg-navy-800/50 cursor-pointer" onClick={() => onView(vehicle)}>
      <TableCell className="font-mono text-sm font-medium text-navy-50">{vehicle.code ?? vehicle.id}</TableCell>
      <TableCell>
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg bg-navy-800 flex items-center justify-center">
            <Truck className="h-5 w-5 text-navy-400" />
          </div>
          <div>
            <p className="font-medium text-navy-50">{vehicle.model}</p>
            <p className="text-xs text-navy-500 font-mono">{vehicle.licensePlate}</p>
          </div>
        </div>
      </TableCell>
      <TableCell>
        <Badge variant={config.variant} className="capitalize">{config.label}</Badge>
      </TableCell>
      <TableCell>
        <div className="flex items-center gap-1.5 text-sm text-navy-300">
          <MapPin className="h-3.5 w-3.5" />
          {vehicle.hub}
        </div>
      </TableCell>
      <TableCell><BatteryIndicator level={vehicle.batteryLevel} /></TableCell>
      <TableCell className="text-sm text-navy-400">{formatDate(vehicle.lastInspection)}</TableCell>
      <TableCell className="font-mono text-sm text-navy-400">{formatNumber(vehicle.totalKm)} km</TableCell>
      <TableCell>
        <div className="flex items-center justify-end gap-1">
          <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); onView(vehicle); }} aria-label="View details">
            <Eye className="h-4 w-4" />
          </Button>
          {canManage && (
            <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); onEdit(vehicle); }} aria-label="Edit">
              <Edit className="h-4 w-4" />
            </Button>
          )}
        </div>
      </TableCell>
    </TableRow>
  );
}

const COLUMNS = [
  { key: "id", label: "ID" },
  { key: "model", label: "Vehicle" },
  { key: "status", label: "Status" },
  { key: "hub", label: "Demo Location" },
  { key: "batteryLevel", label: "Battery" },
  { key: "lastInspection", label: "Last Inspection" },
  { key: "totalKm", label: "Mileage" },
] as const;

export function FleetPage() {
  const { user } = useAuth();
  const canManage = user ? hasPermission(user.role, "fleet", "manage") : false;
  const { data, isLoading: isQueryLoading, isError, error } = useVehicles();
  const vehicles = useMemo(() => data?.vehicles ?? [], [data]);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<VehicleStatus | "all">("all");
  const [modelFilter, setModelFilter] = useState("");
  const [hubFilter, setHubFilter] = useState("");
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: "asc" | "desc" }>({ key: "id", direction: "asc" });
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isAddDrawerOpen, setIsAddDrawerOpen] = useState(false);

  const filteredVehicles = useMemo(() => {
    return vehicles
      .filter((vehicle) => {
        const code = vehicle.code ?? vehicle.id;
        const matchesSearch =
          code.toLowerCase().includes(searchQuery.toLowerCase()) ||
          vehicle.model.toLowerCase().includes(searchQuery.toLowerCase()) ||
          vehicle.licensePlate.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesStatus = statusFilter === "all" || vehicle.status === statusFilter;
        const matchesModel = !modelFilter || vehicle.model === modelFilter;
        const matchesHub = !hubFilter || vehicle.hub === hubFilter;
        return matchesSearch && matchesStatus && matchesModel && matchesHub;
      })
      .sort((a, b) => {
        const aVal = a[sortConfig.key as keyof Vehicle];
        const bVal = b[sortConfig.key as keyof Vehicle];
        if (aVal == null && bVal == null) return 0;
        if (aVal == null) return 1;
        if (bVal == null) return -1;
        if (aVal < bVal) return sortConfig.direction === "asc" ? -1 : 1;
        if (aVal > bVal) return sortConfig.direction === "asc" ? 1 : -1;
        return 0;
      });
  }, [vehicles, searchQuery, statusFilter, modelFilter, hubFilter, sortConfig]);

  const models = useMemo(() => Object.keys(MODEL_WEEKLY_REFERENCE), []);
  const hubs = useMemo(() => HUB_DEFINITIONS.map((hub) => hub.name), []);

  const handleSort = useCallback((key: string) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === "asc" ? "desc" : "asc",
    }));
  }, []);

  const handleViewVehicle = useCallback((vehicle: Vehicle) => {
    setSelectedVehicle(vehicle);
    setIsDrawerOpen(true);
  }, []);

  const handleAddVehicle = useCallback(() => {
    if (!canManage) return;
    setSelectedVehicle(null);
    setIsAddDrawerOpen(true);
  }, [canManage]);

  const handleEditVehicle = useCallback((vehicle: Vehicle) => {
    if (!canManage) return;
    setSelectedVehicle(vehicle);
    setIsAddDrawerOpen(true);
  }, [canManage]);

  const handleExport = useCallback(() => {
    const rows = [
      ["Code", "Model", "License Plate", "Status", "Hub", "Battery", "Last Inspection", "Mileage"],
      ...filteredVehicles.map((vehicle) => [
        vehicle.code ?? vehicle.id,
        vehicle.model,
        vehicle.licensePlate,
        vehicle.status,
        vehicle.hub,
        String(vehicle.batteryLevel),
        vehicle.lastInspection,
        String(vehicle.totalKm),
      ]),
    ];
    const csv = rows.map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "fleet-export.csv";
    link.click();
    URL.revokeObjectURL(url);
  }, [filteredVehicles]);

  const stats = [
    { label: "Total Vehicles", value: vehicles.length, icon: Truck, color: "text-blue-500", bg: "bg-blue-500/10" },
    { label: "Available", value: vehicles.filter((v) => v.status === "available").length, icon: Truck, color: "text-emerald-500", bg: "bg-emerald-500/10" },
    { label: "Rented", value: vehicles.filter((v) => v.status === "rented").length, icon: Calendar, color: "text-accent-500", bg: "bg-accent-500/10" },
    { label: "Maintenance", value: vehicles.filter((v) => v.status === "maintenance").length, icon: Wrench, color: "text-amber-500", bg: "bg-amber-500/10" },
  ];

  return (
    <div className="section animate-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Fleet Management</h1>
          <p className="page-subtitle">Manage and monitor your vehicle fleet</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={handleExport} disabled={filteredVehicles.length === 0}>
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
          {canManage && (
            <Button variant="primary" onClick={handleAddVehicle}>
              <Plus className="h-4 w-4 mr-2" />
              Add Vehicle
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

      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <CardTitle>All Vehicles</CardTitle>
            <CardDescription>{filteredVehicles.length} of {vehicles.length} vehicles</CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-500" />
              <Input
                placeholder="Search vehicles..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-10 w-64 pl-10"
              />
            </div>
            <Select
              value={statusFilter}
              onValueChange={(v) => setStatusFilter(v as VehicleStatus | "all")}
              className="w-40"
            >
              <option value="all">All Status</option>
              <option value="available">Available</option>
              <option value="rented">Rented</option>
              <option value="maintenance">Maintenance</option>
              <option value="offline">Offline</option>
            </Select>
            <Select
              value={modelFilter}
              onValueChange={setModelFilter}
              className="w-48"
            >
              <option value="">All Models</option>
              {models.map((model) => (
                <option key={model} value={model}>{model}</option>
              ))}
            </Select>
            <Select
              value={hubFilter}
              onValueChange={setHubFilter}
              className="w-40"
            >
              <option value="">All Demo Locations</option>
              {hubs.map((hub) => (
                <option key={hub} value={hub}>{hub}</option>
              ))}
            </Select>
            <Button variant="ghost" size="icon" onClick={() => {
              setSearchQuery("");
              setStatusFilter("all");
              setModelFilter("");
              setHubFilter("");
            }} aria-label="Clear filters">
              <RotateCcw className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {isError && (
            <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
              Unable to load fleet: {error instanceof Error ? error.message : "Unknown error"}
            </div>
          )}
          <div className="table-container">
            <Table>
              <TableHeader>
                <TableRow>
                  {COLUMNS.map((col) => (
                    <TableHead
                      key={col.key}
                      className={cn("cursor-pointer", col.key !== "batteryLevel" && "select-none")}
                      onClick={() => col.key !== "batteryLevel" && handleSort(col.key)}
                    >
                      <div className="flex items-center gap-1">
                        {col.label}
                        {sortConfig.key === col.key && (
                          sortConfig.direction === "asc" ? (
                            <ChevronDown className="h-3.5 w-3.5" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5 rotate-180" />
                          )
                        )}
                      </div>
                    </TableHead>
                  ))}
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isQueryLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><div className="h-4 w-16 bg-navy-800 rounded animate-pulse" /></TableCell>
                      <TableCell><div className="h-4 w-24 bg-navy-800 rounded animate-pulse" /></TableCell>
                      <TableCell><div className="h-5 w-20 bg-navy-800 rounded animate-pulse" /></TableCell>
                      <TableCell><div className="h-4 w-20 bg-navy-800 rounded animate-pulse" /></TableCell>
                      <TableCell><div className="h-4 w-12 bg-navy-800 rounded animate-pulse" /></TableCell>
                      <TableCell><div className="h-4 w-20 bg-navy-800 rounded animate-pulse" /></TableCell>
                      <TableCell><div className="h-4 w-20 bg-navy-800 rounded animate-pulse" /></TableCell>
                      <TableCell><div className="h-4 w-20 bg-navy-800 rounded animate-pulse" /></TableCell>
                    </TableRow>
                  ))
                ) : filteredVehicles.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="py-12 text-center text-navy-500">
                      No vehicles found matching your criteria
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredVehicles.map((vehicle) => (
                    <VehicleRow
                      key={vehicle.id}
                      vehicle={vehicle}
                      canManage={canManage}
                      onView={handleViewVehicle}
                      onEdit={handleEditVehicle}
                    />
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Vehicle Detail Drawer */}
      <Drawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        title="Vehicle Details"
        size="lg"
      >
        {selectedVehicle && (
          <VehicleDetailDrawer
            vehicle={selectedVehicle}
            canManage={canManage}
            onClose={() => setIsDrawerOpen(false)}
            onEdit={handleEditVehicle}
          />
        )}
      </Drawer>

      {/* Add/Edit Vehicle Drawer */}
      <Drawer
        isOpen={isAddDrawerOpen}
        onClose={() => { setIsAddDrawerOpen(false); setSelectedVehicle(null); }}
        title={selectedVehicle ? "Edit Vehicle" : "Add Vehicle"}
        size="lg"
      >
        <VehicleFormDrawer
          vehicle={selectedVehicle}
          onClose={() => { setIsAddDrawerOpen(false); setSelectedVehicle(null); }}
        />
      </Drawer>

      <DemoNotice />
    </div>
  );
}

interface VehicleDetailDrawerProps {
  vehicle: Vehicle;
  canManage: boolean;
  onClose: () => void;
  onEdit: (_vehicle: Vehicle) => void;
}

function VehicleDetailDrawer({ vehicle, canManage, onClose, onEdit }: VehicleDetailDrawerProps) {
  const config = STATUS_CONFIG[vehicle.status];

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-navy-400">Vehicle ID</p>
          <p className="font-mono text-lg font-medium text-navy-50">{vehicle.code ?? vehicle.id}</p>
        </div>
        <Badge variant={config.variant}>{config.label}</Badge>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-1">
          <p className="text-xs text-navy-500 uppercase tracking-wider">Model</p>
          <p className="font-medium text-navy-50">{vehicle.model}</p>
        </div>
        <div className="space-y-1">
          <p className="text-xs text-navy-500 uppercase tracking-wider">Registration (Fictional)</p>
          <p className="font-mono font-medium text-navy-50">{vehicle.licensePlate}</p>
        </div>
        <div className="space-y-1">
          <p className="text-xs text-navy-500 uppercase tracking-wider">Assigned Hub (Synthetic Demo Location)</p>
          <div className="flex items-center gap-1.5 text-sm text-navy-300">
            <MapPin className="h-3.5 w-3.5" />
            {vehicle.hub}
          </div>
        </div>
        <div className="space-y-1">
          <p className="text-xs text-navy-500 uppercase tracking-wider">Rental Status</p>
          <p className="font-medium capitalize text-navy-50">{vehicle.rentalStatus === "none" ? "Not rented" : vehicle.rentalStatus}</p>
        </div>
        <div className="space-y-1">
          <p className="text-xs text-navy-500 uppercase tracking-wider">Maintenance Status</p>
          <p className="font-medium capitalize text-navy-50">{vehicle.maintenanceStatus === "none" ? "No open maintenance" : vehicle.maintenanceStatus.replace("_", " ")}</p>
        </div>
        <div className="space-y-1">
          <p className="text-xs text-navy-500 uppercase tracking-wider">Battery Level</p>
          <BatteryIndicator level={vehicle.batteryLevel} />
        </div>
        <div className="space-y-1">
          <p className="text-xs text-navy-500 uppercase tracking-wider">Last Inspection</p>
          <p className="font-medium text-navy-50">{formatDate(vehicle.lastInspection)}</p>
        </div>
        <div className="space-y-1">
          <p className="text-xs text-navy-500 uppercase tracking-wider">Next Service</p>
          <p className="font-medium text-navy-50">{formatDate(vehicle.nextServiceDate)}</p>
        </div>
        <div className="space-y-1">
          <p className="text-xs text-navy-500 uppercase tracking-wider">Total Mileage</p>
          <p className="font-mono font-medium text-navy-50">{formatNumber(vehicle.totalKm)} km</p>
        </div>
      </div>

      {vehicle.assignedRentalId && (
        <div className="space-y-1 p-4 rounded-lg bg-navy-800/50 border border-navy-700">
          <p className="text-xs text-navy-500 uppercase tracking-wider">Current Rental</p>
          <p className="font-mono font-medium text-navy-50">{vehicle.assignedRentalId}</p>
        </div>
      )}

      <div className="flex items-center justify-end gap-2 pt-4 border-t border-navy-800">
        <Button variant="secondary" onClick={onClose}>Close</Button>
        {canManage && (
          <Button variant="primary" onClick={() => { onClose(); setTimeout(() => onEdit(vehicle), 0); }}>
            <Edit className="h-4 w-4 mr-2" />
            Edit Vehicle
          </Button>
        )}
      </div>
    </div>
  );
}

interface VehicleFormDrawerProps {
  vehicle: Vehicle | null;
  onClose: () => void;
}

function VehicleFormDrawer({ vehicle, onClose }: VehicleFormDrawerProps) {
  const createVehicle = useCreateVehicle();
  const updateVehicle = useUpdateVehicle();
  const isSaving = createVehicle.isPending || updateVehicle.isPending;
  const [formError, setFormError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    model: vehicle?.model || "",
    licensePlate: vehicle?.licensePlate || "",
    status: (vehicle?.status === "offline" ? "offline" : "available") as "available" | "offline",
    hub: vehicle?.hub || HUB_DEFINITIONS[0].name,
    batteryLevel: vehicle?.batteryLevel ?? 100,
    lastInspection: vehicle?.lastInspection || new Date().toISOString().split("T")[0],
    totalKm: vehicle?.totalKm ?? 0,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const models = useMemo(() => Object.keys(MODEL_WEEKLY_REFERENCE), []);
  const hubs = useMemo(() => HUB_DEFINITIONS.map((hub) => hub.name), []);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.model) newErrors.model = "Model is required";
    if (!formData.licensePlate) newErrors.licensePlate = "License plate is required";
    if (!formData.hub) newErrors.hub = "Hub is required";
    if (formData.batteryLevel < 0 || formData.batteryLevel > 100) newErrors.batteryLevel = "Battery level must be between 0 and 100";
    if (formData.totalKm < 0) newErrors.totalKm = "Mileage cannot be negative";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    setFormError(null);
    try {
      if (vehicle) {
        const workflowManaged = vehicle.status === "rented" || vehicle.status === "maintenance";
        await updateVehicle.mutateAsync({
          vehicleId: vehicle.id,
          payload: {
            model: formData.model,
            licensePlate: formData.licensePlate,
            hub: formData.hub,
            batteryLevel: formData.batteryLevel,
            lastInspection: formData.lastInspection,
            totalKm: formData.totalKm,
            ...(workflowManaged || formData.status === vehicle.status
              ? {}
              : { status: formData.status }),
          },
        });
      } else {
        await createVehicle.mutateAsync({
          model: formData.model,
          licensePlate: formData.licensePlate,
          status: formData.status,
          hub: formData.hub,
          batteryLevel: formData.batteryLevel,
          lastInspection: formData.lastInspection,
          totalKm: formData.totalKm,
        });
      }
      onClose();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Unable to save vehicle");
    }
  };
  const workflowManaged = vehicle?.status === "rented" || vehicle?.status === "maintenance";

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="form-field">
          <label htmlFor="model" className="label">Model</label>
          <Select
            id="model"
            value={formData.model}
            onValueChange={(v) => setFormData((prev) => ({ ...prev, model: v }))}
            required
            error={errors.model}
          >
            {models.map((model) => (
              <option key={model} value={model}>{model}</option>
            ))}
          </Select>
          {errors.model && <p className="form-error">{errors.model}</p>}
        </div>
        <div className="form-field">
          <label htmlFor="licensePlate" className="label">Registration Number (Fictional)</label>
          <Input
            id="licensePlate"
            value={formData.licensePlate}
            onChange={(e) => setFormData((prev) => ({ ...prev, licensePlate: e.target.value.toUpperCase() }))}
            placeholder="WB-DMO-SV-0001"
            required
            error={errors.licensePlate}
          />
          {errors.licensePlate && <p className="form-error">{errors.licensePlate}</p>}
        </div>
        <div className="form-field">
          <label htmlFor="status" className="label">Status</label>
          <Select
            id="status"
            value={workflowManaged ? vehicle?.status : formData.status}
            onValueChange={(v) => setFormData((prev) => ({ ...prev, status: v as "available" | "offline" }))}
            error={errors.status}
            disabled={workflowManaged}
          >
            {workflowManaged ? (
              <option value={vehicle?.status}>{vehicle?.status}</option>
            ) : (
              <>
                <option value="available">Available</option>
                <option value="offline">Offline</option>
              </>
            )}
          </Select>
          {workflowManaged && (
            <p className="text-xs text-navy-500">Rented and maintenance statuses are changed by rental or maintenance workflow actions.</p>
          )}
        </div>
        <div className="form-field">
          <label htmlFor="hub" className="label">Demo Location (Synthetic)</label>
          <Select
            id="hub"
            value={formData.hub}
            onValueChange={(v) => setFormData((prev) => ({ ...prev, hub: v }))}
            required
            error={errors.hub}
          >
            {hubs.map((hub) => (
              <option key={hub} value={hub}>{hub}</option>
            ))}
          </Select>
          {errors.hub && <p className="form-error">{errors.hub}</p>}
        </div>
        <div className="form-field">
          <label htmlFor="batteryLevel" className="label">Battery Level (%)</label>
          <Input
            id="batteryLevel"
            type="number"
            min="0"
            max="100"
            value={formData.batteryLevel}
            onChange={(e) => setFormData((prev) => ({ ...prev, batteryLevel: Number(e.target.value) }))}
            error={errors.batteryLevel}
          />
          {errors.batteryLevel && <p className="form-error">{errors.batteryLevel}</p>}
        </div>
        <div className="form-field">
          <label htmlFor="lastInspection" className="label">Last Inspection</label>
          <Input
            id="lastInspection"
            type="date"
            value={formData.lastInspection}
            onChange={(e) => setFormData((prev) => ({ ...prev, lastInspection: e.target.value }))}
          />
        </div>
        <div className="form-field">
          <label htmlFor="totalKm" className="label">Total Mileage (km)</label>
          <Input
            id="totalKm"
            type="number"
            min="0"
            value={formData.totalKm}
            onChange={(e) => setFormData((prev) => ({ ...prev, totalKm: Number(e.target.value) }))}
            error={errors.totalKm}
          />
          {errors.totalKm && <p className="form-error">{errors.totalKm}</p>}
        </div>
      </div>

      {formError && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
          {formError}
        </div>
      )}

      <div className="flex items-center justify-end gap-2 pt-4 border-t border-navy-800">
        <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
        <Button type="submit" variant="primary" loading={isSaving}>
          {vehicle ? "Save Changes" : "Add Vehicle"}
        </Button>
      </div>
    </form>
  );
}