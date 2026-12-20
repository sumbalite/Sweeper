import { cookies, headers } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import { DEFAULT_LOCALE, LOCALE_COOKIE, isLocale } from "./config";

export default getRequestConfig(async () => {
  const store = await cookies();
  const c = store.get(LOCALE_COOKIE)?.value;
  let locale = isLocale(c) ? c : undefined;

  if (!locale) {
    const accept = (await headers()).get("accept-language")?.toLowerCase() ?? "";
    const first = accept.split(",")[0]?.split("-")[0]?.trim();
    locale = isLocale(first) ? first : DEFAULT_LOCALE;
  }

  const messages = (await import(`../../messages/${locale}.json`)).default;
  return { locale, messages, now: new Date() };
});
