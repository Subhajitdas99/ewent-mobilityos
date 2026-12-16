import { HTMLAttributes, forwardRef } from "react";
import { cn } from "../../lib/utils";

export interface SkeletonProps extends HTMLAttributes<HTMLDivElement> {
  variant?: "text" | "circular" | "rectangular";
  width?: string | number;
  height?: string | number;
}

export const Skeleton = forwardRef<HTMLDivElement, SkeletonProps>(
  ({ className, variant = "text", width, height, ...props }, ref) => {
    const variants = {
      text: "h-4 w-full max-w-[200px] rounded",
      circular: "rounded-full",
      rectangular: "rounded-lg",
    };

    return (
      <div
        ref={ref}
        className={cn(
          "animate-pulse bg-navy-800",
          variants[variant],
          className
        )}
        style={{ width, height }}
        {...props}
      />
    );
  }
);
Skeleton.displayName = "Skeleton";

export function SkeletonCard() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-6 w-3/4" />
      <Skeleton className="h-4 w-1/2" />
      <Skeleton className="h-4 w-5/6" />
      <div className="grid gap-4 md:grid-cols-3">
        <Skeleton className="h-20 w-full" variant="rectangular" />
        <Skeleton className="h-20 w-full" variant="rectangular" />
        <Skeleton className="h-20 w-full" variant="rectangular" />
      </div>
    </div>
  );
}

export function SkeletonTable(rows = 5) {
  return (
    <div className="space-y-3">
      <div className="flex gap-4">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-8 w-24" />
        <Skeleton className="h-8 w-28" />
      </div>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex gap-4">
          <Skeleton className="h-12 w-32" />
          <Skeleton className="h-12 w-40" />
          <Skeleton className="h-12 w-24" />
          <Skeleton className="h-12 w-28" />
        </div>
      ))}
    </div>
  );
}