import { isLanguage, useI18n } from "@/lib/i18n";

export function LanguageSelector({ className = "" }: { className?: string }) {
  const { language, setLanguage } = useI18n();

  return (
    <select
      value={language}
      onChange={(e) => {
        const value = e.target.value;
        if (isLanguage(value)) setLanguage(value);
      }}
      className={`text-sm bg-transparent border border-border rounded-md px-2 py-1 text-muted-foreground hover:text-primary outline-none cursor-pointer ${className}`}
      aria-label="Language"
    >
      <option value="en">EN</option>
      <option value="es">ES</option>
      <option value="pt">PT</option>
      <option value="fr">FR</option>
      <option value="it">IT</option>
      <option value="sv">SV</option>
    </select>
  );
}
