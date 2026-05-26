import { Router } from "express";
import { db, bookingsTable } from "@workspace/db";
import { eq, and, gte, count } from "drizzle-orm";
import { sql } from "drizzle-orm";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const today = new Date().toISOString().split("T")[0];

    const [stats] = await db
      .select({
        totalRequested: sql<number>`count(*) filter (where ${bookingsTable.status} = 'requested')`,
        totalBooked: sql<number>`count(*) filter (where ${bookingsTable.status} = 'booked')`,
        totalCancelled: sql<number>`count(*) filter (where ${bookingsTable.status} = 'cancelled')`,
        pendingPayment: sql<number>`count(*) filter (where ${bookingsTable.paymentStatus} = 'pending' and ${bookingsTable.status} = 'booked')`,
        advancePaid: sql<number>`count(*) filter (where ${bookingsTable.paymentStatus} = 'advance_paid')`,
        fullyPaid: sql<number>`count(*) filter (where ${bookingsTable.paymentStatus} = 'fully_paid')`,
        upcomingCheckIns: sql<number>`count(*) filter (where ${bookingsTable.checkIn} >= ${today} and ${bookingsTable.status} = 'booked')`,
        upcomingCheckOuts: sql<number>`count(*) filter (where ${bookingsTable.checkOut} >= ${today} and ${bookingsTable.status} = 'booked')`,
      })
      .from(bookingsTable);

    res.json({
      totalRequested: Number(stats.totalRequested),
      totalBooked: Number(stats.totalBooked),
      totalCancelled: Number(stats.totalCancelled),
      pendingPayment: Number(stats.pendingPayment),
      advancePaid: Number(stats.advancePaid),
      fullyPaid: Number(stats.fullyPaid),
      upcomingCheckIns: Number(stats.upcomingCheckIns),
      upcomingCheckOuts: Number(stats.upcomingCheckOuts),
    });
  } catch (err) {
    req.log.error({ err }, "Failed to get booking stats");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
