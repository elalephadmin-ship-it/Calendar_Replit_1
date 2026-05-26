import { Router } from "express";
import { db, bookingsTable, usersTable, roomsTable } from "@workspace/db";
import { eq, and, gte, lte, or, inArray } from "drizzle-orm";
import { getAuth } from "@clerk/express";
import {
  CreateBookingBody,
  UpdateBookingBody,
  UpdatePaymentStatusBody,
} from "@workspace/api-zod";
import { sendBookingApprovedEmail, sendBookingRejectedEmail, sendBookingRequestedEmail, sendAdminNewBookingAlert } from "../lib/email";

const router = Router();

async function isAdmin(clerkUserId: string): Promise<boolean> {
  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.clerkUserId, clerkUserId));
  return user?.role === "admin";
}

router.get("/", async (req, res) => {
  try {
    const { userId } = getAuth(req);
    const { status, roomId, userId: filterUserId } = req.query;

    const adminUser = userId ? await isAdmin(userId) : false;

    let conditions: Parameters<typeof and>[] = [];

    if (status) {
      conditions.push(eq(bookingsTable.status, status as string));
    }
    if (roomId) {
      conditions.push(eq(bookingsTable.roomId, parseInt(roomId as string)));
    }

    // Non-admins only see their own bookings
    if (!adminUser) {
      if (userId) {
        conditions.push(eq(bookingsTable.userId, userId));
      } else {
        return res.json([]);
      }
    } else if (filterUserId) {
      conditions.push(eq(bookingsTable.userId, filterUserId as string));
    }

    const bookings = await db.query.bookingsTable.findMany({
      where: conditions.length > 0 ? and(...(conditions as any)) : undefined,
      with: {
        room: true,
        userProfile: true,
      },
      orderBy: (b, { desc }) => [desc(b.createdAt)],
    });

    res.json(bookings);
  } catch (err) {
    req.log.error({ err }, "Failed to list bookings");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/", async (req, res) => {
  try {
    const { userId } = getAuth(req);
    const parsed = CreateBookingBody.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Invalid data" });

    const { roomId, checkIn, checkOut, guestName, guestEmail, guestPhone, notes } = parsed.data;

    // Fetch user info if logged in
    let finalGuestName = guestName ?? "";
    let finalGuestEmail = guestEmail ?? "";

    if (userId) {
      const [profile] = await db
        .select()
        .from(usersTable)
        .where(eq(usersTable.clerkUserId, userId));
      if (profile) {
        finalGuestName = finalGuestName || `${profile.firstName ?? ""} ${profile.lastName ?? ""}`.trim() || profile.username;
        finalGuestEmail = finalGuestEmail || profile.email;
      }
    }

    // Check for conflicts
    const conflicts = await db
      .select()
      .from(bookingsTable)
      .where(
        and(
          eq(bookingsTable.roomId, roomId),
          inArray(bookingsTable.status, ["requested", "booked"]),
          lte(bookingsTable.checkIn, checkOut),
          gte(bookingsTable.checkOut, checkIn),
        ),
      );

    if (conflicts.length > 0) {
      return res.status(400).json({ error: "Room not available for selected dates" });
    }

    const [booking] = await db
      .insert(bookingsTable)
      .values({
        roomId,
        userId: userId ?? null,
        guestName: finalGuestName,
        guestEmail: finalGuestEmail,
        guestPhone: guestPhone ?? null,
        checkIn,
        checkOut,
        notes: notes ?? null,
        status: "requested",
        paymentStatus: "pending",
      })
      .returning();

    const full = await db.query.bookingsTable.findFirst({
      where: eq(bookingsTable.id, booking.id),
      with: { room: true, userProfile: true },
    });

    res.status(201).json(full);

    // Send emails (non-blocking)
    if (full) {
      const emailData = {
        guestName: full.guestName,
        guestEmail: full.guestEmail,
        roomName: full.room?.name ?? `Room ${full.roomId}`,
        checkIn: full.checkIn,
        checkOut: full.checkOut,
        bookingId: full.id,
      };
      sendBookingRequestedEmail(emailData).catch((err) =>
        req.log.error({ err }, "Request acknowledgement email send failed"),
      );
      sendAdminNewBookingAlert(emailData).catch((err) =>
        req.log.error({ err }, "Admin alert email send failed"),
      );
    }
  } catch (err) {
    req.log.error({ err }, "Failed to create booking");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const { userId } = getAuth(req);
    const id = parseInt(req.params.id);
    const booking = await db.query.bookingsTable.findFirst({
      where: eq(bookingsTable.id, id),
      with: { room: true, userProfile: true },
    });
    if (!booking) return res.status(404).json({ error: "Not found" });

    const adminUser = userId ? await isAdmin(userId) : false;
    if (!adminUser && booking.userId !== userId) {
      return res.status(403).json({ error: "Forbidden" });
    }

    res.json(booking);
  } catch (err) {
    req.log.error({ err }, "Failed to get booking");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/:id", async (req, res) => {
  try {
    const { userId } = getAuth(req);
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    if (!(await isAdmin(userId))) return res.status(403).json({ error: "Forbidden" });

    const id = parseInt(req.params.id);
    const parsed = UpdateBookingBody.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Invalid data" });

    const updateData: Record<string, unknown> = {};
    const d = parsed.data;
    if (d.roomId != null) updateData.roomId = d.roomId;
    if (d.checkIn != null) updateData.checkIn = d.checkIn;
    if (d.checkOut != null) updateData.checkOut = d.checkOut;
    if (d.guestName != null) updateData.guestName = d.guestName;
    if (d.guestEmail != null) updateData.guestEmail = d.guestEmail;
    if (d.guestPhone != null) updateData.guestPhone = d.guestPhone;
    if (d.notes != null) updateData.notes = d.notes;
    if (d.paymentStatus != null) updateData.paymentStatus = d.paymentStatus;

    const [updated] = await db
      .update(bookingsTable)
      .set(updateData)
      .where(eq(bookingsTable.id, id))
      .returning();

    if (!updated) return res.status(404).json({ error: "Not found" });

    const full = await db.query.bookingsTable.findFirst({
      where: eq(bookingsTable.id, id),
      with: { room: true, userProfile: true },
    });
    res.json(full);
  } catch (err) {
    req.log.error({ err }, "Failed to update booking");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const { userId } = getAuth(req);
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    if (!(await isAdmin(userId))) return res.status(403).json({ error: "Forbidden" });

    const id = parseInt(req.params.id);
    await db.delete(bookingsTable).where(eq(bookingsTable.id, id));
    res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "Failed to delete booking");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/:id/approve", async (req, res) => {
  try {
    const { userId } = getAuth(req);
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    if (!(await isAdmin(userId))) return res.status(403).json({ error: "Forbidden" });

    const id = parseInt(req.params.id);
    const [updated] = await db
      .update(bookingsTable)
      .set({ status: "booked", approvedAt: new Date() })
      .where(eq(bookingsTable.id, id))
      .returning();

    if (!updated) return res.status(404).json({ error: "Not found" });

    const full = await db.query.bookingsTable.findFirst({
      where: eq(bookingsTable.id, id),
      with: { room: true, userProfile: true },
    });

    res.json(full);

    // Send confirmation email (non-blocking — don't fail the request if email fails)
    if (full) {
      sendBookingApprovedEmail({
        guestName: full.guestName,
        guestEmail: full.guestEmail,
        roomName: full.room?.name ?? `Room ${full.roomId}`,
        checkIn: full.checkIn,
        checkOut: full.checkOut,
        bookingId: full.id,
      }).catch((err) => req.log.error({ err }, "Approval email send failed"));
    }
  } catch (err) {
    req.log.error({ err }, "Failed to approve booking");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/:id/reject", async (req, res) => {
  try {
    const { userId } = getAuth(req);
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    if (!(await isAdmin(userId))) return res.status(403).json({ error: "Forbidden" });

    const id = parseInt(req.params.id);
    const [updated] = await db
      .update(bookingsTable)
      .set({ status: "cancelled" })
      .where(eq(bookingsTable.id, id))
      .returning();

    if (!updated) return res.status(404).json({ error: "Not found" });

    const full = await db.query.bookingsTable.findFirst({
      where: eq(bookingsTable.id, id),
      with: { room: true, userProfile: true },
    });

    res.json(full);

    // Send rejection email (non-blocking — don't fail the request if email fails)
    if (full) {
      sendBookingRejectedEmail({
        guestName: full.guestName,
        guestEmail: full.guestEmail,
        roomName: full.room?.name ?? `Room ${full.roomId}`,
        checkIn: full.checkIn,
        checkOut: full.checkOut,
        bookingId: full.id,
      }).catch((err) => req.log.error({ err }, "Rejection email send failed"));
    }
  } catch (err) {
    req.log.error({ err }, "Failed to reject booking");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/:id/payment", async (req, res) => {
  try {
    const { userId } = getAuth(req);
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    if (!(await isAdmin(userId))) return res.status(403).json({ error: "Forbidden" });

    const id = parseInt(req.params.id);
    const parsed = UpdatePaymentStatusBody.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Invalid data" });

    const [updated] = await db
      .update(bookingsTable)
      .set({ paymentStatus: parsed.data.paymentStatus })
      .where(eq(bookingsTable.id, id))
      .returning();

    if (!updated) return res.status(404).json({ error: "Not found" });

    const full = await db.query.bookingsTable.findFirst({
      where: eq(bookingsTable.id, id),
      with: { room: true, userProfile: true },
    });
    res.json(full);
  } catch (err) {
    req.log.error({ err }, "Failed to update payment status");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
