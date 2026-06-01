import { useEffect } from "react";
import { useUser } from "@clerk/react";
import { useGetMyProfile } from "@workspace/api-client-react";
import { isLanguage, useI18n } from "@/lib/i18n";

/** Applies the signed-in user's preferred language from their profile. */
export function LanguageSync() {
  const { user } = useUser();
  const { data: profile } = useGetMyProfile({
    query: {
      enabled: !!user,
      queryKey: ["getMyProfile"],
    },
  });
  const { setLanguage } = useI18n();

  useEffect(() => {
    const preferred = profile?.preferredLanguage;
    if (preferred && isLanguage(preferred)) {
      setLanguage(preferred);
    }
  }, [profile?.preferredLanguage, setLanguage]);

  return null;
}
