"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  subDays,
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
import type { SalesRepRecord, TransactionRecord } from "@/lib/airtable";

const REFRESH_INTERVAL_MS = 60_000;

function inRange(dateStr: string | null | undefined, range: DateRange): boolean {
  if (!dateStr) return false;
  try {
    const d = parseISO(dateStr);
    return (
      isValid(d) &&
      isWithinInterval(d, { start: startOfDay(range.start), end: endOfDay(range.end) })
    );
  } catch {
    return false;
  }
}

function fmtPercent(v: unknown): React.ReactNode {
  if (v == null) return <span style={{ color: "rgba(255,255,255,0.2)" }}>—</span>;
  const num = typeof v === "number" ? v : parseFloat(String(v));
  if (isNaN(num)) return <span style={{ color: "rgba(255,255,255,0.2)" }}>—</span>;
  return `${(num * 100).toFixed(0)}%`;
}

function fmtCurrency(v: unknown): React.ReactNode {
  const num = typeof v === "number" ? v : parseFloat(String(v ?? "0"));
  return (
    <span style={{ color: "#E60000", fontWeight: 700 }}>
      {(isNaN(num) ? 0 : num).toLocaleString("en-US", {
        style: "currency",
        currency: "USD",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}
    </span>
  );
}

function RoleBadge({ v }: { v: unknown }) {
  const val = String(v ?? "").toLowerCase();
  if (!v) return <span style={{ color: "rgba(255,255,255,0.2)" }}>—</span>;
  const isCloser = val.includes("closer") || val.includes("close");
  const isSetter = val.includes("setter") || val.includes("set");
  return (
    <span
      className="rounded-full px-2.5 py-0.5 text-xs font-semibold"
      style={
        isCloser
          ? { background: "rgba(230,0,0,0.15)", color: "#E60000" }
          : isSetter
          ? { background: "rgba(59,130,246,0.12)", color: "#60a5fa" }
          : { background: "rgba(255,255,255,0.06)", color: "rgba(255,255,255,0.5)" }
      }
    >
      {String(v)}
    </span>
  );
}

const columns: Column[] = [
  { key: "name",         label: "Rep Name" },
  { key: "email",        label: "Email" },
  { key: "role",         label: "Role",        render: (v) => <RoleBadge v={v} /> },
  { key: "setPercent",   label: "Set %",        align: "right", render: fmtPercent },
  { key: "closePercent", label: "Close %",      align: "right", render: fmtPercent },
  { key: "totalEarned",  label: "Total Earned", align: "right", render: fmtCurrency },
];

export default function SalesRepsPage() {
  const [dateRange, setDateRange] = useState<DateRange>({
    start: subDays(new Date(), 29),
    end: new Date(),
  });
  const [reps, setReps] = useState<SalesRepRecord[]>([]);
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const loadData = useCallback(async (isBackground = false) => {
    if (isBackground) setIsRefreshing(true);
    else setLoadingData(true);
    setFetchError(null);
    try {
      const [repsRes, txRes] = await Promise.all([
        fetch("/api/sales-reps"),
        fetch("/api/transactions"),
      ]);
      if (!repsRes.ok || !txRes.ok) throw new Error("Failed to load data.");
      const [repsData, txData] = await Promise.all([repsRes.json(), txRes.json()]);
      setReps(repsData);
      setTransactions(txData);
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

  // Recompute whenever reps, transactions, or dateRange changes
  const tableData = useMemo(() => {
    const filteredTx = transactions.filter((t) => inRange(t.date, dateRange));
    return reps.map((rep) => {
      const totalEarned = filteredTx.reduce((sum, t) => {
        let earned = 0;
        if (t.setBy === rep.name)    earned += t.setterCommission;
        if (t.closedBy === rep.name) earned += t.closerCommission;
        return sum + earned;
      }, 0);
      return { ...rep, totalEarned };
    });
  }, [reps, transactions, dateRange]);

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
          <h1 className="text-2xl font-bold text-white tracking-tight">Sales Reps</h1>
          <p className="mt-1 text-sm font-medium" style={{ color: "rgba(255,255,255,0.45)" }}>
            {loadingData
              ? "Loading…"
              : `${reps.length} rep${reps.length !== 1 ? "s" : ""} · earnings filtered by date range`}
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
            <h2 className="text-sm font-bold text-white tracking-tight">All Sales Reps</h2>
            <p className="text-xs mt-0.5" style={{ color: "rgba(255,255,255,0.4)" }}>
              Total Earned reflects commissions from transactions in the selected date range
            </p>
          </div>
          <DataTable
            columns={columns}
            data={tableData as unknown as Record<string, unknown>[]}
            loading={loadingData}
            emptyMessage="No sales reps found"
          />
        </div>

        <div className="h-8" />
      </main>
    </PageShell>
  );
}
