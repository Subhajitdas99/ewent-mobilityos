import { Suspense, lazy } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { MainLayout } from "./layouts/MainLayout";
import { SkeletonCard } from "./components/ui";

const LoginPage = lazy(() => import("./pages/LoginPage").then((mod) => ({ default: mod.LoginPage })));
const DashboardPage = lazy(() => import("./pages/DashboardPage").then((mod) => ({ default: mod.DashboardPage })));
const FleetPage = lazy(() => import("./pages/FleetPage").then((mod) => ({ default: mod.FleetPage })));
const RentalsPage = lazy(() => import("./pages/RentalsPage").then((mod) => ({ default: mod.RentalsPage })));
const CustomersPage = lazy(() => import("./pages/CustomersPage").then((mod) => ({ default: mod.CustomersPage })));
const MaintenancePage = lazy(() => import("./pages/MaintenancePage").then((mod) => ({ default: mod.MaintenancePage })));
const AnalyticsPage = lazy(() => import("./pages/AnalyticsPage").then((mod) => ({ default: mod.AnalyticsPage })));
const SettingsPage = lazy(() => import("./pages/SettingsPage").then((mod) => ({ default: mod.SettingsPage })));
const UsersPage = lazy(() => import("./pages/UsersPage").then((mod) => ({ default: mod.UsersPage })));

function PageLoader() {
  return (
    <div className="space-y-6 animate-in">
      <div className="page-header">
        <div className="card p-6">
          <div className="h-8 w-48 skeleton" />
          <div className="h-4 w-64 skeleton" />
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <SkeletonCard />
        <SkeletonCard />
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </div>
    </div>
  );
}

function ProtectedLayout() {
  return (
    <ProtectedRoute>
      <MainLayout />
    </ProtectedRoute>
  );
}

function App() {
  return (
    <AuthProvider>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route element={<ProtectedLayout />}>
            <Route path="/" element={<DashboardPage />} />
            <Route
              path="/fleet"
              element={
                <ProtectedRoute requiredPermission={{ module: "fleet", action: "view" }}>
                  <FleetPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/rentals"
              element={
                <ProtectedRoute requiredPermission={{ module: "rentals", action: "view" }}>
                  <RentalsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/customers"
              element={
                <ProtectedRoute requiredPermission={{ module: "customers", action: "view" }}>
                  <CustomersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/maintenance"
              element={
                <ProtectedRoute requiredPermission={{ module: "maintenance", action: "view" }}>
                  <MaintenancePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/analytics"
              element={
                <ProtectedRoute requiredPermission={{ module: "analytics", action: "view" }}>
                  <AnalyticsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/settings"
              element={
                <ProtectedRoute requiredPermission={{ module: "settings", action: "view" }}>
                  <SettingsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/users"
              element={
                <ProtectedRoute requiredPermission={{ module: "users", action: "list" }}>
                  <UsersPage />
                </ProtectedRoute>
              }
            />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </AuthProvider>
  );
}

export default App;
