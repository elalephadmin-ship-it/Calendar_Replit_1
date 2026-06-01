import { useEffect, useRef, type ReactNode } from "react";
import { ClerkProvider, SignIn, SignUp, Show, useClerk, useUser } from '@clerk/react';
import { publishableKeyFromHost } from '@clerk/react/internal';
import { shadcn } from '@clerk/themes';
import { Switch, Route, useLocation, Router as WouterRouter, Redirect } from 'wouter';
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { I18nProvider, useI18n } from "./lib/i18n";
import { getClerkLocalization } from "./lib/clerk-localization";
import { LanguageSync } from "@/components/language-sync";
import { LanguageSelector } from "@/components/language-selector";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useGetMyProfile } from "@workspace/api-client-react";
import NotFound from "@/pages/not-found";

// Components
import { Layout } from "@/components/layout";
import { Home } from "@/pages/home";
import { Profile } from "@/pages/profile";
import { MyBookings } from "@/pages/my-bookings";
import { BookingNew } from "@/pages/booking-new";
import { AdminDashboard } from "@/pages/admin-dashboard";
import { AdminBookings } from "@/pages/admin-bookings";
import { AdminUsers } from "@/pages/admin-users";
import { AdminMinStay } from "@/pages/admin-min-stay";
import { AdminBookingNew } from "@/pages/admin-booking-new";

const queryClient = new QueryClient();

const clerkPubKey = publishableKeyFromHost(
  window.location.hostname,
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
);
const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;
const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

function stripBase(path: string): string {
  return basePath && path.startsWith(basePath)
    ? path.slice(basePath.length) || "/"
    : path;
}

if (!clerkPubKey) {
  throw new Error('Missing VITE_CLERK_PUBLISHABLE_KEY in .env file');
}

const clerkAppearance = {
  theme: shadcn,
  cssLayerName: "clerk",
  options: {
    logoPlacement: "inside" as const,
    logoLinkUrl: basePath || "/",
    logoImageUrl: `${window.location.origin}${basePath}/logo.svg`,
  },
  variables: {
    colorPrimary: "hsl(24 50% 27%)",
    colorForeground: "hsl(24 50% 15%)",
    colorMutedForeground: "hsl(39 10% 50%)",
    colorDanger: "hsl(0 84% 60%)",
    colorBackground: "hsl(39 31% 96%)",
    colorInput: "hsl(39 15% 85%)",
    colorInputForeground: "hsl(24 50% 15%)",
    colorNeutral: "hsl(39 15% 85%)",
    fontFamily: "'Inter', sans-serif",
    borderRadius: "0.25rem",
  },
  elements: {
    rootBox: "w-full flex justify-center",
    cardBox: "bg-background rounded-2xl w-[440px] max-w-full overflow-hidden border border-border shadow-sm",
    card: "!shadow-none !border-0 !bg-transparent !rounded-none",
    footer: "!shadow-none !border-0 !bg-transparent !rounded-none",
    headerTitle: "text-2xl font-serif font-bold text-foreground",
    headerSubtitle: "text-muted-foreground",
    socialButtonsBlockButtonText: "font-medium text-foreground",
    formFieldLabel: "text-sm font-medium text-foreground",
    footerActionLink: "text-primary hover:text-primary/90 font-medium",
    footerActionText: "text-muted-foreground",
    dividerText: "text-muted-foreground bg-background px-2",
    identityPreviewEditButton: "text-primary hover:text-primary/90",
    formFieldSuccessText: "text-green-600",
    alertText: "text-destructive",
    logoBox: "h-12 w-auto mx-auto mb-4",
    logoImage: "h-full w-auto object-contain",
    socialButtonsBlockButton: "border border-border bg-card hover:bg-muted transition-colors rounded-md",
    formButtonPrimary: "bg-primary hover:bg-primary/90 text-primary-foreground font-medium py-2 rounded-md",
    formFieldInput: "bg-input border-border text-foreground rounded-md px-3 py-2",
    footerAction: "bg-muted/50 py-4 mt-4 text-center",
    dividerLine: "bg-border h-px",
    alert: "bg-destructive/10 border-destructive/20 text-destructive",
    otpCodeFieldInput: "bg-input border-border text-foreground rounded-md",
    formFieldRow: "mb-4",
    main: "px-6 py-8",
  },
};

function AuthPageShell({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex min-h-[100dvh] items-center justify-center bg-background px-4">
      <div className="absolute top-4 right-4">
        <LanguageSelector />
      </div>
      {children}
    </div>
  );
}

function SignInPage() {
  return (
    <AuthPageShell>
      <SignIn routing="path" path={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`} />
    </AuthPageShell>
  );
}

function SignUpPage() {
  return (
    <AuthPageShell>
      <SignUp routing="path" path={`${basePath}/sign-up`} signInUrl={`${basePath}/sign-in`} />
    </AuthPageShell>
  );
}

function ClerkQueryClientCacheInvalidator() {
  const { addListener } = useClerk();
  const queryClient = useQueryClient();
  const prevUserIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const unsubscribe = addListener(({ user }) => {
      const userId = user?.id ?? null;
      if (
        prevUserIdRef.current !== undefined &&
        prevUserIdRef.current !== userId
      ) {
        queryClient.clear();
      }
      prevUserIdRef.current = userId;
    });
    return unsubscribe;
  }, [addListener, queryClient]);

  return null;
}

function ProtectedRoute({ children, adminOnly = false }: { children: ReactNode, adminOnly?: boolean }) {
  const { t } = useI18n();
  const { user, isLoaded } = useUser();
  const { data: profile, isLoading: profileLoading } = useGetMyProfile({
    query: {
      enabled: !!user,
      queryKey: ['getMyProfile'] // Adjust according to your generated hook
    }
  });

  if (!isLoaded || (user && profileLoading)) {
    return <div className="p-8 text-center text-muted-foreground">{t("common.loading")}</div>;
  }
  if (!user) return <Redirect to="/sign-in" />;
  
  if (adminOnly && profile?.role !== 'admin') {
    return <Redirect to="/" />;
  }

  if (!adminOnly && profile && !profile.isProfileComplete && window.location.pathname !== '/profile') {
    return <Redirect to="/profile" />;
  }

  return <>{children}</>;
}

function ClerkProviderWithRoutes() {
  const [, setLocation] = useLocation();
  const { language } = useI18n();

  return (
    <ClerkProvider
      publishableKey={clerkPubKey}
      proxyUrl={clerkProxyUrl}
      appearance={clerkAppearance}
      signInUrl={`${basePath}/sign-in`}
      signUpUrl={`${basePath}/sign-up`}
      localization={getClerkLocalization(language)}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
    >
      <QueryClientProvider client={queryClient}>
        <ClerkQueryClientCacheInvalidator />
        <LanguageSync />
          <Switch>
            <Route path="/sign-in/*?" component={SignInPage} />
            <Route path="/sign-up/*?" component={SignUpPage} />
            <Route>
              <Layout>
                <Switch>
                  <Route path="/" component={Home} />
                  <Route path="/calendar" component={Home} />
                  
                  <Route path="/profile">
                    <ProtectedRoute><Profile /></ProtectedRoute>
                  </Route>

                  <Route path="/bookings">
                    <ProtectedRoute><MyBookings /></ProtectedRoute>
                  </Route>
                  
                  <Route path="/bookings/new">
                    <ProtectedRoute><BookingNew /></ProtectedRoute>
                  </Route>
                  
                  <Route path="/admin">
                    <ProtectedRoute adminOnly><AdminDashboard /></ProtectedRoute>
                  </Route>
                  <Route path="/admin/bookings">
                    <ProtectedRoute adminOnly><AdminBookings /></ProtectedRoute>
                  </Route>
                  <Route path="/admin/users">
                    <ProtectedRoute adminOnly><AdminUsers /></ProtectedRoute>
                  </Route>
                  <Route path="/admin/min-stay">
                    <ProtectedRoute adminOnly><AdminMinStay /></ProtectedRoute>
                  </Route>
                  <Route path="/admin/bookings/new">
                    <ProtectedRoute adminOnly><AdminBookingNew /></ProtectedRoute>
                  </Route>

                  <Route component={NotFound} />
                </Switch>
              </Layout>
            </Route>
          </Switch>
      </QueryClientProvider>
    </ClerkProvider>
  );
}

function App() {
  return (
    <WouterRouter base={basePath}>
      <TooltipProvider>
        <I18nProvider>
          <ClerkProviderWithRoutes />
        </I18nProvider>
        <Toaster />
      </TooltipProvider>
    </WouterRouter>
  );
}

export default App;