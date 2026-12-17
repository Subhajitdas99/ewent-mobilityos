import { Bell, Search, User, LogOut, Moon, Sun, ChevronRight, X, UserCog } from "lucide-react";
import { useState, useMemo, useRef, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { cn } from "../lib/utils";
import { SidebarTrigger, useSidebar } from "./Sidebar";
import { useAuth } from "../context/AuthContext";

const NAV_MARGIN_CLASSES = "md:ml-16 lg:ml-16";

function getNavMargin(collapsed: boolean): string {
  return cn(NAV_MARGIN_CLASSES, collapsed ? "lg:ml-16" : "lg:ml-64");
}

function formatRole(role: string): string {
  return role
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

const pageTitles: Record<string, { title: string; breadcrumbs: string[] }> = {
  "/": { title: "Dashboard", breadcrumbs: ["Dashboard"] },
  "/fleet": { title: "Fleet Management", breadcrumbs: ["Fleet Management"] },
  "/rentals": { title: "Rental Operations", breadcrumbs: ["Rental Operations"] },
  "/customers": { title: "Customers", breadcrumbs: ["Customers"] },
  "/maintenance": { title: "Maintenance", breadcrumbs: ["Maintenance"] },
  "/analytics": { title: "Analytics", breadcrumbs: ["Analytics"] },
  "/settings": { title: "Settings", breadcrumbs: ["Settings"] },
  "/users": { title: "User Management", breadcrumbs: ["Settings", "User Management"] },
};

const notifications = [
  { id: 1, type: "rental_started", message: "Rental BKG-DEMO-0001 started for Maki at Salt Lake Sector V", time: "2 min ago", read: false },
  { id: 2, type: "vehicle_returned", message: "Vehicle VLT-0019 returned to New Town", time: "15 min ago", read: false },
  { id: 3, type: "maintenance_completed", message: "Battery inspection completed for Lightning (VLT-0002)", time: "1 hour ago", read: true },
  { id: 4, type: "new_customer", message: "New customer registered: Aarav Bose", time: "2 hours ago", read: true },
  { id: 5, type: "payment_received", message: "Payment received for rental BKG-DEMO-0041 (₹5,040)", time: "3 hours ago", read: true },
  { id: 6, type: "maintenance_due", message: "Maki (VLT-0003) due for tyre inspection at Rajarhat", time: "4 hours ago", read: false },
];

export function TopNav() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout, is_loading } = useAuth();
  const { _collapsed: collapsed } = useSidebar();
  const [theme, setTheme] = useState<"light" | "dark">("dark");
  const [searchQuery, setSearchQuery] = useState("");
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [globalSearchOpen, setGlobalSearchOpen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const notificationsRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const pageInfo = useMemo(() => pageTitles[location.pathname] || { title: "Page", breadcrumbs: [] }, [location.pathname]);

  const currentDate = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });

  const unreadCount = notifications.filter((n) => !n.read).length;

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notificationsRef.current && !notificationsRef.current.contains(e.target as Node)) {
        setNotificationsOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (globalSearchOpen && searchRef.current) {
      searchRef.current.focus();
    }
  }, [globalSearchOpen]);

  const navMargin = getNavMargin(collapsed);

  if (is_loading || !user) {
    return (
      <header className="sticky top-0 z-30 h-16 border-b border-navy-800 bg-navy-900/80 backdrop-blur-sm">
        <div className={cn(
          "flex h-full items-center justify-center px-4 lg:px-6 transition-all duration-200",
          navMargin
        )}>
          <div className="flex items-center gap-2 text-navy-400">
            <div className="h-5 w-5 animate-spin border-2 border-accent-500 border-t-transparent rounded-full" />
            <span className="text-sm">Loading...</span>
          </div>
        </div>
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-30 h-16 border-b border-navy-800 bg-navy-900/80 backdrop-blur-sm">
      <div className={cn(
        "flex h-full items-center justify-between px-4 lg:px-6 transition-all duration-200",
        navMargin
      )}>
        <div className="flex items-center gap-4">
          <SidebarTrigger />
          
          <nav className="hidden md:flex items-center gap-1.5 text-sm" aria-label="Breadcrumb">
            <span className="text-navy-500 font-medium">EWENT MobilityOS</span>
            {pageInfo.breadcrumbs.map((crumb, index) => (
              <span key={crumb} className="flex items-center gap-1.5">
                <ChevronRight className="h-4 w-4 text-navy-600" />
                <span className={cn(
                  index === pageInfo.breadcrumbs.length - 1 
                    ? "text-navy-50 font-medium" 
                    : "text-navy-400 hover:text-navy-300 cursor-pointer"
                )}>
                  {crumb}
                </span>
              </span>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {/* Global Search */}
          <div className="relative hidden lg:block">
            <button
              onClick={() => setGlobalSearchOpen(true)}
              className="input h-10 w-80 pl-10 bg-navy-800/50 text-navy-300 justify-start gap-2"
              aria-label="Global search"
            >
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-500" />
              <span className="text-navy-400">Search vehicles, rentals, customers...</span>
              <kbd className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs text-navy-500 bg-navy-800">
                <kbd className="px-1.5 py-0.5 rounded bg-navy-700">⌘</kbd>
                <kbd className="px-1.5 py-0.5 rounded bg-navy-700">K</kbd>
              </kbd>
            </button>
          </div>

          {/* Global Search Modal */}
          {globalSearchOpen && (
            <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 px-4">
              <div className="w-full max-w-2xl animate-in">
                <div className="card overflow-hidden">
                  <div className="p-4 border-b border-navy-800">
                    <div className="relative">
                      <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-navy-500" />
                      <input
                        ref={searchRef}
                        type="search"
                        placeholder="Search vehicles, rentals, customers..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="input w-full pl-12 pr-12 h-12 text-lg"
                        autoFocus
                        onKeyDown={(e) => e.key === "Escape" && setGlobalSearchOpen(false)}
                      />
                      <button
                        onClick={() => setGlobalSearchOpen(false)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-navy-400 hover:text-navy-50"
                        aria-label="Close search"
                      >
                        <X className="h-5 w-5" />
                      </button>
                    </div>
                  </div>
                  <div className="p-4">
                    <p className="text-sm text-navy-400">Press Enter to search or Escape to close</p>
                  </div>
                </div>
              </div>
              <div className="fixed inset-0" onClick={() => setGlobalSearchOpen(false)} />
            </div>
          )}

          {/* Date Display */}
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-navy-800/50 text-navy-300 text-sm font-medium">
            <span className="text-navy-500">{currentDate}</span>
          </div>

          {/* Theme Toggle */}
          <button
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="btn-ghost h-9 w-9 p-0"
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          >
            {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>

          {/* Notifications */}
          <div className="relative" ref={notificationsRef}>
            <button
              onClick={() => setNotificationsOpen(!notificationsOpen)}
              className="btn-ghost h-9 w-9 p-0 relative"
              aria-label="Notifications"
              aria-expanded={notificationsOpen}
            >
              <Bell className="h-5 w-5 text-navy-400" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-accent-500 text-[10px] font-medium text-navy-950">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </button>

            {notificationsOpen && (
              <div className="absolute right-0 mt-2 w-96 card shadow-drawer animate-in">
                <div className="flex items-center justify-between p-4 border-b border-navy-800">
                  <h3 className="font-semibold text-navy-50">Notifications</h3>
                  <button
                    onClick={() => setNotificationsOpen(false)}
                    className="btn-ghost btn-icon-sm h-8 w-8"
                    aria-label="Close notifications"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="max-h-96 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <div className="p-8 text-center text-navy-400">No notifications</div>
                  ) : (
                    <div className="divide-y divide-navy-800">
                      {notifications.map((notification) => (
                        <button
                          key={notification.id}
                          className={cn(
                            "w-full p-4 text-left transition-colors hover:bg-navy-800/50",
                            !notification.read && "bg-navy-800/30"
                          )}
                        >
                          <div className="flex items-start gap-3">
                            <div className={cn(
                              "h-9 w-9 rounded-lg flex items-center justify-center flex-shrink-0",
                              notification.type === "rental_started" && "bg-blue-500/20 text-blue-500",
                              notification.type === "vehicle_returned" && "bg-emerald-500/20 text-emerald-500",
                              notification.type === "maintenance_completed" && "bg-emerald-500/20 text-emerald-500",
                              notification.type === "new_customer" && "bg-accent-500/20 text-accent-500",
                              notification.type === "payment_received" && "bg-emerald-500/20 text-emerald-500",
                              notification.type === "maintenance_due" && "bg-amber-500/20 text-amber-500",
                            )}>
                              {notification.type === "rental_started" && <span className="text-lg">🚗</span>}
                              {notification.type === "vehicle_returned" && <span className="text-lg">✅</span>}
                              {notification.type === "maintenance_completed" && <span className="text-lg">🔧</span>}
                              {notification.type === "new_customer" && <span className="text-lg">👤</span>}
                              {notification.type === "payment_received" && <span className="text-lg">💰</span>}
                              {notification.type === "maintenance_due" && <span className="text-lg">⚠️</span>}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-navy-50 truncate">{notification.message}</p>
                              <p className="text-xs text-navy-500">{notification.time}</p>
                            </div>
                            {!notification.read && (
                              <span className="h-2 w-2 rounded-full bg-accent-500 mt-3 flex-shrink-0" />
                            )}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div className="p-4 border-t border-navy-800">
                  <button className="btn-ghost w-full text-sm">View all notifications</button>
                </div>
              </div>
            )}
          </div>

          {/* User Menu */}
          <div className="relative" ref={userMenuRef}>
            <button
              onClick={() => setUserMenuOpen(!userMenuOpen)}
              className="btn-ghost gap-2 h-9"
              aria-label="User menu"
              aria-expanded={userMenuOpen}
            >
              <div className="h-8 w-8 rounded-full bg-accent-500 flex items-center justify-center font-medium text-navy-950">
                {getInitials(user.full_name)}
              </div>
              <span className="hidden md:block text-sm font-medium text-navy-100">{user.full_name}</span>
              <ChevronRight className={cn("h-4 w-4 text-navy-400 transition-transform", userMenuOpen && "rotate-180")} />
            </button>

            {userMenuOpen && (
              <div className="absolute right-0 mt-2 w-56 card shadow-drawer animate-in">
                <div className="p-4 border-b border-navy-800">
                  <p className="font-medium text-navy-100">{user.full_name}</p>
                  <p className="text-xs text-navy-500">{user.email}</p>
                  <span className="inline-block mt-1.5 px-2 py-0.5 text-xs font-medium rounded-full bg-navy-800 text-navy-300">
                    {formatRole(user.role)}
                  </span>
                </div>
                <div className="py-2">
                  <button className="w-full flex items-center gap-3 px-4 py-2 text-sm text-navy-300 hover:bg-navy-800 hover:text-navy-50">
                    <User className="h-4 w-4" />
                    Profile
                  </button>
                  <button className="w-full flex items-center gap-3 px-4 py-2 text-sm text-navy-300 hover:bg-navy-800 hover:text-navy-50">
                    <Moon className="h-4 w-4" />
                    Appearance
                  </button>
                  <button className="w-full flex items-center gap-3 px-4 py-2 text-sm text-navy-300 hover:bg-navy-800 hover:text-navy-50">
                    <Bell className="h-4 w-4" />
                    Notifications
                  </button>
                  {user.role === "admin" && (
                    <button
                      onClick={() => {
                        setUserMenuOpen(false);
                        navigate("/users");
                      }}
                      className="w-full flex items-center gap-3 px-4 py-2 text-sm text-navy-300 hover:bg-navy-800 hover:text-navy-50"
                    >
                      <UserCog className="h-4 w-4" />
                      User Management
                    </button>
                  )}
                </div>
                <div className="border-t border-navy-800 py-2">
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-3 px-4 py-2 text-sm text-red-400 hover:bg-red-500/10 hover:text-red-300"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}