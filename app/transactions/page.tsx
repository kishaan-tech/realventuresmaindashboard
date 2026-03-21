"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  subDays,
  format,
  parseISO,
  isWithinInterval,
  startOfDay,
  endOfDay,
  isValid,
} from "date-fns";
import PageShell from "@/components/PageShell";
import TopBar from "@/components/TopBar";
import DataTable, { Column } from "@/components/DataTable";
import { DateRange } from "@/components/DateRangePicker";
import type { TransactionRecord } from "@/lib/airtable";

const REFRESH_INTERVAL_MS = 60_000;

function inRange(
  dateStr: string | null | undefined,
  range: DateRange
): boolean {
  if (!dateStr) return false;
  try {
    const d = parseISO(dateStr);
    return (
      isValid(d) &&
      isWithinInterval(d, {
        start: startOfDay(range.start),
        end: endOfDay(range.end),
      })
    );
  } catch {
    return false;
  }
}

function fmtDate(v: unknown): React.ReactNode {
  if (!v || typeof v !== "string") return <span style={{ color: "rgba(255,255,255,0.2)" }}>—</span>;
  try {
    return format(parseISO(v), "MMM d, yyyy");
  } catch {
    return String(v);
  }
}

function fmtCurrency(v: unknown): React.ReactNode {
  const num = typeof v === "number" ? v : parseFloat(String(v ?? ""));
  if (isNaN(num) || num === 0)
    return <span style={{ color: "rgba(255,255,255,0.2)" }}>—</span>;
  return (
    <span style={{ color: "#E60000", fontWeight: 700 }}>
      {num.toLocaleString("en-US", {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 0,
      })}
    </span>
  );
}

function StatusBadge({ v }: { v: unknown }) {
  const val = String(v ?? "").toLowerCase();
  const colors: Record<string, { bg: string; text: string }> = {
    paid:      { bg: "rgba(74,222,128,0.12)",  text: "#4ade80" },
    pending:   { bg: "rgba(250,204,21,0.12)",   text: "#facc15" },
    refunded:  { bg: "rgba(230,0,0,0.12)",      text: "#E60000" },
    cancelled: { bg: "rgba(255,255,255,0.06)",  text: "rgba(255,255,255,0.4)" },
  };
  const key = Object.keys(colors).find((k) => val.includes(k)) ?? "";
  const style = colors[key] ?? { bg: "rgba(255,255,255,0.06)", text: "rgba(255,255,255,0.5)" };
  if (!v) return <span style={{ color: "rgba(255,255,255,0.2)" }}>—</span>;
  return (
    <span
      className="rounded-full px-2.5 py-0.5 text-xs font-semibold"
      style={{ background: style.bg, color: style.text }}
    >
      {String(v)}
    </span>
  );
}

const columns: Column[] = [
  { key: "date", label: "Date", render: fmtDate },
  { key: "amount", label: "Amount", align: "right", render: fmtCurrency },
  { key: "status", label: "Status", render: (v) => <StatusBadge v={v} /> },
  { key: "setBy", label: "Set By" },
  { key: "closedBy", label: "Closed By" },
  { key: "setterCommission", label: "Setter Comm.", align: "right", render: fmtCurrency },
  { key: "closerCommission", label: "Closer Comm.", align: "right", render: fmtCurrency },
];

export default function TransactionsPage() {
  const [dateRange, setDateRange] = useState<DateRange>({
    start: subDays(new Date(), 29),
    end: new Date(),
  });
  const [records, setRecords] = useState<TransactionRecord[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const loadData = useCallback(async (isBackground = false) => {
    if (isBackground) setIsRefreshing(true);
    else setLoadingData(true);
    setFetchError(null);
    try {
      const res = await fetch("/api/transactions");
      if (!res.ok) throw new Error("Failed to load transactions.");
      setRecords(await res.json());
      setLastUpdated(new Date());
    } catch (err) {
      setFetchError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoadingData(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => { loadData(false); }, [loadData]);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => {
    timerRef.current = setInterval(() => loadData(true), REFRESH_INTERVAL_MS);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [loadData]);

  const filtered = records.filter((r) => inRange(r.date, dateRange));

  const totalAmount = filtered.reduce((s, r) => s + (r.amount ?? 0), 0);

  return (
    <PageShell>
      <TopBar
        dateRange={dateRange}
        onDateRangeChange={setDateRange}
        isRefreshing={isRefreshing}
        loadingData={loadingData}
        lastUpdated={lastUpdated}
        onRefresh={() => loadData(true)}
      />

      <main className="flex-1 overflow-y-auto px-8 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-white tracking-tight">Transactions</h1>
          <p className="mt-1 text-sm font-medium" style={{ color: "rgba(255,255,255,0.45)" }}>
            {loadingData
              ? "Loading…"
              : `${filtered.length} transaction${filtered.length !== 1 ? "s" : ""} · Total: `}
            {!loadingData && (
              <span className="font-bold" style={{ color: "#E60000" }}>
                {totalAmount.toLocaleString("en-US", {
                  style: "currency",
                  currency: "USD",
                  maximumFractionDigits: 0,
                })}
              </span>
            )}
          </p>
        </div>

        {fetchError && (
          <div
            className="mb-6 flex items-start justify-between rounded-lg px-4 py-3 text-sm font-semibold text-[#E60000]"
            style={{ background: "rgba(230,0,0,0.1)", border: "1px solid rgba(230,0,0,0.3)" }}
          >
            <span><strong>Error:</strong> {fetchError}</span>
            <button
              onClick={() => loadData(false)}
              className="ml-4 flex-shrink-0 rounded-[10px] px-3 py-1 text-xs font-bold text-white transition-opacity hover:opacity-80"
              style={{ background: "#E60000" }}
            >
              Retry
            </button>
          </div>
        )}

        <div
          className="rounded-xl overflow-hidden"
          style={{ background: "#1a1a1a", border: "1px solid rgba(255,255,255,0.08)" }}
        >
          <div
            className="px-5 py-4"
            style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}
          >
            <h2 className="text-sm font-bold text-white tracking-tight">All Transactions</h2>
            <p className="text-xs mt-0.5" style={{ color: "rgba(255,255,255,0.4)" }}>
              Filtered by selected date range
            </p>
          </div>
          <DataTable
            columns={columns}
            data={filtered as unknown as Record<string, unknown>[]}
            loading={loadingData}
            emptyMessage="No transactions in this period"
          />
        </div>

        <div className="h-8" />
      </main>
    </PageShell>
  );
}
