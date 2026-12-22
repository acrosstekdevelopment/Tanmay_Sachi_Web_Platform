import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { staticMetadata } from "@/lib/page-metadata";
import { ContactEntry } from "@/components/contact/contact-entry";
import { ContactForm } from "@/components/contact/contact-form";
import { getOrganisation, type Locale } from "@/lib/content";
import { textLang } from "@/lib/i18n/content";

// Ported verbatim from the Approved Design, page #p-contact.
// The enquiry form writes to the leads table (TDD §10.2). Direct contacts come from the
// organisation record.

export const generateMetadata = staticMetadata("/contact");

export default async function ContactPage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const [org, t] = await Promise.all([getOrganisation(locale), getTranslations({ locale, namespace: "Contact" })]);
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
            {t("title")}
          </h1>
          <p className="lede" style={{ marginTop: "16px", maxWidth: "52ch" }}>
            {t("lede")}
          </p>
        </div>
      </div>
      <section>
        <div className="wrap">
          <div className="two lean">
            <div style={{ maxWidth: "560px" }}>
              <ContactForm />
              <p className="small" style={{ marginTop: "10px" }}>
                {t("replyTime")}
              </p>
            </div>
            {org && (org.contacts.length > 0 || org.registered_address) && (
              <aside>
                <div style={{ border: "1px solid var(--rule)", padding: "22px" }}>
                  <h2 className="h-sm">
                    {t("directContacts")}
                  </h2>
                  <dl className="small" style={{ marginTop: "12px" }}>
                    {org.contacts.map((c, i) => (
                      <ContactEntry key={i} contact={c} />
                    ))}
                    {org.registered_address && (
                      <>
                        <dt style={{ color: "var(--ink50)", marginTop: "12px" }}>
                          {t("registeredOffice")}
                        </dt>
                        <dd lang={textLang(locale, org.registered_address)}>
                          {org.registered_address}
                        </dd>
                      </>
                    )}
                  </dl>
                </div>
              </aside>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
