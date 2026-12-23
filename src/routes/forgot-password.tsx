import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { z } from "zod";
import { AuthFrame } from "@/components/app/auth-frame";
import { FieldError, fieldClass, IntegrationNotice } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/lib/i18n";
import { errorCode, getAccountServices } from "@/lib/services";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({
    meta: [
      { title: "Şifreni sıfırla — FALORA" },
      {
        name: "description",
        content: "FALORA hesabının şifresini yenilemek için e-posta bağlantısı iste.",
      },
      { property: "og:title", content: "Şifreni sıfırla — FALORA" },
      {
        property: "og:description",
        content: "FALORA hesabının şifresini yenilemek için e-posta bağlantısı iste.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ForgotPassword,
});

function ForgotPassword() {
  const { t } = useI18n();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [state, setState] = useState<"idle" | "busy" | "sent" | "needs_backend">("idle");

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (state === "busy") return;
    const parsed = z.string().trim().email().max(255).safeParse(email);
    if (!parsed.success) {
      setError(t.auth.invalidEmail);
      return;
    }
    setError(undefined);
    setState("busy");
    try {
      await getAccountServices().auth.requestPasswordReset(parsed.data);
      setState("sent");
    } catch (err) {
      const code = errorCode(err);
      if (code === "not_configured") {
        setState("needs_backend");
      } else {
        setState("idle");
        setError(
          code === "email_send_failed"
            ? t.auth.emailSendFailed
            : code === "email_rate_limited"
              ? t.auth.emailRateLimited
              : code === "rate_limited"
                ? t.common.rateLimited
                : code === "offline"
                  ? t.common.offline
                  : t.common.errorGeneric,
        );
      }
    }
  };

  return (
    <AuthFrame title={t.reset.forgotTitle} subtitle={t.reset.forgotBody}>
      <form onSubmit={submit} noValidate className="space-y-5">
        <div>
          <Label htmlFor="email">{t.auth.email}</Label>
          <Input
            id="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={!!error}
            className={`mt-2 ${fieldClass}`}
          />
          <FieldError>{error}</FieldError>
        </div>
        <Button
          type="submit"
          variant="gold"
          size="xl"
          className="w-full"
          disabled={state === "busy"}
        >
          {state === "busy" ? t.common.loading : t.reset.sendLink}
        </Button>
        {state === "sent" ? (
          <p
            role="status"
            className="rounded-xl border border-border bg-secondary/40 p-4 text-sm text-foreground"
          >
            {t.reset.sent}
          </p>
        ) : null}
        {state === "needs_backend" ? (
          <IntegrationNotice title={t.reset.forgotTitle} body={t.reset.needsBackend} />
        ) : null}
        <Link
          to="/auth"
          className="block text-center text-sm text-gold underline-offset-4 hover:underline"
        >
          {t.reset.backToSignIn}
        </Link>
      </form>
    </AuthFrame>
  );
}
