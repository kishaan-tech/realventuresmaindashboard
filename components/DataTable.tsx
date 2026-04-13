"use client";

import React from "react";

export interface Column {
  key: string;
  label: string;
  align?: "left" | "right";
  render?: (value: unknown, row: Record<string, unknown>) => React.ReactNode;
}

interface DataTableProps {
  columns: Column[];
  data: Record<string, unknown>[];
  loading?: boolean;
  emptyMessage?: string;
}

const SKELETON_WIDTHS = ["72%", "58%", "80%", "65%", "75%", "60%", "82%", "50%"];

function SkeletonRow({ cols }: { cols: number }) {
  return (
    <tr>
      {Array.from({ length: cols }).map((_, i) => (
        <td key={i} className="px-4 py-3.5">
          <div
            className="h-3 animate-pulse rounded"
            style={{
              background: "rgba(255,255,255,0.06)",
              width: SKELETON_WIDTHS[i % SKELETON_WIDTHS.length],
            }}
          />
        </td>
      ))}
    </tr>
  );
}

export default function DataTable({
  columns,
  data,
  loading = false,
  emptyMessage = "No records found",
}: DataTableProps) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
            {columns.map((col) => (
              <th
                key={col.key}
                className={`px-4 py-3 text-[11px] font-bold uppercase tracking-wider ${
                  col.align === "right" ? "text-right" : "text-left"
                }`}
                style={{ color: "rgba(255,255,255,0.35)" }}
              >
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {loading ? (
            Array.from({ length: 8 }).map((_, i) => (
              <SkeletonRow key={i} cols={columns.length} />
            ))
          ) : data.length === 0 ? (
            <tr>
              <td
                colSpan={columns.length}
                className="py-16 text-center text-sm font-medium"
                style={{ color: "rgba(255,255,255,0.3)" }}
              >
                {emptyMessage}
              </td>
            </tr>
          ) : (
            data.map((row, idx) => (
              <TableRow key={idx} row={row} columns={columns} idx={idx} />
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

function TableRow({
  row,
  columns,
  idx,
}: {
  row: Record<string, unknown>;
  columns: Column[];
  idx: number;
}) {
  const [hovered, setHovered] = React.useState(false);
  const baseColor = idx % 2 === 1 ? "#151515" : "#131313";

  return (
    <tr
      style={{
        backgroundColor: hovered ? "rgba(255,255,255,0.03)" : baseColor,
        borderBottom: "1px solid rgba(255,255,255,0.04)",
        transition: "background-color 0.15s",
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {columns.map((col) => (
        <td
          key={col.key}
          className={`px-4 py-3.5 ${col.align === "right" ? "text-right" : "text-left"}`}
          style={{ color: "rgba(255,255,255,0.75)" }}
        >
          {col.render
            ? col.render(row[col.key], row)
            : row[col.key] != null && row[col.key] !== ""
            ? String(row[col.key])
            : <span style={{ color: "rgba(255,255,255,0.2)" }}>—</span>}
        </td>
      ))}
    </tr>
  );
}
