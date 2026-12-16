import { useState, createContext, useContext, useEffect, ReactNode } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { cn } from "../lib/utils";
import { NavItem } from "../types/navigation";
import { useAuth } from "../context/AuthContext";
import { hasPermission, type UserRole } from "../types/auth";
import {
  LayoutDashboard,
  Truck,
  Calendar,
  Wrench,
  BarChart3,
  Settings,
  Users,
  UserCog,
  Zap,
  ChevronLeft,
  X,
  Menu,
} from "lucide-react";

const allNavItems: NavItem[] = [
  { label: "Dashboard", href: "/", icon: LayoutDashboard },
  { label: "Fleet", href: "/fleet", icon: Truck },
  { label: "Rentals", href: "/rentals", icon: Calendar },
  { label: "Customers", href: "/customers", icon: Users },
  { label: "Maintenance", href: "/maintenance", icon: Wrench },
  { label: "Analytics", href: "/analytics", icon: BarChart3 },
  { label: "Settings", href: "/settings", icon: Settings },
  { label: "Users", href: "/users", icon: UserCog },
];

function filterNavItemsByRole(role: UserRole): NavItem[] {
  return allNavItems.filter((item) => {
    switch (item.href) {
      case "/":
        return true;
      case "/fleet":
        return hasPermission(role, "fleet", "view");
      case "/rentals":
        return hasPermission(role, "rentals", "view");
      case "/customers":
        return hasPermission(role, "customers", "view");
      case "/maintenance":
        return hasPermission(role, "maintenance", "view");
      case "/analytics":
        return hasPermission(role, "analytics", "view");
      case "/settings":
        return hasPermission(role, "settings", "view");
      case "/users":
        return hasPermission(role, "users", "list");
      default:
        return false;
    }
  });
}

interface SidebarContextType {
  _collapsed: boolean;
  _setCollapsed: (_collapsed: boolean) => void;
  _mobileOpen: boolean;
  _setMobileOpen: (_open: boolean) => void;
}

const SidebarContext = createContext<SidebarContextType | null>(null);

export function useSidebar() {
  const context = useContext(SidebarContext);
  if (!context) {
    throw new Error("useSidebar must be used within a SidebarProvider");
  }
  return context;
}

interface SidebarProviderProps {
  children: ReactNode;
}

export function SidebarProvider({ children }: SidebarProviderProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMobileOpen(false);
  }, [location]);

  return (
    <SidebarContext.Provider value={{ _collapsed: collapsed, _setCollapsed: setCollapsed, _mobileOpen: mobileOpen, _setMobileOpen: setMobileOpen }}>
      {children}
    </SidebarContext.Provider>
  );
}

export function Sidebar() {
  const { _collapsed: collapsed, _setCollapsed: setCollapsed, _mobileOpen: mobileOpen, _setMobileOpen: setMobileOpen } = useSidebar();
  const { user } = useAuth();

  const navItems = user ? filterNavItemsByRole(user.role as UserRole) : [];

  return (
    <>
      <aside
        className={cn(
          "fixed left-0 top-0 z-40 h-screen border-r border-navy-800 bg-navy-900 transition-all duration-200 ease-in-out",
          collapsed ? "w-16" : "w-64",
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
        aria-label="Main navigation"
      >
        <div className="flex h-full flex-col">
          <div className="flex h-16 items-center justify-between border-b border-navy-800 px-4">
            {!collapsed && (
              <NavLink to="/" className="flex items-center gap-2 font-semibold text-lg text-navy-50">
                <Zap className="h-6 w-6 text-accent-500" />
                <span className="truncate">EWENT MobilityOS</span>
              </NavLink>
            )}
            <button
              onClick={() => setCollapsed(!collapsed)}
              className={cn(
                "flex h-9 w-9 items-center justify-center rounded-lg text-navy-400 transition-colors hover:bg-navy-800 hover:text-navy-50 lg:hidden",
                collapsed && "rotate-180"
              )}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-expanded={!collapsed}
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto p-3 space-y-1 scrollbar-thin">
            {navItems.map((item) => (
              <NavLink
                key={item.href}
                to={item.href}
                className={({ isActive: active }) =>
                  cn(
                    "sidebar-link relative",
                    active && "sidebar-link-active before:content-[''] before:absolute before:left-0 before:top-1/2 before:-translate-y-1/2 before:h-6 before:w-0.5 before:rounded-r-full before:bg-accent-500"
                  )
                }
                title={collapsed ? item.label : undefined}
                onClick={() => setMobileOpen(false)}
              >
                <item.icon className="h-5 w-5 flex-shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </NavLink>
            ))}
          </nav>

          <div className="border-t border-navy-800 p-4">
            {!collapsed && (
              <div className="rounded-lg bg-navy-800/50 p-3 text-xs text-navy-400 animate-in">
                <p className="font-medium text-navy-300">EWENT MobilityOS</p>
                <p>Smart Mobility Operations & Intelligence Platform</p>
                <p className="mt-2">v0.1.0 - Independent Prototype</p>
                <p className="mt-1 text-[10px] text-navy-500">Synthetic demo data only</p>
              </div>
            )}
          </div>
        </div>
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 backdrop-blur-sm lg:hidden animate-in"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}
    </>
  );
}

export function SidebarTrigger() {
  const { _mobileOpen: mobileOpen, _setMobileOpen: setMobileOpen } = useSidebar();
  
  return (
    <button
      onClick={() => setMobileOpen(!mobileOpen)}
      className="lg:hidden flex h-9 w-9 items-center justify-center rounded-lg text-navy-400 transition-colors hover:bg-navy-800 hover:text-navy-50"
      aria-label={mobileOpen ? "Close sidebar" : "Open sidebar"}
      aria-expanded={mobileOpen}
    >
      {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
    </button>
  );
}