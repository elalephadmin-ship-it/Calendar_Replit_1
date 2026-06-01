import { useListBookings, useApproveBooking, useRejectBooking, useUpdateBooking, getListBookingsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { useI18n } from "@/lib/i18n";

export function AdminBookings() {
  const { t, dateLocale } = useI18n();
  const { data: bookings = [], isLoading } = useListBookings();
  const approveBooking = useApproveBooking();
  const rejectBooking = useRejectBooking();
  const updateBooking = useUpdateBooking();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const handleApprove = (id: number) => {
    approveBooking.mutate({ id }, {
      onSuccess: () => {
        toast({ title: t("admin.bookings.toastApproved") });
        queryClient.invalidateQueries({ queryKey: getListBookingsQueryKey() });
      }
    });
  };

  const handleReject = (id: number) => {
    rejectBooking.mutate({ id }, {
      onSuccess: () => {
        toast({ title: t("admin.bookings.toastRejected") });
        queryClient.invalidateQueries({ queryKey: getListBookingsQueryKey() });
      }
    });
  };

  const handlePaymentUpdate = (id: number, paymentStatus: "pending" | "advance_paid" | "fully_paid") => {
    updateBooking.mutate({ id, data: { paymentStatus } }, {
      onSuccess: () => {
        toast({ title: t("admin.bookings.toastPaymentUpdated") });
        queryClient.invalidateQueries({ queryKey: getListBookingsQueryKey() });
      }
    });
  };

  if (isLoading) return <div>{t("admin.bookings.loading")}</div>;

  const requested = bookings.filter(b => b.status === "requested");
  const booked = bookings.filter(b => b.status === "booked");
  const cancelled = bookings.filter(b => b.status === "cancelled");

  const renderBookingCard = (booking: {
    id: number;
    guestName: string;
    roomId: number;
    guestEmail: string;
    guestPhone?: string | null;
    checkIn: string;
    checkOut: string;
    notes?: string | null;
    paymentStatus: string;
  }, showActions: boolean) => (
    <div key={booking.id} className="p-6 bg-card border border-border rounded-lg shadow-sm flex flex-col lg:flex-row gap-6 justify-between items-start lg:items-center">
      <div className="flex-1">
        <div className="flex items-center gap-3 mb-2">
          <h3 className="text-xl font-bold text-foreground">{booking.guestName}</h3>
          <span className="px-2 py-0.5 rounded bg-muted text-xs font-medium uppercase tracking-wide">
            {t("admin.bookings.room")} {booking.roomId}
          </span>
        </div>
        <p className="text-muted-foreground text-sm mb-4">
          {booking.guestEmail} • {booking.guestPhone || t("admin.bookings.noPhone")}
        </p>
        <div className="flex gap-6 text-sm">
          <div>
            <span className="block text-xs uppercase tracking-wider text-muted-foreground mb-1">{t("admin.bookings.dates")}</span>
            <span className="font-medium">
              {format(new Date(booking.checkIn), "MMM d", { locale: dateLocale })} – {format(new Date(booking.checkOut), "MMM d, yyyy", { locale: dateLocale })}
            </span>
          </div>
          {booking.notes && (
            <div>
              <span className="block text-xs uppercase tracking-wider text-muted-foreground mb-1">{t("admin.bookings.notes")}</span>
              <span className="italic">&quot;{booking.notes}&quot;</span>
            </div>
          )}
        </div>
      </div>
      
      <div className="flex flex-col gap-3 min-w-[200px]">
        <div>
          <span className="block text-xs uppercase tracking-wider text-muted-foreground mb-1">{t("admin.bookings.paymentStatus")}</span>
          <Select 
            defaultValue={booking.paymentStatus} 
            onValueChange={(val: "pending" | "advance_paid" | "fully_paid") => handlePaymentUpdate(booking.id, val)}
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="pending">{t("admin.bookings.payment.pending")}</SelectItem>
              <SelectItem value="advance_paid">{t("admin.bookings.payment.advancePaid")}</SelectItem>
              <SelectItem value="fully_paid">{t("admin.bookings.payment.fullyPaid")}</SelectItem>
            </SelectContent>
          </Select>
        </div>
        
        <div className="flex gap-2 w-full">
          <Button variant="outline" className="flex-1" onClick={() => window.print()}>{t("admin.bookings.print")}</Button>
          {showActions && (
            <>
              <Button variant="outline" className="flex-1" onClick={() => handleReject(booking.id)} disabled={rejectBooking.isPending}>{t("admin.bookings.reject")}</Button>
              <Button className="flex-1" onClick={() => handleApprove(booking.id)} disabled={approveBooking.isPending}>{t("admin.bookings.approve")}</Button>
            </>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-serif font-bold text-primary">{t("admin.bookings.title")}</h1>
      
      <Tabs defaultValue="requested">
        <TabsList className="mb-6">
          <TabsTrigger value="requested">{t("admin.bookings.tabRequested")} ({requested.length})</TabsTrigger>
          <TabsTrigger value="booked">{t("admin.bookings.tabConfirmed")} ({booked.length})</TabsTrigger>
          <TabsTrigger value="cancelled">{t("admin.bookings.tabCancelled")} ({cancelled.length})</TabsTrigger>
        </TabsList>
        
        <TabsContent value="requested" className="space-y-4">
          {requested.length === 0 ? <p className="text-muted-foreground p-8 text-center border rounded-lg">{t("admin.bookings.noPending")}</p> : requested.map(b => renderBookingCard(b, true))}
        </TabsContent>
        <TabsContent value="booked" className="space-y-4">
          {booked.length === 0 ? <p className="text-muted-foreground p-8 text-center border rounded-lg">{t("admin.bookings.noConfirmed")}</p> : booked.map(b => renderBookingCard(b, false))}
        </TabsContent>
        <TabsContent value="cancelled" className="space-y-4">
          {cancelled.length === 0 ? <p className="text-muted-foreground p-8 text-center border rounded-lg">{t("admin.bookings.noCancelled")}</p> : cancelled.map(b => renderBookingCard(b, false))}
        </TabsContent>
      </Tabs>
    </div>
  );
}
