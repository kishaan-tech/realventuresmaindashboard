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
  formLink: string | null;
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
  /** First linked Booking record ID — used to look up the lead name */
  bookingId: string | null;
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
// Helpers — linked record resolution
// ---------------------------------------------------------------------------

/**
 * Airtable linked-record fields come back as string[] of record IDs.
 * This helper resolves an ID (or array of IDs) to a comma-separated
 * list of display names using the provided id→name map.
 * Falls back to the raw value if the ID isn't found in the map.
 */
function resolveLinked(
  field: unknown,
  map: Map<string, string>
): string {
  if (Array.isArray(field)) {
    return field
      .map((id) => (typeof id === "string" ? (map.get(id) ?? id) : ""))
      .filter(Boolean)
      .join(", ");
  }
  if (typeof field === "string") return map.get(field) ?? field;
  return "";
}

// ---------------------------------------------------------------------------
// Bookings
// ---------------------------------------------------------------------------

export async function fetchBookings(): Promise<BookingRecord[]> {
  // Fetch the booking rows together with the two lookup tables in parallel
  // so we can resolve linked record IDs → display names.
  const [bookingRecords, leadRecords, repRecords] = await Promise.all([
    fetchAllRecords("Bookings", [
      "Lead Name",
      "Start Time",
      "Status",
      "Set By",
      "Closer",
      "Showed Up?",
      "Closed?",
      "Cash Collected",
      "Form Link",
    ]),
    // Only need the display-name field from each lookup table
    fetchAllRecords("Leads",      ["Lead Name"]),
    fetchAllRecords("Sales Reps", ["Rep Name"]),
  ]);

  // Build record-ID → display-name maps
  const leadNameById = new Map<string, string>();
  for (const r of leadRecords) {
    const name = (r.fields["Lead Name"] as string) ?? "";
    if (name) leadNameById.set(r.id, name);
  }

  const repNameById = new Map<string, string>();
  for (const r of repRecords) {
    const name = (r.fields["Rep Name"] as string) ?? "";
    if (name) repNameById.set(r.id, name);
  }

  return bookingRecords.map((r: Record<FieldSet>) => ({
    id: r.id,
    leadName:  resolveLinked(r.fields["Lead Name"], leadNameById),
    startTime: (r.fields["Start Time"] as string) ?? null,
    status:    (r.fields["Status"] as string) ?? "",
    setBy:     resolveLinked(r.fields["Set By"], repNameById),
    closedBy:  resolveLinked(r.fields["Closer"],  repNameById),
    showedUp:  Boolean(r.fields["Showed Up?"]),
    closed:    Boolean(r.fields["Closed?"]),
    cashCollected: (r.fields["Cash Collected"] as number) ?? 0,
    formLink:  (r.fields["Form Link"] as string) ?? null,
  }));
}

// ---------------------------------------------------------------------------
// Transactions
// ---------------------------------------------------------------------------

export async function fetchTransactions(): Promise<TransactionRecord[]> {
  const [txRecords, repRecords] = await Promise.all([
    fetchAllRecords("Transactions", [
      "Amount",
      "Date",
      "Status",
      "Set By",
      "Closed By",
      "Setter Commission",
      "Closer Commission",
      "Booking",
    ]),
    fetchAllRecords("Sales Reps", ["Rep Name"]),
  ]);

  const repNameById = new Map<string, string>();
  for (const r of repRecords) {
    const name = (r.fields["Rep Name"] as string) ?? "";
    if (name) repNameById.set(r.id, name);
  }

  return txRecords.map((r: Record<FieldSet>) => ({
    id: r.id,
    amount:           (r.fields["Amount"] as number) ?? 0,
    date:             (r.fields["Date"] as string) ?? null,
    status:           (r.fields["Status"] as string) ?? "",
    setBy:            resolveLinked(r.fields["Set By"],    repNameById),
    closedBy:         resolveLinked(r.fields["Closed By"], repNameById),
    setterCommission: (r.fields["Setter Commission"] as number) ?? 0,
    closerCommission: (r.fields["Closer Commission"] as number) ?? 0,
    bookingId: Array.isArray(r.fields["Booking"])
      ? ((r.fields["Booking"] as string[])[0] ?? null)
      : null,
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
    id:           r.id,
    name:         (r.fields["Rep Name"] as string) ?? "",
    email:        (r.fields["Email"] as string) ?? "",
    role:         (r.fields["Role"] as string) ?? "",
    setPercent:   normalizePercent(r.fields["Set %"]),
    closePercent: normalizePercent(r.fields["Close %"]),
  }));
}

// ---------------------------------------------------------------------------
// Leads
// ---------------------------------------------------------------------------

export async function fetchLeads(): Promise<LeadRecord[]> {
  const [leadRecords, repRecords] = await Promise.all([
    fetchAllRecords("Leads", [
      "Lead Name",
      "Email",
      "Phone",
      "Source",
      "Set By",
      "Date Added",
    ]),
    fetchAllRecords("Sales Reps", ["Rep Name"]),
  ]);

  const repNameById = new Map<string, string>();
  for (const r of repRecords) {
    const name = (r.fields["Rep Name"] as string) ?? "";
    if (name) repNameById.set(r.id, name);
  }

  return leadRecords.map((r: Record<FieldSet>) => ({
    id: r.id,
    name:      (r.fields["Lead Name"] as string) ?? "",
    email:     (r.fields["Email"] as string) ?? "",
    phone:     (r.fields["Phone"] as string) ?? "",
    source:    (r.fields["Source"] as string) ?? "",
    setBy:     resolveLinked(r.fields["Set By"], repNameById),
    dateAdded: (r.fields["Date Added"] as string) ?? null,
  }));
}
