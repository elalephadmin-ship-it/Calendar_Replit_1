import { pgTable, serial, integer, date, text } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const minStayRulesTable = pgTable("min_stay_rules", {
  id: serial("id").primaryKey(),
  minNights: integer("min_nights").notNull().default(3),
  startDate: date("start_date").notNull(),
  endDate: date("end_date").notNull(),
  label: text("label"),
});

export const insertMinStayRuleSchema = createInsertSchema(
  minStayRulesTable,
).omit({ id: true });

export type InsertMinStayRule = z.infer<typeof insertMinStayRuleSchema>;
export type MinStayRule = typeof minStayRulesTable.$inferSelect;
