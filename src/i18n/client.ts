import { LOCALE_COOKIE, type LocaleCode } from "./config";

/** Persists the chosen language. Call router.refresh() afterwards. */
export function persistLocale(code: LocaleCode) {
  document.cookie = `${LOCALE_COOKIE}=${code}; path=/; max-age=31536000; samesite=lax`;
}
