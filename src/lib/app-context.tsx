import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { isPremium } from "@/lib/entitlements";
import { useI18n } from "@/lib/i18n";
import { getAccountServices, getServices, setGuestMode, type SignUpResult } from "@/lib/services";
import {
  DEFAULT_PREFERENCES,
  NO_ENTITLEMENT,
  type AppRole,
  type Entitlement,
  type Locale,
  type Preferences,
  type Profile,
  type Session,
} from "@/lib/types";

const CONSENT_KEY = "yildizim.pendingConsent";
const GUEST_KEY = "yildizim.guest";
/** Guest demo identity. It exists only on this device and never reaches a backend. */
const GUEST_SESSION: Session = { userId: "guest-demo", email: "" };

function readGuestFlag(): string | null {
  try {
    return window.localStorage.getItem(GUEST_KEY);
  } catch {
    return null;
  }
}

function writeGuestFlag(value: "on" | "off"): void {
  try {
    window.localStorage.setItem(GUEST_KEY, value);
  } catch {
    // ignore
  }
}

interface AppValue {
  /** False until the browser has restored the session. Always false on the server. */
  ready: boolean;
  /** Where the current data lives: "demo" also covers the guest demo. */
  mode: "supabase" | "demo";
  /** The real backend, regardless of guest demo. */
  backendMode: "supabase" | "demo";
  /** True while exploring with the sample profile, without an account. */
  guest: boolean;
  /** True once the visitor has left the demo or signed out; stops auto-entering it. */
  demoDismissed: boolean;
  enterDemo: () => Promise<void>;
  exitDemo: () => Promise<void>;
  online: boolean;
  session: Session | null;
  profile: Profile | null;
  /** True once display name and birth date exist. */
  hasBirthProfile: boolean;
  prefs: Preferences;
  entitlement: Entitlement;
  roles: AppRole[];
  premium: boolean;
  premiumPreview: boolean;
  setPremiumPreview: (on: boolean) => void;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, locale: Locale) => Promise<SignUpResult>;
  signOut: () => Promise<void>;
  saveProfile: (profile: Profile) => Promise<void>;
  savePrefs: (prefs: Preferences) => Promise<void>;
}

const AppContext = createContext<AppValue | null>(null);

/** Consent given on the sign-up form, kept until the profile row can be written. */
export function readPendingConsent(): string | null {
  try {
    return window.localStorage.getItem(CONSENT_KEY);
  } catch {
    return null;
  }
}

export function storePendingConsent(iso: string): void {
  try {
    window.localStorage.setItem(CONSENT_KEY, iso);
  } catch {
    // ignore
  }
}

function clearPendingConsent(): void {
  try {
    window.localStorage.removeItem(CONSENT_KEY);
  } catch {
    // ignore
  }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const { t, locale } = useI18n();
  const seed = useRef({ t, locale });
  seed.current = { t, locale };
  const [backendMode, setBackendMode] = useState<"supabase" | "demo">("demo");
  const [guest, setGuest] = useState(false);
  const guestRef = useRef(false);
  const entering = useRef<Promise<void> | null>(null);
  const [demoDismissed, setDemoDismissed] = useState(false);
  const [online, setOnline] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [prefs, setPrefs] = useState<Preferences>(DEFAULT_PREFERENCES);
  const [entitlement, setEntitlement] = useState<Entitlement>(NO_ENTITLEMENT);
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [premiumPreview, setPremiumPreview] = useState(false);
  const loadedFor = useRef<{ userId: string; done: Promise<void> } | null>(null);

  const loadUser = useCallback(async (next: Session | null) => {
    if (!next) {
      loadedFor.current = null;
      setSession(null);
      setProfile(null);
      setPrefs(DEFAULT_PREFERENCES);
      setEntitlement(NO_ENTITLEMENT);
      setRoles([]);
      setPremiumPreview(false);
      return;
    }
    // Sign-in and the auth listener both report the same user: share one load so
    // the session never becomes visible before its profile has arrived.
    if (loadedFor.current?.userId === next.userId) {
      await loadedFor.current.done;
      return;
    }
    const done = (async () => {
      const s = getServices();
      // Each read degrades on its own: a failed lookup must not sign the user out.
      const [p, pr, ent, rl] = await Promise.all([
        s.profiles.get(next.userId).catch(() => null),
        s.preferences.get(next.userId).catch(() => DEFAULT_PREFERENCES),
        s.entitlements.get(next.userId).catch(() => NO_ENTITLEMENT),
        s.roles.list(next.userId).catch(() => [] as AppRole[]),
      ]);
      if (loadedFor.current?.userId !== next.userId) return;
      setProfile(p);
      setPrefs(pr);
      setEntitlement(ent);
      setRoles(rl);
      setSession(next);
    })();
    loadedFor.current = { userId: next.userId, done };
    await done;
  }, []);

  const leaveGuest = useCallback(() => {
    guestRef.current = false;
    setGuestMode(false);
    setGuest(false);
    writeGuestFlag("off");
    setDemoDismissed(true);
  }, []);

  const enterDemo = useCallback(async () => {
    if (entering.current) return entering.current;
    const run = (async () => {
      guestRef.current = true;
      setGuestMode(true);
      writeGuestFlag("on");
      setDemoDismissed(false);
      const s = getServices();
      const id = GUEST_SESSION.userId;
      const existing = await s.profiles.get(id).catch(() => null);
      if (!existing) {
        // First visit: a sample profile and two sample history entries, all labelled as examples.
        const { t: text, locale: lang } = seed.current;
        try {
          await s.profiles.save({
            userId: id,
            displayName: text.demo.sampleName,
            locale: lang,
            birthDate: "1994-10-03",
            birthTime: null,
            birthTimeUnknown: true,
            birthCity: text.demo.sampleCity,
            birthCountry: text.demo.sampleCountry,
            birthLat: 41.0082,
            birthLon: 28.9784,
            birthTz: 3,
            aiMemoryEnabled: true,
            privacyConsentAt: null,
            entertainmentConsentAt: null,
          });
          await s.readings.create({
            userId: id,
            type: "dream",
            locale: lang,
            title: text.demo.sampleDreamTitle,
            input: { text: text.demo.sampleDreamInput, sample: true },
            resultText: text.demo.sampleDreamText,
          });
          await s.readings.create({
            userId: id,
            type: "tarot",
            locale: lang,
            title: text.demo.sampleTarotTitle,
            input: { spread: 1, sample: true },
            resultText: text.demo.sampleTarotText,
          });
        } catch {
          // Storage unavailable: the demo still opens, just without saved samples.
        }
      }
      setGuest(true);
      await loadUser(GUEST_SESSION);
    })();
    entering.current = run;
    try {
      await run;
    } finally {
      entering.current = null;
    }
  }, [loadUser]);

  const exitDemo = useCallback(async () => {
    leaveGuest();
    await loadUser(null);
  }, [leaveGuest, loadUser]);

  useEffect(() => {
    const s = getAccountServices();
    setBackendMode(s.mode);
    let active = true;
    s.auth
      .getSession()
      .catch(() => null)
      .then(async (current) => {
        if (!active) return;
        const flag = readGuestFlag();
        if (current) await loadUser(current);
        else if (flag === "on") await enterDemo();
        else setDemoDismissed(flag === "off");
      })
      .finally(() => {
        if (active) setReady(true);
      });
    // Deferred so no backend call runs inside the auth callback itself.
    const unsubscribe = s.auth.onChange((next) => {
      window.setTimeout(() => {
        if (!active) return;
        if (next) {
          // A real account always replaces the guest demo.
          if (guestRef.current) {
            leaveGuest();
            void loadUser(null).then(() => loadUser(next));
          } else {
            void loadUser(next);
          }
        } else if (!guestRef.current) {
          void loadUser(null);
        }
      }, 0);
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [loadUser, enterDemo, leaveGuest]);

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  const value = useMemo<AppValue>(() => {
    const realPremium = isPremium(entitlement);
    return {
      ready,
      mode: guest ? "demo" : backendMode,
      backendMode,
      guest,
      demoDismissed,
      enterDemo,
      exitDemo,
      online,
      session,
      profile,
      hasBirthProfile: !!profile && profile.displayName.trim() !== "" && !!profile.birthDate,
      prefs,
      entitlement,
      roles,
      // The preview never creates an entitlement and only exists in demo mode.
      premium: realPremium || ((guest || backendMode === "demo") && premiumPreview),
      premiumPreview: (guest || backendMode === "demo") && premiumPreview,
      setPremiumPreview,
      async signIn(email, password) {
        const next = await getAccountServices().auth.signIn(email, password);
        if (guestRef.current) {
          leaveGuest();
          await loadUser(null);
        }
        await loadUser(next);
      },
      async signUp(email, password, locale) {
        const result = await getAccountServices().auth.signUp(email, password, locale);
        if (result.session) {
          if (guestRef.current) {
            leaveGuest();
            await loadUser(null);
          }
          await loadUser(result.session);
        }
        return result;
      },
      async signOut() {
        await getAccountServices().auth.signOut();
        // After signing out, show the welcome screen rather than reopening the demo.
        writeGuestFlag("off");
        setDemoDismissed(true);
        await loadUser(null);
      },
      async saveProfile(next) {
        const saved = await getServices().profiles.save(next);
        setProfile(saved);
        clearPendingConsent();
      },
      async savePrefs(next) {
        if (!session) return;
        const previous = prefs;
        setPrefs(next);
        try {
          await getServices().preferences.save(session.userId, next);
        } catch (e) {
          setPrefs(previous);
          throw e;
        }
      },
    };
  }, [
    ready,
    backendMode,
    guest,
    demoDismissed,
    enterDemo,
    exitDemo,
    leaveGuest,
    online,
    session,
    profile,
    prefs,
    entitlement,
    roles,
    premiumPreview,
    loadUser,
  ]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
