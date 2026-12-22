import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { staticMetadata } from "@/lib/page-metadata";
import { Badge, Led, type BadgeVariant } from "@/components/ui/primitives";
import { SlotShot } from "@/components/ui/slot-shot";
import { getPillars, getSlotImages, type Locale } from "@/lib/content";
import { textLang } from "@/lib/i18n/content";

// Ported from the Approved Design, page #p-work. Pillars come from pillars_public.

export const generateMetadata = staticMetadata("/work");

type Status = "active" | "design" | "planned";
const STATUS: Record<Status, BadgeVariant> = {
  active: "on",
  design: "des",
  planned: "pl",
};

export default async function WorkPage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const [pillars, slots, t] = await Promise.all([getPillars(locale), getSlotImages(locale), getTranslations({ locale, namespace: "WorkPage" })]);
  const rows = pillars.map((p) => ({
    slug: p.slug,
    title: p.title,
    spine: p.spine,
    summary: p.summary,
    measured: p.measures.length ? t("measuredBy", { list: p.measures.join("; ") }) : null,
    status: p.status,
  }));
  const lang = (text: string | null | undefined) => textLang(locale, text);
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
          <h1 className="h-xl" style={{ maxWidth: "16ch" }}>
            {t("heading")}
          </h1>
          <p className="lede" style={{ marginTop: "18px", maxWidth: "60ch" }}>
            {t("lede")}
          </p>
        </div>
      </div>
      {rows.length > 0 && (
        <section>
          <div className="wrap">
            <div className="rowlist">
              {rows.map((p) => (
                <Link key={p.title} className="row" href={`/work/${p.slug}`}>
                  <h2 lang={lang(p.title)}>
                    {p.title}
                    {p.spine && <div className="spine" lang={lang(p.spine)}>{p.spine}</div>}
                  </h2>
                  <div>
                    <p lang={lang(p.summary)}>{p.summary}</p>
                    {p.measured && (
                      <p className="small" lang={lang(p.measured)} style={{ marginTop: "8px" }}>
                        {p.measured}
                      </p>
                    )}
                  </div>
                  <div>
                    <Badge variant={STATUS[p.status]}>{t(`status.${p.status}`)}</Badge>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
      <section className="alt">
        <div className="wrap">
          <Led heading>{t("layerTitle")}</Led>
          <div className="two">
            <div>
              <p className="pull">
                {t("layerPull")}
              </p>
              <p className="body" style={{ marginTop: "20px" }}>
                {t("layer1")}
              </p>
              <p className="body" style={{ marginTop: "14px" }}>
                {t("layer2")}
              </p>
            </div>
            <SlotShot image={slots["work.tech_image"]} className="wide" />
          </div>
        </div>
      </section>
      <section>
        <div className="wrap">
          <Led heading>{t("howTitle")}</Led>
          <ol className="method">
            <li className="step">
              <div className="n">
                1
              </div>
              <h3>
                {t("step1")}
              </h3>
              <p>
                {t("step1Text")}
              </p>
            </li>
            <li className="step">
              <div className="n">
                2
              </div>
              <h3>
                {t("step2")}
              </h3>
              <p>
                {t("step2Text")}
              </p>
            </li>
            <li className="step">
              <div className="n">
                3
              </div>
              <h3>
                {t("step3")}
              </h3>
              <p>
                {t("step3Text")}
              </p>
            </li>
            <li className="step">
              <div className="n">
                4
              </div>
              <h3>
                {t("step4")}
              </h3>
              <p>
                {t("step4Text")}
              </p>
            </li>
            <li className="step">
              <div className="n">
                5
              </div>
              <h3>
                {t("step5")}
              </h3>
              <p>
                {t("step5Text")}
              </p>
            </li>
          </ol>
        </div>
      </section>
    </>
  );
}
