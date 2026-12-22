import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { staticMetadata } from "@/lib/page-metadata";
import { FilterLinks } from "@/components/ui/filter-links";
import { Button } from "@/components/ui/primitives";
import { getArticles, type Locale } from "@/lib/content";
import { textLang } from "@/lib/i18n/content";
import { formatDate } from "@/lib/format/date";

// Reads the address bar, so it is never cached. Must be said: no page is built ahead (app/[locale]/layout.tsx), so Next cannot find out.
export const dynamic = "force-dynamic";

// Ported from the Approved Design, page #p-knowledge. Cards read articles_public.

export const generateMetadata = staticMetadata("/knowledge");

export default async function KnowledgePage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ topic?: string }> }) {
  const locale = (await params).locale as Locale;
  const [all, { topic }, t, tf] = await Promise.all([
    getArticles(locale),
    searchParams,
    getTranslations({ locale, namespace: "KnowledgePage" }),
    getTranslations({ locale, namespace: "Filters" }),
  ]);
  const lang = (text: string | null | undefined) => textLang(locale, text);
  const topics = [...new Set(all.flatMap((a) => (a.topic ? [a.topic] : [])))].sort();
  const articles = topic ? all.filter((a) => a.topic === topic) : all;
  return (
    <>
      <div className="pagehead">
        <div className="wrap">
          <div className="crumb">
            <Link href="/">
              {t("home")}
            </Link>
            {" "}
            / {t("title")}
          </div>
          <div className="kbhero">
            <div>
              <h1 className="h-xl" style={{ maxWidth: "15ch" }}>
                {t("title")}
              </h1>
              <p className="lede" style={{ marginTop: "16px", maxWidth: "52ch" }}>
                {t("lede")}
              </p>
            </div>
            <form className="askbox" style={{ borderRadius: "0" }} action={`/${locale}/search`} role="search">
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#5F656C" strokeWidth="1.7" strokeLinecap="round" style={{ flex: "none" }} aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.6-3.6" />
              </svg>
              {" "}
              <input name="q" required aria-label={t("searchLabel")} placeholder={t("searchPlaceholder")} />
            </form>
          </div>
        </div>
      </div>
      <section className="tight">
        <div className="wrap">
          {topics.length > 0 && <FilterLinks label={t("filter")} path="/knowledge" param="topic" options={topics.map((name) => [name, name] as const)} active={topic} />}
          {articles.length > 0 && (
            <div className="artlist">
              {articles.map((a) => (
                <Link key={a.id} className="art" href={`/knowledge/${a.slug}`}>
                  <div>
                    <div className="kind">{tf(`kind.${a.kind}`)}{a.topic && <> · <span lang={lang(a.topic)}>{a.topic}</span></>}</div>
                  </div>
                  <div>
                    <h2 lang={lang(a.title)}>{a.title}</h2>
                    {a.summary && <p lang={lang(a.summary)}>{a.summary}</p>}
                  </div>
                  <div className="side">
                    {a.read_minutes !== null && <>{t("minRead", { n: a.read_minutes })}<br /></>}
                    {a.side_note && <><span lang={lang(a.side_note)}>{a.side_note}</span><br /></>}
                    {locale === "hi" && !a.fellBack && <>{t("bothLanguages")}<br /></>}
                    {a.published_at && formatDate(a.published_at, locale, { day: undefined })}
                  </div>
                </Link>
              ))}
            </div>
          )}
          <div style={{ marginTop: "34px", padding: "22px 24px", background: "var(--paper-alt)", borderLeft: "2px solid var(--coral)", maxWidth: "70ch" }}>
            <h2 className="h-sm">
              {t("askTitle")}
            </h2>
            <p className="small" style={{ marginTop: "6px" }}>
              {t("askBody")}
            </p>
            <Button sm style={{ marginTop: "14px" }} href="/contact">
              {t("askButton")}
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
