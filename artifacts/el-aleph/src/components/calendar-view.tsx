import { useState, useMemo } from "react";
import { format, addMonths, subMonths, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, parseISO, startOfWeek, endOfWeek, addWeeks, subWeeks } from "date-fns";
import { useGetAvailability, getGetAvailabilityQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useLocation } from "wouter";
import { useUser } from "@clerk/react";
import { useGetMyProfile } from "@workspace/api-client-react";

export function CalendarView() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const { t, language } = useI18n();
  const [, setLocation] = useLocation();
  const { user } = useUser();
  const { data: profile } = useGetMyProfile({
    query: {
      enabled: !!user,
      queryKey: ['getMyProfile']
    }
  });

  const isAdmin = profile?.role === 'admin';

  // Desktop (4 months), Tablet (1 month), Mobile (1 week)
  // To keep it simple, let's render 1 month for mobile/tablet, 4 for desktop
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
      // Not logged in -> Register to book
      setLocation("/sign-up");
      return;
    }
    if (isAdmin) {
      setLocation("/admin/bookings"); // Admin flow
    } else {
      setLocation(`/bookings/new?date=${dateStr}`);
    }
  };

  const renderMonth = (monthDate: Date) => {
    const monthStart = startOfMonth(monthDate);
    const monthEnd = endOfMonth(monthStart);
    const startDate = startOfWeek(monthStart, { weekStartsOn: 1 });
    const endDate = endOfWeek(monthEnd, { weekStartsOn: 1 });

    const dateFormat = "yyyy-MM-dd";
    const days = eachDayOfInterval({ start: startDate, end: endDate });

    return (
      <div key={monthDate.toString()} className="flex-1 min-w-[300px] border border-border rounded-lg bg-card overflow-hidden">
        <div className="bg-muted px-4 py-3 border-b border-border text-center font-serif font-bold text-foreground">
          {format(monthDate, "MMMM yyyy")}
        </div>
        <div className="grid grid-cols-7 gap-px bg-border">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => (
            <div key={day} className="bg-card text-center py-2 text-xs font-medium text-muted-foreground">
              {day}
            </div>
          ))}
          {days.map(day => {
            const dateStr = format(day, "yyyy-MM-dd");
            const dayAvail = availability.filter(a => a.date === dateStr);
            const isCurrentMonth = isSameMonth(day, monthStart);
            
            // Status logic: if any room is available -> green (or partial)
            // For simplicity, let's look at Room 1 and 2 statuses.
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
                    {room1 && <RoomStatusIndicator name="R1" status={room1.status} />}
                    {room2 && <RoomStatusIndicator name="R2" status={room2.status} />}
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
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-serif font-bold text-primary">Availability</h2>
        <div className="flex items-center gap-2">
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

function RoomStatusIndicator({ name, status }: { name: string, status: string }) {
  let bgColor = "bg-green-100 text-green-800 border-green-200";
  if (status === "requested") bgColor = "bg-amber-100 text-amber-800 border-amber-200";
  if (status === "booked") bgColor = "bg-[#663D22] text-[#F9F7F4] border-[#663D22]";

  return (
    <div className={`text-[10px] px-1.5 py-0.5 rounded border ${bgColor} truncate text-center font-medium`}>
      {name}: {status}
    </div>
  );
}