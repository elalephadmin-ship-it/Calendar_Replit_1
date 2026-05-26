import { CalendarView } from "@/components/calendar-view";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { Show } from "@clerk/react";

export function Home() {
  const { t } = useI18n();

  return (
    <div className="flex flex-col gap-12">
      <section className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-2">
          <div className="p-8 md:p-12 flex flex-col justify-center">
            <h1 className="text-4xl md:text-5xl font-serif font-bold text-primary mb-4 leading-tight">
              {t("hero.title")}
            </h1>
            <p className="text-lg text-muted-foreground mb-8">
              {t("hero.subtitle")}
            </p>
            <div className="flex flex-wrap gap-4">
              <Show when="signed-out">
                <Button size="lg" className="text-lg px-8" asChild>
                  <Link href="/sign-up">{t("nav.register")}</Link>
                </Button>
                <Button variant="outline" size="lg" className="text-lg px-8" asChild>
                  <Link href="/sign-in">{t("nav.signIn")}</Link>
                </Button>
              </Show>
              <Show when="signed-in">
                <Button size="lg" className="text-lg px-8" asChild>
                  <Link href="/bookings/new">Request a Booking</Link>
                </Button>
              </Show>
            </div>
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