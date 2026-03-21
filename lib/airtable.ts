import Airtable, { FieldSet, Record, Records } from "airtable";

const base = new Airtable({
  apiKey: process.env.AIRTABLE_API_KEY,
}).base(process.env.AIRTABLE_BASE_ID!);

// ---------------------------------------------------------------------------
// Generic helper – fetches ALL records, handling Airtable's 100-record limit
// ---------------------------------------------------------------------------
async function fetchAllRecords(
  tableName: string,
  fields: string[]
): Promise<Records<FieldSet>> {
  return base(tableName)
    .select({ fields, pageSize: 100 })
    .all();
}

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface BookingRecord {
  id: string;
  leadName: string;
  startTime: string | null;
  status: string;
  setBy: string;
  /** Maps from the "Closer" field */
  closedBy: string;
  showedUp: boolean;
  closed: boolean;
  cashCollected: number;
}

export interface TransactionRecord {
  id: string;
  amount: number;
  date: string | null;
  status: string;
  setBy: string;
  closedBy: string;
  setterCommission: number;
  closerCommission: number;
}

export interface SalesRepRecord {
  id: string;
  name: string;
  email: string;
  role: string;
  /** Setter commission rate as a decimal (e.g. 0.10 for 10%) */
  setPercent: number;
  /** Closer commission rate as a decimal (e.g. 0.10 for 10%) */
  closePercent: number;
}

export interface LeadRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  source: string;
  setBy: string;
  dateAdded: string | null;
}

// ---------------------------------------------------------------------------
// Bookings
// ---------------------------------------------------------------------------

export async function fetchBookings(): Promise<BookingRecord[]> {
  const records = await fetchAllRecords("Bookings", [
    "Lead Name",
    "Start Time",
    "Status",
    "Set By",
    "Closer",
    "Showed Up?",
    "Closed?",
    "Cash Collected",
  ]);

  return records.map((r: Record<FieldSet>) => ({
    id: r.id,
    leadName: (r.fields["Lead Name"] as string) ?? "",
    startTime: (r.fields["Start Time"] as string) ?? null,
    status: (r.fields["Status"] as string) ?? "",
    setBy: (r.fields["Set By"] as string) ?? "",
    closedBy: (r.fields["Closer"] as string) ?? "",
    showedUp: Boolean(r.fields["Showed Up?"]),
    closed: Boolean(r.fields["Closed?"]),
    cashCollected: (r.fields["Cash Collected"] as number) ?? 0,
  }));
}

// ---------------------------------------------------------------------------
// Transactions
// ---------------------------------------------------------------------------

export async function fetchTransactions(): Promise<TransactionRecord[]> {
  const records = await fetchAllRecords("Transactions", [
    "Amount",
    "Date",
    "Status",
    "Set By",
    "Closed By",
    "Setter Commission",
    "Closer Commission",
  ]);

  return records.map((r: Record<FieldSet>) => ({
    id: r.id,
    amount: (r.fields["Amount"] as number) ?? 0,
    date: (r.fields["Date"] as string) ?? null,
    status: (r.fields["Status"] as string) ?? "",
    setBy: (r.fields["Set By"] as string) ?? "",
    closedBy: (r.fields["Closed By"] as string) ?? "",
    setterCommission: (r.fields["Setter Commission"] as number) ?? 0,
    closerCommission: (r.fields["Closer Commission"] as number) ?? 0,
  }));
}

// ---------------------------------------------------------------------------
// Sales Reps
// ---------------------------------------------------------------------------

function normalizePercent(raw: unknown): number {
  const n = typeof raw === "number" ? raw : 0;
  // If stored as a whole number (e.g. 10 meaning 10%), convert to decimal
  return n > 1 ? n / 100 : n;
}

export async function fetchSalesReps(): Promise<SalesRepRecord[]> {
  const records = await fetchAllRecords("Sales Reps", [
    "Rep Name",
    "Email",
    "Role",
    "Set %",
    "Close %",
  ]);

  return records.map((r: Record<FieldSet>) => ({
    id: r.id,
    name: (r.fields["Rep Name"] as string) ?? "",
    email: (r.fields["Email"] as string) ?? "",
    role: (r.fields["Role"] as string) ?? "",
    setPercent: normalizePercent(r.fields["Set %"]),
    closePercent: normalizePercent(r.fields["Close %"]),
  }));
}

// ---------------------------------------------------------------------------
// Leads
// ---------------------------------------------------------------------------

export async function fetchLeads(): Promise<LeadRecord[]> {
  const records = await fetchAllRecords("Leads", [
    "Lead Name",
    "Email",
    "Phone",
    "Source",
    "Set By",
    "Date Added",
  ]);

  return records.map((r: Record<FieldSet>) => ({
    id: r.id,
    name: (r.fields["Lead Name"] as string) ?? "",
    email: (r.fields["Email"] as string) ?? "",
    phone: (r.fields["Phone"] as string) ?? "",
    source: (r.fields["Source"] as string) ?? "",
    setBy: (r.fields["Set By"] as string) ?? "",
    dateAdded: (r.fields["Date Added"] as string) ?? null,
  }));
}
