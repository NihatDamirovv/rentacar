"use client";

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
import type { Dict, Lang } from "./types";
import { en } from "./en";
import { az } from "./az";
import { ru } from "./ru";
import { ur } from "./ur";
import { ar } from "./ar";
import { tr } from "./tr";

export type { Lang, Dict } from "./types";

export const LANGS: Array<{ code: Lang; short: string; label: string }> = [
  { code: "en", short: "EN", label: "English" },
  { code: "az", short: "AZ", label: "Azərbaycan" },
  { code: "ru", short: "RU", label: "Русский" },
  { code: "tr", short: "TR", label: "Türkçe" },
  { code: "ar", short: "AR", label: "العربية" },
  { code: "ur", short: "UR", label: "اردو" },
];

const DICTS: Record<Lang, Dict> = { en, az, ru, ur, ar, tr };

const STORAGE_KEY = "rentacardost-lang";
const VALID: Lang[] = ["en", "az", "ru", "ur", "ar", "tr"];

interface LangContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: Dict;
}

const LangContext = createContext<LangContextValue | null>(null);

/* Sibling provider instances (the page tree and the global toast
   wrapper in the layout each render one) follow a language switch
   anywhere on the page through this event. */
const LANG_CHANGE_EVENT = "rentacardost-lang-change";

export function LanguageProvider({ children, initialLang = "az" }: { children: ReactNode; initialLang?: Lang }) {
  const [lang, setLangState] = useState<Lang>(initialLang);
  const restored = useRef(false);

  // Restore persisted choice after hydration (deferred one frame
  // so hydration completes before the language swap renders)
  useEffect(() => {
    let saved: string | null = null;
    try {
      saved = window.localStorage.getItem(STORAGE_KEY);
    } catch {
      saved = null;
    }
    const initial: Lang =
      initialLang;
    const id = requestAnimationFrame(() => {
      setLangState(initial);
      restored.current = true;
    });
    const onLangChange = (e: Event) => {
      const next = (e as CustomEvent).detail as Lang;
      if (VALID.includes(next)) {
        restored.current = true;
        setLangState(next);
      }
    };
    window.addEventListener(LANG_CHANGE_EVENT, onLangChange);
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener(LANG_CHANGE_EVENT, onLangChange);
    };
  }, []);

  // Reflect lang/dir on <html> and persist. Skipped until the
  // persisted choice was restored — otherwise the "en" default
  // would clobber what the user saved before the restore ran
  // (two provider instances made that race real).
  useEffect(() => {
    if (!restored.current) return;
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ur" || lang === "ar" ? "rtl" : "ltr";
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      /* ignore */
    }
  }, [lang]);

  const setLang = useCallback((next: Lang) => {
    if (VALID.includes(next)) {
      if (/^\/(login|register|profile|rentplatform)(\/|$)/.test(window.location.pathname)) { setLangState(next); window.dispatchEvent(new CustomEvent(LANG_CHANGE_EVENT,{detail:next})); return; }
      const path = window.location.pathname.replace(/^\/(az|en|ru|ur|ar|tr)(?=\/|$)/, "") || "/";
      window.location.assign((next === "az" ? "" : "/"+next) + path + window.location.hash);
      return;
    }
  }, []);

  const value = useMemo<LangContextValue>(
    () => ({ lang, setLang, t: DICTS[lang] }),
    [lang, setLang]
  );

  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export function useLang(): LangContextValue {
  const ctx = useContext(LangContext);
  if (!ctx) throw new Error("useLang must be used within LanguageProvider");
  return ctx;
}

/** Locale used for date formatting per language */
export const DATE_LOCALE: Record<Lang, string> = {
  en: "en-GB",
  az: "az-Latn-AZ",
  ru: "ru-RU",
  ur: "ur-PK",
  ar: "ar-AE",
  tr: "tr-TR",
};
