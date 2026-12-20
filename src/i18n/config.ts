/** Add a language: create messages/<code>.json and add one line here. */
export const LOCALES = [
  { code: "en", label: "English" },
  { code: "tr", label: "Türkçe" },
] as const;

export type LocaleCode = (typeof LOCALES)[number]["code"];
export const DEFAULT_LOCALE: LocaleCode = "en";
export const LOCALE_COOKIE = "locale";

export const isLocale = (v: string | undefined): v is LocaleCode =>
  !!v && LOCALES.some((l) => l.code === v);
