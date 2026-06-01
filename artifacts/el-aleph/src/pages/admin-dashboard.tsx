import { useGetBookingStats, getGetBookingStatsQueryKey } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";

export function AdminDashboard() {
  const { t } = useI18n();
  const { data: stats, isLoading } = useGetBookingStats({ query: { queryKey: getGetBookingStatsQueryKey() } });

  if (isLoading) return <div>{t("admin.dashboard.loadingStats")}</div>;

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-serif font-bold text-primary">{t("admin.dashboard.title")}</h1>
        <div className="flex gap-4">
          <Button variant="outline" asChild><Link href="/admin/min-stay">{t("admin.dashboard.manageMinStay")}</Link></Button>
          <Button variant="outline" asChild><Link href="/admin/users">{t("admin.dashboard.guests")}</Link></Button>
          <Button asChild><Link href="/admin/bookings/new">{t("admin.dashboard.newManualBooking")}</Link></Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title={t("admin.dashboard.statRequested")} value={stats?.totalRequested ?? 0} />
        <StatCard title={t("admin.dashboard.statConfirmed")} value={stats?.totalBooked ?? 0} />
        <StatCard title={t("admin.dashboard.statPendingPayments")} value={stats?.pendingPayment ?? 0} />
        <StatCard title={t("admin.dashboard.statUpcomingCheckins")} value={stats?.upcomingCheckIns ?? 0} />
      </div>

      <div className="bg-card border border-border rounded-lg p-6 flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-foreground">{t("admin.dashboard.manageAllBookings")}</h2>
          <p className="text-muted-foreground mt-1">{t("admin.dashboard.manageAllBookingsDesc")}</p>
        </div>
        <Button asChild><Link href="/admin/bookings">{t("admin.dashboard.viewBookings")}</Link></Button>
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
