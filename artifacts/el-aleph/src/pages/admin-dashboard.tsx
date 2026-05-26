import { useGetBookingStats, getGetBookingStatsQueryKey } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";

export function AdminDashboard() {
  const { data: stats, isLoading } = useGetBookingStats({ query: { queryKey: getGetBookingStatsQueryKey() } });

  if (isLoading) return <div>Loading stats...</div>;

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-serif font-bold text-primary">Admin Dashboard</h1>
        <div className="flex gap-4">
          <Button variant="outline" asChild><Link href="/admin/min-stay">Manage Min Stay</Link></Button>
          <Button variant="outline" asChild><Link href="/admin/users">Guests</Link></Button>
          <Button asChild><Link href="/admin/bookings/new">New Manual Booking</Link></Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="Requested Bookings" value={stats?.totalRequested ?? 0} />
        <StatCard title="Confirmed Bookings" value={stats?.totalBooked ?? 0} />
        <StatCard title="Pending Payments" value={stats?.pendingPayment ?? 0} />
        <StatCard title="Upcoming Check-ins" value={stats?.upcomingCheckIns ?? 0} />
      </div>

      <div className="bg-card border border-border rounded-lg p-6 flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-foreground">Manage All Bookings</h2>
          <p className="text-muted-foreground mt-1">Review requests, update payment statuses, and print itineraries.</p>
        </div>
        <Button asChild><Link href="/admin/bookings">View Bookings</Link></Button>
      </div>
    </div>
  );
}

function StatCard({ title, value }: { title: string, value: number }) {
  return (
    <div className="bg-card border border-border p-6 rounded-lg shadow-sm">
      <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-2">{title}</h3>
      <p className="text-4xl font-serif font-bold text-primary">{value}</p>
    </div>
  );
}