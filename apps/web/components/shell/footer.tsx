import { Fragment } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getCredentials, getOrganisation, type CredentialKey, type Locale } from "@/lib/content";
import { textLang } from "@/lib/i18n/content";
import { AnalyticsSettings } from "./analytics-consent";

// Footer, verbatim from the Approved Design. The legal block reads the
// organisation and credentials records and leaves out what is not recorded:
// values are never invented (BUILD_GUIDE §7). Policy links go to the
// legal pages (components/legal/legal-page.tsx), editable as site pages.
export async function Footer({ womensPillar }: { womensPillar: boolean }) {
  const locale = (await getLocale()) as Locale;
  const [t, org, creds] = await Promise.all([getTranslations("Shell.footer"), getOrganisation(locale), getCredentials(locale)]);
  /** One line of credentials with a number or a note; no line when none has. */
  const held = (...line: [label: string, key: CredentialKey][]) => {
    const shown = line.flatMap(([label, key]) => {
      const c = creds[key];
      const text = c.is_granted ? c.value ?? t("granted") : c.public_note;
      return text ? [<span key={key}>{label} <span lang={textLang(locale, text)}>{text}</span></span>] : [];
    });
    return shown.length > 0 && <>{shown.map((item, i) => <Fragment key={i}>{i > 0 && " · "}{item}</Fragment>)}<br /></>;
  };
  return (
    <footer>
      <div className="wrap">
        <div className="f-top">
          <div className="legal">
            <b>Tanmaysaachi Mahila Empower Foundation</b>{" "}
            {org?.registered_address && (
              <>
                <span lang={textLang(locale, org.registered_address)}>{org.registered_address}</span>
                <br />
              </>
            )}
            {held(["CIN", "cin"], ["PAN", "pan"])}
            {held(["NGO Darpan", "ngo_darpan"])}
            {held([t("section8"), "section8"])}
            {held(["12AB", "12ab"], ["80G", "80g"], ["CSR-1", "csr1"])}
            {creds.fcra.is_granted ? held(["FCRA", "fcra"]) : t("fcra")}
          </div>
          <div>
            <h2>{t("ourWork")}</h2>
            <ul>
              <li>
                <Link href="/work">{t("allPillars")}</Link>
              </li>
              {womensPillar && (
                <li>
                  <Link href="/work/womens-economic-independence">{t("womensIndependence")}</Link>
                </li>
              )}
              <li>
                <Link href="/projects">{t("projects")}</Link>
              </li>
              <li>
                <Link href="/work">{t("howWeWork")}</Link>
              </li>
              <li><Link href="/newsletter">{t("newsletter")}</Link></li>
            </ul>
          </div>
          <div>
            <h2>{t("findHelp")}</h2>
            <ul>
              <li>
                <Link href="/schemes">{t("schemes")}</Link>
              </li>
              <li>
                <Link href="/knowledge">{t("knowledge")}</Link>
              </li>
              <li>
                <Link href="/ask">{t("ask")}</Link>
              </li>
              <li>
                <Link href="/attributions">{t("attributions")}</Link>
              </li>
              <li>
                <Link href="/callback">{t("callback")}</Link>
              </li>
            </ul>
          </div>
          <div>
            <h2>{t("accountability")}</h2>
            <ul>
              <li>
                <Link href="/accountability">{t("registrations")}</Link>
              </li>
              <li>
                <Link href="/accountability">{t("governance")}</Link>
              </li>
              <li>
                <Link href="/accountability">{t("financials")}</Link>
              </li>
              <li>
                <Link href="/accountability">{t("unproven")}</Link>
              </li>
              <li>
                <Link href="/grievance">{t("grievance")}</Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="f-bot">
          <span>{t("copyright")}</span>{" "}
          <span>
            <Link href="/privacy">{t("privacy")}</Link> &nbsp; <Link href="/donation-policy">{t("donationPolicy")}</Link> &nbsp;{" "}
            <Link href="/refund-policy">{t("refund")}</Link> &nbsp; <Link href="/terms">{t("terms")}</Link> &nbsp;{" "}
            <Link href="/accessibility">{t("accessibility")}</Link> &nbsp; <AnalyticsSettings />
          </span>
        </div>
      </div>
    </footer>
  );
}
