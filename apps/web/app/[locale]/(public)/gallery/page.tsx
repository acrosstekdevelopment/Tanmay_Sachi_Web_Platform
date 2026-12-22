import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { staticMetadata } from "@/lib/page-metadata";
import { SlotShot } from "@/components/ui/slot-shot";
import { getGallery, type Locale } from "@/lib/content";

// Photo gallery: published images with consent on file (media_gallery_public, 0026).
// Design approval pending: house classes only.

export const generateMetadata = staticMetadata("/gallery");

const GRID = { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: "18px" } as const;

export default async function GalleryPage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const t = await getTranslations({ locale, namespace: "GalleryPage" });
  const images = await getGallery(locale);
  return (
    <>
      <div className="pagehead">
        <div className="wrap">
          <div className="crumb">
            <Link href="/">{t("home")}</Link> / {t("title")}
          </div>
          <h1 className="h-xl">{t("title")}</h1>
          <p className="lede" style={{ marginTop: "16px", maxWidth: "56ch" }}>
            {t("lede")}
          </p>
        </div>
      </div>
      <section className="tight">
        <div className="wrap">
          {images.length ? (
            <div style={GRID}>
              {images.map((img) => (
                <div key={img.id}>
                  <SlotShot image={img} style={{ minHeight: "0" }} />
                  {img.caption && (
                    <p className="small" style={{ marginTop: "8px" }}>
                      {img.caption}
                    </p>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="small">
              {t("empty")}
            </p>
          )}
        </div>
      </section>
    </>
  );
}
