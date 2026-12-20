"use client";

import { useEffect, useState } from "react";
import { NextIntlClientProvider, type AbstractIntlMessages } from "next-intl";

/** Formats dates in the visitor's own time zone. */
export function IntlProvider({
  locale,
  messages,
  now,
  children,
}: {
  locale: string;
  messages: AbstractIntlMessages;
  now: Date;
  children: React.ReactNode;
}) {
  const [timeZone, setTimeZone] = useState("UTC");

  useEffect(() => {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (tz) setTimeZone(tz);
  }, []);

  return (
    <NextIntlClientProvider locale={locale} messages={messages} now={now} timeZone={timeZone}>
      {children}
    </NextIntlClientProvider>
  );
}
