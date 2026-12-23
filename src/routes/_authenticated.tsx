import { createFileRoute, Link, Navigate, Outlet, useLocation } from "@tanstack/react-router";
import { Home, MoonStar, NotebookPen, Sparkles, UserRound } from "lucide-react";
import { useEffect } from "react";
import { Splash } from "@/components/app/ui";
import { useApp } from "@/lib/app-context";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated")({
  component: AuthenticatedLayout,
});

function AuthenticatedLayout() {
  const { ready, session, hasBirthProfile, demoDismissed, enterDemo } = useApp();
  const pathname = useLocation({ select: (l) => l.pathname });

  // A visitor without an account who opens or refreshes an in-app link gets the
  // guest demo (sample data on this device) instead of a sign-in wall. Once they
  // have chosen to leave the demo, in-app links lead to sign-in.
  const openDemo = ready && !session && !demoDismissed;
  useEffect(() => {
    if (openDemo) void enterDemo();
  }, [openDemo, enterDemo]);

  // The session lives in the browser, so the gate resolves after hydration.
  if (!ready || openDemo) return <Splash />;
  if (!session) return <Navigate to="/auth" />;
  if (!hasBirthProfile && pathname !== "/birth-profile") return <Navigate to="/birth-profile" />;

  return (
    <>
      <div className={hasBirthProfile ? "pb-24" : undefined}>
        <Outlet />
      </div>
      {hasBirthProfile ? <TabBar /> : null}
    </>
  );
}

function TabBar() {
  const { t } = useI18n();
  const tabs = [
    { to: "/home", label: t.nav.home, Icon: Home },
    { to: "/sky", label: t.nav.sky, Icon: MoonStar },
    { to: "/ai", label: t.nav.ai, Icon: Sparkles },
    { to: "/journal", label: t.nav.journal, Icon: NotebookPen },
    { to: "/settings", label: t.nav.profile, Icon: UserRound },
  ] as const;
  return (
    <nav
      aria-label={t.common.appName}
      className="fixed bottom-0 left-1/2 z-40 w-full max-w-lg -translate-x-1/2 border-t border-border bg-background/85 pb-safe backdrop-blur-xl"
    >
      <ul className="grid grid-cols-5">
        {tabs.map(({ to, label, Icon }) => (
          <li key={to}>
            <Link
              to={to}
              className="flex flex-col items-center gap-1 px-1 pb-1.5 pt-3 text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground"
              activeProps={{ className: "text-gold", "aria-current": "page" }}
            >
              <Icon className="size-5" aria-hidden="true" />
              <span className="max-w-full truncate">{label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
