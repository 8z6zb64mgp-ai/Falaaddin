import { createFileRoute } from "@tanstack/react-router";
import { AuthFrame } from "@/components/app/auth-frame";
import { Disclaimer } from "@/components/app/ui";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Gizlilik ve Kullanım Koşulları — Yıldızım" },
      {
        name: "description",
        content:
          "Yıldızım hangi verileri işler, neden işler ve haklarınız nelerdir. Yorumlar eğlence amaçlıdır.",
      },
      { property: "og:title", content: "Gizlilik ve Kullanım Koşulları — Yıldızım" },
      {
        property: "og:description",
        content: "Yıldızım hangi verileri işler, neden işler ve haklarınız nelerdir.",
      },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Privacy,
});

function Privacy() {
  const { t } = useI18n();
  return (
    <AuthFrame title={t.privacy.title}>
      <p className="mb-6 rounded-xl border border-dashed border-border p-3 text-xs text-muted-foreground">
        {t.privacy.draft}
      </p>
      <div className="space-y-6">
        {t.privacy.sections.map((s) => (
          <section key={s.h}>
            <h2 className="text-xl font-semibold text-gold-soft">{s.h}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.p}</p>
          </section>
        ))}
      </div>
      <Disclaimer className="mt-8" />
    </AuthFrame>
  );
}
