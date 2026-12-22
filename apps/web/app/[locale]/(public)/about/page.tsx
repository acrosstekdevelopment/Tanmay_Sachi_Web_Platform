import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { staticMetadata } from "@/lib/page-metadata";
import { FallbackNotice } from "@/components/shell/fallback-notice";
import { Led } from "@/components/ui/primitives";
import { SlotShot } from "@/components/ui/slot-shot";
import { getPage, getSlotImages, getTeam, getValues, type Locale } from "@/lib/content";
import { TextBlock } from "@/components/ui/text-block";
import { articleBlocks } from "@/lib/content/article";
import { hasPublishedContent, textLang } from "@/lib/i18n/content";

// Ported from the Approved Design, page #p-about. Only what is published shows.

export const generateMetadata = staticMetadata("/about");

export default async function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const t = await getTranslations("AboutPage");
  const [page, values, team, slots] = await Promise.all([getPage("about", locale), getValues(locale), getTeam(locale), getSlotImages(locale)]);
  const lang = (text: string | null | undefined) => textLang(locale, text);
  const fellBack = Boolean(page?.fellBack) || values.some((v) => v.fellBack) || team.some((m) => m.fellBack);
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
          <h1 className="h-xl" style={{ maxWidth: "18ch" }} lang={lang(page?.title)}>
            {page?.title ?? t("crumb")}
          </h1>
        </div>
      </div>
      {(page || slots["about.image"]) && (
        <section>
          <div className="wrap">
            <div className="two lean">
              {page && (
                <div className="artbody" style={{ maxWidth: "62ch" }} lang={lang(page.body)}>
                  {articleBlocks(page.body ?? "").map((b, i) =>
                    b.heading ? (
                      <h2 key={i} className="h-md" style={{ margin: "38px 0 12px" }}>
                        {b.text}
                      </h2>
                    ) : (
                      <TextBlock key={i} block={b} className="body" />
                    ),
                  )}
                </div>
              )}
              <SlotShot image={slots["about.image"]} className="tall" style={{ minHeight: "320px" }} />
            </div>
          </div>
        </section>
      )}
      {values.length > 0 && (
        <section className="alt">
          <div className="wrap">
            <Led heading>{t("beliefs")}</Led>
            {/* Mockup: style="grid-template-columns:repeat(5,1fr)". Moved to `.four.five` so the
                mobile single-column rule applies (the inline style overflowed at 390px). */}
            <div className="four five">
              {values.map((v) => (
                <div key={v.id}>
                  <h3 className="h-md" lang={lang(v.title)}>
                    {v.title}
                  </h3>
                  <p className="small" lang={lang(v.description)} style={{ marginTop: "8px" }}>
                    {v.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
      {team.length > 0 && (
        <section>
          <div className="wrap">
            <Led heading>{t("team")}</Led>
            <div className="four">
              {team.map((m) => (
                <div key={m.id}>
                  {m.photo && <SlotShot image={m.photo} style={{ minHeight: "150px" }} />}
                  <h3 className="h-sm" style={{ marginTop: "12px" }}>
                    {m.name}
                  </h3>
                  <p className="small" lang={lang(m.role)}>
                    {m.role}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
