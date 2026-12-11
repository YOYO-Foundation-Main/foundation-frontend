"use client";

import { createContext, useContext, useMemo, useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import messages from "./messages.json";

export const languages = [
  { id: "en", locale: "en-IN", name: "English" },
  { id: "hi", locale: "hi-IN-u-nu-deva", name: "हिन्दी" },
  { id: "gu", locale: "gu-IN-u-nu-gujr", name: "ગુજરાતી" },
  { id: "bn", locale: "bn-IN", name: "বাংলা" },
] as const;

export type Language = (typeof languages)[number]["id"];
export type Translate = <T>(message: T, ...values: unknown[]) => T;
type TranslationRow = readonly [string, string, string];
const catalog: Record<string, readonly string[]> = messages;
const position: Record<Exclude<Language, "en">, keyof TranslationRow & number> = { hi: 0, gu: 1, bn: 2 };
const STORAGE_KEY = "yoyo-super-admin-language";
const LANGUAGE_EVENT = "yoyo-super-admin-language-change";
let sessionLanguage: Language | undefined;

function isLanguage(value: unknown): value is Language {
  return languages.some(({ id }) => id === value);
}

function activeLanguage(): Language {
  if (sessionLanguage) return sessionLanguage;
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return isLanguage(stored) ? stored : "en";
  } catch {
    return "en";
  }
}

function subscribe(listener: () => void) {
  window.addEventListener(LANGUAGE_EVENT, listener);
  const sync = (event: StorageEvent) => {
    if (event.key !== null && event.key !== STORAGE_KEY) return;
    sessionLanguage = undefined;
    listener();
  };
  window.addEventListener("storage", sync);
  return () => {
    window.removeEventListener(LANGUAGE_EVENT, listener);
    window.removeEventListener("storage", sync);
  };
}

function changeLanguage(language: Language) {
  if (!isLanguage(language) || activeLanguage() === language) return;
  sessionLanguage = language;
  try {
    localStorage.setItem(STORAGE_KEY, language);
  } catch {
    // The current session can still use the selected language.
  }
  window.dispatchEvent(new Event(LANGUAGE_EVENT));
}

const nativeDigits = { hi: "०१२३४५६७८९", gu: "૦૧૨૩૪૫૬૭૮૯" } as const;

function digitFormatter(language: Language) {
  const alphabet = language === "hi" || language === "gu" ? nativeDigits[language] : undefined;
  return (value: string | number) => {
    const label = String(value);
    return alphabet ? label.replace(/[0-9]/g, (digit) => alphabet[Number(digit)]) : label;
  };
}

export function translate(language: Language): Translate {
  const formatDigits = digitFormatter(language);
  return <T,>(message: T, ...values: unknown[]): T => {
    if (typeof message !== "string") return message;
    const key = message.trim();
    const translated = language !== "en" && Object.hasOwn(catalog, key) ? catalog[key][position[language]] : undefined;
    if (translated === undefined && values.length === 0) return message;
    return (translated ?? message).replace(/\{(\d+)\}|[0-9]+/g, (token, index: string | undefined) => {
      if (index === undefined) return translated === undefined ? token : formatDigits(token);
      const position = Number(index);
      if (position >= values.length) return token;
      const value = values[position];
      return typeof value === "number" ? formatDigits(value) : String(value ?? "");
    }) as T;
  };
}

function languageValue(language: Language) {
  return {
    language,
    locale: (languages.find(({ id }) => id === language) ?? languages[0]).locale,
    t: translate(language),
    formatDigits: digitFormatter(language),
    changeLanguage,
  };
}

const LanguageContext = createContext(languageValue("en"));
const serverLanguage = () => "en" as const;

export function SuperAdminLanguageProvider({ children }: { children: ReactNode }) {
  const language = useSyncExternalStore(subscribe, activeLanguage, serverLanguage);
  const value = useMemo(() => languageValue(language), [language]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useSuperAdminLanguage() {
  return useContext(LanguageContext);
}
