import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { AuthFrame } from "@/components/app/auth-frame";
import { FieldError, fieldClass, Splash } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useApp } from "@/lib/app-context";
import { useI18n } from "@/lib/i18n";
import { errorCode, getAccountServices } from "@/lib/services";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Yeni şifre belirle — FALORA" },
      { name: "description", content: "FALORA hesabın için yeni bir şifre belirle." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Yeni şifre belirle — FALORA" },
      { property: "og:description", content: "FALORA hesabın için yeni bir şifre belirle." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ResetPassword,
});

function ResetPassword() {
  const { t } = useI18n();
  const { guest, exitDemo } = useApp();
  const navigate = useNavigate();
  // Public route: the form only appears inside a recovery session opened from the email link.
  const [recovery, setRecovery] = useState<"checking" | "valid" | "invalid">("checking");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    // Give the auth client a moment to exchange the recovery token before deciding.
    const timer = window.setTimeout(() => {
      getAccountServices()
        .auth.hasRecoverySession()
        .catch(() => false)
        .then((ok) => {
          if (active) setRecovery(ok ? "valid" : "invalid");
        });
    }, 600);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (password.length < 8 || password.length > 72) {
      setError(t.auth.weakPassword);
      return;
    }
    setError(undefined);
    setBusy(true);
    try {
      await getAccountServices().auth.updatePassword(password);
      if (guest) await exitDemo();
      toast.success(t.reset.updated);
      await navigate({ to: "/home" });
    } catch (err) {
      const code = errorCode(err);
      setError(
        code === "weak_password"
          ? t.auth.weakPassword
          : code === "rate_limited"
            ? t.common.rateLimited
            : code === "offline"
              ? t.common.offline
              : t.reset.invalidLink,
      );
    } finally {
      setBusy(false);
    }
  };

  if (recovery === "checking") return <Splash />;

  if (recovery === "invalid") {
    return (
      <AuthFrame title={t.reset.resetTitle} subtitle={t.reset.invalidLink}>
        <Button asChild variant="gold" size="xl" className="w-full">
          <Link to="/forgot-password">{t.reset.sendLink}</Link>
        </Button>
      </AuthFrame>
    );
  }

  return (
    <AuthFrame title={t.reset.resetTitle}>
      <form onSubmit={submit} noValidate className="space-y-5">
        <div>
          <Label htmlFor="new-password">{t.reset.newPassword}</Label>
          <Input
            id="new-password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={!!error}
            className={`mt-2 ${fieldClass}`}
          />
          {!error ? (
            <p className="mt-1.5 text-xs text-muted-foreground">{t.auth.passwordHint}</p>
          ) : null}
          <FieldError>{error}</FieldError>
        </div>
        <Button type="submit" variant="gold" size="xl" className="w-full" disabled={busy}>
          {busy ? t.common.loading : t.reset.update}
        </Button>
      </form>
    </AuthFrame>
  );
}
