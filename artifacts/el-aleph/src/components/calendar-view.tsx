import { useState } from "react";
import { format, addMonths, subMonths, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, startOfWeek, endOfWeek } from "date-fns";
import { useGetAvailability, getGetAvailabilityQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useI18n, type TranslationKey } from "@/lib/i18n";
import { useLocation } from "wouter";
import { useUser } from "@clerk/react";
import { useGetMyProfile } from "@workspace/api-client-react";

const AVAILABILITY_STATUS_STYLES = {
  available: "bg-green-100 text-green-800 border-green-200",
  requested: "bg-amber-100 text-amber-800 border-amber-200",
  booked: "bg-[#4db8ff] text-[#000000] border-[#007acc]",
} as const;

type AvailabilityStatus = keyof typeof AVAILABILITY_STATUS_STYLES;

const WEEKDAY_KEYS: TranslationKey[] = [
  "calendar.weekday.mon",
  "calendar.weekday.tue",
  "calendar.weekday.wed",
  "calendar.weekday.thu",
  "calendar.weekday.fri",
  "calendar.weekday.sat",
  "calendar.weekday.sun",
];

const STATUS_LABEL_KEYS: Record<AvailabilityStatus, TranslationKey> = {
  available: "calendar.status.available",
  requested: "calendar.status.requested",
  booked: "calendar.status.booked",
};

const ROOM_LABEL_KEYS: Record<number, TranslationKey> = {
  1: "calendar.room1",
  2: "calendar.room2",
};

function statusStyles(status: string): string {
  if (status in AVAILABILITY_STATUS_STYLES) {
    return AVAILABILITY_STATUS_STYLES[status as AvailabilityStatus];
  }
  return AVAILABILITY_STATUS_STYLES.available;
}

export function CalendarView() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const { t, dateLocale } = useI18n();
  const [, setLocation] = useLocation();
  const { user } = useUser();
  const { data: profile } = useGetMyProfile({
    query: {
      enabled: !!user,
      queryKey: ['getMyProfile']
    }
  });

  const isAdmin = profile?.role === 'admin';

  const months = [0, 1, 2, 3].map(offset => addMonths(currentDate, offset));

  const startDate = format(startOfMonth(months[0]), 'yyyy-MM-dd');
  const endDate = format(endOfMonth(months[months.length - 1]), 'yyyy-MM-dd');

  const { data: availability = [] } = useGetAvailability(
    { startDate, endDate },
    { query: { queryKey: getGetAvailabilityQueryKey({ startDate, endDate }) } }
  );

  const handlePrev = () => setCurrentDate(subMonths(currentDate, 4));
  const handleNext = () => setCurrentDate(addMonths(currentDate, 4));

  const onDayClick = (dateStr: string) => {
    if (!user) {
      setLocation("/sign-up");
      return;
    }
    if (isAdmin) {
      setLocation("/admin/bookings");
    } else {
      setLocation(`/bookings/new?date=${dateStr}`);
    }
  };

  const renderMonth = (monthDate: Date) => {
    const monthStart = startOfMonth(monthDate);
    const monthEnd = endOfMonth(monthStart);
    const gridStart = startOfWeek(monthStart, { weekStartsOn: 1 });
    const gridEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });

    const days = eachDayOfInterval({ start: gridStart, end: gridEnd });

    return (
      <div key={monthDate.toString()} className="flex-1 min-w-[300px] border border-border rounded-lg bg-card overflow-hidden">
        <div className="bg-muted px-4 py-3 border-b border-border text-center font-serif font-bold text-foreground">
          {format(monthDate, "MMMM yyyy", { locale: dateLocale })}
        </div>
        <div className="grid grid-cols-7 gap-px bg-border">
          {WEEKDAY_KEYS.map((key) => (
            <div key={key} className="bg-card text-center py-2 text-xs font-medium text-muted-foreground">
              {t(key)}
            </div>
          ))}
          {days.map(day => {
            const dateStr = format(day, "yyyy-MM-dd");
            const dayAvail = availability.filter(a => a.date === dateStr);
            const isCurrentMonth = isSameMonth(day, monthStart);

            const room1 = dayAvail.find(a => a.roomId === 1);
            const room2 = dayAvail.find(a => a.roomId === 2);

            return (
              <div 
                key={day.toString()} 
                onClick={() => isCurrentMonth && onDayClick(dateStr)}
                className={`bg-card p-2 min-h-[80px] flex flex-col gap-1 transition-colors ${!isCurrentMonth ? 'opacity-30 bg-muted cursor-default' : 'hover:bg-accent/10 cursor-pointer'}`}
              >
                <span className="text-sm font-medium">{format(day, "d")}</span>
                {isCurrentMonth && (
                  <div className="flex flex-col gap-1 mt-auto">
                    {room1 && (
                      <RoomStatusIndicator
                        roomId={1}
                        status={room1.status}
                      />
                    )}
                    {room2 && (
                      <RoomStatusIndicator
                        roomId={2}
                        status={room2.status}
                      />
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-3">
          <h2 className="text-2xl font-serif font-bold text-primary">{t("calendar.availability")}</h2>
          <AvailabilityLegend />
        </div>
        <div className="flex items-center gap-2 sm:pt-1">
          <Button variant="outline" size="icon" onClick={handlePrev}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="icon" onClick={handleNext}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {months.map(renderMonth)}
      </div>
    </div>
  );
}

function AvailabilityLegend() {
  const { t } = useI18n();
  const items: { status: AvailabilityStatus; labelKey: TranslationKey }[] = [
    { status: "available", labelKey: STATUS_LABEL_KEYS.available },
    { status: "requested", labelKey: STATUS_LABEL_KEYS.requested },
    { status: "booked", labelKey: STATUS_LABEL_KEYS.booked },
  ];

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
      {items.map(({ status, labelKey }) => (
        <div key={status} className="flex items-center gap-2">
          <span
            className={`inline-block h-3 w-6 rounded border ${AVAILABILITY_STATUS_STYLES[status]}`}
            aria-hidden
          />
          <span>{t(labelKey)}</span>
        </div>
      ))}
    </div>
  );
}

function RoomStatusIndicator({
  roomId,
  status,
}: {
  roomId: number;
  status: string;
}) {
  const { t } = useI18n();
  const labelKey = ROOM_LABEL_KEYS[roomId];
  const label = labelKey ? t(labelKey) : `${t("admin.bookings.room")} ${roomId}`;
  const statusKey = STATUS_LABEL_KEYS[status as AvailabilityStatus];
  const statusLabel = statusKey ? t(statusKey) : status;
  const colorClass = statusStyles(status);

  return (
    <div
      className={`text-[10px] px-1.5 py-0.5 rounded border ${colorClass} truncate text-center font-medium`}
      title={`${label}: ${statusLabel}`}
      aria-label={`${label}: ${statusLabel}`}
    >
      {label}
    </div>
  );
}
