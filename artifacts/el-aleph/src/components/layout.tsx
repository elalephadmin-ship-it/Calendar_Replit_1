import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { Show, useClerk, useUser } from "@clerk/react";
import { useGetMyProfile } from "@workspace/api-client-react";
import { Button } from "./ui/button";
import { useI18n } from "@/lib/i18n";

export function Layout({ children }: { children: ReactNode }) {
  const { signOut } = useClerk();
  const { user } = useUser();
  const { data: profile } = useGetMyProfile({
    query: {
      enabled: !!user,
      queryKey: ['getMyProfile']
    }
  });
  const { t, language, setLanguage } = useI18n();
  const [location] = useLocation();

  const isAdmin = profile?.role === 'admin';

  return (
    <div className="min-h-screen flex flex-col bg-background font-sans">
      <header className="sticky top-0 z-50 w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-3 transition-opacity hover:opacity-80">
              <img src="/logo.svg" alt="El Aleph Logo" className="h-8 w-8" />
              <span className="font-serif text-xl font-bold tracking-tight text-primary">El Aleph</span>
            </Link>
            
            <nav className="hidden md:flex gap-4">
              <Link href="/calendar" className={`text-sm font-medium transition-colors hover:text-primary ${location === '/calendar' || location === '/' ? 'text-primary' : 'text-muted-foreground'}`}>
                {t('nav.calendar')}
              </Link>
              {!isAdmin && user && (
                <Link href="/bookings" className={`text-sm font-medium transition-colors hover:text-primary ${location === '/bookings' ? 'text-primary' : 'text-muted-foreground'}`}>
                  My Bookings
                </Link>
              )}
              {isAdmin && (
                <Link href="/admin" className={`text-sm font-medium transition-colors hover:text-primary ${location.startsWith('/admin') ? 'text-primary' : 'text-muted-foreground'}`}>
                  {t('nav.admin')}
                </Link>
              )}
            </nav>
          </div>

          <div className="flex items-center gap-4">
            <select 
              value={language} 
              onChange={(e) => setLanguage(e.target.value as any)}
              className="text-sm bg-transparent border-none text-muted-foreground hover:text-primary outline-none cursor-pointer"
            >
              <option value="en">EN</option>
              <option value="es">ES</option>
              <option value="pt">PT</option>
              <option value="fr">FR</option>
              <option value="it">IT</option>
              <option value="sv">SV</option>
            </select>

            <Show when="signed-out">
              <div className="flex items-center gap-2">
                <Button variant="ghost" asChild>
                  <Link href="/sign-in">{t('nav.signIn')}</Link>
                </Button>
                <Button asChild>
                  <Link href="/sign-up">{t('nav.register')}</Link>
                </Button>
              </div>
            </Show>

            <Show when="signed-in">
              <div className="flex items-center gap-2">
                <Button variant="ghost" asChild>
                  <Link href="/profile">{t('nav.profile')}</Link>
                </Button>
                <Button variant="outline" onClick={() => signOut({ redirectUrl: "/" })}>
                  {t('nav.signOut')}
                </Button>
              </div>
            </Show>
          </div>
        </div>
      </header>

      <main className="flex-1 container mx-auto px-4 py-8">
        {children}
      </main>

      <footer className="border-t border-border py-8 bg-card mt-auto">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          <p className="font-serif italic mb-2">El Aleph — A quiet mountain retreat</p>
          <p>&copy; {new Date().getFullYear()} El Aleph. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}