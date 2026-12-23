import { createFileRoute, Link, Navigate, useNavigate } from "@tanstack/react-router";
import { AlertCircle, CheckCircle2, Compass, MailCheck } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { AuthFrame } from "@/components/app/auth-frame";
import { FieldError, fieldClass } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { storePendingConsent, useApp } from "@/lib/app-context";
import { useI18n } from "@/lib/i18n";
import { errorCode } from "@/lib/services";

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>): { mode?: "signup"; verified?: "1" } => ({
    ...(search["mode"] === "signup" ? { mode: "signup" as const } : {}),
    ...(search["verified"] === "1" ? { verified: "1" as const } : {}),
  }),
  head: () => ({
    meta: [
      { title: "Giriş yap veya kayıt ol — FALORA" },
      { name: "description", content: "FALORA hesabına giriş yap ya da yeni bir hesap oluştur." },
      { property: "og:title", content: "Giriş yap veya kayıt ol — FALORA" },
      {
        property: "og:description",
        content: "FALORA hesabına giriş yap ya da yeni bir hesap oluştur.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

const emailSchema = z.string().trim().email().max(255);
const passwordSchema = z.string().min(8).max(72);

function AuthPage() {
  const { t, locale } = useI18n();
  const { mode: searchMode, verified } = Route.useSearch();
  const isSignUp = searchMode === "signup";
  const { ready, session, guest, backendMode, signIn, signUp, enterDemo } = useApp();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [privacy, setPrivacy] = useState(false);
  const [entertainment, setEntertainment] = useState(false);
  const [errors, setErrors] = useState<{
    email?: string;
    password?: string;
    consent?: string;
    form?: string;
  }>({});
  const [busy, setBusy] = useState(false);
  const [confirmSent, setConfirmSent] = useState(false);
  const [linkError, setLinkError] = useState(false);
  const [verifiedNotice, setVerifiedNotice] = useState(verified === "1");
  const handledRedirectRef = useRef(false);
  const verifiedToastRef = useRef(false);
  const submittingRef = useRef(false);

  useEffect(() => {
    if (handledRedirectRef.current) return;
    handledRedirectRef.current = true;

    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const queryParams = new URLSearchParams(window.location.search);
    const hasError =
      hashParams.has("error") ||
      hashParams.has("error_code") ||
      hashParams.has("error_description") ||
      queryParams.has("error") ||
      queryParams.has("error_code") ||
      queryParams.has("error_description");

    if (hasError) {
      setLinkError(true);
      setVerifiedNotice(false);
      window.history.replaceState(null, "", window.location.pathname);
      return;
    }

    if (verified === "1" || hashParams.get("type") === "signup") {
      setVerifiedNotice(true);
      if (hashParams.get("type") === "signup" && !verifiedToastRef.current) {
        verifiedToastRef.current = true;
        toast.success(t.auth.emailVerifiedTitle);
      }
    }
  }, [t.auth.emailVerifiedTitle, verified]);

  useEffect(() => {
    if (ready && session && !guest && verified === "1" && !linkError && !verifiedToastRef.current) {
      verifiedToastRef.current = true;
      toast.success(t.auth.emailVerifiedTitle);
    }
  }, [guest, linkError, ready, session, t.auth.emailVerifiedTitle, verified]);

  if (ready && session && !guest) return <Navigate to="/home" />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (submittingRef.current) return;
    const next: typeof errors = {};
    const parsedEmail = emailSchema.safeParse(email);
    if (!parsedEmail.success) next.email = t.auth.invalidEmail;
    if (!passwordSchema.safeParse(password).success) next.password = t.auth.weakPassword;
    if (isSignUp && !(privacy && entertainment)) next.consent = t.auth.consentRequired;
    setErrors(next);
    if (Object.keys(next).length > 0 || !parsedEmail.success) return;

    submittingRef.current = true;
    setBusy(true);
    try {
      if (isSignUp) {
        storePendingConsent(new Date().toISOString());
        const result = await signUp(parsedEmail.data, password, locale);
        if (result.needsEmailConfirmation) {
          setConfirmSent(true);
          return;
        }
      } else {
        await signIn(parsedEmail.data, password);
      }
      await navigate({ to: "/home" });
    } catch (err) {
      const code = errorCode(err);
      setErrors({
        form:
          code === "invalid_credentials"
            ? t.auth.invalidCredentials
            : code === "invalid_email"
              ? t.auth.invalidEmail
              : code === "email_not_confirmed"
                ? t.auth.emailNotConfirmed
                : code === "email_in_use"
                  ? t.auth.emailInUse
                  : code === "weak_password"
                    ? t.auth.weakPassword
                    : code === "email_send_failed"
                      ? t.auth.emailSendFailed
                      : code === "email_rate_limited"
                        ? t.auth.emailRateLimited
                        : code === "rate_limited"
                          ? t.common.rateLimited
                          : code === "offline"
                            ? t.common.offline
                            : t.common.errorGeneric,
      });
    } finally {
      submittingRef.current = false;
      setBusy(false);
    }
  };

  if (confirmSent) {
    return (
      <AuthFrame title={t.auth.checkEmailTitle} subtitle={t.auth.checkEmailBody}>
        <div className="card-celestial flex flex-col items-center gap-4 p-6 text-center">
          <MailCheck className="size-10 text-gold" aria-hidden="true" />
          <p className="break-all text-sm text-muted-foreground">{email}</p>
          <Button asChild variant="gold" size="xl" className="w-full">
            <Link to="/auth">{t.auth.signIn}</Link>
          </Button>
        </div>
      </AuthFrame>
    );
  }

  return (
    <AuthFrame
      title={isSignUp ? t.auth.signUpTitle : t.auth.signInTitle}
      subtitle={isSignUp ? t.auth.signUpSub : t.auth.signInSub}
    >
      <form onSubmit={submit} noValidate className="space-y-5">
        {linkError ? (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm leading-relaxed text-foreground"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden="true" />
            <p>{t.auth.linkExpired}</p>
          </div>
        ) : verifiedNotice ? (
          <div
            role="status"
            className="flex items-start gap-3 rounded-2xl border border-gold/40 bg-accent/40 p-4 text-sm leading-relaxed"
          >
            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden="true" />
            <div className="space-y-0.5">
              <p className="font-semibold text-foreground">{t.auth.emailVerifiedTitle}</p>
              <p className="text-muted-foreground">{t.auth.emailVerifiedBody}</p>
            </div>
          </div>
        ) : null}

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
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? "email-error" : undefined}
            className={`mt-2 ${fieldClass}`}
          />
          <FieldError id="email-error">{errors.email}</FieldError>
        </div>
        <div>
          <Label htmlFor="password">{t.auth.password}</Label>
          <Input
            id="password"
            type="password"
            autoComplete={isSignUp ? "new-password" : "current-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={!!errors.password}
            aria-describedby={errors.password ? "password-error" : "password-hint"}
            className={`mt-2 ${fieldClass}`}
          />
          {isSignUp && !errors.password ? (
            <p id="password-hint" className="mt-1.5 text-xs text-muted-foreground">
              {t.auth.passwordHint}
            </p>
          ) : null}
          <FieldError id="password-error">{errors.password}</FieldError>
        </div>

        {isSignUp ? (
          <fieldset className="space-y-3 rounded-2xl border border-border bg-secondary/30 p-4">
            <label className="flex items-start gap-3 text-sm leading-relaxed">
              <Checkbox
                checked={privacy}
                onCheckedChange={(v) => setPrivacy(v === true)}
                className="mt-0.5"
              />
              <span>{t.auth.consentPrivacy}</span>
            </label>
            <label className="flex items-start gap-3 text-sm leading-relaxed">
              <Checkbox
                checked={entertainment}
                onCheckedChange={(v) => setEntertainment(v === true)}
                className="mt-0.5"
              />
              <span>{t.auth.consentEntertainment}</span>
            </label>
            <Link
              to="/privacy"
              className="inline-block text-xs text-gold underline-offset-4 hover:underline"
            >
              {t.auth.readPrivacy}
            </Link>
            <FieldError>{errors.consent}</FieldError>
          </fieldset>
        ) : null}

        <FieldError>{errors.form}</FieldError>

        <Button type="submit" variant="gold" size="xl" className="w-full" disabled={busy}>
          {busy ? t.common.loading : isSignUp ? t.auth.signUp : t.auth.signIn}
        </Button>

        <div className="flex flex-col items-center gap-3 text-sm">
          {isSignUp ? (
            <Link to="/auth" className="text-gold underline-offset-4 hover:underline">
              {t.auth.toSignIn}
            </Link>
          ) : (
            <>
              <Link
                to="/auth"
                search={{ mode: "signup" }}
                className="text-gold underline-offset-4 hover:underline"
              >
                {t.auth.toSignUp}
              </Link>
              <Link
                to="/forgot-password"
                className="text-muted-foreground underline-offset-4 hover:underline"
              >
                {t.auth.forgot}
              </Link>
            </>
          )}
        </div>

        <div className="space-y-2 border-t border-border pt-5">
          <Button
            type="button"
            variant="outline"
            size="xl"
            className="w-full border-gold/50 bg-transparent text-gold hover:bg-accent hover:text-gold"
            onClick={() => void enterDemo().then(() => navigate({ to: "/home" }))}
          >
            <Compass aria-hidden="true" />
            {t.demo.explore}
          </Button>
          <p className="text-center text-xs text-muted-foreground">{t.demo.exploreNote}</p>
        </div>

        {ready && backendMode === "demo" ? (
          <p className="rounded-xl border border-dashed border-border p-3 text-xs leading-relaxed text-muted-foreground">
            {t.auth.demoNote}
          </p>
        ) : null}
      </form>
    </AuthFrame>
  );
}
