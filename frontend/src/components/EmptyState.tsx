import { cn } from "../lib/utils";
import { Truck, Calendar, Wrench, BarChart3, Settings, LayoutDashboard, Plus } from "lucide-react";

interface EmptyStateProps {
  variant?: "dashboard" | "fleet" | "rentals" | "maintenance" | "analytics" | "settings" | "default";
  title?: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
  };
  className?: string;
}

const variants = {
  dashboard: {
    icon: LayoutDashboard,
    title: "Welcome to EWENT MobilityOS",
    description: "Your smart mobility operations dashboard. Connect your fleet data to get started.",
  },
  fleet: {
    icon: Truck,
    title: "No vehicles yet",
    description: "Add your first vehicle to start managing your fleet operations.",
  },
  rentals: {
    icon: Calendar,
    title: "No active rentals",
    description: "Rental bookings will appear here once you have vehicles in your fleet.",
  },
  maintenance: {
    icon: Wrench,
    title: "No maintenance tasks",
    description: "Scheduled and completed maintenance tasks will be displayed here.",
  },
  analytics: {
    icon: BarChart3,
    title: "No data to analyze",
    description: "Analytics will be available once you have fleet and rental data.",
  },
  settings: {
    icon: Settings,
    title: "Configure your workspace",
    description: "Set up your organization, integrations, and preferences.",
  },
  default: {
    icon: null,
    title: "No data available",
    description: "There's nothing to show here yet.",
  },
};

export function EmptyState({
  variant = "default",
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  const config = variants[variant];
  const Icon = config.icon;

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center py-12 px-4 text-center",
        className
      )}
    >
      {Icon && (
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-navy-800/50 text-navy-400">
          <Icon className="h-8 w-8" />
        </div>
      )}
      <h3 className="mb-2 text-lg font-semibold text-navy-100">{title ?? config.title}</h3>
      <p className="mb-6 max-w-sm text-navy-400">{description ?? config.description}</p>
      {action && (
        <button
          onClick={action.onClick}
          className="btn-primary"
        >
          <Plus className="mr-2 h-4 w-4" />
          {action.label}
        </button>
      )}
    </div>
  );
}