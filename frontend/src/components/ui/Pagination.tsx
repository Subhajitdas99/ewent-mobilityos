import { cn } from "../../lib/utils";
import { Button } from "./Button";
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";

export interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (_page: number) => void;
  showPageSize?: boolean;
  pageSizeOptions?: number[];
  pageSize?: number;
  onPageSizeChange?: (_size: number) => void;
  totalItems?: number;
  className?: string;
}

export function Pagination({
  currentPage,
  totalPages,
  onPageChange,
  showPageSize = false,
  pageSizeOptions = [10, 25, 50, 100],
  pageSize,
  onPageSizeChange,
  totalItems,
  className,
}: PaginationProps) {
  if (totalPages <= 1) return null;

  const pages = getPageNumbers(currentPage, totalPages);

  return (
    <nav className={cn("flex flex-col sm:flex-row items-center justify-between gap-4", className)} aria-label="Pagination">
      <div className="flex items-center gap-2">
        <span className="text-sm text-navy-400">
          Page {currentPage} of {totalPages}
          {totalItems && <span className="mx-2">•</span>}
          {totalItems && (
            <span className="text-navy-500">{totalItems} items</span>
          )}
        </span>
        {showPageSize && pageSize && onPageSizeChange && (
          <select
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            className="h-8 w-auto rounded-md border border-navy-700 bg-navy-900 px-3 py-1.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
            aria-label="Items per page"
          >
            {pageSizeOptions.map((size) => (
              <option key={size} value={size}>
                {size} per page
              </option>
            ))}
          </select>
        )}
      </div>

      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onPageChange(1)}
          disabled={currentPage === 1}
          aria-label="First page"
        >
          <ChevronsLeft className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          aria-label="Previous page"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>

        {pages.map((page, index) =>
          page === "ellipsis" ? (
            <span key={index} className="px-2 text-navy-500">
              ...
            </span>
          ) : (
            <Button
              key={page}
              variant={page === currentPage ? "primary" : "ghost"}
              size="sm"
              onClick={() => onPageChange(page)}
              className="min-w-[36px]"
              aria-label={`Page ${page}`}
              aria-current={page === currentPage ? "page" : undefined}
            >
              {page}
            </Button>
          )
        )}

        <Button
          variant="ghost"
          size="sm"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
          aria-label="Next page"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onPageChange(totalPages)}
          disabled={currentPage === totalPages}
          aria-label="Last page"
        >
          <ChevronsRight className="h-4 w-4" />
        </Button>
      </div>
    </nav>
  );
}

function getPageNumbers(_currentPage: number, _totalPages: number): (number | "ellipsis")[] {
  if (_totalPages <= 7) {
    return Array.from({ length: _totalPages }, (_, i) => i + 1);
  }

  const pages: (number | "ellipsis")[] = [];
  const delta = 1;

  pages.push(1);

  const start = Math.max(2, _currentPage - delta);
  const end = Math.min(_totalPages - 1, _currentPage + delta);

  if (start > 2) {
    pages.push("ellipsis");
  }

  for (let i = start; i <= end; i++) {
    pages.push(i);
  }

  if (end < _totalPages - 1) {
    pages.push("ellipsis");
  }

  pages.push(_totalPages);

  return pages;
}