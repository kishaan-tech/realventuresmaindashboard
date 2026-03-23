"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { subDays } from "date-fns";
import PageShell from "@/components/PageShell";
import TopBar from "@/components/TopBar";
import { DateRange } from "@/components/DateRangePicker";
import StatCards from "@/components/StatCards";
import DashboardCharts from "@/components/DashboardCharts";
import CommissionTable from "@/components/CommissionTable";
import LeadsFeed from "@/components/LeadsFeed";
import {
  calculateMetrics,
  calculateRepStats,
  getBookingsPerDay,
  getCashPerWeek,
  getCashPerDay,
  DashboardMetrics,
  RepStats,
} from "@/lib/data-processing";
import type {
  BookingRecord,
  TransactionRecord,
  SalesRepRecord,
  LeadRecord,
} from "@/lib/airtable";

const REFRESH_INTERVAL_MS = 60_000;

export default function DashboardPage() {
  const [dateRange, setDateRange] = useState<DateRange>({
    start: subDays(new Date(), 29),
    end: new Date(),
  });

  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [salesReps, setSalesReps] = useState<SalesRepRecord[]>([]);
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
      const [bookingsRes, transactionsRes, repsRes, leadsRes] = await Promise.all([
        fetch("/api/bookings"),
        fetch("/api/transactions"),
        fetch("/api/sales-reps"),
        fetch("/api/leads"),
      ]);

      if (!bookingsRes.ok || !transactionsRes.ok || !repsRes.ok || !leadsRes.ok) {
        throw new Error("One or more Airtable requests failed.");
      }

      const [bookingsData, transactionsData, repsData, leadsData] = await Promise.all([
        bookingsRes.json(),
        transactionsRes.json(),
        repsRes.json(),
        leadsRes.json(),
      ]);

      setBookings(bookingsData);
      setTransactions(transactionsData);
      setSalesReps(repsData);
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

  const refreshTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => {
    refreshTimerRef.current = setInterval(() => loadData(true), REFRESH_INTERVAL_MS);
    return () => { if (refreshTimerRef.current) clearInterval(refreshTimerRef.current); };
  }, [loadData]);

  const ready = !loadingData && !fetchError;

  const metrics: DashboardMetrics | null = ready
    ? calculateMetrics(bookings, transactions, dateRange)
    : null;

  const bookingsPerDay = ready ? getBookingsPerDay(bookings, dateRange) : [];
  const cashPerWeek    = ready ? getCashPerWeek(transactions, dateRange) : [];
  const cashPerDay     = ready ? getCashPerDay(transactions, dateRange) : [];
  const repStats: RepStats[] = ready
    ? calculateRepStats(salesReps, bookings, transactions, dateRange)
    : [];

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
          <h1 className="text-2xl font-bold text-white tracking-tight">Overview</h1>
          <p className="mt-1 text-sm font-medium" style={{ color: "rgba(255,255,255,0.45)" }}>
            Showing data for{" "}
            <span className="font-semibold text-white">
              {dateRange.start.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
            </span>
            {" → "}
            <span className="font-semibold text-white">
              {dateRange.end.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
            </span>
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

        <StatCards metrics={metrics} loading={loadingData} />

        <DashboardCharts
          bookingsPerDay={bookingsPerDay}
          cashPerWeek={cashPerWeek}
          cashPerDay={cashPerDay}
          loading={loadingData}
        />

        <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-3">
          <div className="xl:col-span-2">
              <CommissionTable stats={repStats} transactions={transactions} bookings={bookings} loading={loadingData} />
            </div>
          <div className="xl:col-span-1">
            <LeadsFeed leads={leads} loading={loadingData} />
          </div>
        </div>

        <div className="h-8" />
      </main>
    </PageShell>
  );
}
