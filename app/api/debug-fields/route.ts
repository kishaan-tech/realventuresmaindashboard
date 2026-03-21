import { NextResponse } from "next/server";
import Airtable from "airtable";

const base = new Airtable({ apiKey: process.env.AIRTABLE_API_KEY }).base(
  process.env.AIRTABLE_BASE_ID!
);

const TABLES = ["Bookings", "Transactions", "Sales Reps", "Leads"];

export async function GET() {
  const results: Record<string, string[] | string> = {};

  await Promise.all(
    TABLES.map(async (table) => {
      try {
        const records = await base(table)
          .select({ maxRecords: 1, pageSize: 1 })
          .firstPage();

        results[table] =
          records.length > 0 ? Object.keys(records[0].fields) : ["(no records found)"];
      } catch (err: unknown) {
        results[table] =
          err instanceof Error ? `ERROR: ${err.message}` : "ERROR: unknown";
      }
    })
  );

  return NextResponse.json(results, { status: 200 });
}
