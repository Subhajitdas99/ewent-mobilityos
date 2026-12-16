export type VehicleStatus = "available" | "rented" | "maintenance" | "offline";
export type RentalStatus = "active" | "upcoming" | "completed" | "overdue";
export type MaintenanceStatus = "scheduled" | "in_progress" | "completed" | "overdue";
export type PaymentStatus = "paid" | "pending" | "failed" | "refunded";
export type RentalPlan = "hourly" | "daily" | "weekly" | "monthly";
export type MaintenanceType =
  | "battery_inspection"
  | "brake_inspection"
  | "tyre_inspection"
  | "electrical_inspection"
  | "general_servicing"
  | "safety_inspection";

export interface Vehicle {
  id: string;
  code?: string;
  model: string;
  licensePlate: string;
  status: VehicleStatus;
  hub: string;
  batteryLevel: number;
  lastInspection: string;
  nextServiceDate: string;
  totalKm: number;
  rentalStatus: "none" | "active" | "overdue" | "upcoming";
  maintenanceStatus: "none" | MaintenanceStatus;
  assignedRentalId?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface Rental {
  id: string;
  code?: string;
  bookingReference: string;
  customerId?: string;
  customerName: string;
  customerEmail: string;
  vehicleId: string;
  vehicleCode?: string;
  vehicleModel: string;
  plan: RentalPlan;
  status: RentalStatus;
  startDate: string;
  endDate: string;
  expectedReturn: string;
  actualReturn?: string | null;
  totalAmount: number;
  paymentStatus: PaymentStatus;
  hub: string;
  pickupLocation: string;
  returnLocation: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Customer {
  id: string;
  code?: string;
  name: string;
  email: string;
  phone: string;
  status: "active" | "inactive" | "blocked";
  totalRentals: number;
  totalSpent: number;
  lastRentalDate: string | null;
  joinedDate: string;
  licenseNumber: string;
  address: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface MaintenanceRecord {
  id: string;
  code?: string;
  vehicleId: string;
  vehicleCode?: string;
  vehicleModel: string;
  type: MaintenanceType;
  status: MaintenanceStatus;
  scheduledDate: string;
  completedDate?: string | null;
  cost: number;
  description: string;
  technician: string;
  hub: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Hub {
  id: string;
  name: string;
  location: string;
  vehicleCount: number;
  activeRentals: number;
  revenue: number;
  utilization: number;
  isSynthetic: boolean;
}

export interface KPIData {
  totalVehicles: number;
  availableVehicles: number;
  rentedVehicles: number;
  maintenanceVehicles: number;
  activeRentals: number;
  monthlyRevenue: number;
  utilizationRate: number;
  avgRentalDuration: number;
  activeDemoLocations: number;
  maintenanceDue: number;
}

export interface RevenueChartData {
  month: string;
  revenue: number;
  rentals: number;
}

export interface UtilizationChartData {
  date: string;
  utilization: number;
  available: number;
  rented: number;
}

export interface StatusDistributionData {
  status: string;
  count: number;
  color: string;
}

export interface ModelDistributionData {
  model: string;
  count: number;
  weeklyReferencePrice: number;
  color: string;
}

export interface HubPerformanceData {
  hub: string;
  vehicles: number;
  rentals: number;
  revenue: number;
  utilization: number;
}

export interface RentalPlanDistribution {
  plan: string;
  count: number;
  percentage: number;
  color?: string;
}

export interface MaintenanceTrendData {
  month: string;
  completed: number;
  scheduled: number;
  inProgress: number;
  overdue: number;
  cost: number;
}

export interface RentalDurationPoint {
  month: string;
  duration: number;
}

export interface ActivityItem {
  id: number;
  type: string;
  message: string;
  time: string;
  status: string;
}

export interface UpcomingReturn extends Rental {
  hoursUntilReturn: number;
}

export interface MaintenanceAlert extends MaintenanceRecord {
  urgency: string;
}

export interface DashboardOverview {
  kpis: KPIData;
  revenueChart: RevenueChartData[];
  utilizationChart: UtilizationChartData[];
  statusDistribution: StatusDistributionData[];
  modelDistribution: ModelDistributionData[];
  hubPerformance: HubPerformanceData[];
  rentalPlanDistribution: RentalPlanDistribution[];
  maintenanceTrends: MaintenanceTrendData[];
  rentalDurationTrend: RentalDurationPoint[];
  recentActivity: ActivityItem[];
  upcomingReturns: UpcomingReturn[];
  maintenanceAlerts: MaintenanceAlert[];
}

export interface VehicleListResponse {
  vehicles: Vehicle[];
  total: number;
  page: number;
  page_size: number;
}

export interface CustomerListResponse {
  customers: Customer[];
  total: number;
  page: number;
  page_size: number;
}

export interface RentalListResponse {
  rentals: Rental[];
  total: number;
  page: number;
  page_size: number;
}

export interface MaintenanceListResponse {
  maintenance: MaintenanceRecord[];
  total: number;
  page: number;
  page_size: number;
}

export interface VehicleCreatePayload {
  model: string;
  licensePlate: string;
  status: "available" | "offline";
  hub: string;
  batteryLevel: number;
  lastInspection: string;
  totalKm: number;
}

export interface VehicleUpdatePayload {
  model?: string;
  licensePlate?: string;
  status?: "available" | "offline";
  hub?: string;
  batteryLevel?: number;
  lastInspection?: string;
  nextServiceDate?: string;
  totalKm?: number;
}

export interface CustomerCreatePayload {
  name: string;
  email: string;
  phone: string;
  status: "active" | "inactive" | "blocked";
  licenseNumber: string;
  address: string;
}

export interface CustomerUpdatePayload {
  name?: string;
  email?: string;
  phone?: string;
  status?: "active" | "inactive" | "blocked";
  licenseNumber?: string;
  address?: string;
}

export interface RentalCreatePayload {
  customerId: string;
  vehicleId: string;
  plan: RentalPlan;
  startDate: string;
  endDate: string;
  pickupLocation?: string;
  returnLocation?: string;
  paymentStatus: PaymentStatus;
}

export interface MaintenanceCreatePayload {
  vehicleId: string;
  type: MaintenanceType;
  scheduledDate: string;
  cost: number;
  description: string;
  technician: string;
}
