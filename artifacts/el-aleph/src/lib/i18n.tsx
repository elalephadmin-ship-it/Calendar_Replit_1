import { createContext, useContext, useState, ReactNode } from "react";

export type Language = "en" | "es" | "pt" | "fr" | "it" | "sv";

const translations: Record<Language, Record<string, string>> = {
  en: {
    "nav.home": "Home",
    "nav.calendar": "Calendar",
    "nav.register": "Register",
    "nav.signIn": "Sign In",
    "nav.signOut": "Sign Out",
    "nav.profile": "Profile",
    "nav.admin": "Admin",
    "hero.title": "El Aleph Retreat",
    "hero.subtitle": "A quiet mountain retreat where every booking feels personal.",
  },
  es: {
    "nav.home": "Inicio",
    "nav.calendar": "Calendario",
    "nav.register": "Registrarse",
    "nav.signIn": "Iniciar Sesión",
    "nav.signOut": "Cerrar Sesión",
    "nav.profile": "Perfil",
    "nav.admin": "Admin",
    "hero.title": "El Refugio Aleph",
    "hero.subtitle": "Un retiro tranquilo en la montaña.",
  },
  pt: {
    "nav.home": "Início",
    "nav.calendar": "Calendário",
    "nav.register": "Registrar",
    "nav.signIn": "Entrar",
    "nav.signOut": "Sair",
    "nav.profile": "Perfil",
    "nav.admin": "Admin",
    "hero.title": "Retiro El Aleph",
    "hero.subtitle": "Um refúgio tranquilo na montanha.",
  },
  fr: {
    "nav.home": "Accueil",
    "nav.calendar": "Calendrier",
    "nav.register": "S'inscrire",
    "nav.signIn": "Se connecter",
    "nav.signOut": "Se déconnecter",
    "nav.profile": "Profil",
    "nav.admin": "Admin",
    "hero.title": "Retraite El Aleph",
    "hero.subtitle": "Une retraite de montagne tranquille.",
  },
  it: {
    "nav.home": "Home",
    "nav.calendar": "Calendario",
    "nav.register": "Registrati",
    "nav.signIn": "Accedi",
    "nav.signOut": "Esci",
    "nav.profile": "Profilo",
    "nav.admin": "Admin",
    "hero.title": "Ritiro El Aleph",
    "hero.subtitle": "Un tranquillo rifugio di montagna.",
  },
  sv: {
    "nav.home": "Hem",
    "nav.calendar": "Kalender",
    "nav.register": "Registrera",
    "nav.signIn": "Logga in",
    "nav.signOut": "Logga ut",
    "nav.profile": "Profil",
    "nav.admin": "Admin",
    "hero.title": "El Aleph Retreat",
    "hero.subtitle": "En lugn fjällstuga.",
  }
};

interface I18nContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const I18nContext = createContext<I18nContextType | undefined>(undefined);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>("en");

  const t = (key: string) => {
    return translations[language][key] || key;
  };

  return (
    <I18nContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const context = useContext(I18nContext);
  if (context === undefined) {
    throw new Error("useI18n must be used within an I18nProvider");
  }
  return context;
}