import type {
  Vehicle,
  Rental,
  Customer,
  MaintenanceRecord,
  MaintenanceType,
  MaintenanceStatus,
  Hub,
  KPIData,
  RevenueChartData,
  UtilizationChartData,
  StatusDistributionData,
  ModelDistributionData,
  HubPerformanceData,
  RentalPlanDistribution,
  MaintenanceTrendData,
  VehicleStatus,
  RentalStatus,
  PaymentStatus,
  RentalPlan,
} from "../types/demo";

export const DEMO_NOTICE =
  "Independent Prototype — All operational records, customers, vehicles, locations and performance metrics are synthetic demonstration data. This platform is not affiliated with or connected to E-Went's internal systems.";

export const PRICING_NOTICE =
  "Weekly prices are publicly listed website reference prices, not verified internal tariffs. Monthly amounts and maintenance costs are illustrative synthetic demo pricing.";

const KOLKATA_TZ = "Asia/Kolkata";

export const MODEL_WEEKLY_REFERENCE: Record<string, number> = {
  Maki: 1260,
  Lightning: 1680,
  Marium: 1575,
};

const MODELS = Object.keys(MODEL_WEEKLY_REFERENCE);

export const HUB_DEFINITIONS = [
  { id: "hub-1", name: "Salt Lake Sector V", location: "Sector V, Bidhannagar, Kolkata", code: "SV" },
  { id: "hub-2", name: "New Town", location: "New Town, Kolkata", code: "NT" },
  { id: "hub-3", name: "Rajarhat", location: "Rajarhat, Kolkata", code: "RH" },
  { id: "hub-4", name: "Dum Dum", location: "Dum Dum, Kolkata", code: "DD" },
  { id: "hub-5", name: "Esplanade", location: "Esplanade, Kolkata", code: "ES" },
];

export const MAINTENANCE_TYPES: MaintenanceType[] = [
  "battery_inspection",
  "brake_inspection",
  "tyre_inspection",
  "electrical_inspection",
  "general_servicing",
  "safety_inspection",
];

export const MAINTENANCE_LABELS: Record<MaintenanceType, string> = {
  battery_inspection: "Battery inspection",
  brake_inspection: "Brake inspection",
  tyre_inspection: "Tyre inspection",
  electrical_inspection: "Electrical inspection",
  general_servicing: "General servicing",
  safety_inspection: "Safety inspection",
};

export const TECHNICIANS = [
  "Rohan Das",
  "Sujoy Ghosh",
  "Amitava Bose",
  "Priyanka Dutta",
  "Sourav Chatterjee",
  "Mitali Roy",
  "Arnab Sen",
  "Debjani Pal",
];

const CUSTOMER_FIRST_NAMES = [
  "Aarav", "Ananya", "Sourav", "Priya", "Rohit", "Moumita", "Kaushik", "Sneha",
  "Arindam", "Payel", "Debashis", "Rituparna", "Sayan", "Tanushree", "Abhijit", "Rupa",
  "Nikhil", "Madhumita", "Subhajit", "Rimi", "Partha", "Shreya", "Gautam", "Jhumpa",
  "Rahul", "Ipsita", "Bikash", "Sangita", "Anirban", "Lopamudra", "Sumit", "Deepa",
  "Tapan", "Sraboni", "Manas", "Ritika", "Pranab", "Aparna", "Kunal", "Tuli",
];

const CUSTOMER_LAST_NAMES = [
  "Bose", "Chatterjee", "Das", "Dutta", "Ghosh", "Mukherjee", "Roy", "Sen",
  "Saha", "Banerjee", "Mandal", "Basu", "Nandi", "Pal", "Kar", "Bhattacharya",
];

const KOLKATA_ADDRESS_AREAS = [
  "Salt Lake Sector V (synthetic demo address)",
  "New Town (synthetic demo address)",
  "Rajarhat (synthetic demo address)",
  "Dum Dum (synthetic demo address)",
  "Esplanade (synthetic demo address)",
  "Lake Town (synthetic demo address)",
  "Behala (synthetic demo address)",
  "Garia (synthetic demo address)",
];

function todayKolkata(): Date {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: KOLKATA_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const year = Number(parts.find((part) => part.type === "year")?.value);
  const month = Number(parts.find((part) => part.type === "month")?.value);
  const day = Number(parts.find((part) => part.type === "day")?.value);
  return new Date(Date.UTC(year, month - 1, day));
}

function dateOffset(days: number): string {
  const date = todayKolkata();
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function monthKeyOffset(monthsAgo: number): string {
  const today = todayKolkata();
  return new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - monthsAgo, 1))
    .toISOString()
    .slice(0, 7);
}

function monthLabel(key: string): string {
  return new Intl.DateTimeFormat("en-IN", { month: "short", timeZone: "UTC" }).format(
    new Date(`${key}-01T00:00:00Z`)
  );
}

const TODAY_IN_KOLKATA = todayKolkata();
const CURRENT_MONTH_KEY = TODAY_IN_KOLKATA.toISOString().slice(0, 7);

function vehicleStatusForIndex(index: number): VehicleStatus {
  const pattern: VehicleStatus[] = [
    "available",
    "available",
    "rented",
    "available",
    "maintenance",
    "available",
    "rented",
    "available",
    "available",
    "offline",
  ];
  return pattern[index % pattern.length];
}

const generatedVehicles: Vehicle[] = Array.from({ length: 150 }, (_, index) => {
  const model = MODELS[index % MODELS.length];
  const hub = HUB_DEFINITIONS[index % HUB_DEFINITIONS.length];
  const status = vehicleStatusForIndex(index);
  const inspectionOffset = -((index * 11) % 120 + 3);
  const batteryLevel =
    status === "maintenance"
      ? 20 + ((index * 7) % 45)
      : status === "rented"
        ? 45 + ((index * 13) % 50)
        : 55 + ((index * 9) % 45);

  return {
    id: `VLT-${String(index + 1).padStart(4, "0")}`,
    model,
    licensePlate: `WB-DMO-${hub.code}-${String(index + 1).padStart(4, "0")}`,
    status,
    hub: hub.name,
    batteryLevel,
    lastInspection: dateOffset(inspectionOffset),
    nextServiceDate: dateOffset(inspectionOffset + 90),
    totalKm: 1200 + ((index * 137) % 18000),
    rentalStatus: "none",
    maintenanceStatus: "none",
  };
});

const generatedCustomers: Customer[] = Array.from({ length: 40 }, (_, index) => {
  const firstName = CUSTOMER_FIRST_NAMES[index % CUSTOMER_FIRST_NAMES.length];
  const lastName = CUSTOMER_LAST_NAMES[(index * 5) % CUSTOMER_LAST_NAMES.length];
  const status: Customer["status"] = index % 13 === 0 ? "blocked" : index % 7 === 0 ? "inactive" : "active";

  return {
    id: `CUS-${String(index + 1).padStart(4, "0")}`,
    name: `${firstName} ${lastName}`,
    email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}${index + 1}@example.com`,
    phone: `+91 90000 ${String(index + 1).padStart(5, "0")}`,
    status,
    totalRentals: 0,
    totalSpent: 0,
    lastRentalDate: dateOffset(-((index * 3) % 30) - 1),
    joinedDate: dateOffset(-(180 + ((index * 17) % 500))),
    licenseNumber: `WB-DMO-DL-${String(index + 1).padStart(5, "0")}`,
    address: `${10 + index} ${KOLKATA_ADDRESS_AREAS[index % KOLKATA_ADDRESS_AREAS.length]}, Kolkata`,
  };
});

const plansForIndex = (index: number): RentalPlan => (index % 2 === 0 ? "weekly" : "monthly");
const durationForPlan = (plan: RentalPlan): number => (plan === "monthly" ? 30 : 7);
const amountForPlan = (plan: RentalPlan, model: string): number => {
  const weekly = MODEL_WEEKLY_REFERENCE[model] ?? MODEL_WEEKLY_REFERENCE.Maki;
  return plan === "monthly" ? weekly * 4 : weekly;
};

const hubIndexByName = new Map(HUB_DEFINITIONS.map((hub, index) => [hub.name, index]));

interface RentalInput {
  vehicle: Vehicle;
  plan: RentalPlan;
  status: RentalStatus;
  startOffset: number;
  endOffset: number;
  actualReturnOffset?: number;
  paymentStatus: PaymentStatus;
}

function buildRental(input: RentalInput, index: number): Rental {
  const { vehicle, plan, status, startOffset, endOffset, actualReturnOffset, paymentStatus } = input;
  const customer = generatedCustomers[(index * 7) % generatedCustomers.length];
  const startDate = dateOffset(startOffset);
  const endDate = dateOffset(endOffset);
  const hubIndex = hubIndexByName.get(vehicle.hub) ?? 0;
  const returnHub = HUB_DEFINITIONS[(hubIndex + 1) % HUB_DEFINITIONS.length];

  return {
    id: `RNT-${String(index + 1).padStart(4, "0")}`,
    bookingReference: `BKG-DEMO-${String(index + 1).padStart(4, "0")}`,
    customerName: customer.name,
    customerEmail: customer.email,
    vehicleId: vehicle.id,
    vehicleModel: vehicle.model,
    plan,
    status,
    startDate,
    endDate,
    expectedReturn: endDate,
    actualReturn: actualReturnOffset === undefined ? undefined : dateOffset(actualReturnOffset),
    totalAmount: amountForPlan(plan, vehicle.model),
    paymentStatus,
    hub: vehicle.hub,
    pickupLocation: vehicle.hub,
    returnLocation: returnHub.name,
  };
}

const rentedVehicles = generatedVehicles.filter((vehicle) => vehicle.status === "rented");
const availableVehicles = generatedVehicles.filter((vehicle) => vehicle.status === "available");

const rentalInputs: RentalInput[] = [];
const activeRentedVehicles = rentedVehicles.slice(0, 24);
const overdueRentedVehicles = rentedVehicles.slice(24, 30);

activeRentedVehicles.forEach((vehicle, index) => {
  const plan = plansForIndex(index);
  const duration = durationForPlan(plan);
  const endOffset = plan === "weekly" ? 1 + (index % 3) : 12 + (index % 9);
  rentalInputs.push({
    vehicle,
    plan,
    status: "active",
    startOffset: endOffset - duration,
    endOffset,
    paymentStatus: index % 5 === 0 ? "pending" : "paid",
  });
});

overdueRentedVehicles.forEach((vehicle, index) => {
  const plan = plansForIndex(index);
  const duration = durationForPlan(plan);
  const endOffset = -(2 + (index % 5));
  rentalInputs.push({
    vehicle,
    plan,
    status: "overdue",
    startOffset: endOffset - duration,
    endOffset,
    paymentStatus: index % 2 === 0 ? "pending" : "paid",
  });
});

availableVehicles.slice(0, 8).forEach((vehicle, index) => {
  const plan = plansForIndex(index);
  const duration = durationForPlan(plan);
  const startOffset = 1 + (index % 9);
  rentalInputs.push({
    vehicle,
    plan,
    status: "upcoming",
    startOffset,
    endOffset: startOffset + duration,
    paymentStatus: index % 4 === 0 ? "paid" : "pending",
  });
});

Array.from({ length: 60 }, (_, index) => {
  const vehicle = generatedVehicles[(index * 3 + 1) % generatedVehicles.length];
  const plan = plansForIndex(index);
  const duration = durationForPlan(plan);
  const endOffset = -(8 + ((index * 19) % 320));
  const startOffset = endOffset - duration;
  const actualReturnOffset = endOffset + (index % 3);
  const paymentStatus: PaymentStatus =
    index % 17 === 0 ? "refunded" : index % 13 === 0 ? "failed" : index % 11 === 0 ? "pending" : "paid";
  rentalInputs.push({
    vehicle,
    plan,
    status: "completed",
    startOffset,
    endOffset,
    actualReturnOffset,
    paymentStatus,
  });
});

const generatedRentals: Rental[] = rentalInputs.map((input, index) => buildRental(input, index));

generatedRentals.forEach((rental) => {
  if (rental.status === "active" || rental.status === "overdue") {
    const vehicle = generatedVehicles.find((item) => item.id === rental.vehicleId);
    if (vehicle) {
      vehicle.assignedRentalId = rental.id;
      vehicle.rentalStatus = rental.status;
    }
  }
});

generatedRentals
  .filter((rental) => rental.status === "upcoming")
  .forEach((rental) => {
    const vehicle = generatedVehicles.find((item) => item.id === rental.vehicleId);
    if (vehicle && vehicle.rentalStatus === "none") {
      vehicle.rentalStatus = "upcoming";
    }
  });

const customerStats = new Map<string, { totalRentals: number; totalSpent: number; lastRentalDate: string }>();
generatedRentals.forEach((rental) => {
  const key = rental.customerEmail;
  const existing = customerStats.get(key) ?? {
    totalRentals: 0,
    totalSpent: 0,
    lastRentalDate: rental.startDate,
  };
  existing.totalRentals += 1;
  existing.totalSpent += rental.totalAmount;
  if (rental.startDate > existing.lastRentalDate) {
    existing.lastRentalDate = rental.startDate;
  }
  customerStats.set(key, existing);
});

generatedCustomers.forEach((customer) => {
  const stats = customerStats.get(customer.email);
  if (stats) {
    customer.totalRentals = stats.totalRentals;
    customer.totalSpent = stats.totalSpent;
    customer.lastRentalDate = stats.lastRentalDate;
  }
});

interface MaintenanceInput {
  vehicle: Vehicle;
  type: MaintenanceType;
  status: MaintenanceStatus;
  scheduledOffset: number;
  completedOffset?: number;
}

const maintenanceInputs: MaintenanceInput[] = [];
const maintenanceVehicles = generatedVehicles.filter((vehicle) => vehicle.status === "maintenance");

maintenanceVehicles.forEach((vehicle, index) => {
  const type = MAINTENANCE_TYPES[index % MAINTENANCE_TYPES.length];
  const status: MaintenanceStatus = index % 3 === 2 ? "overdue" : "in_progress";
  maintenanceInputs.push({
    vehicle,
    type,
    status,
    scheduledOffset: status === "overdue" ? -(1 + (index % 7)) : -1 + (index % 2),
  });
});

Array.from({ length: 65 }, (_, index) => {
  const vehicle = generatedVehicles[(index * 5 + 2) % generatedVehicles.length];
  const type = MAINTENANCE_TYPES[(index + 2) % MAINTENANCE_TYPES.length];
  const completed = index % 2 === 0;
  if (completed) {
    const completedOffset = -(5 + ((index * 7) % 175));
    maintenanceInputs.push({
      vehicle,
      type,
      status: "completed",
      scheduledOffset: completedOffset - 1,
      completedOffset,
    });
  } else {
    maintenanceInputs.push({
      vehicle,
      type,
      status: "scheduled",
      scheduledOffset: 1 + ((index * 3) % 30),
    });
  }
});

const generatedMaintenance: MaintenanceRecord[] = maintenanceInputs.map((input, index) => {
  const hub = HUB_DEFINITIONS[hubIndexByName.get(input.vehicle.hub) ?? 0];
  return {
    id: `MNT-${String(index + 1).padStart(4, "0")}`,
    vehicleId: input.vehicle.id,
    vehicleModel: input.vehicle.model,
    type: input.type,
    status: input.status,
    scheduledDate: dateOffset(input.scheduledOffset),
    completedDate: input.completedOffset === undefined ? undefined : dateOffset(input.completedOffset),
    cost: 350 + ((index * 73) % 2000),
    description: `${MAINTENANCE_LABELS[input.type]} for ${input.vehicle.model} at ${hub.name} (synthetic demo)`,
    technician: TECHNICIANS[index % TECHNICIANS.length],
    hub: input.vehicle.hub,
  };
});

const maintenancePriority: Record<MaintenanceStatus, number> = {
  overdue: 4,
  in_progress: 3,
  scheduled: 2,
  completed: 1,
};

generatedMaintenance.forEach((record) => {
  const vehicle = generatedVehicles.find((item) => item.id === record.vehicleId);
  if (!vehicle) return;
  const current = vehicle.maintenanceStatus;
  if (
    current === "none" ||
    maintenancePriority[record.status] > maintenancePriority[current as MaintenanceStatus]
  ) {
    vehicle.maintenanceStatus = record.status;
  }
});

export const demoVehicles: Vehicle[] = generatedVehicles;
export const demoRentals: Rental[] = generatedRentals;
export const demoCustomers: Customer[] = generatedCustomers;
export const demoMaintenance: MaintenanceRecord[] = generatedMaintenance;

export const demoHubs: Hub[] = HUB_DEFINITIONS.map((definition) => {
  const hubVehicles = demoVehicles.filter((vehicle) => vehicle.hub === definition.name);
  const hubActiveRentals = demoRentals.filter(
    (rental) => rental.hub === definition.name && rental.status === "active"
  );
  const hubRevenue = demoRentals
    .filter((rental) => rental.hub === definition.name && rental.status !== "upcoming")
    .reduce((sum, rental) => sum + rental.totalAmount, 0);
  const rentedCount = hubVehicles.filter((vehicle) => vehicle.status === "rented").length;

  return {
    id: definition.id,
    name: definition.name,
    location: definition.location,
    vehicleCount: hubVehicles.length,
    activeRentals: hubActiveRentals.length,
    revenue: hubRevenue,
    utilization: hubVehicles.length === 0 ? 0 : Math.round((rentedCount / hubVehicles.length) * 100),
    isSynthetic: true,
  };
});

export const demoKPIs: KPIData = {
  totalVehicles: demoVehicles.length,
  availableVehicles: demoVehicles.filter((vehicle) => vehicle.status === "available").length,
  rentedVehicles: demoVehicles.filter((vehicle) => vehicle.status === "rented").length,
  maintenanceVehicles: demoVehicles.filter((vehicle) => vehicle.status === "maintenance").length,
  activeRentals: demoRentals.filter((rental) => rental.status === "active").length,
  monthlyRevenue: demoRentals
    .filter((rental) => rental.status === "completed" && rental.endDate.slice(0, 7) === CURRENT_MONTH_KEY)
    .reduce((sum, rental) => sum + rental.totalAmount, 0),
  utilizationRate:
    demoVehicles.length === 0
      ? 0
      : Math.round(
          (demoVehicles.filter((vehicle) => vehicle.status === "rented").length / demoVehicles.length) * 100
        ),
  avgRentalDuration:
    demoRentals.length === 0
      ? 0
      : Math.round(
          demoRentals.reduce((sum, rental) => {
            const days =
              (new Date(`${rental.endDate}T00:00:00Z`).getTime() -
                new Date(`${rental.startDate}T00:00:00Z`).getTime()) /
              (1000 * 60 * 60 * 24);
            return sum + days;
          }, 0) / demoRentals.length
        ),
  activeDemoLocations: demoHubs.length,
  maintenanceDue: demoMaintenance.filter((record) => record.status === "overdue").length,
};

export const demoRevenueChart: RevenueChartData[] = Array.from({ length: 12 }, (_, index) => {
  const key = monthKeyOffset(11 - index);
  const monthRentals = demoRentals.filter(
    (rental) => rental.status !== "upcoming" && rental.startDate.slice(0, 7) === key
  );
  return {
    month: monthLabel(key),
    revenue: monthRentals.reduce((sum, rental) => sum + rental.totalAmount, 0),
    rentals: monthRentals.length,
  };
});

export const demoUtilizationChart: UtilizationChartData[] = Array.from({ length: 12 }, (_, index) => {
  const key = monthKeyOffset(11 - index);
  const isCurrent = index === 11;
  const utilization = isCurrent
    ? demoKPIs.utilizationRate
    : Math.max(8, Math.min(92, demoKPIs.utilizationRate - 8 + ((index * 5) % 15)));
  const rented = Math.round((demoVehicles.length * utilization) / 100);
  const unavailable =
    demoVehicles.filter((vehicle) => vehicle.status === "maintenance" || vehicle.status === "offline").length;
  return {
    date: key,
    utilization,
    available: Math.max(0, demoVehicles.length - rented - unavailable),
    rented,
  };
});

export const demoStatusDistribution: StatusDistributionData[] = [
  { status: "Available", count: demoVehicles.filter((vehicle) => vehicle.status === "available").length, color: "#22c55e" },
  { status: "Rented", count: demoVehicles.filter((vehicle) => vehicle.status === "rented").length, color: "#3b82f6" },
  { status: "Maintenance", count: demoVehicles.filter((vehicle) => vehicle.status === "maintenance").length, color: "#f59e0b" },
  { status: "Offline", count: demoVehicles.filter((vehicle) => vehicle.status === "offline").length, color: "#6b7280" },
];

export const demoModelDistribution: ModelDistributionData[] = [
  { model: "Maki", color: "#3b82f6" },
  { model: "Lightning", color: "#22c55e" },
  { model: "Marium", color: "#f59e0b" },
].map((item) => ({
  ...item,
  count: demoVehicles.filter((vehicle) => vehicle.model === item.model).length,
  weeklyReferencePrice: MODEL_WEEKLY_REFERENCE[item.model],
}));

export const demoHubPerformance: HubPerformanceData[] = demoHubs.map((hub) => ({
  hub: hub.name,
  vehicles: hub.vehicleCount,
  rentals: hub.activeRentals,
  revenue: hub.revenue,
  utilization: hub.utilization,
}));

export const demoRentalPlanDistribution: RentalPlanDistribution[] = [
  { plan: "Weekly", key: "weekly", color: "#3b82f6" },
  { plan: "Monthly", key: "monthly", color: "#f59e0b" },
].map((item) => {
  const count = demoRentals.filter((rental) => rental.plan === item.key).length;
  return {
    plan: item.plan,
    count,
    color: item.color,
    percentage: demoRentals.length === 0 ? 0 : Math.round((count / demoRentals.length) * 100),
  };
});

export const demoMaintenanceTrends: MaintenanceTrendData[] = Array.from({ length: 6 }, (_, index) => {
  const key = monthKeyOffset(5 - index);
  const records = demoMaintenance.filter((record) => record.scheduledDate.slice(0, 7) === key);
  return {
    month: monthLabel(key),
    completed: records.filter((record) => record.status === "completed").length,
    scheduled: records.filter((record) => record.status === "scheduled").length,
    inProgress: records.filter((record) => record.status === "in_progress").length,
    overdue: records.filter((record) => record.status === "overdue").length,
    cost: records.reduce((sum, record) => sum + record.cost, 0),
  };
});

const firstActiveRental = demoRentals.find((rental) => rental.status === "active") ?? demoRentals[0];
const firstCompletedRental = demoRentals.find((rental) => rental.status === "completed") ?? demoRentals[0];
const firstCompletedMaintenance =
  demoMaintenance.find((record) => record.status === "completed") ?? demoMaintenance[0];
const firstOverdueMaintenance =
  demoMaintenance.find((record) => record.status === "overdue") ?? demoMaintenance[0];
const firstCustomer = demoCustomers[0];

export const recentActivity = [
  {
    id: 1,
    type: "rental_started",
    message: `Rental ${firstActiveRental.bookingReference} started for ${firstActiveRental.vehicleModel} at ${firstActiveRental.pickupLocation}`,
    time: "2 min ago",
    status: "info",
  },
  {
    id: 2,
    type: "vehicle_returned",
    message: `Vehicle ${firstCompletedRental.vehicleId} returned to ${firstCompletedRental.returnLocation}`,
    time: "15 min ago",
    status: "success",
  },
  {
    id: 3,
    type: "maintenance_completed",
    message: `${MAINTENANCE_LABELS[firstCompletedMaintenance.type]} completed for ${firstCompletedMaintenance.vehicleModel} (${firstCompletedMaintenance.vehicleId})`,
    time: "1 hour ago",
    status: "success",
  },
  {
    id: 4,
    type: "new_customer",
    message: `New customer registered: ${firstCustomer.name}`,
    time: "2 hours ago",
    status: "info",
  },
  {
    id: 5,
    type: "payment_received",
    message: `Payment received for rental ${firstCompletedRental.bookingReference} (₹${firstCompletedRental.totalAmount.toLocaleString("en-IN")})`,
    time: "3 hours ago",
    status: "success",
  },
  {
    id: 6,
    type: "maintenance_due",
    message: `${firstOverdueMaintenance.vehicleModel} (${firstOverdueMaintenance.vehicleId}) due for ${MAINTENANCE_LABELS[firstOverdueMaintenance.type].toLowerCase()} at ${firstOverdueMaintenance.hub}`,
    time: "4 hours ago",
    status: "warning",
  },
];

export const upcomingReturns = demoRentals
  .filter((rental) => rental.status === "active")
  .sort((a, b) => a.endDate.localeCompare(b.endDate))
  .slice(0, 5)
  .map((rental) => {
    const daysUntil = Math.max(
      1,
      Math.round(
        (new Date(`${rental.endDate}T00:00:00Z`).getTime() - TODAY_IN_KOLKATA.getTime()) /
          (1000 * 60 * 60 * 24)
      )
    );
    return { ...rental, hoursUntilReturn: daysUntil * 24 };
  });

export const maintenanceAlerts = demoMaintenance
  .filter((record) => record.status === "overdue" || record.status === "scheduled")
  .sort((a, b) => {
    if (a.status !== b.status) return a.status === "overdue" ? -1 : 1;
    return a.scheduledDate.localeCompare(b.scheduledDate);
  })
  .slice(0, 5)
  .map((record) => ({
    ...record,
    urgency: record.status === "overdue" ? "high" : "medium",
  }));
