import type { Metadata, Viewport } from "next";
import { IntlProvider } from "@/i18n/IntlProvider";
import { getLocale, getMessages, getNow, getTranslations } from "next-intl/server";
import { APP } from "@/config/app";
import { buildThemeCss } from "@/theme/tokens";
import { ThemeProvider, themeInitScript } from "@/theme/ThemeProvider";
import { BottomNav } from "@/components/layout/BottomNav";
import { DesktopShowcase } from "@/components/layout/DesktopShowcase";
import { ToastViewport } from "@/components/ui/Toast";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("app");
  return {
    title: { default: `${APP.name} · ${t("tagline")}`, template: `%s · ${APP.name}` },
    description: t("description"),
    applicationName: APP.name,
    appleWebApp: { capable: true, title: APP.name, statusBarStyle: "default" },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#1f9d55",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [locale, messages, now] = await Promise.all([getLocale(), getMessages(), getNow()]);
  return (
    <html lang={locale} translate="no" className="notranslate" suppressHydrationWarning>
      <head>
        <meta name="google" content="notranslate" />
        <style dangerouslySetInnerHTML={{ __html: buildThemeCss() }} />
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        <IntlProvider locale={locale} messages={messages} now={now}>
          <ThemeProvider>
            <ToastViewport />
            <div className="app-shell min-h-dvh lg:grid lg:grid-cols-[1fr_var(--layout-max)_1fr] lg:items-start">
              <div className="hidden lg:block" aria-hidden />
              <div className="app-frame relative mx-auto flex min-h-dvh w-full max-w-app flex-col border-x border-border bg-bg shadow-lg">
                <main className="flex-1">{children}</main>
                <BottomNav />
              </div>
              <div className="hidden lg:flex lg:pl-10">
                <DesktopShowcase />
              </div>
            </div>
          </ThemeProvider>
        </IntlProvider>
      </body>
    </html>
  );
}
