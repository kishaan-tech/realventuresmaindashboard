"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { subDays } from "date-fns";
import PageShell from "@/components/PageShell";
import TopBar from "@/components/TopBar";
import AdvancedMetricsSection from "@/components/AdvancedMetricsSection";
import { DateRange } from "@/components/DateRangePicker";
import { calculateAdvancedMetrics, AdvancedMetrics } from "@/lib/data-processing";
import type {
  BookingRecord,
  TransactionRecord,
  LeadRecord,
} from "@/lib/airtable";

const REFRESH_INTERVAL_MS = 60_000;

export default function AdvancedMetricsPage() {
  const [dateRange, setDateRange] = useState<DateRange>({
    start: subDays(new Date(), 29),
    end: new Date(),
  });

  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [leads, setLeads] = useState<LeadRecord[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const loadData = useCallback(async (isBackground = false) => {
    if (isBackground) setIsRefreshing(true);
    else setLoadingData(true);
    setFetchError(null);

    try {
      const [bookingsRes, transactionsRes, leadsRes] = await Promise.all([
        fetch("/api/bookings"),
        fetch("/api/transactions"),
        fetch("/api/leads"),
      ]);

      if (!bookingsRes.ok || !transactionsRes.ok || !leadsRes.ok) {
        throw new Error("One or more Airtable requests failed.");
      }

      const [bookingsData, transactionsData, leadsData] = await Promise.all([
        bookingsRes.json(),
        transactionsRes.json(),
        leadsRes.json(),
      ]);

      setBookings(bookingsData);
      setTransactions(transactionsData);
      setLeads(leadsData);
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

  const ready = !loadingData && !fetchError;
  const advancedMetrics: AdvancedMetrics | null = ready
    ? calculateAdvancedMetrics(leads, bookings, transactions, dateRange)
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
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-white tracking-tight">Advanced Metrics</h1>
          <p className="mt-1 text-sm font-medium" style={{ color: "rgba(255,255,255,0.45)" }}>
            Funnel conversion, call performance, and PCF objections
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

        <AdvancedMetricsSection
          metrics={advancedMetrics}
          loading={loadingData}
          showHeader={false}
        />

        <div className="h-8" />
      </main>
    </PageShell>
  );
}
