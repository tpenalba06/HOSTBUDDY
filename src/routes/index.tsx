import { VillaMarePhone } from "@/components/marketing/VillaMarePhone";
import { MarketingPhoto } from "@/components/marketing/MarketingPhoto";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Check, Globe2, Link2, ShieldCheck, Sparkles, Star } from "lucide-react";
import { Logo } from "@/components/shared/Logo";
import { NonaWordmark } from "@/components/shared/NonaBrand";
import { SocialProof } from "@/components/marketing/SocialProof";
import { LanguageSelect } from "@/components/i18n/LanguageSelect";
import { useI18n } from "@/lib/i18n";
import { uxCopy } from "@/lib/ux-copy";
import breakfastAsset from "@/assets/hostbuddy-breakfast.jpg.asset.json";
import spaAsset from "@/assets/hostbuddy-spa.jpg.asset.json";

const TITLE = "NONA - Votre accueil voyageur, prêt en quelques minutes";
const DESC =
  "Importez vos contenus existants. NONA prépare un guide voyageur élégant, sans application à télécharger.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

function Landing() {
  const { t, locale } = useI18n();
  const ux = uxCopy(locale);
  return (
    <div className="nona-marketing-page">
      <a href="#main-content" className="nona-skip-link">
        {ux.skipContent}
      </a>
      <header className="nona-marketing-header mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-3 sm:px-5">
        <Logo />
        <nav className="flex min-w-0 items-center gap-1 sm:gap-2">
          <Link
            to="/demo"
            className="hidden min-h-12 items-center px-3 text-sm font-semibold sm:inline-flex"
          >
            {ux.explore}
          </Link>
          <a
            href="#pricing"
            className="hidden min-h-12 items-center px-3 text-sm font-semibold md:inline-flex"
          >
            {
              {
                fr: "Tarifs",
                en: "Pricing",
                de: "Preise",
                it: "Prezzi",
                es: "Precios",
                pt: "Preços",
              }[locale]
            }
          </a>
          <LanguageSelect compact />
          <Link
            to="/auth"
            search={{ mode: "login" }}
            className="btn btn-secondary min-h-12 px-3 text-sm sm:px-5"
          >
            {t("common.login")}
          </Link>
        </nav>
      </header>

      <main id="main-content" tabIndex={-1}>
        <section className="nona-welcome">
          <VillaMarePhone />
        </section>

        <section id="how" className="nona-steps mx-auto max-w-6xl px-5 py-24">
          <div className="max-w-3xl">
            <h2 className="mt-3 text-balance text-4xl font-semibold sm:text-5xl">
              {locale === "fr" ? "Comment ça marche ?" : t("marketing.importTitle")}
            </h2>
          </div>
          <div className="mt-12 grid gap-0 overflow-hidden rounded-2xl border bg-card shadow-soft md:grid-cols-3">
            {[
              [Link2, "01", "marketing.step1", "marketing.step1d"],
              [Sparkles, "02", "marketing.step2", "marketing.step2d"],
              [Check, "03", "marketing.step3", "marketing.step3d"],
            ].map(([Icon, n, title, desc], i) => {
              const C = Icon as typeof Link2;
              return (
                <div
                  key={n as string}
                  className={`relative p-7 ${i < 2 ? "border-b md:border-b-0 md:border-r" : ""}`}
                >
                  <span className="text-sm font-extrabold text-primary">{n as string}</span>
                  <C className="mt-8 h-8 w-8 text-success" />
                  <h3 className="mt-4 text-2xl font-semibold">{t(title as string)}</h3>
                  <p className="mt-2 text-muted-foreground">{t(desc as string)}</p>
                </div>
              );
            })}
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-2">
            <span className="mr-2 text-sm font-semibold text-muted-foreground">
              {locale === "fr" ? "Sources de votre aperçu" : "Preview sources"}
            </span>
            {[
              locale === "fr" ? "Livrets Sunver publics" : "Public Sunver guides",
              locale === "fr"
                ? "Airbnb selon accès · Booking via texte"
                : "Airbnb where accessible · Booking via text",
              t("marketing.sourceWebsite"),
              t("marketing.sourceText"),
            ].map((s) => (
              <span
                key={s}
                className="rounded-full border bg-card px-3 py-1.5 text-sm font-semibold"
              >
                {s}
              </span>
            ))}
          </div>
        </section>

        <section className="bg-ink py-20 text-ink-foreground">
          <div className="mx-auto max-w-7xl px-3 sm:px-5">
            <div className="mx-auto max-w-3xl text-center">
              <div className="inline-flex rounded-xl bg-background px-3 py-2">
                <NonaWordmark />
              </div>
              <h2 className="mt-3 text-balance text-4xl font-semibold sm:text-5xl">
                {t("demo.homePreviewTitle")}
              </h2>
              <p className="mx-auto mt-4 max-w-2xl text-lg text-ink-foreground/80">
                {locale === "fr"
                  ? "À quelle heure puis-je arriver ? Ouvrez le livret Villa Mare pour voir la réponse, puis passez côté gestionnaire."
                  : t("demo.homePreviewDesc")}
              </p>
              <div className="mt-5 flex items-center justify-center gap-3 text-sm font-semibold">
                <ShieldCheck className="h-5 w-5 text-accent" />
                {t("marketing.qrLine")}
              </div>
            </div>
            <div id="demo" className="nona-demo-entry mt-9">
              <div>
                <h3 className="text-3xl">{ux.demoPreviewTitle}</h3>
                <p className="mt-3 text-ink-foreground/80">{ux.demoPreviewBody}</p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Link to="/demo" search={{ mode: "guest" }} className="btn btn-primary">
                  {ux.demoGuest}
                  <ArrowRight size={18} />
                </Link>
                <Link
                  to="/demo"
                  search={{ mode: "manager" }}
                  className="btn border border-ink-foreground/60 text-ink-foreground hover:bg-ink-foreground/10"
                >
                  {ux.demoManager}
                  <ArrowRight size={18} />
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-24">
          <div className="grid gap-12 lg:grid-cols-2">
            <div className="overflow-hidden rounded-2xl">
              <MarketingPhoto
                src={breakfastAsset.url}
                fallback="/demo-guide/breakfast.webp"
                alt={t("marketing.breakfastAlt")}
                loading="lazy"
                width={1200}
                height={912}
                className="aspect-[4/3] h-full w-full object-cover object-center"
              />
            </div>
            <div className="self-center">
              <h2 className="text-4xl font-semibold">{t("marketing.services")}</h2>
              <p className="mt-4 text-lg text-muted-foreground">{t("marketing.servicesD")}</p>
              <div className="mt-8 grid grid-cols-2 gap-3">
                {[
                  t("guest.breakfast"),
                  t("guest.massage"),
                  t("guest.transfer"),
                  t("guest.late"),
                ].map((x) => (
                  <div key={x} className="rounded-lg border bg-card p-4 font-semibold">
                    {x}
                  </div>
                ))}
              </div>
            </div>
            <div className="self-center lg:order-3">
              <Star className="h-9 w-9 text-primary" />
              <h2 className="mt-5 text-4xl font-semibold">{t("marketing.reviews")}</h2>
              <p className="mt-4 text-lg text-muted-foreground">{t("marketing.reviewsD")}</p>
              <p className="mt-6 border-l-4 border-success pl-4 font-semibold">
                {t("marketing.noGating")}
              </p>
            </div>
            <div className="overflow-hidden rounded-2xl lg:order-4">
              <MarketingPhoto
                src={spaAsset.url}
                fallback="/demo-guide/pool.webp"
                fallbackAlt={ux.poolPhoto}
                alt={t("marketing.spaAlt")}
                loading="lazy"
                width={1200}
                height={912}
                className="aspect-[4/3] h-full w-full object-cover object-center"
              />
            </div>
          </div>
        </section>

        <section className="bg-accent py-20">
          <div className="mx-auto max-w-5xl px-5 text-center">
            <Globe2 className="mx-auto h-10 w-10 text-accent-foreground" />
            <h2 className="mt-5 text-4xl font-semibold">{t("marketing.language")}</h2>
            <p className="mx-auto mt-4 max-w-2xl text-lg text-accent-foreground">
              {t("marketing.languageD")}
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-2">
              {["Français", "English", "Español", "Deutsch", "Italiano", "Português"].map((x) => (
                <span key={x} className="rounded-full bg-card px-4 py-2 font-semibold shadow-sm">
                  {x}
                </span>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-16" id="pricing">
          <h2 className="mb-6 text-3xl font-semibold">{t("marketing.pricing")}</h2>
          <div className="grid gap-5 md:grid-cols-2">
            <article className="surface p-7">
              <h3 className="text-2xl">{t("payments.free")}</h3>
              <p className="mt-3">{t("payments.freeNote")}</p>
              <a href="#try-your-property" className="btn btn-secondary mt-6">
                {t("common.try")}
              </a>
            </article>
            <article className="surface p-7">
              <h3 className="text-2xl">{t("marketing.price")}</h3>
              <p className="mt-3">{t("marketing.priceNote")}</p>
              <p className="mt-3 font-bold">
                {
                  {
                    fr: "Dès le 2ᵉ logement · 4 logements à 12,98 €/mois",
                    en: "From property 2 · 4 properties for €12.98/month",
                    es: "Desde el segundo · 4 por 12,98 €/mes",
                    it: "Dal secondo · 4 a 12,98 €/mese",
                    de: "Ab der zweiten Unterkunft · 4 für 12,98 €/Monat",
                    pt: "A partir do segundo · 4 por 12,98 €/mês",
                  }[locale]
                }
              </p>
            </article>
          </div>
          <p className="mt-5 text-sm">{t("payments.syncNote")}</p>
          <p className="mt-2 text-sm">{t("payments.feeTerms")}</p>
        </section>
        <SocialProof />
      </main>
      <footer className="border-t py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 sm:flex-row">
          <Logo />
          <Link to="/integrations" className="font-semibold text-primary hover:underline">
            {t("marketing.integrations")}
          </Link>
          <a
            href="/legal"
            target="_blank"
            rel="noopener noreferrer"
            title={t("legal.newTab")}
            className="min-h-12 py-3 text-primary underline"
          >
            {t("legal.title")} <span aria-hidden="true">↗</span>
            <span className="sr-only"> ({t("legal.newTab")})</span>
          </a>
          <p className="text-sm text-muted-foreground">© 2026 NONA · {t("marketing.footer")}</p>
        </div>
      </footer>
    </div>
  );
}
