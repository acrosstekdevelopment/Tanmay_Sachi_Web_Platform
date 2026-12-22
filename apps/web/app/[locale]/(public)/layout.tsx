import { getTranslations, setRequestLocale } from "next-intl/server";
import { FallbackNotice } from "@/components/shell/fallback-notice";
import { AnalyticsConsent } from "@/components/shell/analytics-consent";
import { Footer } from "@/components/shell/footer";
import { MobileNav } from "@/components/shell/mobile-nav";
import { RouteFocus } from "@/components/shell/route-focus";
import { TabBar } from "@/components/shell/tab-bar";
import { WebHeader } from "@/components/shell/web-header";
import { getPillars } from "@/lib/content";
import { HINDI_APPROVED, hasPublishedContent } from "@/lib/i18n/content";
import type { Locale } from "@/i18n/routing";

// Public site shell, in the Approved Design's DOM order:
// web header, mobile header + drawer, page, footer, mobile tab bar.
export default async function PublicLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  const [t, pillars] = await Promise.all([getTranslations("Shell"), getPillars(locale as Locale)]);
  // The footer and the phone menu link to this pillar, so only once it is published.
  const womensPillar = pillars.some((p) => p.slug === "womens-economic-independence");
  // Hindi pages without Hindi content show the English page under the Hindi
  // address; mark that content as English so screen readers read it correctly.
  const lang = hasPublishedContent(locale as Locale) ? undefined : "en";
  return (
    <>
      {/* First, so the keyboard reaches the question before the page it covers. */}
      <div lang={lang}>
        <AnalyticsConsent />
      </div>
      <a className="skip" href="#main" lang={lang}>
        {t("skipToContent")}
      </a>
      <div id="app" lang={lang}>
        <WebHeader />
        <MobileNav womensPillar={womensPillar} />
        <main id="main" tabIndex={-1}>
          <RouteFocus />
          {lang && <FallbackNotice />}
          {locale === "hi" && !lang && !HINDI_APPROVED && <div className="langnote" role="note"><div className="wrap">{t("hindiDraft")}</div></div>}
          {children}
        </main>
        <Footer womensPillar={womensPillar} />
        <TabBar />
      </div>
    </>
  );
}
