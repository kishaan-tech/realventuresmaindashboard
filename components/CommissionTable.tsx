import { RepStats } from "@/lib/data-processing";
import { Trophy, Users } from "lucide-react";

interface CommissionTableProps {
  stats: RepStats[];
  loading?: boolean;
}

const COLUMNS = [
  { label: "Rep Name", align: "left" },
  { label: "Role", align: "left" },
  { label: "Calls Set", align: "right" },
  { label: "On Calendar", align: "right" },
  { label: "Closes", align: "right" },
  { label: "Close Rate", align: "right" },
  { label: "Commission", align: "right" },
];

function getRateStyle(rate: number) {
  if (rate >= 75) return "bg-[rgba(16,185,129,0.15)] text-emerald-400";
  if (rate >= 50) return "bg-[rgba(245,158,11,0.15)] text-amber-400";
  return "bg-[rgba(230,0,0,0.2)] text-[#E60000]";
}

function getRoleStyle(role: string) {
  switch (role.toLowerCase()) {
    case "closer": return "bg-[rgba(230,0,0,0.15)] text-[#E60000]";
    case "setter": return "bg-[rgba(139,92,246,0.15)] text-violet-400";
    case "both":   return "bg-[rgba(16,185,129,0.15)] text-emerald-400";
    default:       return "bg-[rgba(255,255,255,0.08)] text-white/50";
  }
}

function currency(n: number) {
  return n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
}

const RANK_STYLES = [
  "bg-[rgba(245,158,11,0.2)] text-amber-400",
  "bg-[rgba(255,255,255,0.1)] text-white/60",
  "bg-[rgba(230,0,0,0.15)] text-[#E60000]",
];

function SkeletonRow() {
  return (
    <tr>
      {COLUMNS.map((c) => (
        <td key={c.label} className="px-4 py-3.5">
          <div className="h-3.5 w-full animate-pulse rounded" style={{ background: "rgba(255,255,255,0.06)" }} />
        </td>
      ))}
    </tr>
  );
}

export default function CommissionTable({ stats, loading = false }: CommissionTableProps) {
  return (
    <div
      className="flex flex-col rounded-xl"
      style={{ background: "#1a1a1a", border: "1px solid rgba(255,255,255,0.08)" }}
    >
      {/* Header */}
      <div
        className="flex items-center justify-between px-6 py-4"
        style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}
      >
        <div className="flex items-center gap-3">
          <div
            className="flex h-8 w-8 items-center justify-center rounded-lg"
            style={{ background: "rgba(230,0,0,0.12)" }}
          >
            <Users className="h-4 w-4 text-[#E60000]" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white">Rep Performance</h2>
            <p className="text-xs font-medium" style={{ color: "rgba(255,255,255,0.4)" }}>
              Commission &amp; close stats for selected period
            </p>
          </div>
        </div>
        {!loading && stats.length > 0 && (
          <span
            className="rounded-full px-2.5 py-0.5 text-xs font-bold"
            style={{ background: "rgba(255,255,255,0.06)", color: "rgba(255,255,255,0.5)" }}
          >
            {stats.length} rep{stats.length !== 1 ? "s" : ""}
          </span>
        )}
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
              {COLUMNS.map((col) => (
                <th
                  key={col.label}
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
              Array.from({ length: 4 }).map((_, i) => <SkeletonRow key={i} />)
            ) : stats.length === 0 ? (
              <tr>
                <td
                  colSpan={COLUMNS.length}
                  className="py-12 text-center text-sm font-medium"
                  style={{ color: "rgba(255,255,255,0.3)" }}
                >
                  No rep activity in this period
                </td>
              </tr>
            ) : (
              stats.map((rep, idx) => (
                <tr
                  key={rep.id}
                  className="group transition-colors"
                  style={{
                    backgroundColor: idx % 2 === 1 ? "#161616" : "#1a1a1a",
                    borderBottom: "1px solid rgba(255,255,255,0.04)",
                  }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLTableRowElement).style.backgroundColor =
                      "rgba(230,0,0,0.06)";
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLTableRowElement).style.backgroundColor =
                      idx % 2 === 1 ? "#161616" : "#1a1a1a";
                  }}
                >
                  {/* Name + rank */}
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-2.5">
                      {idx < 3 ? (
                        <span
                          className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold ${RANK_STYLES[idx]}`}
                        >
                          {idx === 0 ? <Trophy className="h-3 w-3" /> : idx + 1}
                        </span>
                      ) : (
                        <span
                          className="flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-medium"
                          style={{ background: "rgba(255,255,255,0.06)", color: "rgba(255,255,255,0.4)" }}
                        >
                          {idx + 1}
                        </span>
                      )}
                      <span className="font-semibold text-white">{rep.name || "—"}</span>
                    </div>
                  </td>

                  {/* Role */}
                  <td className="px-4 py-3.5">
                    {rep.role ? (
                      <span className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-bold capitalize ${getRoleStyle(rep.role)}`}>
                        {rep.role}
                      </span>
                    ) : (
                      <span style={{ color: "rgba(255,255,255,0.3)" }}>—</span>
                    )}
                  </td>

                  {/* Calls Set */}
                  <td className="px-4 py-3.5 text-right font-semibold" style={{ color: "rgba(255,255,255,0.8)" }}>
                    {rep.callsSet}
                  </td>

                  {/* On Calendar */}
                  <td className="px-4 py-3.5 text-right" style={{ color: "rgba(255,255,255,0.6)" }}>
                    {rep.callsOnCalendar}
                  </td>

                  {/* Closes */}
                  <td className="px-4 py-3.5 text-right font-semibold" style={{ color: "rgba(255,255,255,0.8)" }}>
                    {rep.closedDeals}
                  </td>

                  {/* Close Rate */}
                  <td className="px-4 py-3.5 text-right">
                    {rep.closedDeals > 0 ? (
                      <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-bold ${getRateStyle(rep.closeRate)}`}>
                        {rep.closeRate}%
                      </span>
                    ) : (
                      <span style={{ color: "rgba(255,255,255,0.3)" }}>—</span>
                    )}
                  </td>

                  {/* Commission */}
                  <td className="px-4 py-3.5 text-right">
                    <p className="font-extrabold text-[#E60000]">{currency(rep.commission)}</p>
                    {(rep.setterCommission > 0 || rep.closerCommission > 0) && (
                      <p className="mt-0.5 text-[11px] font-medium" style={{ color: "rgba(255,255,255,0.35)" }}>
                        {rep.setterCommission > 0 && <span>Set: {currency(rep.setterCommission)}</span>}
                        {rep.setterCommission > 0 && rep.closerCommission > 0 && <span className="mx-1">·</span>}
                        {rep.closerCommission > 0 && <span>Close: {currency(rep.closerCommission)}</span>}
                      </p>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
