import { Router } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { getAuth, clerkClient } from "@clerk/express";
import { UpsertMyProfileBody } from "@workspace/api-zod";

const router = Router();

async function isAdmin(clerkUserId: string): Promise<boolean> {
  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.clerkUserId, clerkUserId));
  return user?.role === "admin";
}

router.get("/me", async (req, res) => {
  try {
    const { userId } = getAuth(req);
    if (!userId) return res.status(401).json({ error: "Unauthorized" });

    const [profile] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.clerkUserId, userId));

    if (!profile) {
      // User is authenticated via Clerk but has no DB record yet.
      // Fetch their real email/username from Clerk so the frontend can
      // pre-populate the profile form and submit a valid PUT body.
      const clerkUser = await clerkClient().users.getUser(userId);
      const email =
        clerkUser.emailAddresses.find(
          (e) => e.id === clerkUser.primaryEmailAddressId,
        )?.emailAddress ?? "";
      const username = clerkUser.username ?? email;
      return res.json({
        clerkUserId: userId,
        email,
        username,
        firstName: clerkUser.firstName ?? null,
        lastName: clerkUser.lastName ?? null,
        country: null,
        city: null,
        phone: null,
        preferredLanguage: "en",
        role: "guest",
        isProfileComplete: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }
    res.json(profile);
  } catch (err) {
    req.log.error({ err }, "Failed to get my profile");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/me", async (req, res) => {
  try {
    const { userId } = getAuth(req);
    if (!userId) return res.status(401).json({ error: "Unauthorized" });

    const parsed = UpsertMyProfileBody.safeParse(req.body);
    if (!parsed.success) {
      req.log.warn({ issues: parsed.error.issues, body: req.body }, "PUT /me validation failed");
      return res.status(400).json({ error: "Invalid data", issues: parsed.error.issues });
    }

    const { email, username, firstName, lastName, country, city, phone, preferredLanguage } =
      parsed.data;

    const isProfileComplete = !!(firstName && lastName && country && city && phone);

    // Check if exists
    const [existing] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.clerkUserId, userId));

    if (existing) {
      const [updated] = await db
        .update(usersTable)
        .set({
          email,
          username,
          firstName: firstName ?? null,
          lastName: lastName ?? null,
          country: country ?? null,
          city: city ?? null,
          phone: phone ?? null,
          preferredLanguage: preferredLanguage ?? "en",
          isProfileComplete,
        })
        .where(eq(usersTable.clerkUserId, userId))
        .returning();
      return res.json(updated);
    }

    const [created] = await db
      .insert(usersTable)
      .values({
        clerkUserId: userId,
        email,
        username,
        role: "guest",
        firstName: firstName ?? null,
        lastName: lastName ?? null,
        country: country ?? null,
        city: city ?? null,
        phone: phone ?? null,
        preferredLanguage: preferredLanguage ?? "en",
        isProfileComplete,
      })
      .returning();

    res.json(created);
  } catch (err) {
    req.log.error({ err }, "Failed to upsert profile");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/", async (req, res) => {
  try {
    const { userId } = getAuth(req);
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    if (!(await isAdmin(userId))) return res.status(403).json({ error: "Forbidden" });

    const users = await db
      .select()
      .from(usersTable)
      .orderBy(usersTable.createdAt);
    res.json(users);
  } catch (err) {
    req.log.error({ err }, "Failed to list users");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const { userId } = getAuth(req);
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    if (!(await isAdmin(userId))) return res.status(403).json({ error: "Forbidden" });

    const [profile] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.clerkUserId, req.params.id));

    if (!profile) return res.status(404).json({ error: "Not found" });
    res.json(profile);
  } catch (err) {
    req.log.error({ err }, "Failed to get user profile");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
