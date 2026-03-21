import { NextResponse } from "next/server";
import { fetchBookings } from "@/lib/airtable";

export async function GET() {
  try {
    const bookings = await fetchBookings();
    return NextResponse.json(bookings);
  } catch (error) {
    console.error("Failed to fetch bookings:", error);
    return NextResponse.json(
      { error: "Failed to fetch bookings" },
      { status: 500 }
    );
  }
}
