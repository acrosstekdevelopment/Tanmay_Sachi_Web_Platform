import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { staticMetadata } from "@/lib/page-metadata";
import { AlertSignup } from "@/components/alerts/alert-signup";
import { NonEndorsement } from "@/components/schemes/non-endorsement";
import { STATUS, bandText, sourceLine, syncFacts } from "@/components/schemes/scheme-meta";
import { Badge, Source, TextLink } from "@/components/ui/primitives";
import { getSyncStatus, getWomenSchemes, type Locale } from "@/lib/content";
import { stateName } from "@/lib/forms/client";
import { textLang } from "@/lib/i18n/content";

// Reads the address bar, so it is never cached. Must be said: no page is built ahead (app/[locale]/layout.tsx), so Next cannot find out.
export const dynamic = "force-dynamic";

// Ported from the Approved Design, page #p-schemes. Entries read schemes_public
// (regulated: only what the reviewed record says, with its source and verified date).

export const generateMetadata = staticMetadata("/schemes");

const FILTERS = ["status", "category", "state"] as const;
type Filter = Partial<Record<(typeof FILTERS)[number], string>>;

export default async function SchemesPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const locale = (await params).locale as Locale;
  const sp = await searchParams;
  const active: Filter = Object.fromEntries(FILTERS.flatMap((k) => (typeof sp[k] === "string" && sp[k] ? [[k, sp[k]]] : [])));
  const [all, sync, t, tState, tEmpty] = await Promise.all([
    getWomenSchemes(locale),
    getSyncStatus(),
    getTranslations({ locale, namespace: "SchemesPage" }),
    getTranslations({ locale, namespace: "States" }),
    getTranslations({ locale, namespace: "AttributionsPage" }),
  ]);
  const schemes = all.filter((s) => FILTERS.every((k) => !active[k] || s[k] === active[k]));
  // Chips are links, so filtering works without JavaScript; each keeps the other filters.
  const href = (f: Filter) => {
    const qs = new URLSearchParams(Object.entries(f).filter((e): e is [string, string] => Boolean(e[1]))).toString();
    return qs ? `/schemes?${qs}` : "/schemes";
  };
  const distinct = (k: "status" | "category" | "state") => [...new Set(all.flatMap((s) => (s[k] ? [s[k]] : [])))].sort();
  const chips: [string, string, Filter][] = [
    ...distinct("status").map((v): [string, string, Filter] => [`status:${v}`, t(`status.${v}`), { ...active, status: v }]),
    ...distinct("category").map((v): [string, string, Filter] => [`category:${v}`, v, { ...active, category: v }]),
    ...distinct("state").map((v): [string, string, Filter] => [`state:${v}`, v === "central" ? t("central") : tState.has(v) ? tState(v) : stateName(v), { ...active, state: v }]),
  ];
  const lang = (text: string | null | undefined) => textLang(locale, text);
  const isActive = (f: Filter) => FILTERS.every((k) => f[k] === active[k]);
  return (
    <>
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
            {t("heading")}
          </h1>
          <p className="lede" style={{ marginTop: "18px", maxWidth: "60ch" }}>
            {t("lede")}
          </p>
        </div>
      </div>
      <section className="tight">
        <div className="wrap">
          {all.length > 0 ? (
            <>
              <div className="syncbar">
                <span>
                  <span className="dot" />
                  {" "}
                  {syncFacts(sync, locale, t).from}
                </span>
                {" "}
                <span>{[t("live", { n: all.length }), ...syncFacts(sync, locale, t).facts].join(" · ")}</span>
              </div>
              <nav className="filters" aria-label={t("filterLabel")}>
                <Link className="chip" href="/schemes" aria-current={isActive({}) ? "true" : undefined}>
                  {t("all")}
                </Link>
                {chips.map(([key, label, f]) => (
                  <Link key={key} className="chip" href={href(f)} aria-current={isActive(f) ? "true" : undefined} lang={lang(label)}>
                    {label}
                  </Link>
                ))}
              </nav>
            </>
          ) : (
            <p className="body">{tEmpty("empty")}</p>
          )}
          {/* Always there, so the text is read out when a filter leaves nothing. */}
          <div role="status">
            {all.length > 0 && !schemes.length && (
              <p className="lede" style={{ marginTop: "18px" }}>
                {t.rich("noMatch", { link: (c) => <Link href="/schemes">{c}</Link> })}
              </p>
            )}
          </div>
          {schemes.length > 0 && (
            <>
              <div className="schemegrid" style={{ marginTop: "2px" }}>
                {schemes.map((s) => (
                  <article key={s.id} className="scheme">
                    <div className="top">
                      <h2>
                        <Link href={`/schemes/${s.slug}`} lang={lang(s.title)}>{s.title}</Link>
                      </h2>
                      <Badge variant={STATUS[s.status][1]}>{t(`status.${s.status}`)}</Badge>
                    </div>
                    {s.is_stale && (
                      <p className="small" style={{ background: "var(--coral-wash)", borderLeft: "2px solid var(--coral)", padding: "10px 12px" }}>
                        {t("stale")}
                      </p>
                    )}
                    {s.summary && <p className="what" lang={lang(s.summary)}>{s.summary}</p>}
                    {s.tranches.length > 0 && (
                      <dl>
                        {s.tranches.map((b) => (
                          <div key={b.id}>
                            <dt lang={lang(b.label)}>{b.label}</dt>
                            <dd lang={lang(bandText(b, locale, t))}>{bandText(b, locale, t)}</dd>
                          </div>
                        ))}
                      </dl>
                    )}
                    {s.body && <p className="small" lang={lang(s.body)}>{s.body}</p>}
                    <div className="foot">
                      <Source dot>{sourceLine(s, locale, t)}</Source>
                      {s.source_url && <TextLink href={s.source_url}>{t("officialPage")}<span className="sr-only" lang={lang(s.title)}> {s.title}</span></TextLink>}
                    </div>
                  </article>
                ))}
              </div>
              <div className="mobonly" style={{ marginTop: "14px" }}>
                {schemes.map((s) => (
                  <a key={s.id} className="mtile" href={s.source_url ?? `/${locale}/schemes/${s.slug}`}>
                    <span className="ic" aria-hidden="true">₹</span>
                    <div>
                      <h2 lang={lang(s.title)}>{s.title}</h2>
                      {s.category && <p lang={lang(s.category)}>{s.category}</p>}
                    </div>
                    <Badge variant={STATUS[s.status][1]}>{t(`status.${s.status}`)}</Badge>
                  </a>
                ))}
              </div>
            </>
          )}
          <div style={{ marginTop: "24px" }}>
            <NonEndorsement />
          </div>
        </div>
      </section>
      <AlertSignup locale={locale} />
    </>
  );
}
