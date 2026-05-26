import { Router } from "express";
import { db, bookingsTable, roomsTable } from "@workspace/db";
import { eq, and, gte, lte, inArray } from "drizzle-orm";
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const router = Router();

router.get("/", async (req, res) => {
  try {
    const { startDate, endDate } = req.query as Record<string, string>;
    if (!startDate || !endDate || !DATE_RE.test(startDate) || !DATE_RE.test(endDate)) {
      return res.status(400).json({ error: "startDate and endDate are required (YYYY-MM-DD)" });
    }

    const rooms = await db.select().from(roomsTable).where(eq(roomsTable.isActive, true));

    const bookings = await db
      .select()
      .from(bookingsTable)
      .where(
        and(
          inArray(bookingsTable.status, ["requested", "booked"]),
          lte(bookingsTable.checkIn, endDate),
          gte(bookingsTable.checkOut, startDate),
        ),
      );

    // Build a date grid
    const start = new Date(startDate);
    const end = new Date(endDate);
    const result: {
      date: string;
      roomId: number;
      status: "available" | "requested" | "booked";
      bookingId: number | null;
    }[] = [];

    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      const dateStr = d.toISOString().split("T")[0];
      for (const room of rooms) {
        // Find any booking that covers this date for this room
        const booking = bookings.find(
          (b) =>
            b.roomId === room.id &&
            b.checkIn <= dateStr &&
            b.checkOut > dateStr,
        );

        result.push({
          date: dateStr,
          roomId: room.id,
          status: booking
            ? (booking.status as "requested" | "booked")
            : "available",
          bookingId: booking?.id ?? null,
        });
      }
    }

    res.json(result);
  } catch (err) {
    req.log.error({ err }, "Failed to get availability");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
