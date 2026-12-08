import type { ReactNode } from "react";

/** One table shell for the admin lists, so the head, borders and empty row are defined once. */
export function DataTable({ head, children }: { head: string[]; children: ReactNode }) {
  return (
    <div className="card overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-line text-xs text-muted">
          <tr>{head.map((h, i) => <th key={i} className={i === 0 ? "p-3" : ""}>{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
    </div>
  );
}

/** The row a list shows when it has nothing to show. */
export function EmptyRow({ colSpan, children }: { colSpan: number; children: ReactNode }) {
  return <tr><td colSpan={colSpan} className="p-8 text-center text-muted">{children}</td></tr>;
}
