import { Outlet, useLocation } from "react-router-dom";
import { Sidebar, SidebarProvider } from "../components/Sidebar";
import { TopNav } from "../components/TopNav";
import { cn } from "../lib/utils";

export function MainLayout() {
  const location = useLocation();

  return (
    <SidebarProvider>
      <div className="page-container bg-navy-950">
        <Sidebar />
        <div className="flex-1 flex flex-col min-w-0">
          <TopNav />
          <main className={cn("main-content", location.pathname === "/" && "pt-4")}>
            <Outlet />
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}