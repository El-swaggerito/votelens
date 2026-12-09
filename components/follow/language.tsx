"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { LOCALES, LOCALE_INFO, formatDate, isLocale, type FollowText, type Locale } from "../../lib/followmyvote/i18n";
import { readStored, writeStored } from "./browserStorage";

const LANGUAGE_STORAGE_KEY = "votelens.language";

type LanguageContext = {
  locale: Locale;
  text: FollowText;
  /** A YYYY-MM-DD date in this language. */
  date: (isoDate: string) => string;
  setLocale: (locale: Locale) => void;
};

const Context = createContext<LanguageContext | null>(null);

/**
 * The page is pre-rendered in English; a saved choice is applied after
 * hydration, so server and client HTML always agree. Only an explicit choice
 * switches language: the browser's language is not used, because the
 * translations are still drafts.
 */
export function LanguageProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("en");

  useEffect(() => {
    const saved = readStored<unknown>(LANGUAGE_STORAGE_KEY, null);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (isLocale(saved)) setLocaleState(saved);
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
    return () => {
      document.documentElement.lang = "en";
    };
  }, [locale]);

  function setLocale(next: Locale) {
    setLocaleState(next);
    writeStored(LANGUAGE_STORAGE_KEY, next);
  }

  const info = LOCALE_INFO[locale];
  return (
    <Context.Provider value={{ locale, text: info.text, date: (iso) => formatDate(info.text, iso), setLocale }}>
      {children}
    </Context.Provider>
  );
}

/** The current language. Outside a LanguageProvider, English. */
export function useLanguage(): LanguageContext {
  return (
    useContext(Context) ?? {
      locale: "en",
      text: LOCALE_INFO.en.text,
      date: (iso: string) => formatDate(LOCALE_INFO.en.text, iso),
      setLocale: () => {},
    }
  );
}

/** Language menu; renders nothing outside a LanguageProvider. */
export function LanguagePicker() {
  const context = useContext(Context);
  if (!context) return null;
  return (
    <label className="flex items-center gap-2 text-xs font-semibold text-on-surface-variant">
      <span className="sr-only">{context.text.picker.label}</span>
      <select
        className="rounded-full bg-surface-container-low px-3 py-1.5 text-sm font-semibold text-on-surface"
        value={context.locale}
        onChange={(event) => {
          if (isLocale(event.target.value)) context.setLocale(event.target.value);
        }}
      >
        {LOCALES.map((locale) => (
          <option key={locale} value={locale} lang={locale}>
            {LOCALE_INFO[locale].text.languageName}
          </option>
        ))}
      </select>
    </label>
  );
}

/** Says, in the chosen language and in English, that the translation is unreviewed. */
export function DraftNotice() {
  const { locale, text, setLocale } = useLanguage();
  if (LOCALE_INFO[locale].reviewed) return null;
  return (
    <div className="space-y-1 rounded-2xl bg-amber-50 p-4 text-sm text-amber-950" role="note">
      <p>{text.draftNotice}</p>
      <p lang="en">
        Draft translation, not yet checked by a native speaker.{" "}
        <button type="button" className="font-semibold underline underline-offset-4" onClick={() => setLocale("en")}>
          Switch to English
        </button>
      </p>
    </div>
  );
}

/** Marks a part of the page that hasn't been translated yet. */
export function EnglishOnlyNote({ message }: { message?: string }) {
  const { text } = useLanguage();
  const note = message ?? text.englishOnly;
  if (!note) return null;
  return <p className="rounded-xl bg-surface-container-low px-4 py-2 text-sm text-on-surface-variant">{note}</p>;
}
