import { Fragment } from "react";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { FallbackNotice } from "@/components/shell/fallback-notice";
import { Badge, Button, Led, Plane, Progress, Sheet, Source, TextLink, type BadgeVariant } from "@/components/ui/primitives";
import { getArticles, getCredentials, getGivingTiers, getMetrics, getOrganisation, METRICS, getPillars, getProjects, getSlotImages, getSyncStatus, getWomenSchemes, type Locale } from "@/lib/content";
import type { Credential } from "@/lib/content/queries";
import { SlotShot } from "@/components/ui/slot-shot";
import { formatDate } from "@/lib/format/date";
import { formatPaise } from "@/lib/format/money";
import { hasPublishedContent, textLang } from "@/lib/i18n/content";
import { JsonLd } from "@/components/json-ld";
import { organisationLd } from "@/lib/json-ld";
import { staticMetadata } from "@/lib/page-metadata";
import { siteUrl } from "@/lib/seo";
import { STATUS as SCHEME_STATUS, bandText, syncFacts } from "@/components/schemes/scheme-meta";

// Ported verbatim from the Approved Design, page #p-home.
// Trust strip, schemes, pillars, impact figures, featured project and articles read
// published content; each is left out while its read is empty.

export const generateMetadata = staticMetadata("/");

const PILLAR_STATUS: Record<"active" | "design" | "planned", BadgeVariant> = {
  active: "on",
  design: "des",
  planned: "pl",
};


export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  // An address with a dot in it (/ads.txt) skips the middleware and lands here as a "language".
  if (!hasLocale(routing.locales, locale)) notFound();
  const lang = (text: string | null | undefined) => textLang(locale, text);
  const t = await getTranslations({ locale, namespace: "Home" });
  const ts = await getTranslations({ locale, namespace: "SchemesPage" });
  const [org, creds, metrics, allSchemes, pillars, projects, allArticles, slots, sync] = await Promise.all([
    getOrganisation(locale),
    getCredentials(locale),
    getMetrics(locale, METRICS.map(([key]) => key)),
    getWomenSchemes(locale),
    getPillars(locale),
    getProjects(locale),
    getArticles(locale),
    getSlotImages(locale),
    getSyncStatus(),
  ]);
  // Women-only first, then most recently verified; ISO dates compare as strings, unverified last.
  const schemes = [...allSchemes]
    .sort((a, b) => (a.women_relevance ?? "").localeCompare(b.women_relevance ?? "") || (b.verified_at ?? "").localeCompare(a.verified_at ?? ""))
    .slice(0, 4);
  const articles = allArticles.slice(0, 3);
  // getProjects lists is_featured first, then newest.
  const featured = projects[0];
  const tiers = featured ? await getGivingTiers(locale, featured.id) : [];
  // A project leaves out what it has not filled in.
  const facts = ([
    [t("district"), featured?.district || featured?.location],
    [t("participants"), featured?.participants == null ? null : new Intl.NumberFormat(`${locale}-IN`).format(featured.participants)],
    [t("started"), featured?.start_date && formatDate(featured.start_date, locale, { day: undefined })],
  ] as [string, string | null | undefined][]).filter(([, text]) => text);
  // Only a granted credential shows its number (commitment 5); otherwise its public note, such as "In process".
  const held = (c: Credential) => (c.is_granted ? c.value ?? t("granted") : c.public_note);
  // The trust strip names only what has a number or a note.
  const register = ([
    [["CIN", held(creds.cin)]],
    [["12AB", held(creds["12ab"])], ["80G", held(creds["80g"])]],
    [["CSR-1", held(creds.csr1)]],
  ] as [string, string | null][][]).map((cell) => cell.filter(([, text]) => text)).filter((cell) => cell.length > 0);
  const fellBack =
    Boolean(org?.fellBack) ||
    [...metrics, ...schemes, ...pillars, ...articles, ...tiers].some((r) => r.fellBack) ||
    Boolean(featured?.fellBack);
  return (
    <>
      <JsonLd data={organisationLd(siteUrl(), org)} />
      {/* The layout shows the notice while the whole locale is unpublished; this covers single records. */}
      {fellBack && hasPublishedContent(locale) && <FallbackNotice />}
      <section style={{ padding: "44px 0 0" }}>
        <div className="wrap">
          <Plane>
            <div className="hero-grid">
              <div>
                <h1 className="h-xl" style={{ maxWidth: "15ch" }}>
                  {t("heroTitle")}
                </h1>
                <p className="lede" style={{ marginTop: "22px", maxWidth: "52ch" }}>
                  {t("heroLede")}
                </p>
                <div className="cta">
                  <Button href="/work">
                    {t("exploreWork")}
                  </Button>
                  {" "}
                  <Button ghost href="/partner">
                    {t("partnerWithUs")}
                  </Button>
                  {" "}
                  <TextLink href="/projects">
                    {t("supportProject")}
                  </TextLink>
                </div>
              </div>
              <SlotShot image={slots["home.hero_image"]} style={{ minHeight: "330px" }} />
            </div>
          </Plane>
        </div>
      </section>
      {/* ===== TRUST REGISTER ===== */}
      <section className="tight deskonly">
        <div className="wrap">
          <dl className="four" style={{ borderTop: "1px solid var(--ink)", gridTemplateColumns: `repeat(${register.length + 1}, 1fr)` }}>
            <div>
              <dt className="small">
                {t("legalForm")}
              </dt>
              <dd className="h-sm" lang={lang(org?.legal_form)} style={{ marginTop: "4px" }}>
                {org?.legal_form || t("legalFormDefault")}
              </dd>
            </div>
            {register.map((cell) => (
              <div key={cell[0]![0]}>
                <dt className="small">
                  {cell.map(([name]) => name).join(" · ")}
                </dt>
                <dd className="h-sm" style={{ marginTop: "4px" }}>
                  {cell.map(([name, text], i) => <Fragment key={name}>{i > 0 && " · "}<span lang={lang(text)}>{text}</span></Fragment>)}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
      {/* ===== UPDATES: SCHEMES ===== */}
      {schemes.length > 0 && (
        <section className="alt">
          <div className="wrap">
            <Led>{t("updates")}</Led>
            <div className="two lean" style={{ alignItems: "end", marginBottom: "22px" }}>
              <h2 className="h-lg" style={{ maxWidth: "20ch" }}>
                {t("updatesTitle")}
              </h2>
              <p className="lede">
                {t("updatesLede")}
              </p>
            </div>
            <div className="syncbar">
              <span>
                <span className="dot" />
                {" "}
                {syncFacts(sync, locale, ts).from}
              </span>
              {" "}
              {syncFacts(sync, locale, ts).facts.map((f) => <span key={f}>{f}</span>)}
            </div>
            <div className="schemegrid deskonly" style={{ marginTop: "2px" }}>
              {schemes.map((s) => (
                <article key={s.id} className="scheme">
                  <div className="top">
                    <h3 lang={lang(s.title)}>{s.title}</h3>
                    <Badge variant={SCHEME_STATUS[s.status][1]}>{ts(`status.${s.status}`)}</Badge>
                  </div>
                  {s.summary && <p className="what" lang={lang(s.summary)}>{s.summary}</p>}
                  {s.is_stale && (
                    <p className="small" style={{ background: "var(--coral-wash)", borderLeft: "2px solid var(--coral)", padding: "10px 12px" }}>
                      {ts("stale")}
                    </p>
                  )}
                  {s.tranches.length > 0 && (
                    <dl>
                      {s.tranches.map((b) => (
                        <div key={b.id}>
                          <dt lang={lang(b.label)}>{b.label}</dt>
                          <dd lang={lang(bandText(b, locale, ts))}>{bandText(b, locale, ts)}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                  <div className="foot">
                    <Source dot>
                      {[s.source_name, s.verified_at ? ts("verifiedOn", { date: formatDate(s.verified_at, locale) }) : ts("notVerified")].filter(Boolean).join(" · ")}
                    </Source>
                    <TextLink href={`/schemes/${s.slug}`}>
                      {t("details")}<span className="sr-only" lang={lang(s.title)}> {s.title}</span>
                    </TextLink>
                  </div>
                </article>
              ))}
            </div>
            <div className="carousel" tabIndex={0} role="region" aria-label={t("schemeUpdates")}>
              {schemes.map((s) => (
                <article key={s.id} className="card wide">
                  <Badge variant={SCHEME_STATUS[s.status][1]} style={{ alignSelf: "flex-start" }}>
                    {ts(`status.${s.status}`)}
                  </Badge>
                  <h3 lang={lang(s.title)}>{s.title}</h3>
                  {s.summary && <p lang={lang(s.summary)}>{s.summary}</p>}
                  <Source dot>
                    {s.verified_at ? ts("verifiedOn", { date: formatDate(s.verified_at, locale) }) : ts("notVerified")}
                  </Source>
                </article>
              ))}
            </div>
            <div style={{ marginTop: "22px", display: "flex", gap: "12px", flexWrap: "wrap", alignItems: "center" }}>
              <Button href="/schemes">
                {t("allSchemes")}
              </Button>
              {" "}
              <span className="small">
                {t("confirmOfficial")}
              </span>
            </div>
          </div>
        </section>
      )}
      {/* ===== WHY WE EXIST ===== */}
      <section>
        <div className="wrap">
          <Led>{t("why")}</Led>
          <div className="two lean">
            <div>
              <h2 className="h-lg">
                {t("whyTitle")}
              </h2>
              <p className="lede" style={{ marginTop: "20px" }}>
                {t("whyStories")}
              </p>
              <p className="lede" style={{ marginTop: "16px" }}>
                {t("whyAccess")}
              </p>
            </div>
            <SlotShot image={slots["home.why_image"]} />
          </div>
        </div>
      </section>
      {/* ===== PILLARS ===== */}
      {pillars.length > 0 && (
        <section className="alt">
          <div className="wrap">
            <Led>{t("whatWeDo")}</Led>
            <h2 className="h-lg" style={{ maxWidth: "22ch", marginBottom: "34px" }}>
              {t("pillarsTitle")}
            </h2>
            <div className="rowlist deskonly">
              {pillars.map((p) => (
                <Link key={p.id} className="row" href={`/work/${p.slug}`}>
                  <h3 lang={lang(p.title)}>
                    {p.title}
                    {p.spine && <div className="spine" lang={lang(p.spine)}>{p.spine}</div>}
                  </h3>
                  <div>
                    <p lang={lang(p.summary)}>{p.summary}</p>
                  </div>
                  <div>
                    <Badge variant={PILLAR_STATUS[p.status]}>{t(`pillarStatus.${p.status}`)}</Badge>
                  </div>
                </Link>
              ))}
            </div>
            <div className="mobonly" style={{ marginTop: "16px" }}>
              {pillars.map((p, i) => (
                <Link key={p.id} className="mtile" href={`/work/${p.slug}`}>
                  <span className="ic">{i + 1}</span>
                  <div>
                    <h3 lang={lang(p.title)}>{p.title}</h3>
                    {p.spine && <p lang={lang(p.spine)}>{p.spine}</p>}
                  </div>
                  <Badge variant={PILLAR_STATUS[p.status]}>{t(`pillarStatus.${p.status}`)}</Badge>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
      {/* ===== NUMBERS ===== */}
      {metrics.some((m) => m.value != null && m.verified_at) && (
        <section>
          <div className="wrap">
            <Led>{t("impact")}</Led>
            <div className="two lean" style={{ alignItems: "end", marginBottom: "30px" }}>
              <h2 className="h-lg" style={{ maxWidth: "20ch" }}>
                {t("impactTitle")}
              </h2>
              <p className="lede">
                {t("impactLede")}
              </p>
            </div>
            <div className="nums">
              {METRICS.map(([key], i) => {
                // "—" until a verified, published figure exists (commitment 1).
                const m = metrics[i];
                const value = m?.value;
                const verified = m?.verified_at;
                const shown = value != null && verified;
                return (
                  <div key={key}>
                    <div className="fig">
                      {shown ? `${new Intl.NumberFormat(`${locale}-IN`).format(value)}${m?.unit ? ` ${m.unit}` : ""}` : "—"}
                    </div>
                    <div className="lab">
                      <span lang={lang(m?.label)}>{m?.label || t(`metric.${key}`)}</span>
                      <div className="small">
                        {shown ? <>{m?.source_name && <><span lang={lang(m.source_name)}>{m.source_name}</span> · </>}{formatDate(verified, locale)}</> : t("awaitingFigure")}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}
      {/* ===== METHOD ===== */}
      <section className="alt">
        <div className="wrap">
          <Led>{t("how")}</Led>
          <div className="two lean" style={{ alignItems: "end", marginBottom: "36px" }}>
            <h2 className="h-lg" style={{ maxWidth: "19ch" }}>
              {t("howTitle")}
            </h2>
            <p className="lede">
              {t("howLede")}
            </p>
          </div>
          <ol className="method">
            <li className="step">
              <div className="n">
                1
              </div>
              <h3>
                {t("listen")}
              </h3>
              <p>
                {t("listenText")}
              </p>
            </li>
            <li className="step">
              <div className="n">
                2
              </div>
              <h3>
                {t("design")}
              </h3>
              <p>
                {t("designText")}
              </p>
            </li>
            <li className="step">
              <div className="n">
                3
              </div>
              <h3>
                {t("deliver")}
              </h3>
              <p>
                {t("deliverText")}
              </p>
            </li>
            <li className="step">
              <div className="n">
                4
              </div>
              <h3>
                {t("measure")}
              </h3>
              <p>
                {t("measureText")}
              </p>
            </li>
            <li className="step">
              <div className="n">
                5
              </div>
              <h3>
                {t("improve")}
              </h3>
              <p>
                {t("improveText")}
              </p>
            </li>
          </ol>
        </div>
      </section>
      {/* ===== FEATURED PROJECT ===== */}
      {featured && (
        <section>
          <div className="wrap">
            <Led>{t("featured")}</Led>
            <Sheet>
              <h3 className="h-md" lang={lang(featured.title)}>
                {featured.title}
              </h3>
              <dl className="meta">
                <div>
                  <dt>
                    {t("status")}
                  </dt>
                  <dd>
                    {t(`projectStatus.${featured.status}`)}
                  </dd>
                </div>
                {facts.map(([label, text]) => (
                  <div key={label}>
                    <dt>
                      {label}
                    </dt>
                    <dd lang={lang(text)}>
                      {text}
                    </dd>
                  </div>
                ))}
              </dl>
              <div className="two" style={{ marginTop: "26px" }}>
                {(featured.progress_percent != null || featured.raised_paise != null) && (
                  <div>
                    <h4 className="h-sm">
                      {t("funding")}
                    </h4>
                    <Progress percent={featured.progress_percent} label={t("funding")} />
                    {/* The list read has no target, so only the raised figure is shown. */}
                    {featured.raised_paise != null && <p className="small">{t("raised", { amount: formatPaise(featured.raised_paise, locale) })}</p>}
                  </div>
                )}
                <div>
                  {tiers.length > 0 && (
                    <>
                      <h4 className="h-sm">
                        {t("contributionFunds")}
                      </h4>
                      <ul className="tiers" style={{ marginTop: "10px" }}>
                        {tiers.map((g) => (
                          <li key={g.id}>
                            <b>{formatPaise(g.amount_paise, locale)}</b>
                            <span>
                              {g.units} × <span lang={lang(g.label)}>{g.label}</span>
                              {g.is_adjusted && <> · {t("adjusted")}{g.adjustment_reason && <>: <span lang={lang(g.adjustment_reason)}>{g.adjustment_reason}</span></>}</>}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                  <Button style={{ marginTop: "18px" }} href={`/projects/${featured.slug}`}>
                    {t("openProject")}
                  </Button>
                </div>
              </div>
            </Sheet>
          </div>
        </section>
      )}
      {/* ===== KNOWLEDGE TEASER ===== */}
      {articles.length > 0 && (
        <section className="alt">
          <div className="wrap">
            <Led>{t("knowledge")}</Led>
            <div className="two lean" style={{ alignItems: "end", marginBottom: "26px" }}>
              <h2 className="h-lg" style={{ maxWidth: "21ch" }}>
                {t("knowledgeTitle")}
              </h2>
              <p className="lede">
                {t("knowledgeLede")}
              </p>
            </div>
            <div className="three deskonly">
              {articles.map((a) => (
                <Link key={a.id} href={`/knowledge/${a.slug}`} lang={lang(a.title)}>
                  <div className="small" lang={lang(t(`kind.${a.kind}`))} style={{ color: "var(--coral-ink)", fontWeight: "500" }}>
                    {t(`kind.${a.kind}`)}
                  </div>
                  <h3 className="h-md" style={{ marginTop: "8px" }}>
                    {a.title}
                  </h3>
                  <p className="small" lang={lang(t("minutes", { n: 1 }))} style={{ marginTop: "8px" }}>
                    {[a.read_minutes !== null ? t("minutes", { n: a.read_minutes }) : null, locale === "hi" && !a.fellBack ? t("bothLanguages") : null].filter(Boolean).join(" · ")}
                  </p>
                </Link>
              ))}
            </div>
            <div className="carousel">
              {articles.map((a) => (
                <Link key={a.id} className="card" href={`/knowledge/${a.slug}`}>
                  <span className="small" style={{ color: "var(--coral-ink)" }}>
                    {t(`kind.${a.kind}`)}
                  </span>
                  <h3 lang={lang(a.title)}>{a.title}</h3>
                  {a.read_minutes !== null && <p>{t("minutes", { n: a.read_minutes })}</p>}
                </Link>
              ))}
            </div>
            <div style={{ marginTop: "22px" }}>
              <Button ghost href="/knowledge">
                {t("openKnowledge")}
              </Button>
            </div>
          </div>
        </section>
      )}
      {/* ===== PARTNER ===== */}
      <section>
        <div className="wrap">
          <Led>{t("partnerWithUs")}</Led>
          <h2 className="h-lg" style={{ maxWidth: "24ch", marginBottom: "32px" }}>
            {t("partnerTitle")}
          </h2>
          <div className="three deskonly">
            <div>
              <h3 className="h-md">
                {t("corporate")}
              </h3>
              <p className="body" style={{ marginTop: "9px", fontSize: "16px" }}>
                {t("corporateText")}
              </p>
              <Button style={{ marginTop: "18px" }} href="/partner">
                {t("corporateCta")}
              </Button>
            </div>
            <div>
              <h3 className="h-md">
                {t("government")}
              </h3>
              <p className="body" style={{ marginTop: "9px", fontSize: "16px" }}>
                {t("governmentText")}
              </p>
              <Button ghost style={{ marginTop: "18px" }} href="/partner">
                {t("governmentCta")}
              </Button>
            </div>
            <div>
              <h3 className="h-md">
                {t("contribute")}
              </h3>
              <p className="body" style={{ marginTop: "9px", fontSize: "16px" }}>
                {t("contributeText")}
              </p>
              <Button ghost style={{ marginTop: "18px" }} href="/partner">
                {t("contributeCta")}
              </Button>
            </div>
          </div>
          <div className="mobonly">
            <Link className="mtile" href="/partner">
              <span className="ic">
                C
              </span>
              <div>
                <h3>
                  {t("corporate")}
                </h3>
                <p>
                  {t("corporateShort")}
                </p>
              </div>
            </Link>
            {" "}
            <Link className="mtile" href="/partner">
              <span className="ic">
                G
              </span>
              <div>
                <h3>
                  {t("government")}
                </h3>
                <p>
                  {t("governmentShort")}
                </p>
              </div>
            </Link>
            {" "}
            <Link className="mtile" href="/partner">
              <span className="ic">
                V
              </span>
              <div>
                <h3>
                  {t("volunteer")}
                </h3>
                <p>
                  {t("volunteerShort")}
                </p>
              </div>
            </Link>
          </div>
        </div>
      </section>
      {/* ===== ACCOUNTABILITY ===== */}
      <section className="alt">
        <div className="wrap">
          <Led>{t("accountability")}</Led>
          <div className="two lean" style={{ alignItems: "end" }}>
            <h2 className="h-lg" style={{ maxWidth: "20ch" }}>
              {t("accountabilityTitle")}
            </h2>
            <p className="lede">
              {t("accountabilityLede")}
            </p>
          </div>
          <div className="four" style={{ marginTop: "26px" }}>
            <Link href="/accountability">
              <h3 className="h-sm">
                {t("registrations")}
              </h3>
              <p className="small" style={{ marginTop: "5px" }}>
                {t("registrationsText")}
              </p>
            </Link>
            {" "}
            <Link href="/accountability">
              <h3 className="h-sm">
                {t("governance")}
              </h3>
              <p className="small" style={{ marginTop: "5px" }}>
                {t("governanceText")}
              </p>
            </Link>
            {" "}
            <Link href="/accountability">
              <h3 className="h-sm">
                {t("financials")}
              </h3>
              <p className="small" style={{ marginTop: "5px" }}>
                {t("financialsText")}
              </p>
            </Link>
            {" "}
            <Link href="/accountability">
              <h3 className="h-sm">
                {t("notProven")}
              </h3>
              <p className="small" style={{ marginTop: "5px" }}>
                {t("notProvenText")}
              </p>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
