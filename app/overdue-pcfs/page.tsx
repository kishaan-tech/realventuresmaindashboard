"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { format, parseISO, isValid, formatDistanceToNow } from "date-fns";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import PageShell from "@/components/PageShell";
import TopBar from "@/components/TopBar";
import DataTable, { Column } from "@/components/DataTable";
import { DateRange } from "@/components/DateRangePicker";
import { subDays } from "date-fns";
import type { BookingRecord } from "@/lib/airtable";

const REFRESH_INTERVAL_MS = 60_000;

function fmtDateTime(v: unknown): React.ReactNode {
  if (!v || typeof v !== "string") return <span style={{ color: "rgba(255,255,255,0.2)" }}>—</span>;
  try {
    const d = parseISO(v);
    return (
      <span>
        <span className="text-white">{format(d, "MMM d, yyyy")}</span>
        <span className="ml-1.5 text-xs" style={{ color: "rgba(255,255,255,0.4)" }}>
          {format(d, "h:mm a")} · {formatDistanceToNow(d, { addSuffix: true })}
        </span>
      </span>
    );
  } catch {
    return String(v);
  }
}

function FillPCFButton(_value: unknown, row: Record<string, unknown>): React.ReactNode {
  const formLink = row.formLink as string | null;
  if (!formLink) {
    return (
      <span
        className="rounded-full px-2.5 py-0.5 text-xs font-semibold"
        style={{ background: "rgba(255,255,255,0.06)", color: "rgba(255,255,255,0.35)" }}
      >
        No Link
      </span>
    );
  }
  return (
    <a
      href={formLink}
      target="_blank"
      rel="noopener noreferrer"
      className="rounded-lg px-3 py-1.5 text-xs font-bold text-white transition-opacity hover:opacity-80"
      style={{ background: "#E60000", boxShadow: "0 0 10px rgba(230,0,0,0.45)" }}
    >
      Fill PCF ↗
    </a>
  );
}

const columns: Column[] = [
  { key: "leadName",  label: "Lead Name" },
  { key: "startTime", label: "Start Time", render: fmtDateTime },
  { key: "setBy",     label: "Set By" },
  { key: "closedBy",  label: "Closer" },
  { key: "formLink",  label: "Action", align: "right", render: FillPCFButton },
];

export default function OverduePCFsPage() {
  // Date range in TopBar is for UI consistency — this page always shows current overdue items
  const [dateRange, setDateRange] = useState<DateRange>({
    start: subDays(new Date(), 29),
    end: new Date(),
  });
  const [records, setRecords] = useState<BookingRecord[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const loadData = useCallback(async (isBackground = false) => {
    if (isBackground) setIsRefreshing(true);
    else setLoadingData(true);
    setFetchError(null);
    try {
      const res = await fetch("/api/overdue-pcfs");
      if (!res.ok) throw new Error("Failed to load overdue PCFs.");
      const data = await res.json();
      setRecords(data);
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

  const allCaughtUp = !loadingData && !fetchError && records.length === 0;

  // Sort oldest-overdue first for the urgency indicator
  const oldestOverdue = records.length > 0 && records[records.length - 1].startTime
    ? parseISO(records[records.length - 1].startTime!)
    : null;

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
        {/* Header */}
        <div className="mb-6 flex items-start justify-between">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-white tracking-tight">Overdue PCFs</h1>
              {!loadingData && records.length > 0 && (
                <span
                  className="rounded-full px-3 py-0.5 text-sm font-bold text-white"
                  style={{ background: "#E60000", boxShadow: "0 0 12px rgba(230,0,0,0.4)" }}
                >
                  {records.length}
                </span>
              )}
            </div>
            <p className="mt-1 text-sm font-medium" style={{ color: "rgba(255,255,255,0.45)" }}>
              {loadingData
                ? "Loading…"
                : allCaughtUp
                ? "All post-call forms are filled in"
                : `${records.length} booking${records.length !== 1 ? "s" : ""} with missing post-call forms${
                    oldestOverdue && isValid(oldestOverdue)
                      ? ` · oldest overdue ${formatDistanceToNow(oldestOverdue, { addSuffix: true })}`
                      : ""
                  }`}
            </p>
          </div>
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

        {/* All caught up state */}
        {allCaughtUp ? (
          <div
            className="flex flex-col items-center justify-center rounded-xl py-20"
            style={{ background: "#1a1a1a", border: "1px solid rgba(255,255,255,0.08)" }}
          >
            <div
              className="mb-4 flex h-16 w-16 items-center justify-center rounded-full"
              style={{ background: "rgba(74,222,128,0.12)" }}
            >
              <CheckCircle2 className="h-8 w-8" style={{ color: "#4ade80" }} />
            </div>
            <p className="text-lg font-bold text-white">All caught up!</p>
            <p className="mt-1 text-sm font-medium" style={{ color: "rgba(255,255,255,0.4)" }}>
              No overdue post-call forms at the moment.
            </p>
          </div>
        ) : (
          <div
            className="rounded-xl overflow-hidden"
            style={{ background: "#1a1a1a", border: "1px solid rgba(255,255,255,0.08)" }}
          >
            {/* Table header */}
            <div
              className="flex items-center gap-3 px-5 py-4"
              style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}
            >
              <div
                className="flex h-8 w-8 items-center justify-center rounded-lg"
                style={{ background: "rgba(230,0,0,0.12)" }}
              >
                <AlertTriangle className="h-4 w-4 text-[#E60000]" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-white tracking-tight">
                  Bookings awaiting PCF
                </h2>
                <p className="text-xs mt-0.5" style={{ color: "rgba(255,255,255,0.4)" }}>
                  Sorted by most recently overdue first · click Fill PCF to open the form
                </p>
              </div>
            </div>

            <DataTable
              columns={columns}
              data={records as unknown as Record<string, unknown>[]}
              loading={loadingData}
              emptyMessage="No overdue PCFs"
            />
          </div>
        )}

        <div className="h-8" />
      </main>
    </PageShell>
  );
}
