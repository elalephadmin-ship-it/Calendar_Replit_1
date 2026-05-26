import { pgTable, serial, text, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const usersTable = pgTable("users", {
  id: serial("id").primaryKey(),
  clerkUserId: text("clerk_user_id").notNull().unique(),
  email: text("email").notNull(),
  username: text("username").notNull(),
  role: text("role", { enum: ["admin", "guest"] }).notNull().default("guest"),
  firstName: text("first_name"),
  lastName: text("last_name"),
  country: text("country"),
  city: text("city"),
  phone: text("phone"),
  preferredLanguage: text("preferred_language", {
    enum: ["en", "es", "pt", "fr", "it", "sv"],
  })
    .notNull()
    .default("en"),
  isProfileComplete: boolean("is_profile_complete").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertUserSchema = createInsertSchema(usersTable).omit({
  id: true,
  createdAt: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof usersTable.$inferSelect;
