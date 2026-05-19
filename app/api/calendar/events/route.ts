/**
 * Calendar Events API (public - for student dashboard)
 * GET: List all calendar events, ordered by sortOrder then createdAt
 */

import { NextResponse } from "next/server"
import { prisma } from "@/database/db"
import { formatCalendarEvent } from "@/lib/calendar/format-event"

export async function GET() {
  try {
    const events = await prisma.calendarEvent.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    })
    return NextResponse.json({
      success: true,
      data: events.map(formatCalendarEvent),
    })
  } catch (error) {
    console.error("[calendar/events] GET Error", error)
    return NextResponse.json(
      { success: false, error: "Erreur lors de la récupération du calendrier" },
      { status: 500 }
    )
  }
}
