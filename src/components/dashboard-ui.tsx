import type { ReactNode } from "react";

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
