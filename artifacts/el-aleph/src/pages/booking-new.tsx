import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useCreateBooking, useListRooms, getListRoomsQueryKey } from "@workspace/api-client-react";
import { useLocation } from "wouter";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { differenceInDays, parseISO } from "date-fns";

const bookingSchema = z.object({
  roomId: z.coerce.number(),
  checkIn: z.string().min(1, "Check-in date is required"),
  checkOut: z.string().min(1, "Check-out date is required"),
  notes: z.string().optional(),
}).refine((data) => {
  const start = parseISO(data.checkIn);
  const end = parseISO(data.checkOut);
  return differenceInDays(end, start) >= 3;
}, {
  message: "Minimum stay is 3 nights",
  path: ["checkOut"],
});

export function BookingNew() {
  const { data: rooms = [] } = useListRooms({ query: { queryKey: getListRoomsQueryKey() } });
  const createBooking = useCreateBooking();
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  const form = useForm<z.infer<typeof bookingSchema>>({
    resolver: zodResolver(bookingSchema),
    defaultValues: {
      roomId: 1,
      checkIn: "",
      checkOut: "",
      notes: "",
    },
  });

  const onSubmit = (data: z.infer<typeof bookingSchema>) => {
    createBooking.mutate({
      data: {
        roomId: data.roomId,
        checkIn: data.checkIn,
        checkOut: data.checkOut,
        notes: data.notes,
      }
    }, {
      onSuccess: () => {
        toast({ title: "Booking request submitted successfully" });
        setLocation("/profile");
      },
      onError: () => {
        toast({ title: "Failed to submit booking", variant: "destructive" });
      }
    });
  };

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-3xl font-serif font-bold text-primary mb-8">Request a Booking</h1>
      <div className="bg-card border border-border p-6 rounded-lg shadow-sm">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField control={form.control} name="roomId" render={({ field }) => (
              <FormItem>
                <FormLabel>Room</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value.toString()}>
                  <FormControl>
                    <SelectTrigger><SelectValue placeholder="Select a room" /></SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {rooms.map(room => (
                      <SelectItem key={room.id} value={room.id.toString()}>
                        {room.name} ({room.capacity} guests)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )} />
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FormField control={form.control} name="checkIn" render={({ field }) => (
                <FormItem>
                  <FormLabel>Check-in Date</FormLabel>
                  <FormControl><Input type="date" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="checkOut" render={({ field }) => (
                <FormItem>
                  <FormLabel>Check-out Date</FormLabel>
                  <FormControl><Input type="date" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
            </div>

            <FormField control={form.control} name="notes" render={({ field }) => (
              <FormItem>
                <FormLabel>Special Requests / Notes</FormLabel>
                <FormControl><Textarea rows={4} {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />

            <Button type="submit" size="lg" disabled={createBooking.isPending}>
              {createBooking.isPending ? "Submitting..." : "Submit Request"}
            </Button>
          </form>
        </Form>
      </div>
    </div>
  );
}