import { useGetMyProfile, useListBookings } from "@workspace/api-client-react";
import { format } from "date-fns";

export function MyBookings() {
  const { data: profile } = useGetMyProfile();

  const { data: bookings = [], isLoading } = useListBookings(
    { userId: profile?.clerkUserId },
    { query: { enabled: !!profile?.clerkUserId, queryKey: ["listBookings", profile?.clerkUserId] } }
  );

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-3xl font-serif font-bold text-primary mb-8">My Bookings</h1>

      {isLoading ? (
        <div className="text-muted-foreground">Loading...</div>
      ) : bookings.length === 0 ? (
        <div className="p-8 text-center bg-card border border-border rounded-lg text-muted-foreground">
          No bookings yet. Check the calendar for available dates.
        </div>
      ) : (
        <div className="grid gap-4">
          {bookings.map((booking) => (
            <div
              key={booking.id}
              className="p-6 bg-card border border-border rounded-lg shadow-sm flex flex-col md:flex-row gap-6 justify-between items-start md:items-center"
            >
              <div>
                <h3 className="text-lg font-bold text-foreground">Room {booking.roomId}</h3>
                <p className="text-muted-foreground mt-1">
                  {format(new Date(booking.checkIn), "MMM d, yyyy")} –{" "}
                  {format(new Date(booking.checkOut), "MMM d, yyyy")}
                </p>
              </div>
              <div className="flex gap-4">
                <div className="text-sm">
                  <span className="text-muted-foreground block text-xs uppercase tracking-wider mb-1">
                    Status
                  </span>
                  <span className="font-medium inline-block px-2 py-1 rounded bg-muted">
                    {booking.status}
                  </span>
                </div>
                <div className="text-sm">
                  <span className="text-muted-foreground block text-xs uppercase tracking-wider mb-1">
                    Payment
                  </span>
                  <span className="font-medium inline-block px-2 py-1 rounded bg-muted">
                    {booking.paymentStatus.replace("_", " ")}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
