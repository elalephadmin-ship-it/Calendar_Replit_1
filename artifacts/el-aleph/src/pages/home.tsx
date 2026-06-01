import { CalendarView } from "@/components/calendar-view";
import { Link } from "wouter";
import { Show } from "@clerk/react";
import { useI18n } from "@/lib/i18n";

export function Home() {
  const { t } = useI18n();

  return (
    <div className="flex flex-col gap-8">
      <section className="px-1">
        <Show when="signed-out">
          <p className="text-sm text-muted-foreground">
            {t("home.signedOut")}{" "}
            <Link href="/sign-in" className="text-primary underline underline-offset-4 hover:text-accent">
              {t("home.signInLink")}
            </Link>{" "}
            {t("home.signedOutSuffix")}
          </p>
        </Show>
        <Show when="signed-in">
          <p className="text-sm text-muted-foreground">{t("home.signedIn")}</p>
        </Show>
      </section>

      <section id="calendar-section" className="scroll-mt-24">
        <CalendarView />
      </section>
    </div>
  );
}
