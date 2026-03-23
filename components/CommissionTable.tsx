"use client";

import { useEffect, useMemo, useState } from "react";
import {
  format,
  parseISO,
  isValid,
  startOfMonth,
  endOfMonth,
  startOfDay,
  endOfDay,
  isWithinInterval,
} from "date-fns";
import { ChevronDown, Trophy, Users } from "lucide-react";
import { RepStats } from "@/lib/data-processing";
import type { TransactionRecord, BookingRecord } from "@/lib/airtable";

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface CommissionTableProps {
  stats: RepStats[];
  transactions: TransactionRecord[];
  bookings: BookingRecord[];
  loading?: boolean;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const DATA_COLS = [
  { label: "Rep Name",   align: "left"  },
  { label: "Role",       align: "left"  },
  { label: "Calls Set",  align: "right" },
  { label: "On Cal",     align: "right" },
  { label: "Closes",     align: "right" },
  { label: "Close Rate", align: "right" },
  { label: "Commission", align: "right" },
];
const TOTAL_COLS = DATA_COLS.length + 1; // +1 for chevron

function getRateStyle(r: number) {
  if (r >= 75) return "bg-[rgba(16,185,129,0.15)] text-emerald-400";
  if (r >= 50) return "bg-[rgba(245,158,11,0.15)] text-amber-400";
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
  return n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 });
}
const RANK_STYLES = [
  "bg-[rgba(245,158,11,0.2)] text-amber-400",
  "bg-[rgba(255,255,255,0.1)] text-white/60",
  "bg-[rgba(230,0,0,0.15)] text-[#E60000]",
];

// ---------------------------------------------------------------------------
// Expanded breakdown row
// ---------------------------------------------------------------------------

function ExpandedRow({
  rep,
  transactions,
  bookings,
}: {
  rep: RepStats;
  transactions: TransactionRecord[];
  bookings: BookingRecord[];
}) {
  const today = new Date();
  const [from, setFrom] = useState(format(startOfMonth(today), "yyyy-MM-dd"));
  const [to,   setTo]   = useState(format(endOfMonth(today),   "yyyy-MM-dd"));
  // Animate open after mount
  const [visible, setVisible] = useState(false);
  useEffect(() => { const t = setTimeout(() => setVisible(true), 10); return () => clearTimeout(t); }, []);

  // bookingId → leadName lookup
  const leadByBookingId = useMemo(() => {
    const m = new Map<string, string>();
    for (const b of bookings) m.set(b.id, b.leadName);
    return m;
  }, [bookings]);

  const filteredTx = useMemo(() => {
    const f = parseISO(from);
    const t = parseISO(to);
    if (!isValid(f) || !isValid(t)) return [];
    const interval = { start: startOfDay(f), end: endOfDay(t) };
    return transactions.filter((tx) => {
      if (tx.setBy !== rep.name && tx.closedBy !== rep.name) return false;
      if (!tx.date) return true;
      const d = parseISO(tx.date);
      return isValid(d) && isWithinInterval(d, interval);
    });
  }, [transactions, rep.name, from, to]);

  const totalCommission = filteredTx.reduce((sum, tx) => {
    if (tx.setBy    === rep.name) sum += tx.setterCommission;
    if (tx.closedBy === rep.name) sum += tx.closerCommission;
    return sum;
  }, 0);

  const darkInput: React.CSSProperties = {
    background: "rgba(255,255,255,0.05)",
    border: "1px solid rgba(255,255,255,0.1)",
    borderRadius: 8,
    color: "#fff",
    fontSize: 12,
    fontWeight: 600,
    padding: "5px 10px",
    colorScheme: "dark",
  };

  return (
    <tr>
      <td colSpan={TOTAL_COLS} style={{ padding: 0, border: "none" }}>
        <div
          style={{
            maxHeight: visible ? "700px" : "0px",
            opacity: visible ? 1 : 0,
            overflow: "hidden",
            transition: "max-height 0.35s ease, opacity 0.25s ease",
          }}
        >
          <div
            className="px-6 py-5"
            style={{
              background: "#141414",
              borderBottom: "1px solid rgba(255,255,255,0.06)",
              borderLeft: "3px solid #E60000",
            }}
          >
            {/* Date range picker */}
            <div className="flex items-center gap-3 mb-5">
              <span className="text-[11px] font-bold uppercase tracking-widest" style={{ color: "rgba(255,255,255,0.35)" }}>
                Filter range
              </span>
              <div className="flex items-center gap-2">
                <label className="text-xs font-semibold" style={{ color: "rgba(255,255,255,0.45)" }}>From</label>
                <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} style={darkInput} />
              </div>
              <div className="flex items-center gap-2">
                <label className="text-xs font-semibold" style={{ color: "rgba(255,255,255,0.45)" }}>To</label>
                <input type="date" value={to}   onChange={(e) => setTo(e.target.value)}   style={darkInput} />
              </div>
            </div>

            {/* Transactions table */}
            {filteredTx.length === 0 ? (
              <p className="py-6 text-center text-sm font-medium" style={{ color: "rgba(255,255,255,0.3)" }}>
                No transactions for {rep.name} in this period
              </p>
            ) : (
              <div className="overflow-x-auto rounded-lg" style={{ border: "1px solid rgba(255,255,255,0.07)" }}>
                <table className="w-full text-xs">
                  <thead>
                    <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
                      {["Date", "Lead Name", "Amount", "Commission"].map((h, i) => (
                        <th
                          key={h}
                          className={`px-4 py-2.5 font-bold uppercase tracking-wider ${i >= 2 ? "text-right" : "text-left"}`}
                          style={{ color: "rgba(255,255,255,0.3)", background: "rgba(255,255,255,0.02)" }}
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filteredTx.map((tx, i) => {
                      const leadName = tx.bookingId ? (leadByBookingId.get(tx.bookingId) ?? "—") : "—";
                      const isEven   = i % 2 === 0;
                      const commAsSetter = tx.setBy    === rep.name ? tx.setterCommission : 0;
                      const commAsCloser = tx.closedBy === rep.name ? tx.closerCommission : 0;
                      const repComm = commAsSetter + commAsCloser;
                      const roleLabel = commAsSetter > 0 && commAsCloser > 0
                        ? "Both" : commAsSetter > 0 ? "Setter" : "Closer";

                      return (
                        <tr
                          key={tx.id}
                          style={{ background: isEven ? "rgba(255,255,255,0.015)" : "transparent", borderBottom: "1px solid rgba(255,255,255,0.04)" }}
                        >
                          <td className="px-4 py-2.5" style={{ color: "rgba(255,255,255,0.65)" }}>
                            {tx.date ? format(parseISO(tx.date), "MMM d, yyyy") : "—"}
                          </td>
                          <td className="px-4 py-2.5 font-medium text-white">{leadName}</td>
                          <td className="px-4 py-2.5 text-right font-semibold" style={{ color: "rgba(255,255,255,0.7)" }}>
                            {currency(tx.amount)}
                          </td>
                          <td className="px-4 py-2.5 text-right">
                            <span className="font-bold text-[#E60000]">{currency(repComm)}</span>
                            <span className="ml-1.5 text-[10px] font-semibold rounded-full px-1.5 py-0.5"
                              style={{ background: "rgba(230,0,0,0.12)", color: "rgba(230,0,0,0.8)" }}>
                              {roleLabel}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* Summary line */}
            <div
              className="mt-4 flex items-center justify-between rounded-lg px-4 py-3"
              style={{ background: "rgba(230,0,0,0.07)", border: "1px solid rgba(230,0,0,0.2)" }}
            >
              <span className="text-xs font-semibold" style={{ color: "rgba(255,255,255,0.5)" }}>
                Total Transactions: <span className="text-white font-bold">{filteredTx.length}</span>
              </span>
              <span className="text-sm font-extrabold text-[#E60000]">
                Total Commission: {currency(totalCommission)}
              </span>
            </div>
          </div>
        </div>
      </td>
    </tr>
  );
}

// ---------------------------------------------------------------------------
// Skeleton
// ---------------------------------------------------------------------------

function SkeletonRow() {
  return (
    <tr>
      {Array.from({ length: TOTAL_COLS }).map((_, i) => (
        <td key={i} className="px-4 py-3.5">
          <div className="h-3.5 w-full animate-pulse rounded" style={{ background: "rgba(255,255,255,0.06)" }} />
        </td>
      ))}
    </tr>
  );
}

// ---------------------------------------------------------------------------
// Rep row with hover
// ---------------------------------------------------------------------------

function RepRow({
  rep, idx, isExpanded, onToggle, transactions, bookings,
}: {
  rep: RepStats;
  idx: number;
  isExpanded: boolean;
  onToggle: () => void;
  transactions: TransactionRecord[];
  bookings: BookingRecord[];
}) {
  const [hovered, setHovered] = useState(false);
  const base = idx % 2 === 1 ? "#161616" : "#1a1a1a";

  return (
    <>
      <tr
        onClick={onToggle}
        style={{
          backgroundColor: isExpanded ? "rgba(230,0,0,0.07)" : hovered ? "rgba(230,0,0,0.06)" : base,
          borderBottom: isExpanded ? "none" : "1px solid rgba(255,255,255,0.04)",
          cursor: "pointer",
          transition: "background-color 0.15s",
        }}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        {/* Chevron */}
        <td className="pl-4 pr-2 py-3.5 w-8">
          <ChevronDown
            className="h-4 w-4 flex-shrink-0 transition-transform duration-300"
            style={{
              color: isExpanded ? "#E60000" : "rgba(255,255,255,0.3)",
              transform: isExpanded ? "rotate(180deg)" : "rotate(0deg)",
            }}
          />
        </td>

        {/* Name + rank */}
        <td className="px-3 py-3.5">
          <div className="flex items-center gap-2.5">
            {idx < 3 ? (
              <span className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold ${RANK_STYLES[idx]}`}>
                {idx === 0 ? <Trophy className="h-3 w-3" /> : idx + 1}
              </span>
            ) : (
              <span className="flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-medium"
                style={{ background: "rgba(255,255,255,0.06)", color: "rgba(255,255,255,0.4)" }}>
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
          ) : <span style={{ color: "rgba(255,255,255,0.3)" }}>—</span>}
        </td>

        {/* Calls Set */}
        <td className="px-4 py-3.5 text-right font-semibold" style={{ color: "rgba(255,255,255,0.8)" }}>{rep.callsSet}</td>

        {/* On Cal */}
        <td className="px-4 py-3.5 text-right" style={{ color: "rgba(255,255,255,0.6)" }}>{rep.callsOnCalendar}</td>

        {/* Closes */}
        <td className="px-4 py-3.5 text-right font-semibold" style={{ color: "rgba(255,255,255,0.8)" }}>{rep.closedDeals}</td>

        {/* Close Rate */}
        <td className="px-4 py-3.5 text-right">
          {rep.closedDeals > 0 ? (
            <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-bold ${getRateStyle(rep.closeRate)}`}>
              {rep.closeRate}%
            </span>
          ) : <span style={{ color: "rgba(255,255,255,0.3)" }}>—</span>}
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

      {isExpanded && (
        <ExpandedRow rep={rep} transactions={transactions} bookings={bookings} />
      )}
    </>
  );
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

export default function CommissionTable({
  stats,
  transactions,
  bookings,
  loading = false,
}: CommissionTableProps) {
  const [expandedRepId, setExpandedRepId] = useState<string | null>(null);

  function toggleRep(id: string) {
    setExpandedRepId((prev) => (prev === id ? null : id));
  }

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
          <div className="flex h-8 w-8 items-center justify-center rounded-lg" style={{ background: "rgba(230,0,0,0.12)" }}>
            <Users className="h-4 w-4 text-[#E60000]" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white">Rep Performance</h2>
            <p className="text-xs font-medium" style={{ color: "rgba(255,255,255,0.4)" }}>
              Click a row to view transaction breakdown
            </p>
          </div>
        </div>
        {!loading && stats.length > 0 && (
          <span className="rounded-full px-2.5 py-0.5 text-xs font-bold"
            style={{ background: "rgba(255,255,255,0.06)", color: "rgba(255,255,255,0.5)" }}>
            {stats.length} rep{stats.length !== 1 ? "s" : ""}
          </span>
        )}
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
              <th className="w-8 pl-4 pr-2 py-3" />
              {DATA_COLS.map((col) => (
                <th
                  key={col.label}
                  className={`px-4 py-3 text-[11px] font-bold uppercase tracking-wider ${col.align === "right" ? "text-right" : "text-left"}`}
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
                <td colSpan={TOTAL_COLS} className="py-12 text-center text-sm font-medium"
                  style={{ color: "rgba(255,255,255,0.3)" }}>
                  No rep activity in this period
                </td>
              </tr>
            ) : (
              stats.map((rep, idx) => (
                <RepRow
                  key={rep.id}
                  rep={rep}
                  idx={idx}
                  isExpanded={expandedRepId === rep.id}
                  onToggle={() => toggleRep(rep.id)}
                  transactions={transactions}
                  bookings={bookings}
                />
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
