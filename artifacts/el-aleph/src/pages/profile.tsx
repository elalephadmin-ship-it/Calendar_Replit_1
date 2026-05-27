import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useLocation } from "wouter";
import { useGetMyProfile, useUpsertMyProfile, getGetMyProfileQueryKey, useListBookings } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { format } from "date-fns";

const profileSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  country: z.string().min(1, "Country is required"),
  city: z.string().min(1, "City is required"),
  phone: z.string().min(1, "Phone is required"),
  preferredLanguage: z.enum(["en", "es", "pt", "fr", "it", "sv"]),
});

export function Profile() {
  const [, navigate] = useLocation();
  const { data: profile, isLoading } = useGetMyProfile();
  const upsertProfile = useUpsertMyProfile();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: bookings = [] } = useListBookings({ userId: profile?.clerkUserId }, {
    query: {
      enabled: !!profile?.clerkUserId,
      queryKey: ['listBookings', profile?.clerkUserId]
    }
  });

  const form = useForm<z.infer<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      country: "",
      city: "",
      phone: "",
      preferredLanguage: "en",
    },
  });

  useEffect(() => {
    if (profile) {
      form.reset({
        firstName: profile.firstName || "",
        lastName: profile.lastName || "",
        country: profile.country || "",
        city: profile.city || "",
        phone: profile.phone || "",
        preferredLanguage: profile.preferredLanguage || "en",
      });
    }
  }, [profile, form]);

  const onSubmit = (data: z.infer<typeof profileSchema>) => {
    const wasComplete = profile?.isProfileComplete ?? false;
    upsertProfile.mutate({
      data: {
        email: profile?.email ?? "",
        username: profile?.username ?? profile?.email ?? "",
        ...data,
      }
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetMyProfileQueryKey() });
        if (!wasComplete) {
          toast({ title: "Profile complete", description: "Welcome! Check the calendar for availability." });
          navigate("/calendar");
        } else {
          toast({ title: "Profile updated" });
        }
      },
      onError: () => {
        toast({ title: "Failed to update profile", variant: "destructive" });
      }
    });
  };

  if (isLoading) return <div>Loading...</div>;

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-3xl font-serif font-bold text-primary mb-8">My Account</h1>
      
      <Tabs defaultValue={profile?.isProfileComplete ? "bookings" : "profile"}>
        <TabsList className="mb-8">
          <TabsTrigger value="profile">Profile Details</TabsTrigger>
          <TabsTrigger value="bookings">My Bookings</TabsTrigger>
        </TabsList>
        
        <TabsContent value="profile" className="bg-card border border-border p-6 rounded-lg shadow-sm">
          {!profile?.isProfileComplete && (
            <div className="bg-amber-50 text-amber-800 p-4 rounded-md mb-6 border border-amber-200">
              Please complete your profile to request a booking.
            </div>
          )}
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField control={form.control} name="firstName" render={({ field }) => (
                  <FormItem>
                    <FormLabel>First Name</FormLabel>
                    <FormControl><Input {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="lastName" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Last Name</FormLabel>
                    <FormControl><Input {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="country" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Country</FormLabel>
                    <FormControl><Input {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="city" render={({ field }) => (
                  <FormItem>
                    <FormLabel>City</FormLabel>
                    <FormControl><Input {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="phone" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phone Number</FormLabel>
                    <FormControl><Input {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="preferredLanguage" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Preferred Language</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger><SelectValue placeholder="Select a language" /></SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="en">English</SelectItem>
                        <SelectItem value="es">Español</SelectItem>
                        <SelectItem value="pt">Português</SelectItem>
                        <SelectItem value="fr">Français</SelectItem>
                        <SelectItem value="it">Italiano</SelectItem>
                        <SelectItem value="sv">Svenska</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>
              <Button type="submit" disabled={upsertProfile.isPending}>
                {upsertProfile.isPending ? "Saving..." : "Save Profile"}
              </Button>
            </form>
          </Form>
        </TabsContent>
        
        <TabsContent value="bookings">
          <div className="grid gap-4">
            {bookings.length === 0 ? (
              <div className="p-8 text-center bg-card border border-border rounded-lg text-muted-foreground">
                No bookings found.
              </div>
            ) : (
              bookings.map(booking => (
                <div key={booking.id} className="p-6 bg-card border border-border rounded-lg shadow-sm flex flex-col md:flex-row gap-6 justify-between items-start md:items-center">
                  <div>
                    <h3 className="text-lg font-bold text-foreground">Room {booking.roomId}</h3>
                    <p className="text-muted-foreground mt-1">
                      {format(new Date(booking.checkIn), "MMM d, yyyy")} – {format(new Date(booking.checkOut), "MMM d, yyyy")}
                    </p>
                  </div>
                  <div className="flex gap-4">
                    <div className="text-sm">
                      <span className="text-muted-foreground block text-xs uppercase tracking-wider mb-1">Status</span>
                      <span className="font-medium inline-block px-2 py-1 rounded bg-muted">
                        {booking.status}
                      </span>
                    </div>
                    <div className="text-sm">
                      <span className="text-muted-foreground block text-xs uppercase tracking-wider mb-1">Payment</span>
                      <span className="font-medium inline-block px-2 py-1 rounded bg-muted">
                        {booking.paymentStatus.replace('_', ' ')}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}