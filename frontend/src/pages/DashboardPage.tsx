import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardDescription,
} from "../components/ui";
import { Button } from "../components/ui/Button";
import {
  Truck,
  Calendar,
  Wrench,
  DollarSign,
  TrendingUp,
  TrendingDown,
  Activity,
  Users,
  ChevronRight,
  Loader2,
  ArrowUpRight,
  Clock,
  MapPin,
  BarChart3,
} from "lucide-react";
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  Legend,
} from "recharts";
import { formatCurrency, formatCurrencyCompact, cn } from "../lib/utils";
import { Badge } from "../components/ui/Badge";
import { DemoNotice } from "../components/DemoNotice";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "../components/ui/Tabs";
import { useDashboardOverview } from "../hooks/useOperations";
import type { DashboardOverview } from "../types/demo";

function KPICard({
  label,
  value,
  icon: Icon,
  color,
  bg,
  trend,
  trendUp,
  description,
}: {
  label: string;
  value: string | number;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  bg: string;
  trend: string;
  trendUp: boolean;
  description: string;
}) {
  return (
    <Card className="kpi-card">
      <CardContent className="kpi-card-content">
        <div className="flex items-start justify-between">
          <div className="min-w-0 stat-card-info">
            <p className="stat-card-label">{label}</p>
            <p className="stat-card-value">{value}</p>
            <div className="stat-card-trend">
              {trendUp ? (
                <TrendingUp className="h-3 w-3 text-emerald-500" />
              ) : (
                <TrendingDown className="h-3 w-3 text-red-500" />
              )}
              <span className={cn("text-xs font-medium", trendUp ? "text-emerald-500" : "text-red-500")}>
                {trend}
              </span>
              <span className="text-xs text-navy-500">{description}</span>
            </div>
          </div>
          <div className={cn("stat-card-icon flex-shrink-0", bg)}>
            <Icon className={cn("h-6 w-6", color)} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function RevenueChart({ data }: { data: DashboardOverview["revenueChart"] }) {
  return (
    <Card className="chart-card">
      <CardHeader className="chart-card-header">
        <div>
          <CardTitle>Monthly Rental Revenue</CardTitle>
          <CardDescription>Revenue trend over the last 12 months</CardDescription>
        </div>
        <Badge variant="success">Synthetic demo data</Badge>
      </CardHeader>
      <CardContent>
        <div className="chart-container">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e2d4a" vertical={false} />
              <XAxis
                dataKey="month"
                tick={{ fill: "#627d98", fontSize: 12, fontFamily: "Inter" }}
                axisLine={{ stroke: "#1e2d4a" }}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: "#627d98", fontSize: 12, fontFamily: "Inter" }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(value) => formatCurrencyCompact(value)}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#0c1e35",
                  border: "1px solid #243b53",
                  borderRadius: "8px",
                  boxShadow: "0 4px 12px rgba(0,0,0,0.3)",
                  padding: "12px 16px",
                }}
                labelStyle={{ color: "#f0f4f8", fontWeight: 500 }}
                itemStyle={{ color: "#22c55e" }}
                formatter={(value: number) => [formatCurrency(value), "Revenue"]}
                labelFormatter={(label: string) => label}
              />
              <Area
                type="monotone"
                dataKey="revenue"
                stroke="#22c55e"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#revenueGradient)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

function UtilizationChart({ data }: { data: DashboardOverview["utilizationChart"] }) {
  return (
    <Card className="chart-card">
      <CardHeader className="chart-card-header">
        <div>
          <CardTitle>Fleet Utilization</CardTitle>
          <CardDescription>Vehicle availability vs rental rate</CardDescription>
        </div>
        <Badge variant="info">Synthetic demo</Badge>
      </CardHeader>
      <CardContent>
        <div className="chart-container">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e2d4a" vertical={false} />
              <XAxis
                dataKey="date"
                tick={{ fill: "#627d98", fontSize: 12, fontFamily: "Inter" }}
                axisLine={{ stroke: "#1e2d4a" }}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: "#627d98", fontSize: 12, fontFamily: "Inter" }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(value) => `${value}%`}
                domain={[0, 100]}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#0c1e35",
                  border: "1px solid #243b53",
                  borderRadius: "8px",
                  boxShadow: "0 4px 12px rgba(0,0,0,0.3)",
                  padding: "12px 16px",
                }}
                labelStyle={{ color: "#f0f4f8", fontWeight: 500 }}
                formatter={(value: number, name: string) => [`${value}${name === "utilization" ? "%" : ""}`, name === "utilization" ? "Utilization" : name]}
                labelFormatter={(label: string) => label}
              />
              <Legend
                wrapperStyle={{ paddingTop: "20px" }}
                formatter={(value: string) => {
                  const labels: Record<string, string> = {
                    utilization: "Utilization %",
                    available: "Available",
                    rented: "Rented",
                  };
                  return labels[value] || value;
                }}
              />
              <Line
                yAxisId="left"
                dataKey="utilization"
                stroke="#3b82f6"
                strokeWidth={2}
                dot={{ fill: "#3b82f6", strokeWidth: 2, r: 4 }}
                type="monotone"
                name="utilization"
              />
              <Line
                yAxisId="left"
                dataKey="available"
                stroke="#22c55e"
                strokeWidth={2}
                strokeDasharray="5 5"
                dot={false}
                type="monotone"
                name="available"
              />
              <Line
                yAxisId="left"
                dataKey="rented"
                stroke="#f59e0b"
                strokeWidth={2}
                strokeDasharray="5 5"
                dot={false}
                type="monotone"
                name="rented"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-4 flex items-center justify-center gap-6 text-sm">
          <div className="flex items-center gap-2">
            <div className="h-3 w-3 rounded-full bg-blue-500" />
            <span className="text-navy-300">Utilization %</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-3 w-3 rounded-full bg-emerald-500" />
            <span className="text-navy-300">Available</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-3 w-3 rounded-full bg-amber-500" />
            <span className="text-navy-300">Rented</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function StatusDistributionChart({ data }: { data: DashboardOverview["statusDistribution"] }) {
  return (
    <Card className="chart-card">
      <CardHeader className="chart-card-header">
        <div>
          <CardTitle>Vehicle Status Distribution</CardTitle>
          <CardDescription>Current fleet status breakdown</CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        <div className="h-72 flex items-center justify-center">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={100}
                paddingAngle={2}
                dataKey="count"
                nameKey="status"
                label={({ status, percent }) => `${status} ${(percent * 100).toFixed(0)}%`}
                labelLine={false}
              >
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: "#0c1e35",
                  border: "1px solid #243b53",
                  borderRadius: "8px",
                  boxShadow: "0 4px 12px rgba(0,0,0,0.3)",
                  padding: "12px 16px",
                }}
                formatter={(value: number) => [`${value} vehicles`, "Count"]}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-sm">
          {data.map((entry) => (
            <div key={entry.status} className="flex items-center gap-2">
              <div className="h-3 w-3 rounded-full" style={{ backgroundColor: entry.color }} />
              <span className="text-navy-300">{entry.status} ({entry.count})</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function HubPerformanceChart({ data }: { data: DashboardOverview["hubPerformance"] }) {
  return (
    <Card className="chart-card">
      <CardHeader className="chart-card-header">
        <div>
          <CardTitle>Hub Performance</CardTitle>
          <CardDescription>Revenue and utilization by location</CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        <div className="chart-container">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e2d4a" vertical={false} />
              <XAxis
                dataKey="hub"
                tick={{ fill: "#627d98", fontSize: 11, fontFamily: "Inter" }}
                axisLine={{ stroke: "#1e2d4a" }}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: "#627d98", fontSize: 12, fontFamily: "Inter" }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(value) => formatCurrencyCompact(value)}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#0c1e35",
                  border: "1px solid #243b53",
                  borderRadius: "8px",
                  boxShadow: "0 4px 12px rgba(0,0,0,0.3)",
                  padding: "12px 16px",
                }}
                formatter={(value: number) => [formatCurrency(value), "Revenue"]}
              />
              <Legend
                wrapperStyle={{ paddingTop: "20px" }}
                formatter={(value: string) => {
                  const labels: Record<string, string> = {
                    revenue: "Revenue",
                    utilization: "Utilization %",
                  };
                  return labels[value] || value;
                }}
              />
              <Bar dataKey="revenue" fill="#22c55e" radius={[4, 4, 0, 0]} name="revenue" />
              <Bar
                dataKey="utilization"
                fill="#3b82f6"
                radius={[4, 4, 0, 0]}
                name="utilization"
                yAxisId="right"
              />
              <YAxis
                yAxisId="right"
                orientation="right"
                tick={{ fill: "#627d98", fontSize: 12, fontFamily: "Inter" }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(value) => `${value}%`}
                domain={[0, 100]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

function RecentActivity({ data }: { data: DashboardOverview["recentActivity"] }) {
  return (
    <Card className="chart-card">
      <CardHeader className="chart-card-header">
        <div>
          <CardTitle>Recent Activity</CardTitle>
          <CardDescription>Latest operations across the platform</CardDescription>
        </div>
        <Button variant="ghost" size="sm">
          <ChevronRight className="h-4 w-4" />
          View All
        </Button>
      </CardHeader>
      <CardContent>
        <div className="data-list">
          {data.map((activity) => (
            <div
              key={activity.id}
              className="data-list-item"
            >
              <div
                className={cn(
                  "data-list-item-icon",
                  activity.status === "success" && "bg-emerald-500/20 text-emerald-500",
                  activity.status === "warning" && "bg-amber-500/20 text-amber-500",
                  activity.status === "info" && "bg-blue-500/20 text-blue-500"
                )}
              >
                {activity.type === "rental_started" && <Activity className="h-4 w-4" />}
                {activity.type === "vehicle_returned" && <Truck className="h-4 w-4" />}
                {activity.type === "maintenance_completed" && <Wrench className="h-4 w-4" />}
                {activity.type === "new_customer" && <Users className="h-4 w-4" />}
                {activity.type === "payment_received" && <DollarSign className="h-4 w-4" />}
                {activity.type === "maintenance_due" && <Wrench className="h-4 w-4" />}
              </div>
              <div className="data-list-item-content">
                <p className="data-list-item-title">{activity.message}</p>
                <p className="data-list-item-meta">{activity.time}</p>
              </div>
              {activity.status === "warning" && (
                <Badge variant="warning" size="sm">Attention</Badge>
              )}
              {activity.status === "success" && (
                <Badge variant="success" size="sm">Completed</Badge>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function UpcomingReturns({ data }: { data: DashboardOverview["upcomingReturns"] }) {
  return (
    <Card className="chart-card">
      <CardHeader className="chart-card-header">
        <div>
          <CardTitle>Upcoming Returns</CardTitle>
          <CardDescription>Vehicles expected back in the next 48 hours</CardDescription>
        </div>
        <Button variant="ghost" size="sm">
          <ChevronRight className="h-4 w-4" />
          View All
        </Button>
      </CardHeader>
      <CardContent>
        <div className="data-list">
          {data.slice(0, 5).map((rental) => (
            <div
              key={rental.id}
              className="data-list-item"
            >
              <div className="data-list-item-icon bg-navy-800 text-navy-400">
                <Truck className="h-5 w-5" />
              </div>
              <div className="data-list-item-content">
                <p className="data-list-item-title">{rental.vehicleModel}</p>
                <p className="data-list-item-meta">{rental.vehicleCode ?? rental.vehicleId} • {rental.customerName}</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="info" size="sm">
                  <Clock className="h-3 w-3 mr-1" />
                  In {rental.hoursUntilReturn}h
                </Badge>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function MaintenanceAlerts({ data }: { data: DashboardOverview["maintenanceAlerts"] }) {
  return (
    <Card className="chart-card">
      <CardHeader className="chart-card-header">
        <div>
          <CardTitle>Maintenance Alerts</CardTitle>
          <CardDescription>Vehicles requiring attention</CardDescription>
        </div>
        <Button variant="ghost" size="sm">
          <ChevronRight className="h-4 w-4" />
          View All
        </Button>
      </CardHeader>
      <CardContent>
        <div className="data-list">
          {data.slice(0, 5).map((alert) => (
            <div
              key={alert.id}
              className="data-list-item"
            >
              <div
                className={cn(
                  "data-list-item-icon",
                  alert.urgency === "high" && "bg-red-500/20 text-red-500",
                  alert.urgency === "medium" && "bg-amber-500/20 text-amber-500"
                )}
              >
                <Wrench className="h-5 w-5" />
              </div>
              <div className="data-list-item-content">
                <p className="data-list-item-title">{alert.vehicleModel}</p>
                <p className="data-list-item-meta">{alert.type} • {alert.hub}</p>
              </div>
              <Badge variant={alert.urgency === "high" ? "danger" : "warning"} size="sm">
                {alert.urgency === "high" ? "Overdue" : "Due Soon"}
              </Badge>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function FleetStatusOverview({ kpis }: { kpis: DashboardOverview["kpis"] }) {
  const totalVehicles = kpis.totalVehicles;
  const availablePct = totalVehicles > 0 ? Math.round((kpis.availableVehicles / totalVehicles) * 100) : 0;
  const rentedPct = totalVehicles > 0 ? Math.round((kpis.rentedVehicles / totalVehicles) * 100) : 0;
  const maintenancePct = totalVehicles > 0 ? Math.round((kpis.maintenanceVehicles / totalVehicles) * 100) : 0;
  const offlinePct = 100 - availablePct - rentedPct - maintenancePct;

  return (
    <Card className="chart-card">
      <CardHeader className="chart-card-header">
        <CardTitle>Fleet Status Overview</CardTitle>
        <CardDescription>Synthetic fleet composition</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-navy-300">Available</span>
              <span className="text-sm font-medium text-emerald-400">{availablePct}%</span>
            </div>
            <div className="h-2 bg-navy-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                style={{ width: `${availablePct}%` }}
              />
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-navy-300">Rented</span>
              <span className="text-sm font-medium text-blue-400">{rentedPct}%</span>
            </div>
            <div className="h-2 bg-navy-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-500 rounded-full transition-all duration-500"
                style={{ width: `${rentedPct}%` }}
              />
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-navy-300">Maintenance</span>
              <span className="text-sm font-medium text-amber-400">{maintenancePct}%</span>
            </div>
            <div className="h-2 bg-navy-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-amber-500 rounded-full transition-all duration-500"
                style={{ width: `${maintenancePct}%` }}
              />
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-navy-300">Offline</span>
              <span className="text-sm font-medium text-slate-400">{offlinePct}%</span>
            </div>
            <div className="h-2 bg-navy-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-slate-500 rounded-full transition-all duration-500"
                style={{ width: `${offlinePct}%` }}
              />
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function QuickStats({ kpis }: { kpis: DashboardOverview["kpis"] }) {
  return (
    <div className="grid gap-4 md:grid-cols-4">
      <Card className="stat-card">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="stat-card-label">Avg. Rental Duration</p>
              <p className="stat-card-value">{kpis.avgRentalDuration} days</p>
            </div>
            <div className="h-12 w-12 rounded-xl bg-blue-500/10 flex items-center justify-center">
              <Clock className="h-6 w-6 text-blue-500" />
            </div>
          </div>
        </CardContent>
      </Card>
      <Card className="stat-card">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="stat-card-label">Utilization Rate</p>
              <p className="stat-card-value">{kpis.utilizationRate}%</p>
            </div>
            <div className="h-12 w-12 rounded-xl bg-emerald-500/10 flex items-center justify-center">
              <BarChart3 className="h-6 w-6 text-emerald-500" />
            </div>
          </div>
        </CardContent>
      </Card>
      <Card className="stat-card">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="stat-card-label">Active Demo Locations</p>
              <p className="stat-card-value">{kpis.activeDemoLocations}</p>
            </div>
            <div className="h-12 w-12 rounded-xl bg-accent-500/10 flex items-center justify-center">
              <MapPin className="h-6 w-6 text-accent-500" />
            </div>
          </div>
        </CardContent>
      </Card>
      <Card className="stat-card">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="stat-card-label">Maintenance Due</p>
              <p className="stat-card-value">{kpis.maintenanceDue}</p>
            </div>
            <div className="h-12 w-12 rounded-xl bg-amber-500/10 flex items-center justify-center">
              <Wrench className="h-6 w-6 text-amber-500" />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export function DashboardPage() {
  const { data: overview, isLoading, isError, error } = useDashboardOverview();

  if (isLoading) {
    return (
      <div className="section animate-in">
        <div className="page-header">
          <div>
            <h1 className="page-title">Dashboard</h1>
            <p className="page-subtitle">Executive overview of mobility operations</p>
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {[...Array(6)].map((_, i) => (
            <Card key={i} className="kpi-card">
              <CardContent className="kpi-card-content">
                <div className="animate-pulse space-y-2">
                  <div className="h-4 w-24 bg-navy-800 rounded" />
                  <div className="h-8 w-32 bg-navy-800 rounded" />
                  <div className="h-4 w-20 bg-navy-800 rounded" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (isError || !overview) {
    return (
      <div className="section animate-in">
        <div className="page-header">
          <div>
            <h1 className="page-title">Dashboard</h1>
            <p className="page-subtitle">Executive overview of mobility operations</p>
          </div>
        </div>
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-6 text-center">
          <p className="text-red-300">Unable to load dashboard: {error instanceof Error ? error.message : "Unknown error"}</p>
        </div>
      </div>
    );
  }

  const kpis = overview.kpis;
  const kpiCards = [
    {
      label: "Total Vehicles",
      value: kpis.totalVehicles,
      icon: Truck,
      color: "text-blue-500",
      bg: "bg-blue-500/10",
      trend: `${kpis.totalVehicles} vehicles`,
      trendUp: true,
      description: "Fleet size",
    },
    {
      label: "Available",
      value: kpis.availableVehicles,
      icon: Truck,
      color: "text-emerald-500",
      bg: "bg-emerald-500/10",
      trend: `${kpis.availableVehicles} ready`,
      trendUp: true,
      description: "For rental",
    },
    {
      label: "Currently Rented",
      value: kpis.rentedVehicles,
      icon: Calendar,
      color: "text-accent-500",
      bg: "bg-accent-500/10",
      trend: `${kpis.rentedVehicles} active`,
      trendUp: false,
      description: "On rental",
    },
    {
      label: "Under Maintenance",
      value: kpis.maintenanceVehicles,
      icon: Wrench,
      color: "text-amber-500",
      bg: "bg-amber-500/10",
      trend: `${kpis.maintenanceVehicles} in shop`,
      trendUp: false,
      description: "Being serviced",
    },
    {
      label: "Active Rentals",
      value: kpis.activeRentals,
      icon: Activity,
      color: "text-blue-500",
      bg: "bg-blue-500/10",
      trend: `${kpis.activeRentals} ongoing`,
      trendUp: true,
      description: "Currently rented",
    },
    {
      label: "Monthly Revenue",
      value: formatCurrency(kpis.monthlyRevenue),
      icon: DollarSign,
      color: "text-emerald-500",
      bg: "bg-emerald-500/10",
      trend: `₹${kpis.monthlyRevenue.toLocaleString("en-IN")}`,
      trendUp: true,
      description: "Synthetic demo",
    },
  ];
  return (
    <div className="section animate-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Executive overview of mobility operations</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm">
            <Loader2 className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Button variant="primary" size="sm">
            <ArrowUpRight className="h-4 w-4 mr-2" />
            Export Report
          </Button>
        </div>
      </div>

      <div className="section-header">
        <div>
          <h2 className="section-title">Key Metrics</h2>
          <p className="section-description">Synthetic fleet and revenue indicators</p>
        </div>
      </div>

      <div className="grid-kpi">
        {kpiCards.map((kpi, index) => (
          <KPICard key={index} {...kpi} />
        ))}
      </div>

      <QuickStats kpis={overview.kpis} />

      <div className="section-header">
        <div>
          <h2 className="section-title">Charts & Analytics</h2>
          <p className="section-description">Visual insights into fleet performance</p>
        </div>
      </div>

      <Tabs defaultValue="revenue" className="space-y-4">
        <TabsList className="grid w-full grid-cols-4 bg-navy-800/50 p-1 rounded-lg">
          <TabsTrigger value="revenue">Revenue Trend</TabsTrigger>
          <TabsTrigger value="utilization">Utilization</TabsTrigger>
          <TabsTrigger value="status">Status Distribution</TabsTrigger>
          <TabsTrigger value="hubs">Hub Performance</TabsTrigger>
        </TabsList>

        <TabsContent value="revenue">
          <RevenueChart data={overview.revenueChart} />
        </TabsContent>
        <TabsContent value="utilization">
          <UtilizationChart data={overview.utilizationChart} />
        </TabsContent>
        <TabsContent value="status">
          <div className="grid gap-4 lg:grid-cols-2">
            <StatusDistributionChart data={overview.statusDistribution} />
            <FleetStatusOverview kpis={overview.kpis} />
          </div>
        </TabsContent>
        <TabsContent value="hubs">
          <HubPerformanceChart data={overview.hubPerformance} />
        </TabsContent>
      </Tabs>

      <div className="section-header">
        <div>
          <h2 className="section-title">Operational Overview</h2>
          <p className="section-description">Current fleet operations and alerts</p>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <RecentActivity data={overview.recentActivity} />
        <UpcomingReturns data={overview.upcomingReturns} />
        <MaintenanceAlerts data={overview.maintenanceAlerts} />
      </div>

      <DemoNotice showPricingNotice />
    </div>
  );
}