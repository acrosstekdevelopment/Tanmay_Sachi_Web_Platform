import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { staticMetadata } from "@/lib/page-metadata";
import { FallbackNotice } from "@/components/shell/fallback-notice";
import { Button, Led, TextLink } from "@/components/ui/primitives";
import { getCredentials, getDocuments, getMetrics, getOrganisation, type Locale } from "@/lib/content";
import type { Credential } from "@/lib/content/queries";
import { hasPublishedContent, textLang } from "@/lib/i18n/content";
import { documentUrl } from "@/lib/supabase/public";

// Ported from the Approved Design, page #p-partner. Only what is recorded or published shows.

export const generateMetadata = staticMetadata("/partner");

export default async function PartnerPage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const t = await getTranslations("PartnerPage");
  const [org, creds, [districts], documents] = await Promise.all([getOrganisation(locale), getCredentials(locale), getMetrics(locale, ["districts"]), getDocuments(locale)]);
  const profile = documents.find((d) => d.kind === "organisation_profile");
  // A granted credential shows its number; one not held shows its note, if it has one (commitment 5).
  const held = (c: Credential) => (c.is_granted ? c.value ?? t("granted") : c.public_note);
  const contact = org?.contacts.find((c) => /partner/i.test(c.role)) ?? org?.contacts[0];
  const districtCount = districts?.value != null ? new Intl.NumberFormat(`${locale}-IN`).format(districts.value) : null;
  const lang = (text: string | null | undefined) => textLang(locale, text);
  type Row = [string, string | null | undefined];
  const filled = (rows: Row[]) => rows.filter(([, text]) => text);
  const eligibility = filled([
    ["12A", held(creds["12ab"])],
    ["80G", held(creds["80g"])],
    ["CSR-1", held(creds.csr1)],
    [t("trackRecord"), org?.track_record],
  ]);
  const facts = filled([
    ["CIN", held(creds.cin)],
    ["NGO Darpan", held(creds.ngo_darpan)],
    [t("states"), org?.states_of_operation.join(", ")],
    [t("districts"), districtCount],
    [t("contact"), contact && [contact.name, contact.email].filter(Boolean).join(", ")],
  ]);
  const fellBack = Boolean(org?.fellBack) || Object.values(creds).some((c) => c.fellBack) || Boolean(districts?.fellBack);
  return (
    <>
      {/* The layout shows the notice while the whole locale is unpublished; this covers single records. */}
      {fellBack && hasPublishedContent(locale) && <FallbackNotice />}
      <div className="pagehead">
        <div className="wrap">
          <div className="crumb">
            <Link href="/">
              {t("home")}
            </Link>
            {" "}
            / {t("crumb")}
          </div>
          <h1 className="h-xl" style={{ maxWidth: "20ch" }}>
            {t("title")}
          </h1>
          <p className="lede" style={{ marginTop: "18px", maxWidth: "58ch" }}>
            {t("lede")}
          </p>
        </div>
      </div>
      <section>
        <div className="wrap">
          <Led>{t("csr")}</Led>
          <div className="two lean">
            <div>
              <h2 className="h-lg" style={{ maxWidth: "22ch" }}>
                {t("csrTitle")}
              </h2>
              <p className="body" style={{ marginTop: "16px" }}>
                {t("csrRule")}
              </p>
              {eligibility.length > 0 && (
                <>
                  <p className="body" style={{ marginTop: "14px" }}>
                    {t("csrPosition")}
                  </p>
                  <dl className="four" style={{ gridTemplateColumns: "1fr 1fr", marginTop: "20px" }}>
                    {eligibility.map(([label, text], i) => (
                      // The last of an odd number takes both columns.
                      <div key={label} style={i % 2 === 0 && i === eligibility.length - 1 ? { gridColumn: "1 / -1" } : undefined}>
                        <dt className="small">
                          {label}
                        </dt>
                        <dd className="h-sm" lang={lang(text)} style={{ overflowWrap: "anywhere" }}>{text}</dd>
                      </div>
                    ))}
                  </dl>
                </>
              )}
            </div>
            <div>
              <h3 className="h-sm">
                {t("corpTitle")}
              </h3>
              <ul style={{ marginTop: "12px" }}>
                <li className="small" style={{ padding: "9px 0", borderBottom: "1px solid var(--rule)" }}>
                  {t("corpDesign")}
                </li>
                <li className="small" style={{ padding: "9px 0", borderBottom: "1px solid var(--rule)" }}>
                  {t("corpDelivery")}
                </li>
                <li className="small" style={{ padding: "9px 0", borderBottom: "1px solid var(--rule)" }}>
                  {t("corpMonitoring")}
                </li>
                <li className="small" style={{ padding: "9px 0", borderBottom: "1px solid var(--rule)" }}>
                  {t("corpReporting")}
                </li>
                <li className="small" style={{ padding: "9px 0", borderBottom: "1px solid var(--rule)" }}>
                  {t("corpVolunteering")}
                </li>
                <li className="small" style={{ padding: "9px 0", borderBottom: "1px solid var(--rule)" }}>
                  {t("corpMulti")}
                </li>
              </ul>
              <Button style={{ marginTop: "20px" }} href="/contact">
                {t("corpCta")}
              </Button>
            </div>
          </div>
        </div>
      </section>
      <section className="alt">
        <div className="wrap">
          <Led>{t("models")}</Led>
          <div className="three">
            <div>
              <h3 className="h-md">
                {t("sponsor")}
              </h3>
              <p className="small" style={{ marginTop: "8px" }}>
                {t("sponsorText")}
              </p>
            </div>
            <div>
              <h3 className="h-md">
                {t("cocreate")}
              </h3>
              <p className="small" style={{ marginTop: "8px" }}>
                {t("cocreateText")}
              </p>
            </div>
            <div>
              <h3 className="h-md">
                {t("adopt")}
              </h3>
              <p className="small" style={{ marginTop: "8px" }}>
                {t("adoptText")}
              </p>
            </div>
          </div>
          <div className="three" style={{ marginTop: "2px" }}>
            <div>
              <h3 className="h-md">
                {t("volunteering")}
              </h3>
              <p className="small" style={{ marginTop: "8px" }}>
                {t("volunteeringText")}
              </p>
            </div>
            <div>
              <h3 className="h-md">
                {t("inKind")}
              </h3>
              <p className="small" style={{ marginTop: "8px" }}>
                {t("inKindText")}
              </p>
            </div>
            <div>
              <h3 className="h-md">
                {t("founding")}
              </h3>
              <p className="small" style={{ marginTop: "8px" }}>
                {t("foundingText")}
              </p>
            </div>
          </div>
        </div>
      </section>
      <section>
        <div className="wrap">
          <Led>{t("gov")}</Led>
          <div className="two lean">
            <div>
              <h2 className="h-lg" style={{ maxWidth: "22ch" }}>
                {t("govTitle")}
              </h2>
              <p className="body" style={{ marginTop: "16px" }}>
                {t("govBody")}
              </p>
              <Button style={{ marginTop: "20px" }} href="/contact">
                {t("govCta")}
              </Button>
              {profile && (
                <p className="small" style={{ marginTop: "12px" }}>
                  <TextLink href={documentUrl(profile.file_path)}>
                    {t("profile")}
                  </TextLink>
                </p>
              )}
            </div>
            <div>
              <table className="ledger">
                <tbody>
                  <tr>
                    <th scope="row">
                      {t("legalStatus")}
                    </th>
                    <td lang={lang(org?.legal_form)}>
                      {org?.legal_form || t("legalFallback")}
                    </td>
                  </tr>
                  {facts.map(([label, text]) => (
                    <tr key={label}>
                      <th scope="row">
                        {label}
                      </th>
                      <td lang={lang(text)}>{text}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>
      <section className="alt">
        <div className="wrap">
          <Led>{t("more")}</Led>
          <h2 className="h-lg" style={{ maxWidth: "24ch", marginBottom: "26px" }}>
            {t("moreTitle")}
          </h2>
          <div className="four">
            <div>
              <h3 className="h-sm">
                {t("time")}
              </h3>
              <p className="small" style={{ marginTop: "5px" }}>
                {t("timeText")}
              </p>
            </div>
            <div>
              <h3 className="h-sm">
                {t("skills")}
              </h3>
              <p className="small" style={{ marginTop: "5px" }}>
                {t("skillsText")}
              </p>
            </div>
            <div>
              <h3 className="h-sm">
                {t("technology")}
              </h3>
              <p className="small" style={{ marginTop: "5px" }}>
                {t("technologyText")}
              </p>
            </div>
            <div>
              <h3 className="h-sm">
                {t("equipment")}
              </h3>
              <p className="small" style={{ marginTop: "5px" }}>
                {t("equipmentText")}
              </p>
            </div>
            <div>
              <h3 className="h-sm">
                {t("employment")}
              </h3>
              <p className="small" style={{ marginTop: "5px" }}>
                {t("employmentText")}
              </p>
            </div>
            <div>
              <h3 className="h-sm">
                {t("mentor")}
              </h3>
              <p className="small" style={{ marginTop: "5px" }}>
                {t("mentorText")}
              </p>
            </div>
            <div>
              <h3 className="h-sm">
                {t("batch")}
              </h3>
              <p className="small" style={{ marginTop: "5px" }}>
                {t("batchText")}
              </p>
            </div>
            <div>
              <h3 className="h-sm">
                {t("fundraise")}
              </h3>
              <p className="small" style={{ marginTop: "5px" }}>
                {t("fundraiseText")}
              </p>
            </div>
          </div>
          <div style={{ marginTop: "24px", display: "flex", gap: "12px", flexWrap: "wrap", alignItems: "center" }}>
            <Button href="/contact">
              {t("roleCta")}
            </Button>
            {" "}
            <span className="small">
              {t("reply")}
            </span>
          </div>
        </div>
      </section>
    </>
  );
}
