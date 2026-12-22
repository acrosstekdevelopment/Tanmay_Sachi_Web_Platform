import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { staticMetadata } from "@/lib/page-metadata";
import { FallbackNotice } from "@/components/shell/fallback-notice";
import { Led } from "@/components/ui/primitives";
import { SlotShot } from "@/components/ui/slot-shot";
import { getCredentials, getDocuments, getOrganisation, getTeam, getUnproven, type Locale } from "@/lib/content";
import type { Credential } from "@/lib/content/queries";
import { formatDate } from "@/lib/format/date";
import { hasPublishedContent, textLang } from "@/lib/i18n/content";
import { documentUrl } from "@/lib/supabase/public";

// Ported from the Approved Design, page #p-accountability. Only what is recorded or published shows.

export const generateMetadata = staticMetadata("/accountability");

const rowStyle = { padding: "11px 0", borderBottom: "1px solid var(--rule)" };

export default async function AccountabilityPage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const t = await getTranslations("AccountabilityPage");
  const [org, creds, team, documents, unproven] = await Promise.all([
    getOrganisation(locale),
    getCredentials(locale),
    getTeam(locale),
    getDocuments(locale),
    getUnproven(locale),
  ]);
  // A granted credential shows its number and date; one not held shows its note, if it has one (commitment 5).
  const held = (c: Credential) => {
    if (!c.is_granted) return c.public_note;
    const value = c.value ?? t("granted");
    return c.granted_at ? t("grantedOn", { value, date: formatDate(c.granted_at, locale) }) : value;
  };
  const lang = (text: string | null | undefined) => textLang(locale, text);
  const facts = ([
    [t("registeredName"), org?.legal_name || "Tanmaysaachi Mahila Empower Foundation"],
    [t("legalForm"), org?.legal_form || "Section 8 company"],
    ["CIN", held(creds.cin)],
    ["PAN", held(creds.pan)],
    [t("registeredOffice"), org?.registered_address],
    [t("darpanId"), held(creds.ngo_darpan)],
    ["12AB", held(creds["12ab"])],
    ["80G", held(creds["80g"])],
    ["CSR-1", held(creds.csr1)],
    ["FCRA", held(creds.fcra) || t("fcraNone")],
  ] as [string, string | null | undefined][]).filter(([, text]) => text);
  const financial = documents.filter((d) => d.title && !["policy", "registration", "organisation_profile"].includes(d.kind));
  const policies = documents.filter((d) => d.title && d.kind === "policy");
  const fellBack =
    Boolean(org?.fellBack) ||
    Object.values(creds).some((c) => c.fellBack) ||
    [...team, ...documents, ...unproven].some((r) => r.fellBack);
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
          <h1 className="h-xl" style={{ maxWidth: "17ch" }}>
            {t("title")}
          </h1>
          <p className="lede" style={{ marginTop: "18px", maxWidth: "58ch" }}>
            {t("lede")}
          </p>
        </div>
      </div>
      <section className="tight">
        <div className="wrap">
          <Led heading>{t("legal")}</Led>
          <table className="ledger">
            <thead>
              <tr>
                <th>
                  {t("credential")}
                </th>
                <th>
                  {t("status")}
                </th>
              </tr>
            </thead>
            <tbody>
              {facts.map(([label, text]) => (
                <tr key={label}>
                  <td>{label}</td>
                  <td lang={lang(text)}>{text}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="small" style={{ marginTop: "14px" }}>
            {t("credentialNote")}
          </p>
        </div>
      </section>
      {team.length > 0 && (
        <section className="alt">
          <div className="wrap">
            <Led>{t("governance")}</Led>
            <div className="two lean" style={{ alignItems: "end", marginBottom: "24px" }}>
              <h2 className="h-lg" style={{ maxWidth: "20ch" }}>
                {t("governanceTitle")}
              </h2>
              <p className="lede">
                {t("governanceLede")}
              </p>
            </div>
            <div className="four">
              {team.map((m) => (
                <div key={m.id}>
                  {m.photo && <SlotShot image={m.photo} style={{ minHeight: "150px" }} />}
                  <h3 className="h-sm" style={{ marginTop: "12px" }}>
                    {m.name}
                  </h3>
                  <p className="small">
                    <span lang={lang(m.role)}>{m.role}</span>
                    {m.credential_line && <>{m.role && " · "}<span lang={lang(m.credential_line)}>{m.credential_line}</span></>}
                  </p>
                  {m.declared_interests && (
                    <p className="small" style={{ marginTop: "6px" }}>
                      {t.rich("declaredInterests", { interests: m.declared_interests, text: (c) => <span lang={lang(m.declared_interests)}>{c}</span> })}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
      {(financial.length > 0 || policies.length > 0) && (
        <section>
          <div className="wrap">
            <div className="two">
              {financial.length > 0 && (
                <div>
                  <Led heading>{t("financial")}</Led>
                  <ul>
                    {financial.map((d) => (
                      <li key={d.id} className="small" style={rowStyle}>
                        <a href={documentUrl(d.file_path)} lang={lang(d.title)}>{d.title}</a>
                        {d.period ? ` · ${d.period}` : ""} (PDF)
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {policies.length > 0 && (
                <div>
                  <Led heading>{t("policies")}</Led>
                  <ul>
                    {policies.map((d) => (
                      <li key={d.id} className="small" style={rowStyle}>
                        <a href={documentUrl(d.file_path)} lang={lang(d.title)}>{d.title}</a> (PDF)
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </section>
      )}
      {unproven.length > 0 && (
        <section className="alt">
          <div className="wrap">
            <div style={{ maxWidth: "66ch" }}>
              <Led>{t("unproven")}</Led>
              <h2 className="h-lg">
                {t("unprovenTitle")}
              </h2>
              <p className="body" style={{ marginTop: "18px" }}>
                {t("unprovenBody")}
              </p>
              <ul style={{ marginTop: "20px" }}>
                {unproven.map((u) => (
                  <li key={u.id} className="small" style={{ padding: "12px 0", borderBottom: "1px solid var(--rule)" }}>
                    <span lang={lang(u.claim)}>{u.claim}</span>
                    {u.why && <> · <span lang={lang(u.why)}>{u.why}</span></>}
                    {u.expected_by && ` · ${t("expectedBy", { date: formatDate(u.expected_by, locale) })}`}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
