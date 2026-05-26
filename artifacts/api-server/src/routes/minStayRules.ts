import { Router } from "express";
import { db, minStayRulesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { getAuth } from "@clerk/express";
import { CreateMinStayRuleBody, UpdateMinStayRuleBody } from "@workspace/api-zod";
import { usersTable } from "@workspace/db";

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
    const rules = await db
      .select()
      .from(minStayRulesTable)
      .orderBy(minStayRulesTable.startDate);
    res.json(rules);
  } catch (err) {
    req.log.error({ err }, "Failed to list min stay rules");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/", async (req, res) => {
  try {
    const { userId } = getAuth(req);
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    if (!(await isAdmin(userId))) return res.status(403).json({ error: "Forbidden" });

    const parsed = CreateMinStayRuleBody.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Invalid data" });

    const [rule] = await db
      .insert(minStayRulesTable)
      .values(parsed.data)
      .returning();
    res.status(201).json(rule);
  } catch (err) {
    req.log.error({ err }, "Failed to create min stay rule");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/:id", async (req, res) => {
  try {
    const { userId } = getAuth(req);
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    if (!(await isAdmin(userId))) return res.status(403).json({ error: "Forbidden" });

    const id = parseInt(req.params.id);
    const parsed = UpdateMinStayRuleBody.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Invalid data" });

    const updateData: Record<string, unknown> = {};
    const d = parsed.data;
    if (d.minNights != null) updateData.minNights = d.minNights;
    if (d.startDate != null) updateData.startDate = d.startDate;
    if (d.endDate != null) updateData.endDate = d.endDate;
    if (d.label != null) updateData.label = d.label;

    const [rule] = await db
      .update(minStayRulesTable)
      .set(updateData)
      .where(eq(minStayRulesTable.id, id))
      .returning();

    if (!rule) return res.status(404).json({ error: "Not found" });
    res.json(rule);
  } catch (err) {
    req.log.error({ err }, "Failed to update min stay rule");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const { userId } = getAuth(req);
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    if (!(await isAdmin(userId))) return res.status(403).json({ error: "Forbidden" });

    const id = parseInt(req.params.id);
    await db.delete(minStayRulesTable).where(eq(minStayRulesTable.id, id));
    res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "Failed to delete min stay rule");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
