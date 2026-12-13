import { useEffect, useMemo, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: string }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

export function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`panel ${className}`}>{children}</section>;
}

export function PageHeading({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle: string;
  action?: ReactNode;
}) {
  return (
    <header className="page-heading">
      <div>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      {action}
    </header>
  );
}

/** Turns a CSS-grid style "1.4fr 1fr .6fr" list into column percentages for a <colgroup>. */
function fractionsToPercents(widths?: string): string[] | undefined {
  if (!widths) return undefined;
  const parts = widths.trim().split(/\s+/).map((w) => parseFloat(w));
  if (parts.some((n) => !Number.isFinite(n) || n <= 0)) return undefined;
  const total = parts.reduce((a, b) => a + b, 0);
  return parts.map((n) => `${((n / total) * 100).toFixed(2)}%`);
}

export function DataTable({
  headers,
  children,
  widths,
  className = "",
  numeric,
}: {
  headers: string[];
  children: ReactNode;
  widths?: string;
  className?: string;
  /** 0-based column indexes holding numbers/money: right-aligned with tabular figures. */
  numeric?: number[];
}) {
  const colWidths = fractionsToPercents(widths);
  return (
    <div className="table-scroll">
      <table className={className} data-num={numeric?.map((i) => i + 1).join(" ")}>
        {colWidths && (
          <colgroup>
            {colWidths.map((w, i) => (
              <col key={i} style={{ width: w }} />
            ))}
          </colgroup>
        )}
        <thead>
          <tr>
            {headers.map((header) => (
              <th key={header}>{header}</th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export function EmptyRow({ colSpan, children }: { colSpan: number; children: ReactNode }) {
  return (
    <tr>
      <td colSpan={colSpan} style={{ textAlign: "center", color: "var(--muted-foreground)" }}>
        {children}
      </td>
    </tr>
  );
}

export const PAGE_SIZES = [10, 25, 50, 100];

/** Client-side paging for a list that is already filtered. Goes back to page 1 when the list or page size changes. */
export function usePagination<T>(rows: T[], defaultPageSize = 25) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(defaultPageSize);
  const total = rows.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(page, pageCount);
  useEffect(() => setPage(1), [total, pageSize]);
  const pageRows = useMemo(
    () => rows.slice((currentPage - 1) * pageSize, currentPage * pageSize),
    [rows, currentPage, pageSize],
  );
  return { rows: pageRows, page: currentPage, pageCount, pageSize, total, setPage, setPageSize };
}

type PagerControls = {
  page: number;
  pageCount: number;
  pageSize: number;
  total: number;
  setPage: (page: number) => void;
  setPageSize: (size: number) => void;
};

export function TablePager({ controls }: { controls: PagerControls }) {
  const { page, pageCount, pageSize, total, setPage, setPageSize } = controls;
  if (total === 0) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  return (
    <div className="table-pager">
      <span aria-live="polite">
        Showing {from}–{to} of {total}
      </span>
      <div className="table-pager-controls">
        <label className="table-pager-size">
          Rows per page
          <select
            value={pageSize}
            onChange={(e) => setPageSize(parseInt(e.target.value, 10))}
          >
            {PAGE_SIZES.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <Button
          type="button"
          size="icon"
          variant="outline"
          aria-label="Previous page"
          disabled={page <= 1}
          onClick={() => setPage(page - 1)}
        >
          <ChevronLeft size={16} />
        </Button>
        <span>
          Page {page} of {pageCount}
        </span>
        <Button
          type="button"
          size="icon"
          variant="outline"
          aria-label="Next page"
          disabled={page >= pageCount}
          onClick={() => setPage(page + 1)}
        >
          <ChevronRight size={16} />
        </Button>
      </div>
    </div>
  );
}
