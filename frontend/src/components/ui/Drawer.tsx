import { Fragment, ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "../../lib/utils";

export interface DrawerProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  children: ReactNode;
  size?: "sm" | "md" | "lg" | "xl" | "full";
  position?: "right" | "left";
  showCloseButton?: boolean;
  closeOnOverlayClick?: boolean;
  footer?: ReactNode;
}

export function Drawer({
  isOpen,
  onClose,
  title,
  description,
  children,
  size = "md",
  position = "right",
  showCloseButton = true,
  closeOnOverlayClick = true,
  footer,
}: DrawerProps) {
  if (!isOpen) return null;

  const sizes = {
    sm: "max-w-sm w-full",
    md: "max-w-md w-full",
    lg: "max-w-lg w-full",
    xl: "max-w-xl w-full",
    full: "w-[90vw] max-w-4xl",
  };

  return (
    <Fragment>
      <div
        className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm"
        onClick={closeOnOverlayClick ? onClose : undefined}
        aria-hidden="true"
      />
      <div
        className={cn(
          "fixed inset-y-0 z-50 flex flex-col rounded-xl border border-navy-700 bg-navy-900 shadow-xl transition-transform duration-300 ease-in-out",
          sizes[size],
          position === "right" ? "right-0" : "left-0"
        )}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? "drawer-title" : undefined}
        aria-describedby={description ? "drawer-description" : undefined}
      >
        {(title || showCloseButton) && (
          <div className="flex items-start justify-between gap-4 border-b border-navy-800 p-6">
            <div>
              {title && (
                <h2 id="drawer-title" className="text-lg font-semibold text-navy-50">
                  {title}
                </h2>
              )}
              {description && (
                <p id="drawer-description" className="mt-1 text-sm text-navy-400">
                  {description}
                </p>
              )}
            </div>
            {showCloseButton && (
              <button
                onClick={onClose}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-navy-400 transition-colors hover:bg-navy-800 hover:text-navy-50"
                aria-label="Close drawer"
              >
                <X className="h-5 w-5" />
              </button>
            )}
          </div>
        )}
        <div className="flex-1 overflow-y-auto p-6">{children}</div>
        {footer && (
          <div className="flex items-center justify-end gap-3 border-t border-navy-800 p-6">
            {footer}
          </div>
        )}
      </div>
    </Fragment>
  );
}

Drawer.Footer = ({ children }: { children: ReactNode }) => (
  <div className="flex items-center justify-end gap-3">{children}</div>
);