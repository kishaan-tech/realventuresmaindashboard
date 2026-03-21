import {
  startOfDay,
  endOfDay,
  isWithinInterval,
  isValid,
  parseISO,
  format,
  eachDayOfInterval,
  startOfWeek,
  eachWeekOfInterval,
  addDays,
} from "date-fns";
import type { BookingRecord, TransactionRecord, SalesRepRecord } from "./airtable";

export interface DateRange {
  start: Date;
  end: Date;
}

export interface DashboardMetrics {
  totalCashCollected: number;
  totalBookings: number;
  totalShows: number;
  totalCloses: number;
  showRate: number;
  closeRate: number;
  cashPerBookedCall: number;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function parseDate(value: string | null): Date | null {
  if (!value) return null;
  try {
    return parseISO(value);
  } catch {
    return null;
  }
}

/**
 * Normalise a DateRange so start ≤ end and both are valid Dates.
 * Returns null if either date is invalid — callers should return early.
 */
function normalizeRange(range: DateRange): { start: Date; end: Date } | null {
  const { start, end } = range;
  if (!isValid(start) || !isValid(end)) return null;
  return start <= end ? { start, end } : { start: end, end: start };
}

function isInRange(date: Date | null, range: { start: Date; end: Date }): boolean {
  if (!date || !isValid(date)) return false;
  return isWithinInterval(date, {
    start: startOfDay(range.start),
    end: endOfDay(range.end),
  });
}

function safePercent(numerator: number, denominator: number): number {
  if (denominator === 0) return 0;
  return Math.round((numerator / denominator) * 10000) / 100;
}

// ---------------------------------------------------------------------------
// Main function
// ---------------------------------------------------------------------------

export function calculateMetrics(
  bookings: BookingRecord[],
  transactions: TransactionRecord[],
  range: DateRange
): DashboardMetrics {
  const normalRange = normalizeRange(range);

  if (!normalRange) {
    return {
      totalCashCollected: 0,
      totalBookings: 0,
      totalShows: 0,
      totalCloses: 0,
      showRate: 0,
      closeRate: 0,
      cashPerBookedCall: 0,
    };
  }

  // Filter bookings by Start Time within the date range
  const filteredBookings = bookings.filter((b) =>
    isInRange(parseDate(b.startTime), normalRange)
  );

  // Filter transactions by Date within the date range
  const filteredTransactions = transactions.filter((t) =>
    isInRange(parseDate(t.date), normalRange)
  );

  const totalBookings = filteredBookings.length;
  const totalShows = filteredBookings.filter((b) => b.showedUp).length;
  const totalCloses = filteredBookings.filter((b) => b.closed).length;

  // Cash collected is sourced from Transactions (actual payments recorded),
  // not the Bookings field, to avoid double-counting.
  const totalCashCollected = filteredTransactions.reduce(
    (sum, t) => sum + t.amount,
    0
  );

  const showRate = safePercent(totalShows, totalBookings);

  // Close rate is out of shows (those who attended), not total bookings
  const closeRate = safePercent(totalCloses, totalShows);

  const cashPerBookedCall =
    totalBookings > 0 ? Math.round(totalCashCollected / totalBookings) : 0;

  return {
    totalCashCollected,
    totalBookings,
    totalShows,
    totalCloses,
    showRate,
    closeRate,
    cashPerBookedCall,
  };
}

// ---------------------------------------------------------------------------
// Chart data — Bookings per Day
// ---------------------------------------------------------------------------

export interface DayBucket {
  day: string;   // x-axis label  e.g. "Mar 1"
  isoDate: string; // for sorting / key
  count: number;
}

export function getBookingsPerDay(
  bookings: BookingRecord[],
  range: DateRange
): DayBucket[] {
  const normalRange = normalizeRange(range);
  if (!normalRange) return [];

  // Build a map keyed by ISO date string for fast lookup
  const countByDay = new Map<string, number>();

  for (const b of bookings) {
    const date = parseDate(b.startTime);
    if (!date || !isInRange(date, normalRange)) continue;
    const key = format(date, "yyyy-MM-dd");
    countByDay.set(key, (countByDay.get(key) ?? 0) + 1);
  }

  // Fill every calendar day in the range so the chart has no gaps
  return eachDayOfInterval({
    start: startOfDay(normalRange.start),
    end: startOfDay(normalRange.end),
  }).map((day) => {
    const key = format(day, "yyyy-MM-dd");
    return {
      day: format(day, "MMM d"),
      isoDate: key,
      count: countByDay.get(key) ?? 0,
    };
  });
}

// ---------------------------------------------------------------------------
// Chart data — Cash Collected per Week
// ---------------------------------------------------------------------------

export interface WeekBucket {
  week: string;    // x-axis label  e.g. "Mar 3"
  isoDate: string; // week-start ISO date for sorting / key
  amount: number;
}

export function getCashPerWeek(
  transactions: TransactionRecord[],
  range: DateRange
): WeekBucket[] {
  const normalRange = normalizeRange(range);
  if (!normalRange) return [];

  // Keyed by the Monday (week start) ISO date string
  const amountByWeek = new Map<string, number>();

  for (const t of transactions) {
    const date = parseDate(t.date);
    if (!date || !isInRange(date, normalRange)) continue;
    const weekStart = startOfWeek(date, { weekStartsOn: 1 }); // Monday
    const key = format(weekStart, "yyyy-MM-dd");
    amountByWeek.set(key, (amountByWeek.get(key) ?? 0) + t.amount);
  }

  // Enumerate every week that overlaps the range
  const rangeStart = startOfWeek(normalRange.start, { weekStartsOn: 1 });
  const rangeEnd = startOfWeek(normalRange.end, { weekStartsOn: 1 });

  return eachWeekOfInterval(
    { start: rangeStart, end: addDays(rangeEnd, 1) },
    { weekStartsOn: 1 }
  ).map((weekStart) => {
    const key = format(weekStart, "yyyy-MM-dd");
    return {
      week: format(weekStart, "MMM d"),
      isoDate: key,
      amount: amountByWeek.get(key) ?? 0,
    };
  });
}

// ---------------------------------------------------------------------------
// Chart data — Cash Collected per Day
// ---------------------------------------------------------------------------

export interface DayCashBucket {
  day: string;     // x-axis label  e.g. "Mar 1"
  isoDate: string; // for sorting / key
  amount: number;
}

export function getCashPerDay(
  transactions: TransactionRecord[],
  range: DateRange
): DayCashBucket[] {
  const normalRange = normalizeRange(range);
  if (!normalRange) return [];

  const amountByDay = new Map<string, number>();

  for (const t of transactions) {
    const date = parseDate(t.date);
    if (!date || !isInRange(date, normalRange)) continue;
    const key = format(date, "yyyy-MM-dd");
    amountByDay.set(key, (amountByDay.get(key) ?? 0) + t.amount);
  }

  return eachDayOfInterval({
    start: startOfDay(normalRange.start),
    end: startOfDay(normalRange.end),
  }).map((day) => {
    const key = format(day, "yyyy-MM-dd");
    return {
      day: format(day, "MMM d"),
      isoDate: key,
      amount: amountByDay.get(key) ?? 0,
    };
  });
}

// ---------------------------------------------------------------------------
// Rep-level stats for CommissionTable
// ---------------------------------------------------------------------------

export interface RepStats {
  id: string;
  name: string;
  role: string;
  /** Bookings this rep SET within the range */
  callsSet: number;
  /** Calls set by this rep that showed up */
  callsOnCalendar: number;
  /** Deals this rep CLOSED within the range */
  closedDeals: number;
  /** closes ÷ shows for calls this rep closed (0–100) */
  closeRate: number;
  /** Setter commission earned from transactions in range */
  setterCommission: number;
  /** Closer commission earned from transactions in range */
  closerCommission: number;
  /** Total commission = setter + closer */
  commission: number;
}

export function calculateRepStats(
  reps: SalesRepRecord[],
  bookings: BookingRecord[],
  transactions: TransactionRecord[],
  range: DateRange
): RepStats[] {
  const normalRange = normalizeRange(range);
  if (!normalRange) return [];

  const filteredBookings = bookings.filter((b) =>
    isInRange(parseDate(b.startTime), normalRange)
  );

  const filteredTransactions = transactions.filter((t) =>
    isInRange(parseDate(t.date), normalRange)
  );

  return reps
    .map((rep) => {
      const callsSet = filteredBookings.filter(
        (b) => b.setBy === rep.name
      ).length;

      const callsOnCalendar = filteredBookings.filter(
        (b) => b.setBy === rep.name && b.showedUp
      ).length;

      const repShows = filteredBookings.filter(
        (b) => b.closedBy === rep.name && b.showedUp
      ).length;

      const closedDeals = filteredBookings.filter(
        (b) => b.closedBy === rep.name && b.closed
      ).length;

      const closeRate = safePercent(closedDeals, repShows);

      // Commission sourced directly from Transaction records for accuracy
      const setterCommission = filteredTransactions
        .filter((t) => t.setBy === rep.name)
        .reduce((sum, t) => sum + t.setterCommission, 0);

      const closerCommission = filteredTransactions
        .filter((t) => t.closedBy === rep.name)
        .reduce((sum, t) => sum + t.closerCommission, 0);

      const commission = setterCommission + closerCommission;

      return {
        id: rep.id,
        name: rep.name,
        role: rep.role,
        callsSet,
        callsOnCalendar,
        closedDeals,
        closeRate,
        setterCommission,
        closerCommission,
        commission,
      };
    })
    .filter((r) => r.callsSet > 0 || r.closedDeals > 0)
    .sort((a, b) => b.commission - a.commission);
}
