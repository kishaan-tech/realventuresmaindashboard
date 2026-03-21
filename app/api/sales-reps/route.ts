import { NextResponse } from "next/server";
import { fetchSalesReps } from "@/lib/airtable";

export async function GET() {
  try {
    const reps = await fetchSalesReps();
    return NextResponse.json(reps);
  } catch (error) {
    console.error("Failed to fetch sales reps:", error);
    return NextResponse.json(
      { error: "Failed to fetch sales reps" },
      { status: 500 }
    );
  }
}
