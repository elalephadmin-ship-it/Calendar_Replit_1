import { relations } from "drizzle-orm";
import { bookingsTable } from "./bookings";
import { roomsTable } from "./rooms";
import { usersTable } from "./users";

export const bookingsRelations = relations(bookingsTable, ({ one }) => ({
  room: one(roomsTable, {
    fields: [bookingsTable.roomId],
    references: [roomsTable.id],
  }),
  userProfile: one(usersTable, {
    fields: [bookingsTable.userId],
    references: [usersTable.clerkUserId],
  }),
}));

export const roomsRelations = relations(roomsTable, ({ many }) => ({
  bookings: many(bookingsTable),
}));

export const usersRelations = relations(usersTable, ({ many }) => ({
  bookings: many(bookingsTable),
}));
