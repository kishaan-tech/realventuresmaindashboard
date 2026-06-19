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
import type {
  BookingRecord,
  TransactionRecord,
  SalesRepRecord,
  LeadRecord,
} from "./airtable";
import { LOW_TICKET_MAX_AMOUNT } from "./metrics-config";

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

function closedBookingIds(transactions: TransactionRecord[]): Set<string> {
  const ids = new Set<string>();
  for (const t of transactions) {
    if (t.amount > 0 && t.bookingId) ids.add(t.bookingId);
  }
  return ids;
}

function isBookingClosed(
  booking: BookingRecord,
  closedIds: Set<string>
): boolean {
  return booking.closed || closedIds.has(booking.id) || booking.cashCollected > 0;
}

function isLowTicketAmount(amount: number): boolean {
  return amount > 0 && amount <= LOW_TICKET_MAX_AMOUNT;
}

function leadHasBooking(lead: LeadRecord, bookingsByLeadId: Map<string, BookingRecord[]>): boolean {
  if (lead.bookingIds.length > 0) return true;
  return (bookingsByLeadId.get(lead.id)?.length ?? 0) > 0;
}

function leadHasLowTicketPurchase(
  lead: LeadRecord,
  bookingsByLeadId: Map<string, BookingRecord[]>,
  transactionsByBookingId: Map<string, TransactionRecord[]>
): boolean {
  const bookingIds = new Set([
    ...lead.bookingIds,
    ...(bookingsByLeadId.get(lead.id) ?? []).map((b) => b.id),
  ]);

  for (const bookingId of bookingIds) {
    const txs = transactionsByBookingId.get(bookingId) ?? [];
    if (txs.some((t) => isLowTicketAmount(t.amount))) return true;
  }
  return false;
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
  const closedIds = closedBookingIds(filteredTransactions);
  const totalCloses = filteredBookings.filter((b) =>
    isBookingClosed(b, closedIds)
  ).length;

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

  const closedIds = closedBookingIds(filteredTransactions);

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
        (b) => b.closedBy === rep.name && isBookingClosed(b, closedIds)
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

// ---------------------------------------------------------------------------
// Advanced funnel + objection metrics
// ---------------------------------------------------------------------------

export interface ObjectionBucket {
  objection: string;
  count: number;
  percent: number;
}

export interface AdvancedMetrics {
  // Core call metrics (mirrors dashboard basics)
  showRate: number;
  closeRate: number;
  cashPerBookedCall: number;
  totalBookings: number;
  totalShows: number;
  totalCloses: number;
  totalCashCollected: number;

  // Lead funnel
  totalLeads: number;
  qualifiedLeads: number;
  unqualifiedLeads: number;
  unknownQualificationLeads: number;
  leadsThroughQualificationStep: number;
  hasQualificationData: boolean;
  qualifiedLeadPercent: number;
  qualifiedToBookingRate: number;
  qualifiedWithBooking: number;
  /** All leads with Qualified? checked (denominator for booking rate) */
  totalQualifiedLeads: number;
  unqualifiedToLowTicketRate: number;
  unqualifiedWithLowTicket: number;
  leadToBookingRate: number;
  leadsWithBooking: number;

  // Free opt-in → full funnel (label "full" = quiz + free opt-in complete)
  freeOptInLeads: number;
  fullFunnelLeads: number;
  freeTrainingToQuizCompletionRate: number;
  hasQuizFunnelData: boolean;

  // PCF objections
  objectionBreakdown: ObjectionBucket[];
  totalObjectionsRecorded: number;
}

export function calculateAdvancedMetrics(
  leads: LeadRecord[],
  bookings: BookingRecord[],
  transactions: TransactionRecord[],
  range: DateRange
): AdvancedMetrics {
  const empty: AdvancedMetrics = {
    showRate: 0,
    closeRate: 0,
    cashPerBookedCall: 0,
    totalBookings: 0,
    totalShows: 0,
    totalCloses: 0,
    totalCashCollected: 0,
    totalLeads: 0,
    qualifiedLeads: 0,
    unqualifiedLeads: 0,
    unknownQualificationLeads: 0,
    leadsThroughQualificationStep: 0,
    hasQualificationData: false,
    qualifiedLeadPercent: 0,
    qualifiedToBookingRate: 0,
    qualifiedWithBooking: 0,
    totalQualifiedLeads: 0,
    unqualifiedToLowTicketRate: 0,
    unqualifiedWithLowTicket: 0,
    leadToBookingRate: 0,
    leadsWithBooking: 0,
    freeOptInLeads: 0,
    fullFunnelLeads: 0,
    freeTrainingToQuizCompletionRate: 0,
    hasQuizFunnelData: false,
    objectionBreakdown: [],
    totalObjectionsRecorded: 0,
  };

  const normalRange = normalizeRange(range);
  if (!normalRange) return empty;

  const core = calculateMetrics(bookings, transactions, range);

  const filteredLeads = leads.filter((l) =>
    isInRange(parseDate(l.dateAdded), normalRange)
  );

  const bookingsByLeadId = new Map<string, BookingRecord[]>();
  for (const booking of bookings) {
    if (!booking.leadId) continue;
    const list = bookingsByLeadId.get(booking.leadId) ?? [];
    list.push(booking);
    bookingsByLeadId.set(booking.leadId, list);
  }

  const transactionsByBookingId = new Map<string, TransactionRecord[]>();
  for (const tx of transactions) {
    if (!tx.bookingId) continue;
    const list = transactionsByBookingId.get(tx.bookingId) ?? [];
    list.push(tx);
    transactionsByBookingId.set(tx.bookingId, list);
  }

  const qualifiedLeadsList = filteredLeads.filter((l) => l.isQualifiedChecked);
  const qualifiedLeads = qualifiedLeadsList.length;
  const allQualifiedLeads = leads.filter((l) => l.isQualifiedChecked);
  const totalQualifiedLeads = allQualifiedLeads.length;
  const hasQualificationData = filteredLeads.length > 0;

  const leadsThroughQualificationStep = filteredLeads.filter(
    (l) => l.qualificationStepCompleted
  );
  const unknownQualificationLeads = filteredLeads.filter(
    (l) => !l.qualificationStepCompleted
  );

  const leadsWithBooking = filteredLeads.filter((l) =>
    leadHasBooking(l, bookingsByLeadId)
  ).length;

  const qualifiedWithBooking = allQualifiedLeads.filter((l) =>
    leadHasBooking(l, bookingsByLeadId)
  ).length;

  // Unqualified for low ticket = any lead in range with Qualified? left unchecked (empty)
  const unqualifiedForLowTicket = filteredLeads.filter(
    (l) => !l.isQualifiedChecked
  );
  const unqualifiedWithLowTicket = unqualifiedForLowTicket.filter((l) =>
    leadHasLowTicketPurchase(l, bookingsByLeadId, transactionsByBookingId)
  ).length;

  const freeOptInLeads = filteredLeads.filter((l) => l.freeOptIn);
  const fullFunnelLeads = filteredLeads.filter((l) => l.isFullFunnel);
  const hasQuizFunnelData = freeOptInLeads.length > 0;

  const filteredBookings = bookings.filter((b) =>
    isInRange(parseDate(b.startTime), normalRange)
  );

  const objectionCounts = new Map<string, number>();
  for (const booking of filteredBookings) {
    if (!booking.showedUp || !booking.objection.trim()) continue;
    const key = booking.objection.trim();
    objectionCounts.set(key, (objectionCounts.get(key) ?? 0) + 1);
  }

  const totalObjectionsRecorded = [...objectionCounts.values()].reduce(
    (sum, n) => sum + n,
    0
  );

  const objectionBreakdown: ObjectionBucket[] = [...objectionCounts.entries()]
    .map(([objection, count]) => ({
      objection,
      count,
      percent: safePercent(count, totalObjectionsRecorded),
    }))
    .sort((a, b) => b.count - a.count);

  return {
    showRate: core.showRate,
    closeRate: core.closeRate,
    cashPerBookedCall: core.cashPerBookedCall,
    totalBookings: core.totalBookings,
    totalShows: core.totalShows,
    totalCloses: core.totalCloses,
    totalCashCollected: core.totalCashCollected,
    totalLeads: filteredLeads.length,
    qualifiedLeads,
    unknownQualificationLeads: unknownQualificationLeads.length,
    leadsThroughQualificationStep: leadsThroughQualificationStep.length,
    hasQualificationData,
    qualifiedLeadPercent: safePercent(qualifiedLeads, filteredLeads.length),
    qualifiedToBookingRate: safePercent(
      qualifiedWithBooking,
      totalQualifiedLeads
    ),
    qualifiedWithBooking,
    totalQualifiedLeads,
    unqualifiedToLowTicketRate: safePercent(
      unqualifiedWithLowTicket,
      unqualifiedForLowTicket.length
    ),
    unqualifiedWithLowTicket,
    unqualifiedLeads: unqualifiedForLowTicket.length,
    leadToBookingRate: safePercent(leadsWithBooking, filteredLeads.length),
    leadsWithBooking,
    freeOptInLeads: freeOptInLeads.length,
    fullFunnelLeads: fullFunnelLeads.length,
    freeTrainingToQuizCompletionRate: safePercent(
      fullFunnelLeads.length,
      freeOptInLeads.length
    ),
    hasQuizFunnelData,
    objectionBreakdown,
    totalObjectionsRecorded,
  };
}
