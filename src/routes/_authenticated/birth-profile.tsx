import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { MapPin } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { FieldError, fieldClass, LanguageSwitch, Screen } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { readPendingConsent, useApp } from "@/lib/app-context";
import { findCityCoord, searchCities } from "@/lib/astro/cities";
import { parseIsoDate } from "@/lib/astro/zodiac";
import { pageHead } from "@/lib/head";
import { useI18n } from "@/lib/i18n";
import { errorCode } from "@/lib/services";

export const Route = createFileRoute("/_authenticated/birth-profile")({
  head: () =>
    pageHead(
      "Doğum bilgileri",
      "Gerçek doğum haritanı hesaplamak için doğum bilgilerini ekle ya da düzenle.",
    ),
  component: BirthProfile,
});

type Errors = Partial<
  Record<"name" | "date" | "time" | "city" | "country" | "consent" | "form", string>
>;

function BirthProfile() {
  const { t, locale } = useI18n();
  const { session, profile, hasBirthProfile, saveProfile, guest } = useApp();
  const navigate = useNavigate();

  const [name, setName] = useState(profile?.displayName ?? "");
  const [date, setDate] = useState(profile?.birthDate ?? "");
  const [time, setTime] = useState(profile?.birthTime ?? "");
  const [unknown, setUnknown] = useState(profile?.birthTimeUnknown ?? false);
  const [city, setCity] = useState(profile?.birthCity ?? "");
  const [country, setCountry] = useState(profile?.birthCountry ?? "");
  const [lat, setLat] = useState(profile?.birthLat != null ? String(profile.birthLat) : "");
  const [lon, setLon] = useState(profile?.birthLon != null ? String(profile.birthLon) : "");
  const [tz, setTz] = useState(profile?.birthTz != null ? String(profile.birthTz) : "");
  const [showManual, setShowManual] = useState(false);
  const [coordsManual, setCoordsManual] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);

  const [priorConsent] = useState(() => profile?.privacyConsentAt ?? readPendingConsent());
  const [privacy, setPrivacy] = useState(false);
  const [entertainment, setEntertainment] = useState(false);

  const suggestions = useMemo(() => searchCities(city, 6), [city]);
  const resolvedCoords = useMemo(() => {
    const latNum = Number(lat);
    const lonNum = Number(lon);
    const tzNum = Number(tz);
    if (
      lat.trim() !== "" &&
      lon.trim() !== "" &&
      Number.isFinite(latNum) &&
      Number.isFinite(lonNum)
    ) {
      return {
        lat: latNum,
        lon: lonNum,
        tz: Number.isFinite(tzNum) && tz.trim() !== "" ? tzNum : 0,
      };
    }
    return findCityCoord(city, country);
  }, [city, country, lat, lon, tz]);

  const pickCity = (item: {
    city: string;
    country: string;
    lat: number;
    lon: number;
    tz: number;
  }) => {
    setCity(item.city);
    setCountry(item.country);
    setLat(String(item.lat));
    setLon(String(item.lon));
    setTz(String(item.tz));
    setCoordsManual(false);
    setShowSuggestions(false);
  };

  const todayIso = useMemo(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!session || busy) return;
    const next: Errors = {};
    const cleanName = name.trim();
    if (cleanName.length === 0 || cleanName.length > 60) next.name = t.birth.nameRequired;
    const parsed = parseIsoDate(date);
    const today = new Date();
    if (!parsed || parsed.year < 1900) next.date = t.birth.dateRequired;
    else if (
      Date.UTC(parsed.year, parsed.month - 1, parsed.day) >
      Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())
    ) {
      next.date = t.birth.dateFuture;
    }
    if (!unknown && !/^\d{2}:\d{2}$/.test(time)) next.time = t.birth.timeRequired;
    if (city.trim().length === 0 || city.trim().length > 80) next.city = t.birth.cityRequired;
    if (country.trim().length === 0 || country.trim().length > 80)
      next.country = t.birth.countryRequired;
    if (!guest && !priorConsent && !(privacy && entertainment))
      next.consent = t.auth.consentRequired;
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    const coords = resolvedCoords;
    const consentAt = priorConsent ?? new Date().toISOString();
    setBusy(true);
    try {
      await saveProfile({
        userId: session.userId,
        displayName: cleanName,
        locale,
        birthDate: date,
        birthTime: unknown ? null : time,
        birthTimeUnknown: unknown,
        birthCity: city.trim(),
        birthCountry: country.trim(),
        birthLat: coords ? Math.max(-90, Math.min(90, coords.lat)) : null,
        birthLon: coords ? Math.max(-180, Math.min(180, coords.lon)) : null,
        birthTz: coords ? Math.max(-12, Math.min(14, coords.tz)) : null,
        aiMemoryEnabled: profile?.aiMemoryEnabled ?? true,
        privacyConsentAt: guest ? null : (profile?.privacyConsentAt ?? consentAt),
        entertainmentConsentAt: guest ? null : (profile?.entertainmentConsentAt ?? consentAt),
      });
      toast.success(t.common.saved);
      await navigate({ to: hasBirthProfile ? "/settings" : "/home" });
    } catch (err) {
      setErrors({ form: errorCode(err) === "offline" ? t.common.offline : t.common.errorGeneric });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen
      title={t.birth.title}
      subtitle={t.birth.subtitle}
      back={hasBirthProfile}
      action={hasBirthProfile ? undefined : <LanguageSwitch />}
    >
      <form onSubmit={submit} noValidate className="space-y-5">
        <div>
          <Label htmlFor="name">{t.birth.displayName}</Label>
          <Input
            id="name"
            autoComplete="given-name"
            maxLength={60}
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={!!errors.name}
            className={`mt-2 ${fieldClass}`}
          />
          <FieldError>{errors.name}</FieldError>
        </div>
        <div>
          <Label htmlFor="date">{t.birth.birthDate}</Label>
          <Input
            id="date"
            type="date"
            min="1900-01-01"
            max={todayIso}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            aria-invalid={!!errors.date}
            className={`mt-2 ${fieldClass}`}
          />
          <FieldError>{errors.date}</FieldError>
        </div>
        <div>
          <Label htmlFor="time">{t.birth.birthTime}</Label>
          <Input
            id="time"
            type="time"
            value={unknown ? "" : time}
            disabled={unknown}
            onChange={(e) => setTime(e.target.value)}
            aria-invalid={!!errors.time}
            className={`mt-2 ${fieldClass}`}
          />
          <FieldError>{errors.time}</FieldError>
          <label className="mt-3 flex items-start gap-3 text-sm">
            <Checkbox
              checked={unknown}
              onCheckedChange={(v) => setUnknown(v === true)}
              className="mt-0.5"
            />
            <span>{t.birth.unknownTime}</span>
          </label>
          {unknown ? (
            <p className="mt-2 rounded-xl border border-dashed border-border p-3 text-xs leading-relaxed text-muted-foreground">
              {t.birth.unknownTimeNote}
            </p>
          ) : null}
        </div>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="relative">
              <Label htmlFor="city">{t.birth.city}</Label>
              <Input
                id="city"
                maxLength={80}
                autoComplete="off"
                value={city}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => window.setTimeout(() => setShowSuggestions(false), 180)}
                onChange={(e) => {
                  const nextCity = e.target.value;
                  setCity(nextCity);
                  setShowSuggestions(true);
                  if (!coordsManual) {
                    const auto = findCityCoord(nextCity, country);
                    if (auto) {
                      setLat(String(auto.lat));
                      setLon(String(auto.lon));
                      setTz(String(auto.tz));
                    } else {
                      setLat("");
                      setLon("");
                      setTz("");
                    }
                  }
                }}
                aria-invalid={!!errors.city}
                className={`mt-2 ${fieldClass}`}
              />
              {showSuggestions && suggestions.length > 0 ? (
                <ul className="absolute left-0 right-0 top-full z-20 mt-1 max-h-52 overflow-y-auto rounded-xl border border-border bg-popover p-1 shadow-lg">
                  {suggestions.map((item) => (
                    <li key={`${item.city}-${item.country}`}>
                      <button
                        type="button"
                        onMouseDown={(ev) => {
                          ev.preventDefault();
                          pickCity(item);
                        }}
                        className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-accent"
                      >
                        <span className="truncate font-medium">{item.city}</span>
                        <span className="shrink-0 text-xs text-muted-foreground">
                          {item.country}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
              <FieldError>{errors.city}</FieldError>
            </div>
            <div>
              <Label htmlFor="country">{t.birth.country}</Label>
              <Input
                id="country"
                maxLength={80}
                autoComplete="country-name"
                value={country}
                onChange={(e) => {
                  const nextCountry = e.target.value;
                  setCountry(nextCountry);
                  if (!coordsManual) {
                    const auto = findCityCoord(city, nextCountry);
                    if (auto) {
                      setLat(String(auto.lat));
                      setLon(String(auto.lon));
                      setTz(String(auto.tz));
                    } else {
                      setLat("");
                      setLon("");
                      setTz("");
                    }
                  }
                }}
                aria-invalid={!!errors.country}
                className={`mt-2 ${fieldClass}`}
              />
              <FieldError>{errors.country}</FieldError>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-secondary/30 p-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-muted-foreground tabular-nums">
                <MapPin className="size-3.5 shrink-0 text-gold" aria-hidden="true" />
                {resolvedCoords
                  ? t.birth.coordsResolved(
                      resolvedCoords.lat,
                      resolvedCoords.lon,
                      resolvedCoords.tz,
                    )
                  : t.birth.coordsMissing}
              </p>
              <button
                type="button"
                onClick={() => setShowManual((v) => !v)}
                className="shrink-0 text-gold underline-offset-4 hover:underline"
              >
                {t.birth.manualCoords}
              </button>
            </div>
            <p className="mt-1 text-[11px] text-muted-foreground">{t.birth.cityPickHint}</p>
            {showManual ? (
              <div className="mt-3 grid grid-cols-3 gap-2">
                <div>
                  <Label htmlFor="lat" className="text-[11px]">
                    {t.birth.latLabel}
                  </Label>
                  <Input
                    id="lat"
                    type="number"
                    step="0.01"
                    min="-90"
                    max="90"
                    value={lat}
                    onChange={(e) => {
                      setCoordsManual(true);
                      setLat(e.target.value);
                    }}
                    className="mt-1 h-10 bg-background/60 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <Label htmlFor="lon" className="text-[11px]">
                    {t.birth.lonLabel}
                  </Label>
                  <Input
                    id="lon"
                    type="number"
                    step="0.01"
                    min="-180"
                    max="180"
                    value={lon}
                    onChange={(e) => {
                      setCoordsManual(true);
                      setLon(e.target.value);
                    }}
                    className="mt-1 h-10 bg-background/60 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <Label htmlFor="tz" className="text-[11px]">
                    {t.birth.tzLabel}
                  </Label>
                  <Input
                    id="tz"
                    type="number"
                    step="0.5"
                    min="-12"
                    max="14"
                    value={tz}
                    onChange={(e) => {
                      setCoordsManual(true);
                      setTz(e.target.value);
                    }}
                    className="mt-1 h-10 bg-background/60 text-sm tabular-nums"
                  />
                </div>
              </div>
            ) : null}
          </div>
        </div>

        {!guest && !priorConsent ? (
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
          {busy ? t.common.saving : hasBirthProfile ? t.common.save : t.birth.saveAndContinue}
        </Button>
      </form>
    </Screen>
  );
}
