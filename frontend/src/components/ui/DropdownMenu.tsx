import { Fragment, ReactNode, useRef, useEffect, useState, KeyboardEvent } from "react";
import { cn } from "../../lib/utils";

export interface DropdownMenuProps {
  children: ReactNode;
  trigger: ReactNode;
  align?: "start" | "end" | "center";
  sideOffset?: number;
}

export function DropdownMenu({ children, trigger, align = "end", sideOffset = 4 }: DropdownMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        if (triggerRef.current && !triggerRef.current.contains(e.target as Node)) {
          setIsOpen(false);
        }
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      setIsOpen(false);
    }
  };

  return (
    <Fragment>
      <span ref={triggerRef} onClick={() => setIsOpen(!isOpen)}>{trigger}</span>
      {isOpen && (
        <div
          ref={dropdownRef}
          className={cn(
            "fixed z-50 min-w-[180px] rounded-md border border-navy-700 bg-navy-900 py-1.5 shadow-lg",
            align === "start" ? "left-0" : align === "center" ? "left-1/2 -translate-x-1/2" : "right-0"
          )}
          style={{ marginTop: sideOffset }}
          role="menu"
          onKeyDown={handleKeyDown}
        >
          {children}
        </div>
      )}
    </Fragment>
  );
}

export interface DropdownMenuItemProps {
  onClick?: () => void;
  children: ReactNode;
  disabled?: boolean;
  destructive?: boolean;
  icon?: ReactNode;
  shortcut?: string;
}

export function DropdownMenuItem({
  onClick,
  children,
  disabled = false,
  destructive = false,
  icon,
  shortcut,
}: DropdownMenuItemProps) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "flex w-full items-center gap-2 px-3 py-2 text-sm text-navy-100 transition-colors",
        "focus-visible:outline-none focus-visible:bg-navy-800",
        disabled && "opacity-50 pointer-events-none",
        destructive && "text-red-400 focus-visible:bg-red-500/10"
      )}
      role="menuitem"
    >
      {icon && <span className="h-4 w-4 flex-shrink-0">{icon}</span>}
      <span className="flex-1">{children}</span>
      {shortcut && <span className="text-navy-500 text-xs">{shortcut}</span>}
    </button>
  );
}

export function DropdownMenuSeparator() {
  return <hr className="h-px my-1.5 border-navy-800" role="separator" />;
}

export interface DropdownMenuLabelProps {
  children: ReactNode;
}

export function DropdownMenuLabel({ children }: DropdownMenuLabelProps) {
  return (
    <div className="px-3 py-1.5 text-xs font-medium text-navy-500 uppercase tracking-wider">
      {children}
    </div>
  );
}