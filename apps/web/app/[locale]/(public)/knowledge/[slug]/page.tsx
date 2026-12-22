import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { ArticleFeedback } from "@/components/knowledge/article-feedback";
import { PrintButton } from "@/components/ui/print-button";
import { getArticleBySlug, getArticles, getRelatedSchemes, type Locale } from "@/lib/content";
import { TextBlock } from "@/components/ui/text-block";
import { articleBlocks } from "@/lib/content/article";
import { hasPublishedContent, textLang } from "@/lib/i18n/content";
import { formatDate } from "@/lib/format/date";
import { JsonLd } from "@/components/json-ld";
import { articleLd, breadcrumbLd } from "@/lib/json-ld";
import { pageMetadata } from "@/lib/page-metadata";
import { siteUrl } from "@/lib/seo";

// Ported from the Approved Design, page #p-article. Reads articles_public.

type Props = { params: Promise<{ locale: string; slug: string }> };

export async function generateStaticParams({ params }: { params: { locale: string } }) {
  return (await getArticles(params.locale as Locale).catch(() => [])).map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  // An address with a dot in it skips the middleware, so anything can stand in for the language.
  if (!hasLocale(routing.locales, locale)) notFound();
  const article = await getArticleBySlug(slug, locale);
  if (!article) notFound();
  return pageMetadata(`/knowledge/${slug}`, locale, { title: article.title, description: article.summary }, { type: "article", ownImage: true });
}

export default async function ArticlePage({ params }: Props) {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const a = await getArticleBySlug(slug, locale);
  if (!a) notFound();
  const [t, tf] = await Promise.all([getTranslations({ locale, namespace: "ArticlePage" }), getTranslations({ locale, namespace: "Filters" })]);
  // The page's own labels stay in the page's language inside an article shown in English.
  const ui = a.fellBack && hasPublishedContent(locale) ? locale : undefined;
  const lang = (text: string | null | undefined) => textLang(locale, text);
  const related = await getRelatedSchemes(locale, "article", a.id);
  const blocks = articleBlocks(a.body ?? "");
  const contents = blocks.filter((b) => b.heading);
  // content-gap: "Download as PDF" has no approved Hindi yet, so it is English on both sites; drop lang once hi.json has it.
  const pdf = <PrintButton lang="en">{t("downloadPdf")}</PrintButton>;
  return (
    <>
      <JsonLd data={articleLd(siteUrl(), `${siteUrl()}/${locale}/knowledge/${slug}`, a)} />
      <JsonLd data={breadcrumbLd(siteUrl(), locale, [[t("knowledge"), "/knowledge"], [a.title, `/knowledge/${slug}`]])} />
      <div className="pagehead" lang={a.fellBack ? "en" : undefined}>
        <div className="wrap">
          <p className="small print-only" lang="en">
            Tanmaysaachi Mahila Empower Foundation
            <br />
            {`${siteUrl()}/${locale}/knowledge/${slug}`}
          </p>
          <div className="crumb" lang={ui}>
            <Link href="/">
              {t("home")}
            </Link>
            {" "}
            /
            {" "}
            <Link href="/knowledge">
              {t("knowledge")}
            </Link>
            {" "}
            / {tf(`kind.${a.kind}`)}
          </div>
          <div className="arthead">
            <div className="kind" lang={ui} style={{ fontSize: "13px", fontWeight: "500", color: "var(--coral-ink)" }}>
              {tf(`kind.${a.kind}`)}{a.topic && <> · <span lang={lang(a.topic)}>{a.topic}</span></>}
            </div>
            <h1 className="h-xl" style={{ marginTop: "10px" }}>
              {a.title}
            </h1>
            {a.summary && (
              <p className="lede" style={{ marginTop: "16px" }}>
                {a.summary}
              </p>
            )}
            <div className="hitmeta" lang={ui} style={{ marginTop: "18px" }}>
              {a.read_minutes !== null && <span className="small">{t("minRead", { n: a.read_minutes })}</span>}
              {a.published_at && <span className="small">{t("published", { date: formatDate(a.published_at, locale, { month: "long" }) })}</span>}{" "}
              {a.updated_at && a.published_at && a.updated_at.slice(0, 10) > a.published_at.slice(0, 10) && (
                <span className="small">{t("updated", { date: formatDate(a.updated_at, locale, { month: "long" }) })}</span>
              )}{" "}
              {locale === "hi" && !a.fellBack && <span className="small">{t("inHindi")}</span>}
              {pdf}
            </div>
          </div>
        </div>
      </div>
      <section lang={a.fellBack ? "en" : undefined}>
        <div className="wrap">
          <div className="two lean" style={{ gap: "clamp(26px,5vw,80px)" }}>
            <div className="artbody">
              {/* body is plain text ({text}); blank lines separate paragraphs, "## " starts a heading. */}
              {blocks.map((b, i) => (b.heading ? <h2 key={i} id={b.id}>{b.text}</h2> : <TextBlock key={i} block={b} />))}
              <div className="sources">
                {a.sources.length > 0 && (
                <>
                <h2 className="h-sm" lang={ui}>
                  {t("sources")}
                </h2>
                <ul>
                  {a.sources.map((src) => (
                    <li key={src.url + src.title}>
                      <a href={src.url} rel="noopener noreferrer" target="_blank" lang={lang(src.title)}>{src.title}</a>
                      {src.date && <> · {formatDate(src.date, locale, { month: "long" })}</>}
                    </li>
                  ))}
                </ul>
                </>
                )}
                <p className="small" lang={ui}>
                  {t("disclaimer")}
                </p>
              </div>
              <ArticleFeedback slug={slug} lang={ui} />
            </div>
            <aside>
              {(contents.length > 0 || related.length > 0) && (
                <div className="toc">
                  {contents.length > 0 && (
                    <nav aria-labelledby="toc-title">
                      <h2 id="toc-title" lang={ui}>{t("onThisPage")}</h2>
                      {contents.map((h) => (
                        <a key={h.id} href={`#${h.id}`}>{h.text}</a>
                      ))}
                    </nav>
                  )}
                  {related.length > 0 && (
                    <div style={contents.length > 0 ? { marginTop: "22px", paddingTop: "18px", borderTop: "1px solid var(--rule)" } : undefined}>
                      <h2 lang={ui}>{t("relatedSchemes")}</h2>
                      {related.map((s) => (
                        <Link key={s.id} href={`/schemes/${s.slug}`} lang={lang(s.title)}>{s.title}</Link>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}
