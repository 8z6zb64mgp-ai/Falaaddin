import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { StatusBanners } from "@/components/app/ui";
import { Toaster } from "@/components/ui/sonner";
import { AppProvider } from "@/lib/app-context";
import { I18nProvider } from "@/lib/i18n";

const buttonClass =
  "inline-flex h-11 items-center justify-center rounded-full bg-gold-gradient px-6 text-sm font-semibold text-primary-foreground";

function NotFoundComponent() {
  return (
    <div className="flex min-h-dvh items-center justify-center px-6">
      <div className="max-w-sm text-center">
        <p className="font-display text-7xl font-semibold text-gold-gradient">404</p>
        <h1 className="mt-4 text-2xl font-semibold">Bu sayfa yıldızların arasında kayboldu</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Page not found. The page you're looking for doesn't exist or has moved.
        </p>
        <div className="mt-6">
          <a href="/" className={buttonClass}>
            Ana sayfa · Home
          </a>
        </div>
      </div>
    </div>
  );
}

const CHUNK_RELOAD_KEY = "falora:chunk-reload-at";
const CHUNK_RELOAD_COOLDOWN_MS = 15_000;

function isChunkLoadError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error);
  return (
    msg.includes("Importing a module script failed") ||
    msg.includes("Failed to fetch dynamically imported module") ||
    msg.includes("error loading dynamically imported module") ||
    msg.includes("Loading chunk")
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    // Recover once automatically when a dynamic route import fails due to a stale
    // chunk hash after a server restart or deployment, with a cooldown to prevent loops.
    if (isChunkLoadError(error) && typeof window !== "undefined") {
      try {
        const lastAttempt = Number(window.sessionStorage.getItem(CHUNK_RELOAD_KEY) ?? "0");
        const now = Date.now();
        if (!Number.isFinite(lastAttempt) || now - lastAttempt > CHUNK_RELOAD_COOLDOWN_MS) {
          window.sessionStorage.setItem(CHUNK_RELOAD_KEY, String(now));
          window.location.reload();
          return;
        }
      } catch {
        // Ignore storage errors and fall through to the error UI.
      }
    }
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-dvh items-center justify-center px-6">
      <div className="max-w-sm text-center">
        <h1 className="text-2xl font-semibold">Bu sayfa yüklenemedi</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our side. You can try again or go back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className={buttonClass}
          >
            Tekrar dene · Try again
          </button>
          <a
            href="/"
            className="inline-flex h-11 items-center justify-center rounded-full border border-border px-6 text-sm font-medium"
          >
            Ana sayfa · Home
          </a>
        </div>
      </div>
    </div>
  );
}

const getPublicRuntimeConfig = createServerFn({ method: "GET" }).handler(() => ({
  supabaseUrl: process.env["VITE_SUPABASE_URL"]?.trim() || "",
  supabasePublishableKey: process.env["VITE_SUPABASE_PUBLISHABLE_KEY"]?.trim() || "",
  publicAppUrl: process.env["VITE_PUBLIC_APP_URL"]?.trim() || "",
}));

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  loader: () => getPublicRuntimeConfig(),
  staleTime: Infinity,
  head: ({ loaderData }) => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { name: "theme-color", content: "#140f22" },
      { name: "mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" },
      { name: "apple-mobile-web-app-title", content: "FALORA" },
      { title: "FALORA — Astroloji, Kahve Falı, Tarot ve Rüya Yorumu" },
      {
        name: "description",
        content:
          "FALORA: günlük burç yorumu, gerçek doğum haritası, kahve falı, tarot ve rüya yorumu. Eğlence ve kendini keşfetme için.",
      },
      { property: "og:title", content: "FALORA" },
      {
        property: "og:description",
        content:
          "Astroloji, kahve falı, tarot ve rüya yorumu. Astrology, coffee fortune, tarot and dream reflections.",
      },
      { property: "og:type", content: "website" },
      { property: "og:image", content: "/og-image.jpg" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: "/og-image.jpg" },
      ...(loaderData?.supabaseUrl
        ? [{ name: "falora:supabase-url", content: loaderData.supabaseUrl }]
        : []),
      ...(loaderData?.supabasePublishableKey
        ? [{ name: "falora:supabase-key", content: loaderData.supabasePublishableKey }]
        : []),
      ...(loaderData?.publicAppUrl
        ? [{ name: "falora:public-app-url", content: loaderData.publicAppUrl }]
        : []),
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
      { rel: "manifest", href: "/manifest.json" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600;700&family=Manrope:wght@400;500;600;700&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="tr" className="dark" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      "serviceWorker" in navigator &&
      window.isSecureContext &&
      import.meta.env.PROD
    ) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Non-fatal: app works normally without offline asset cache.
      });
    }
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <I18nProvider>
        <AppProvider>
          {/* Phone-width column: the app is designed mobile-first and stays centred on wide screens. */}
          <div className="starfield relative mx-auto min-h-dvh w-full max-w-lg sm:border-x sm:border-border">
            <StatusBanners />
            {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
            <Outlet />
          </div>
          <Toaster position="top-center" theme="dark" />
        </AppProvider>
      </I18nProvider>
    </QueryClientProvider>
  );
}
