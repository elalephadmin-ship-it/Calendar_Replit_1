import {
  enUS,
  esES,
  frFR,
  itIT,
  ptBR,
  svSE,
} from "@clerk/localizations";
import type { Language } from "./i18n";
import { translations } from "./i18n";

type ClerkLocalization = typeof enUS;

const clerkBase: Record<Language, ClerkLocalization> = {
  en: enUS,
  es: esES,
  pt: ptBR,
  fr: frFR,
  it: itIT,
  sv: svSE,
};

export function getClerkLocalization(language: Language): ClerkLocalization {
  const base = clerkBase[language];
  const t = translations[language];

  return {
    ...base,
    signIn: {
      ...base.signIn,
      start: {
        ...base.signIn?.start,
        title: t["auth.signIn.title"],
        subtitle: t["auth.signIn.subtitle"],
      },
    },
    signUp: {
      ...base.signUp,
      start: {
        ...base.signUp?.start,
        title: t["auth.signUp.title"],
        subtitle: t["auth.signUp.subtitle"],
      },
    },
  };
}
