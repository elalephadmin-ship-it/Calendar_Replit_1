import { CalendarView } from "@/components/calendar-view";
import { Link } from "wouter";
import { Show } from "@clerk/react";

export function Home() {
  return (
    <div className="flex flex-col gap-8">
      <section className="px-1">
        <Show when="signed-out">
          <p className="text-sm text-muted-foreground">
            Register to request a booking, or{" "}
            <Link href="/sign-in" className="text-primary underline underline-offset-4 hover:text-accent">
              sign in
            </Link>{" "}
            if you already have an account.
          </p>
        </Show>
        <Show when="signed-in">
          <p className="text-sm text-muted-foreground">
            Welcome back. Use the calendar below to check availability or visit your profile to manage bookings.
          </p>
        </Show>
      </section>

      <section id="calendar-section" className="scroll-mt-24">
        <CalendarView />
      </section>
    </div>
  );
}
