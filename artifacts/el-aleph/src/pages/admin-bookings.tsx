import { useListBookings, useApproveBooking, useRejectBooking, useUpdateBooking, getListBookingsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";

export function AdminBookings() {
  const { data: bookings = [], isLoading } = useListBookings();
  const approveBooking = useApproveBooking();
  const rejectBooking = useRejectBooking();
  const updateBooking = useUpdateBooking();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const handleApprove = (id: number) => {
    approveBooking.mutate({ id }, {
      onSuccess: () => {
        toast({ title: "Booking approved" });
        queryClient.invalidateQueries({ queryKey: getListBookingsQueryKey() });
      }
    });
  };

  const handleReject = (id: number) => {
    rejectBooking.mutate({ id }, {
      onSuccess: () => {
        toast({ title: "Booking rejected" });
        queryClient.invalidateQueries({ queryKey: getListBookingsQueryKey() });
      }
    });
  };

  const handlePaymentUpdate = (id: number, paymentStatus: "pending" | "advance_paid" | "fully_paid") => {
    updateBooking.mutate({ id, data: { paymentStatus } }, {
      onSuccess: () => {
        toast({ title: "Payment status updated" });
        queryClient.invalidateQueries({ queryKey: getListBookingsQueryKey() });
      }
    });
  };

  if (isLoading) return <div>Loading bookings...</div>;

  const requested = bookings.filter(b => b.status === "requested");
  const booked = bookings.filter(b => b.status === "booked");
  const cancelled = bookings.filter(b => b.status === "cancelled");

  const renderBookingCard = (booking: any, showActions: boolean) => (
    <div key={booking.id} className="p-6 bg-card border border-border rounded-lg shadow-sm flex flex-col lg:flex-row gap-6 justify-between items-start lg:items-center">
      <div className="flex-1">
        <div className="flex items-center gap-3 mb-2">
          <h3 className="text-xl font-bold text-foreground">{booking.guestName}</h3>
          <span className="px-2 py-0.5 rounded bg-muted text-xs font-medium uppercase tracking-wide">Room {booking.roomId}</span>
        </div>
        <p className="text-muted-foreground text-sm mb-4">
          {booking.guestEmail} • {booking.guestPhone || 'No phone'}
        </p>
        <div className="flex gap-6 text-sm">
          <div>
            <span className="block text-xs uppercase tracking-wider text-muted-foreground mb-1">Dates</span>
            <span className="font-medium">{format(new Date(booking.checkIn), "MMM d")} – {format(new Date(booking.checkOut), "MMM d, yyyy")}</span>
          </div>
          {booking.notes && (
            <div>
              <span className="block text-xs uppercase tracking-wider text-muted-foreground mb-1">Notes</span>
              <span className="italic">"{booking.notes}"</span>
            </div>
          )}
        </div>
      </div>
      
      <div className="flex flex-col gap-3 min-w-[200px]">
        <div>
          <span className="block text-xs uppercase tracking-wider text-muted-foreground mb-1">Payment Status</span>
          <Select 
            defaultValue={booking.paymentStatus} 
            onValueChange={(val: any) => handlePaymentUpdate(booking.id, val)}
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="advance_paid">Advance Paid</SelectItem>
              <SelectItem value="fully_paid">Fully Paid</SelectItem>
            </SelectContent>
          </Select>
        </div>
        
        <div className="flex gap-2 w-full">
          <Button variant="outline" className="flex-1" onClick={() => window.print()}>Print</Button>
          {showActions && (
            <>
              <Button variant="outline" className="flex-1" onClick={() => handleReject(booking.id)} disabled={rejectBooking.isPending}>Reject</Button>
              <Button className="flex-1" onClick={() => handleApprove(booking.id)} disabled={approveBooking.isPending}>Approve</Button>
            </>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-serif font-bold text-primary">Manage Bookings</h1>
      
      <Tabs defaultValue="requested">
        <TabsList className="mb-6">
          <TabsTrigger value="requested">Requested ({requested.length})</TabsTrigger>
          <TabsTrigger value="booked">Confirmed ({booked.length})</TabsTrigger>
          <TabsTrigger value="cancelled">Cancelled ({cancelled.length})</TabsTrigger>
        </TabsList>
        
        <TabsContent value="requested" className="space-y-4">
          {requested.length === 0 ? <p className="text-muted-foreground p-8 text-center border rounded-lg">No pending requests.</p> : requested.map(b => renderBookingCard(b, true))}
        </TabsContent>
        <TabsContent value="booked" className="space-y-4">
          {booked.length === 0 ? <p className="text-muted-foreground p-8 text-center border rounded-lg">No confirmed bookings.</p> : booked.map(b => renderBookingCard(b, false))}
        </TabsContent>
        <TabsContent value="cancelled" className="space-y-4">
          {cancelled.length === 0 ? <p className="text-muted-foreground p-8 text-center border rounded-lg">No cancelled bookings.</p> : cancelled.map(b => renderBookingCard(b, false))}
        </TabsContent>
      </Tabs>
    </div>
  );
}