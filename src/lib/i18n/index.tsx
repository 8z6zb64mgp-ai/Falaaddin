import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { L10n, Locale } from "@/lib/types";
import { en } from "./en";
import { tr, type Dict } from "./tr";

const DICTS: Record<Locale, Dict> = { tr, en };
const STORAGE_KEY = "falora.locale";

interface I18nValue {
  locale: Locale;
  t: Dict;
  setLocale: (locale: Locale) => void;
  /** Picks the current language from a bilingual content value. */
  pick: (value: L10n) => string;
  formatDate: (date: Date | string, options?: Intl.DateTimeFormatOptions) => string;
}

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  // Turkish is the default and what the server renders; a stored choice is applied after hydration.
  const [locale, setLocaleState] = useState<Locale>("tr");

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored === "en" || stored === "tr") setLocaleState(stored);
    } catch {
      // storage unavailable: keep default
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore
    }
  }, []);

  const value = useMemo<I18nValue>(() => {
    const tag = locale === "tr" ? "tr-TR" : "en-GB";
    return {
      locale,
      t: DICTS[locale],
      setLocale,
      pick: (v) => v[locale],
      formatDate: (date, options) => {
        let resolved: Date;
        if (typeof date === "string") {
          const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date.trim());
          resolved = match
            ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
            : new Date(date);
        } else {
          resolved = date;
        }
        if (Number.isNaN(resolved.getTime())) return typeof date === "string" ? date : "";
        return new Intl.DateTimeFormat(
          tag,
          options ?? { day: "numeric", month: "long", year: "numeric" },
        ).format(resolved);
      },
    };
  }, [locale, setLocale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside I18nProvider");
  return ctx;
}
