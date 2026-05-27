import { CalendarView } from "@/components/calendar-view";
import { Link } from "wouter";
import { Show } from "@clerk/react";

export function Home() {

  return (
    <div className="flex flex-col gap-12">
      <section className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-2">
          <div className="p-8 md:p-12 flex flex-col justify-center">
            <Show when="signed-out">
              <p className="text-muted-foreground leading-relaxed">
                Register to request a booking, or{" "}
                <Link href="/sign-in" className="text-primary underline underline-offset-4 hover:text-accent">
                  sign in
                </Link>{" "}
                if you already have an account.
              </p>
            </Show>
            <Show when="signed-in">
              <p className="text-muted-foreground leading-relaxed">
                Welcome back. Use the calendar below to check availability or visit your profile to manage bookings.
              </p>
            </Show>
          </div>
          <div className="bg-muted hidden md:block relative min-h-[300px]">
            {/* Placeholder for a lovely mountain cabin image */}
            <div className="absolute inset-0 bg-[#663D22] opacity-10"></div>
          </div>
        </div>
      </section>

      <section id="calendar-section" className="scroll-mt-24">
        <CalendarView />
      </section>
    </div>
  );
}