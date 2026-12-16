import { useState } from "react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardDescription,
} from "../components/ui";
import { Button } from "../components/ui/Button";
import { Select } from "../components/ui/Select";
import { Badge } from "../components/ui/Badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "../components/ui/Tabs";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "../components/ui/Table";
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { formatNumber, formatCurrency, formatCurrencyCompact } from "../lib/utils";
import { DemoNotice } from "../components/DemoNotice";
import {
  TrendingUp,
  DollarSign,
  Clock,
  Truck,
  MapPin,
  Calendar,
  Download,
  Wrench,
} from "lucide-react";
import { useDashboardOverview } from "../hooks/useOperations";
import type {
  DashboardOverview,
  RevenueChartData,
  UtilizationChartData,
  MaintenanceTrendData,
} from "../types/demo";

const dateRanges = [
  { value: "month", label: "Last 30 Days" },
  { value: "quarter", label: "Last Quarter" },
  { value: "year", label: "Last Year" },
  { value: "all", label: "All Time" },
] as const;

const analyticsTabs = [
  { value: "revenue", label: "Revenue", icon: DollarSign },
  { value: "utilization", label: "Utilization", icon: TrendingUp },
  { value: "fleet", label: "Fleet", icon: Truck },
  { value: "rentals", label: "Rentals", icon: Calendar },
  { value: "hubs", label: "Hubs", icon: MapPin },
  { value: "maintenance", label: "Maintenance", icon: Wrench },
] as const;

function RevenueAnalytics({
  data,
  rentalPlanDistribution,
  hubPerformance,
}: {
  data: RevenueChartData[];
  rentalPlanDistribution: DashboardOverview["rentalPlanDistribution"];
  hubPerformance: DashboardOverview["hubPerformance"];
}) {
  return (
    <Tabs defaultValue="revenue" className="space-y-6">
      <TabsList className="grid w-full grid-cols-3 bg-navy-800/50 p-1 rounded-lg">
        <TabsTrigger value="revenue">Revenue Trend</TabsTrigger>
        <TabsTrigger value="plan">Revenue by Plan</TabsTrigger>
        <TabsTrigger value="hub">Revenue by Hub</TabsTrigger>
      </TabsList>

      <TabsContent value="revenue">
        <Card className="chart-card">
          <CardHeader className="chart-card-header">
            <div>
              <CardTitle>Monthly Revenue Trend</CardTitle>
              <CardDescription>Revenue progression over time</CardDescription>
            </div>
            <Badge variant="success">Synthetic demo</Badge>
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
                    dot={{ r: 3 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="plan">
        <Card className="chart-card">
          <CardHeader className="chart-card-header">
            <CardTitle>Revenue by Rental Plan</CardTitle>
            <CardDescription>Distribution across rental plan types</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="chart-container">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={rentalPlanDistribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={2}
                    dataKey="percentage"
                    nameKey="plan"
                    label={({ plan, percent }) => `${plan} ${(percent).toFixed(0)}%`}
                    labelLine={false}
                  >
                    {rentalPlanDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color || ["#3b82f6", "#22c55e", "#14b8a6", "#f59e0b"][index]} />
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
                    formatter={(value: number) => [`${value}%`, "Revenue Share"]}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-sm">
              {rentalPlanDistribution.map((entry) => (
                <div key={entry.plan} className="flex items-center gap-2">
                  <div
                    className="h-3 w-3 rounded-full"
                    style={{ backgroundColor: entry.color || ["#3b82f6", "#22c55e", "#14b8a6", "#f59e0b"][rentalPlanDistribution.indexOf(entry)] }}
                  />
                  <span className="text-navy-300">{entry.plan} ({entry.percentage}%)</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="hub">
        <Card className="chart-card">
          <CardHeader className="chart-card-header">
            <CardTitle>Revenue by Hub</CardTitle>
            <CardDescription>Revenue comparison across locations</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="chart-container">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={hubPerformance} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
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
                  <Bar dataKey="revenue" fill="#22c55e" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );
}

function UtilizationAnalytics({
  data,
  statusDistribution,
}: {
  data: UtilizationChartData[];
  statusDistribution: DashboardOverview["statusDistribution"];
}) {
  return (
    <Tabs defaultValue="utilization" className="space-y-6">
      <TabsList className="grid w-full grid-cols-3 bg-navy-800/50 p-1 rounded-lg">
        <TabsTrigger value="utilization">Utilization Trend</TabsTrigger>
        <TabsTrigger value="availability">Availability</TabsTrigger>
        <TabsTrigger value="distribution">Status Distribution</TabsTrigger>
      </TabsList>

      <TabsContent value="utilization">
        <Card className="chart-card">
          <CardHeader className="chart-card-header">
            <div>
              <CardTitle>Fleet Utilization Trend</CardTitle>
              <CardDescription>Vehicle availability vs rental rate over time</CardDescription>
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
      </TabsContent>

      <TabsContent value="availability">
        <Card className="chart-card">
          <CardHeader className="chart-card-header">
            <CardTitle>Availability Analysis</CardTitle>
            <CardDescription>Available vs rented vehicles over time</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="chart-container">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="availableGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="rentedGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                    </linearGradient>
                  </defs>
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
                    tickFormatter={(value) => formatNumber(value)}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0c1e35",
                      border: "1px solid #243b53",
                      borderRadius: "8px",
                      boxShadow: "0 4px 12px rgba(0,0,0,0.3)",
                      padding: "12px 16px",
                    }}
                    formatter={(value: number, name: string) => [formatNumber(value), name === "available" ? "Available" : "Rented"]}
                    labelFormatter={(label: string) => label}
                  />
                  <Area
                    type="monotone"
                    dataKey="available"
                    stroke="#22c55e"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#availableGradient)"
                    name="available"
                  />
                  <Area
                    type="monotone"
                    dataKey="rented"
                    stroke="#f59e0b"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#rentedGradient)"
                    name="rented"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="distribution">
        <Card className="chart-card">
          <CardHeader className="chart-card-header">
            <CardTitle>Vehicle Status Distribution</CardTitle>
            <CardDescription>Current fleet status breakdown</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-72 flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusDistribution}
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
                    {statusDistribution.map((entry, index) => (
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
              {statusDistribution.map((entry) => (
                <div key={entry.status} className="flex items-center gap-2">
                  <div className="h-3 w-3 rounded-full" style={{ backgroundColor: entry.color }} />
                  <span className="text-navy-300">{entry.status} ({entry.count})</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );
}

function FleetAnalytics({
  hubPerformance,
  modelDistribution,
}: {
  hubPerformance: DashboardOverview["hubPerformance"];
  modelDistribution: DashboardOverview["modelDistribution"];
}) {
  return (
    <Tabs defaultValue="performance" className="space-y-6">
      <TabsList className="grid w-full grid-cols-4 bg-navy-800/50 p-1 rounded-lg">
        <TabsTrigger value="performance">Hub Performance</TabsTrigger>
        <TabsTrigger value="vehicles">Vehicle Metrics</TabsTrigger>
        <TabsTrigger value="models">Model Distribution</TabsTrigger>
        <TabsTrigger value="age">Fleet Age</TabsTrigger>
      </TabsList>

      <TabsContent value="performance">
        <Card className="chart-card">
          <CardHeader className="chart-card-header">
            <CardTitle>Hub Performance Comparison</CardTitle>
            <CardDescription>Revenue and utilization by location</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="chart-container">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={hubPerformance} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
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
                  <YAxis
                    yAxisId="right"
                    orientation="right"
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
                    formatter={(value: number, name: string) => {
                      if (name === "revenue") return [formatCurrency(value), "Revenue"];
                      if (name === "utilization") return [`${value}%`, "Utilization"];
                      return [value, name];
                    }}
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
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="vehicles">
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="chart-card">
            <CardHeader className="chart-card-header">
              <CardTitle>Vehicles per Hub</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="chart-container">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={hubPerformance} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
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
                      tickFormatter={(value) => formatNumber(value)}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#0c1e35",
                        border: "1px solid #243b53",
                        borderRadius: "8px",
                        boxShadow: "0 4px 12px rgba(0,0,0,0.3)",
                      }}
                      formatter={(value: number) => [formatNumber(value), "Vehicles"]}
                    />
                    <Bar dataKey="vehicles" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card className="chart-card">
            <CardHeader className="chart-card-header">
              <CardTitle>Active Rentals per Hub</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="chart-container">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={hubPerformance} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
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
                      tickFormatter={(value) => formatNumber(value)}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#0c1e35",
                        border: "1px solid #243b53",
                        borderRadius: "8px",
                        boxShadow: "0 4px 12px rgba(0,0,0,0.3)",
                      }}
                      formatter={(value: number) => [formatNumber(value), "Active Rentals"]}
                    />
                    <Bar dataKey="rentals" fill="#14b8a6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>
      </TabsContent>

      <TabsContent value="models">
        <Card className="chart-card">
          <CardHeader className="chart-card-header">
            <div>
              <CardTitle>Vehicle Model Distribution</CardTitle>
              <CardDescription>Synthetic fleet mix across E-Went model names with website reference weekly pricing</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <div className="chart-container">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={modelDistribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={2}
                    dataKey="count"
                    nameKey="model"
                    label={({ model, percent }) => `${model} ${(percent * 100).toFixed(0)}%`}
                    labelLine={false}
                  >
                    {modelDistribution.map((entry) => (
                      <Cell key={entry.model} fill={entry.color} />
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
                    formatter={(value: number, name: string) => [`${formatNumber(value)} vehicles`, name]}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-sm">
              {modelDistribution.map((entry) => (
                <div key={entry.model} className="flex items-center gap-2">
                  <div className="h-3 w-3 rounded-full" style={{ backgroundColor: entry.color }} />
                  <span className="text-navy-300">
                    {entry.model} ({entry.count} vehicles, {formatCurrency(entry.weeklyReferencePrice)}/week website reference)
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="age">
        <Card className="chart-card">
          <CardHeader className="chart-card-header">
            <CardTitle>Fleet Age Distribution</CardTitle>
            <CardDescription>Synthetic vehicle age analysis (demo data)</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="chart-container">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={[
                    { range: "0-1 yr", count: 62 },
                    { range: "1-2 yr", count: 42 },
                    { range: "2-3 yr", count: 24 },
                    { range: "3-4 yr", count: 12 },
                    { range: "4-5 yr", count: 7 },
                    { range: "5+ yr", count: 3 },
                  ]}
                  margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e2d4a" vertical={false} />
                  <XAxis
                    dataKey="range"
                    tick={{ fill: "#627d98", fontSize: 11, fontFamily: "Inter" }}
                    axisLine={{ stroke: "#1e2d4a" }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: "#627d98", fontSize: 12, fontFamily: "Inter" }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(value) => formatNumber(value)}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0c1e35",
                      border: "1px solid #243b53",
                      borderRadius: "8px",
                      boxShadow: "0 4px 12px rgba(0,0,0,0.3)",
                    }}
                    formatter={(value: number) => [formatNumber(value), "Vehicles"]}
                  />
                  <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );
}

function RentalsAnalytics({
  data,
  rentalPlanDistribution,
}: {
  data: RevenueChartData[];
  rentalPlanDistribution: DashboardOverview["rentalPlanDistribution"];
}) {
  return (
    <Tabs defaultValue="performance" className="space-y-6">
      <TabsList className="grid w-full grid-cols-3 bg-navy-800/50 p-1 rounded-lg">
        <TabsTrigger value="performance">Rental Performance</TabsTrigger>
        <TabsTrigger value="duration">Duration Analysis</TabsTrigger>
        <TabsTrigger value="plans">Plan Distribution</TabsTrigger>
      </TabsList>

      <TabsContent value="performance">
        <Card className="chart-card">
          <CardHeader className="chart-card-header">
            <CardTitle>Rental Performance</CardTitle>
            <CardDescription>Monthly rental volume trends</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="chart-container">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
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
                    tickFormatter={(value) => formatNumber(value)}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0c1e35",
                      border: "1px solid #243b53",
                      borderRadius: "8px",
                      boxShadow: "0 4px 12px rgba(0,0,0,0.3)",
                    }}
                    formatter={(value: number) => [formatNumber(value), "Rentals"]}
                  />
                  <Bar dataKey="rentals" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="duration">
        <Card className="chart-card">
          <CardHeader className="chart-card-header">
            <CardTitle>Average Rental Duration</CardTitle>
            <CardDescription>Trend of rental duration over time</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="chart-container">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={[
                    { month: "Jan", duration: 3.2 },
                    { month: "Feb", duration: 2.8 },
                    { month: "Mar", duration: 3.5 },
                    { month: "Apr", duration: 3.1 },
                    { month: "May", duration: 3.8 },
                    { month: "Jun", duration: 4.2 },
                    { month: "Jul", duration: 4.5 },
                    { month: "Aug", duration: 4.3 },
                    { month: "Sep", duration: 3.7 },
                    { month: "Oct", duration: 3.4 },
                    { month: "Nov", duration: 3.0 },
                    { month: "Dec", duration: 3.6 },
                  ]}
                  margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
                >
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
                    tickFormatter={(value) => `${value} days`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0c1e35",
                      border: "1px solid #243b53",
                      borderRadius: "8px",
                      boxShadow: "0 4px 12px rgba(0,0,0,0.3)",
                    }}
                    formatter={(value: number) => [`${value} days`, "Avg Duration"]}
                  />
                  <Line
                    dataKey="duration"
                    stroke="#f59e0b"
                    strokeWidth={2}
                    dot={{ fill: "#f59e0b", strokeWidth: 2, r: 4 }}
                    type="monotone"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="plans">
        <Card className="chart-card">
          <CardHeader className="chart-card-header">
            <CardTitle>Rental Plan Distribution</CardTitle>
            <CardDescription>Revenue share by rental plan type</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="chart-container">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={rentalPlanDistribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={2}
                    dataKey="percentage"
                    nameKey="plan"
                    label={({ plan, percent }) => `${plan} ${(percent).toFixed(0)}%`}
                    labelLine={false}
                  >
                    {rentalPlanDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color || ["#3b82f6", "#22c55e", "#14b8a6", "#f59e0b"][index]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0c1e35",
                      border: "1px solid #243b53",
                      borderRadius: "8px",
                      boxShadow: "0 4px 12px rgba(0,0,0,0.3)",
                    }}
                    formatter={(value: number) => [`${value}%`, "Share"]}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-sm">
              {rentalPlanDistribution.map((entry) => (
                <div key={entry.plan} className="flex items-center gap-2">
                  <div
                    className="h-3 w-3 rounded-full"
                    style={{ backgroundColor: entry.color || ["#3b82f6", "#22c55e", "#14b8a6", "#f59e0b"][rentalPlanDistribution.indexOf(entry)] }}
                  />
                  <span className="text-navy-300">{entry.plan} ({entry.percentage}%)</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );
}

function MaintenanceAnalytics({ data }: { data: MaintenanceTrendData[] }) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="chart-card">
        <CardHeader className="chart-card-header">
          <div>
            <CardTitle>Maintenance Trends</CardTitle>
            <CardDescription>Synthetic maintenance activity by status</CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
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
                  tickFormatter={(value) => formatNumber(value)}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0c1e35",
                    border: "1px solid #243b53",
                    borderRadius: "8px",
                    boxShadow: "0 4px 12px rgba(0,0,0,0.3)",
                  }}
                  formatter={(value: number, name: string) => [formatNumber(value), name]}
                />
                <Legend
                  wrapperStyle={{ paddingTop: "20px" }}
                  formatter={(value: string) => {
                    const labels: Record<string, string> = {
                      completed: "Completed",
                      scheduled: "Scheduled / Upcoming",
                      inProgress: "In Progress",
                      overdue: "Overdue",
                    };
                    return labels[value] || value;
                  }}
                />
                <Bar dataKey="completed" fill="#22c55e" radius={[4, 4, 0, 0]} />
                <Bar dataKey="scheduled" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                <Bar dataKey="inProgress" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="overdue" fill="#ef4444" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <Card className="chart-card">
        <CardHeader className="chart-card-header">
          <div>
            <CardTitle>Maintenance Cost Trend</CardTitle>
            <CardDescription>Illustrative synthetic demo pricing in INR</CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="maintenanceCostGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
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
                  }}
                  formatter={(value: number) => [formatCurrency(value), "Maintenance Cost"]}
                />
                <Area
                  type="monotone"
                  dataKey="cost"
                  stroke="#f59e0b"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#maintenanceCostGradient)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function HubsAnalytics({ hubPerformance }: { hubPerformance: DashboardOverview["hubPerformance"] }) {
  return (
    <Card className="chart-card">
      <CardHeader className="chart-card-header">
        <CardTitle>Hub Comparison</CardTitle>
        <CardDescription>Side-by-side hub performance metrics</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Hub</TableHead>
                <TableHead className="text-right">Vehicles</TableHead>
                <TableHead className="text-right">Active Rentals</TableHead>
                <TableHead className="text-right">Revenue</TableHead>
                <TableHead className="text-right">Utilization</TableHead>
                <TableHead className="text-right">Avg Revenue/Vehicle</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {hubPerformance.map((hub) => (
                <TableRow key={hub.hub}>
                  <TableCell className="font-medium text-navy-50">{hub.hub}</TableCell>
                  <TableCell className="text-right font-mono text-navy-300">{hub.vehicles}</TableCell>
                  <TableCell className="text-right font-mono text-navy-300">{hub.rentals}</TableCell>
                  <TableCell className="text-right font-medium text-navy-50">{formatCurrency(hub.revenue)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      <div className="w-24 h-2 bg-navy-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-blue-500 rounded-full"
                          style={{ width: `${hub.utilization}%` }}
                        />
                      </div>
                      <span className="font-mono text-navy-300">{hub.utilization}%</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-right font-mono text-navy-300">
                    {formatCurrency(Math.round(hub.revenue / hub.vehicles))}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}

export function AnalyticsPage() {
  const [dateRange, setDateRange] = useState("month");
  const { data: overview, isLoading, isError, error } = useDashboardOverview();

  if (isLoading) {
    return (
      <div className="section animate-in">
        <div className="page-header">
          <div>
            <h1 className="page-title">Analytics</h1>
            <p className="page-subtitle">Insights and metrics for your mobility operations</p>
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="stat-card">
              <CardContent className="p-6">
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
            <h1 className="page-title">Analytics</h1>
            <p className="page-subtitle">Insights and metrics for your mobility operations</p>
          </div>
        </div>
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-6 text-center">
          <p className="text-red-300">Unable to load analytics: {error instanceof Error ? error.message : "Unknown error"}</p>
        </div>
      </div>
    );
  }

  const months = dateRange === "month" ? 1 : dateRange === "quarter" ? 3 : 12;
  const revenueChart = overview.revenueChart;
  const utilizationChart = overview.utilizationChart;
  const maintenanceTrends = overview.maintenanceTrends;
  const filteredRevenue = revenueChart.slice(-months);
  const filteredUtilization = utilizationChart.slice(-months);
  const trendMonths = dateRange === "month" ? 1 : dateRange === "quarter" ? 3 : 6;
  const filteredMaintenanceTrends = maintenanceTrends.slice(-trendMonths);
  const totalRevenue = filteredRevenue.reduce((sum, item) => sum + item.revenue, 0);

  return (
    <div className="section animate-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Analytics</h1>
          <p className="page-subtitle">Insights and metrics for your mobility operations</p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={dateRange} onValueChange={setDateRange} className="w-48">
            {dateRanges.map((range) => (
              <option key={range.value} value={range.value}>{range.label}</option>
            ))}
          </Select>
          <Button variant="secondary" size="sm" onClick={() => {}}>
            <Download className="h-4 w-4 mr-2" />
            Export Report
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="stat-card">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="stat-card-label">Total Revenue</p>
                <p className="stat-card-value">{formatCurrency(totalRevenue)}</p>
                <div className="stat-card-trend">
                  <TrendingUp className="h-3 w-3 text-emerald-500" />
                  <span className="text-xs font-medium text-emerald-500">Synthetic demo</span>
                </div>
              </div>
              <div className="stat-card-icon bg-emerald-500/10">
                <DollarSign className="h-6 w-6 text-emerald-500" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="stat-card">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="stat-card-label">Utilization Rate</p>
                <p className="stat-card-value">{overview.kpis.utilizationRate}%</p>
                <div className="stat-card-trend">
                  <TrendingUp className="h-3 w-3 text-emerald-500" />
                  <span className="text-xs font-medium text-emerald-500">Synthetic demo</span>
                </div>
              </div>
              <div className="stat-card-icon bg-blue-500/10">
                <TrendingUp className="h-6 w-6 text-blue-500" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="stat-card">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="stat-card-label">Active Vehicles</p>
                <p className="stat-card-value">{overview.kpis.totalVehicles - overview.kpis.maintenanceVehicles}</p>
                <div className="stat-card-trend">
                  <TrendingUp className="h-3 w-3 text-emerald-500" />
                  <span className="text-xs font-medium text-emerald-500">Synthetic demo</span>
                </div>
              </div>
              <div className="stat-card-icon bg-accent-500/10">
                <Truck className="h-6 w-6 text-accent-500" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="stat-card">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="stat-card-label">Avg. Rental Duration</p>
                <p className="stat-card-value">{overview.kpis.avgRentalDuration} days</p>
                <div className="stat-card-trend">
                  <TrendingUp className="h-3 w-3 text-emerald-500" />
                  <span className="text-xs font-medium text-emerald-500">Synthetic demo</span>
                </div>
              </div>
              <div className="stat-card-icon bg-amber-500/10">
                <Clock className="h-6 w-6 text-amber-500" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="revenue" className="space-y-6">
        <TabsList className="grid w-full grid-cols-6 bg-navy-800/50 p-1 rounded-lg">
          {analyticsTabs.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value}>
              <tab.icon className="h-4 w-4 mr-2" />
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="revenue">
          <RevenueAnalytics
            data={filteredRevenue}
            rentalPlanDistribution={overview.rentalPlanDistribution}
            hubPerformance={overview.hubPerformance}
          />
        </TabsContent>
        <TabsContent value="utilization">
          <UtilizationAnalytics
            data={filteredUtilization}
            statusDistribution={overview.statusDistribution}
          />
        </TabsContent>
        <TabsContent value="fleet">
          <FleetAnalytics
            hubPerformance={overview.hubPerformance}
            modelDistribution={overview.modelDistribution}
          />
        </TabsContent>
        <TabsContent value="rentals">
          <RentalsAnalytics data={filteredRevenue} rentalPlanDistribution={overview.rentalPlanDistribution} />
        </TabsContent>
        <TabsContent value="hubs">
          <HubsAnalytics hubPerformance={overview.hubPerformance} />
        </TabsContent>
        <TabsContent value="maintenance">
          <MaintenanceAnalytics data={filteredMaintenanceTrends} />
        </TabsContent>
      </Tabs>

      <DemoNotice showPricingNotice />
    </div>
  );
}