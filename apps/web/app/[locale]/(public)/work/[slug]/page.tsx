import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Badge, Button, Chip, type BadgeVariant } from "@/components/ui/primitives";
import { SlotShot } from "@/components/ui/slot-shot";
import { JsonLd } from "@/components/json-ld";
import { breadcrumbLd } from "@/lib/json-ld";
import { pageMetadata } from "@/lib/page-metadata";
import { siteUrl } from "@/lib/seo";
import { getPillarBySlug, getPillars, getProjects, getRelatedSchemes, getSlotImages } from "@/lib/content";
import { textLang } from "@/lib/i18n/content";

// Ported from the Approved Design, page #p-pillar. The pillar comes from
// pillars_public. A published pillar shows only what staff filled in.

type Props = { params: Promise<{ locale: string; slug: string }> };

const STATUS: Record<"active" | "design" | "planned", BadgeVariant> = {
  active: "on",
  design: "des",
  planned: "pl",
};

// Published slugs prerender; any other slug renders on request and 404s unless found.
export const dynamicParams = true;
export async function generateStaticParams() {
  return (await getPillars("en").catch(() => [])).map((p) => ({ slug: p.slug }));
}

async function load({ params }: Props) {
  const { locale, slug } = await params;
  // An address with a dot in it skips the middleware, so anything can stand in for the language.
  if (!hasLocale(routing.locales, locale)) notFound();
  const pillar = await getPillarBySlug(slug, locale);
  if (!pillar) notFound();
  return { locale, slug, pillar };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { locale, slug, pillar } = await load(props);
  return pageMetadata(`/work/${slug}`, locale, { title: pillar.title, description: pillar.summary });
}

export default async function PillarPage(props: Props) {
  const { locale, slug, pillar } = await load(props);
  const [projects, slots, related, t] = await Promise.all([
    getProjects(locale, slug),
    getSlotImages(locale),
    getRelatedSchemes(locale, "pillar", pillar.id),
    getTranslations({ locale, namespace: "PillarPage" }),
  ]);
  // The pillar's own hero image (0036), else the one chosen for every pillar page.
  const image = slots[`pillar.image:${slug}`] ?? slots["pillar.image"];
  const lang = (text: string | null | undefined) => textLang(locale, text);
  return (
    <>
      <JsonLd data={breadcrumbLd(siteUrl(), locale, [[t("work"), "/work"], [pillar.title, `/work/${slug}`]])} />
      <div className="pagehead">
        <div className="wrap">
          <div className="crumb">
            <Link href="/">
              {t("home")}
            </Link>
            {" "}
            /
            {" "}
            <Link href="/work">
              {t("work")}
            </Link>
            {" "}
            / <span lang={lang(pillar.title)}>{pillar.title}</span>
          </div>
          <Badge variant={STATUS[pillar.status]}>{t(`status.${pillar.status}`)}</Badge>
          <h1 className="h-xl" lang={lang(pillar.title)} style={{ maxWidth: "16ch", marginTop: "12px" }}>
            {pillar.title}
          </h1>
          {pillar.spine && (
            <p className="lede" lang={lang(pillar.spine)} style={{ marginTop: "16px", maxWidth: "58ch" }}>
              {pillar.spine}
            </p>
          )}
        </div>
      </div>
      <section>
        <div className="wrap">
          <div className="two lean">
            <div className="artbody" style={{ maxWidth: "64ch" }}>
              {(pillar.body ?? pillar.summary) && <p lang={lang(pillar.body ?? pillar.summary)} style={{ whiteSpace: "pre-line" }}>{pillar.body ?? pillar.summary}</p>}
              {pillar.measures.length > 0 && (
                <>
                  <h2>{t("measure")}</h2>
                  <ul>
                    {pillar.measures.map((m) => (
                      <li key={m} lang={lang(m)}>{m}</li>
                    ))}
                  </ul>
                </>
              )}
            </div>
            {(image || related.length > 0 || projects.length > 0) && (
              <aside>
                <SlotShot image={image} className="tall" style={{ minHeight: "300px" }} />
                {related.length > 0 && (
                  <div style={{ marginTop: image ? "22px" : "0", border: "1px solid var(--rule)", padding: "20px" }}>
                    <h2 className="h-sm">
                      {t("related")}
                    </h2>
                    <p className="small" style={{ marginTop: "6px" }}>
                      {t("relatedText")}
                    </p>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "7px", marginTop: "12px" }}>
                      {related.map((s) => (
                        <Chip key={s.id} href={`/schemes/${s.slug}`} lang={lang(s.title)}>{s.title}</Chip>
                      ))}
                    </div>
                  </div>
                )}
                {projects.length > 0 && (
                  <div style={{ marginTop: "16px", border: "1px solid var(--rule)", padding: "20px" }}>
                    <h2 className="h-sm">
                      {t("projects")}
                    </h2>
                    <ul className="small" style={{ marginTop: "6px" }}>
                      {projects.map((p) => (
                        <li key={p.id}>
                          <Link href={`/projects/${p.slug}`} lang={lang(p.title)}>{p.title}</Link>
                        </li>
                      ))}
                    </ul>
                    <Button ghost sm style={{ marginTop: "12px" }} href="/projects">
                      {t("seeProjects")}
                    </Button>
                  </div>
                )}
              </aside>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
