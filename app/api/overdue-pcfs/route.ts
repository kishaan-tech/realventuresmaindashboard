import { NextResponse } from "next/server";
import { fetchBookings } from "@/lib/airtable";
import { parseISO, isValid } from "date-fns";

export async function GET() {
  try {
    const bookings = await fetchBookings();
    const now = new Date();

    const overdue = bookings
      .filter((b) => {
        if (!b.startTime) return false;
        const start = parseISO(b.startTime);
        // Past call + Showed Up? not checked (PCF not filled)
        return isValid(start) && start < now && !b.showedUp;
      })
      .sort((a, b) => {
        // Most recently overdue first
        const tA = a.startTime ? parseISO(a.startTime).getTime() : 0;
        const tB = b.startTime ? parseISO(b.startTime).getTime() : 0;
        return tB - tA;
      });

    return NextResponse.json(overdue);
  } catch (error) {
    console.error("Failed to fetch overdue PCFs:", error);
    return NextResponse.json(
      { error: "Failed to fetch overdue PCFs" },
      { status: 500 }
    );
  }
}
