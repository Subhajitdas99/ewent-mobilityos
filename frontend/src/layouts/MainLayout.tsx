import { Outlet, useLocation } from "react-router-dom";
import { Sidebar, SidebarProvider, useSidebar } from "../components/Sidebar";
import { TopNav } from "../components/TopNav";
import { cn } from "../lib/utils";

function MainContent() {
  const location = useLocation();
  const { _collapsed: collapsed } = useSidebar();

  return (
    <div className="flex-1 flex flex-col min-w-0">
      <TopNav />
      <main
        className={cn(
          "main-content",
          location.pathname === "/" && "pt-4",
          "transition-all duration-200",
          "md:ml-16",
          collapsed ? "lg:ml-16" : "lg:ml-64"
        )}
      >
        <Outlet />
      </main>
    </div>
  );
}

export function MainLayout() {
  return (
    <SidebarProvider>
      <div className="page-container bg-navy-950">
        <Sidebar />
        <MainContent />
      </div>
    </SidebarProvider>
  );
}