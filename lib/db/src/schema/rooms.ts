import { pgTable, serial, text, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const roomsTable = pgTable("rooms", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  bedType: text("bed_type").notNull(),
  capacity: integer("capacity").notNull().default(2),
  isActive: boolean("is_active").notNull().default(true),
});

export const insertRoomSchema = createInsertSchema(roomsTable).omit({
  id: true,
});

export type InsertRoom = z.infer<typeof insertRoomSchema>;
export type Room = typeof roomsTable.$inferSelect;
