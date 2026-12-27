import { guideHistoryEnabled as historyEnabled, useGuideOverlay } from "./useGuideOverlay";
import { useEffect, useRef, useState, lazy, Suspense, type ReactNode } from "react";
const NonaConcierge = lazy(() =>
  import("./NonaConcierge").then((module) => ({ default: module.NonaConcierge })),
);
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  House,
  Compass,
  Waves,
  Car,
  Snowflake,
  Coffee,
  BookOpen,
  ClipboardList,
  ChevronLeft,
  ChevronRight,
  ImageIcon,
  Mail,
  Luggage,
  Wifi,
  Bookmark,
  Check,
  MapPin,
  Menu,
  MessageCircle,
  Phone,
  Search,
  Star,
} from "lucide-react";
import { LanguageSelect } from "@/components/i18n/LanguageSelect";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { LOCALE_NAMES, useI18n } from "@/lib/i18n";
import type { PublicSection } from "@/lib/data/public-guide.functions";
import {
  ArrivalTemplate,
  ContactButtons,
  DepartureTemplate,
  GenericTemplate,
  HouseTemplate,
  SectionMedia,
  ServiceList,
  WifiTemplate,
} from "./GuideContent";
import {
  cleanTitle,
  guideCover,
  localizedSections,
  safeWebUrl,
  sectionEntries,
  sectionKind,
  type GuideEntry,
  type GuideViewData,
} from "./guide-model";

import { homeSections } from "./visual-library";
import { PresentationVideo } from "./PresentationVideo";
import { resolvePropertyMedia } from "./property-media";
import { PropertyMediaGallery } from "./PropertyMediaGallery";
import { NonaWordmark } from "@/components/shared/NonaBrand";
import { nonaVisualCopy } from "@/lib/nona-visual-copy";
import { uxCopy } from "@/lib/ux-copy";

type GuideScrollPosition = {
  container: HTMLElement | null;
  top: number;
  left: number;
  trigger: HTMLElement | null;
  triggerKey: string | null;
};

// Embedded guides own their scroll area: navigating them must not move the host page.
function guideScrollContainer(element: HTMLElement | null): HTMLElement | null {
  for (let parent = element?.parentElement; parent; parent = parent.parentElement) {
    if (parent === document.body || parent === document.documentElement) continue;
    // Explicit embedded areas stay authoritative even when a short section fits.
    if (parent.matches("[data-nona-scroll-area], .guide-editor-phone")) return parent;
    if (
      /(auto|scroll)/.test(getComputedStyle(parent).overflowY) &&
      parent.scrollHeight > parent.clientHeight + 1
    )
      return parent;
  }
  return null;
}

function rememberGuidePosition(element: HTMLElement | null): GuideScrollPosition {
  const container = guideScrollContainer(element);
  return {
    container,
    top: container ? container.scrollTop : window.scrollY,
    left: container ? container.scrollLeft : window.scrollX,
    trigger: document.activeElement instanceof HTMLElement ? document.activeElement : null,
    triggerKey: document.activeElement?.getAttribute("data-guide-target") ?? null,
  };
}

function restoreGuidePosition(position: GuideScrollPosition | null, root: HTMLElement | null) {
  if (!position) return;
  (position.container ?? window).scrollTo({
    top: position.top,
    left: position.left,
    behavior: "instant",
  });
  const trigger = position.trigger?.isConnected
    ? position.trigger
    : Array.from(root?.querySelectorAll<HTMLElement>("[data-guide-target]") ?? []).find(
        (element) => element.getAttribute("data-guide-target") === position.triggerKey,
      );
  (trigger ?? root?.querySelector<HTMLElement>("h1"))?.focus({ preventScroll: true });
}

function focusGuideStart(element: HTMLElement | null) {
  if (!element) return;
  const container = guideScrollContainer(element);
  const top =
    element.getBoundingClientRect().top +
    (container
      ? container.scrollTop - container.getBoundingClientRect().top - container.clientTop
      : window.scrollY);
  (container ?? window).scrollTo({ top, behavior: "instant" });
  element.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true });
}

const sectionTone = (key: string) => {
  const kind = sectionKind(key);
  return kind === "wifi"
    ? "sea"
    : kind === "places"
      ? "taupe"
      : kind === "activities"
        ? "sea"
        : "sage";
};

/** One presentation for public guides, authenticated previews and isolated demo adapters. */
export function GuideView({
  guide,
  sectionKey,
  onSectionChange,
  onRequest,
  onMessage,
  onFeedback,
  offlineAction,
  privateStay,
  conciergeSlug,
  displayName,
  showWifiQr = false,
  importPreview = false,
  onAskArrival,
  onLauncher,
}: {
  guide: GuideViewData;
  sectionKey?: string | null;
  onSectionChange?: (key: string | null) => void;
  onRequest?: (id: string) => void;
  onMessage?: () => void;
  onFeedback?: () => void;
  offlineAction?: ReactNode;
  privateStay?: boolean;
  conciergeSlug?: string;
  displayName?: string;
  showWifiQr?: boolean;
  importPreview?: boolean;
  onAskArrival?: () => void;
  onLauncher?: (node: HTMLSpanElement | null) => void;
}) {
  const { locale, t } = useI18n();
  const [launcherHost, setLauncherHost] = useState<HTMLSpanElement | null>(null);
  const helpSlot =
    conciergeSlug || onLauncher ? (
      <span className="guide-help-slot" ref={onLauncher ?? setLauncherHost} />
    ) : null;
  const visual = nonaVisualCopy(locale);
  const privateLink = privateStay && (
    <button
      className="hb-button hb-button-light my-2"
      onClick={() => {
        const target = document.getElementById("guest-stay-title");
        target?.focus();
        target?.scrollIntoView({ block: "start" });
      }}
    >
      {
        {
          fr: "Mon séjour privé",
          en: "My private stay",
          es: "Mi estancia privada",
          de: "Mein privater Aufenthalt",
          it: "Il mio soggiorno privato",
          pt: "A minha estadia privada",
        }[locale]
      }
    </button>
  );
  const ux = uxCopy(locale);
  const [heroIndex, setHeroIndex] = useState(0);
  const [localKey, setLocalKey] = useState<string | null>(null);
  const [entryId, setEntryId] = useState<string | null>(null);
  const [entryCategory, setEntryCategory] = useState<string | null>(null);
  const [menu, setMenu, hideMenu] = useGuideOverlay<boolean>("search", false);
  const [query, setQuery] = useState("");
  const [copied, setCopied] = useState(false);
  const [arrivalRequest, setArrivalRequest] = useState(0);
  const topRef = useRef<HTMLDivElement>(null);
  const listScroll = useRef<GuideScrollPosition | null>(null);
  const indexScroll = useRef<GuideScrollPosition | null>(null);
  const navigationIntent = useRef<"start" | "index" | "list" | null>(null);
  const sections = localizedSections(guide, locale, t);
  const hasPropertyPhotos =
    guide.sections.some(
      (section) =>
        sectionKind(section.key) === "welcome" &&
        section.media?.some((item) => item.type === "image" && item.url),
    ) ||
    (!importPreview && !!guide.coverUrl);
  const hasPropertyGallery = sections.some(
    (section) =>
      sectionKind(section.key) === "welcome" &&
      (section.media?.filter((item) => item.type === "image" && item.url).length ?? 0) > 1,
  );
  const open = sections.find(
    (item) => item.key === (sectionKey === undefined ? localKey : sectionKey),
  );
  const cover = guideCover(guide);
  if (guide.services?.length && !sections.some((item) => sectionKind(item.key) === "services"))
    sections.push({
      id: "service-catalog",
      key: "services",
      title: t("section.services"),
      icon: "✨",
      content: { items: [] },
    });
  const { services: serviceSection, main, extra } = homeSections(sections);
  const shortcuts = [
    { kind: "arrival", Icon: CalendarDays },
    { kind: "wifi", Icon: Wifi },
    { kind: "departure", Icon: Luggage },
  ].flatMap(({ kind, Icon }) => {
    const section = sections.find((candidate) => sectionKind(candidate.key) === kind);
    return section ? [{ section, Icon }] : [];
  });
  const more = [...main, ...extra].filter(
    (section) => !shortcuts.some((shortcut) => shortcut.section.key === section.key),
  );
  const photos = [
    ...new Set(
      [cover, ...resolvePropertyMedia(sections).gallery.map((photo) => photo.url)].filter(
        (url): url is string => !!url,
      ),
    ),
  ];
  const activePhoto = photos[heroIndex % photos.length] ?? cover;
  const address = guide.sections
    .flatMap((section) => section.content.items ?? [])
    .find((item) =>
      /^(adresse|address|dirección|anschrift|indirizzo|morada)$/i.test(item.label.trim()),
    )
    ?.text.trim();
  const contact = sections.find((item) => sectionKind(item.key) === "contact");
  const recordPage = (key: string | null, entry: string | null) => {
    if (!historyEnabled()) return;
    const state = { ...history.state, nonaGuide: { key, entry } };
    if (state.nonaOverlay === "search") {
      delete state.nonaOverlay;
      history.replaceState(state, "");
    } else if ((key && !open) || entry) history.pushState(state, "");
    else if (history.state?.nonaGuide) history.replaceState(state, "");
  };
  useEffect(() => {
    if (!historyEnabled()) return;
    const path = location.pathname + location.search;
    function restore(event: PopStateEvent) {
      if (location.pathname + location.search !== path || location.hash) return;
      const page = event.state?.nonaGuide;
      const key = page?.key ?? null;
      if (key === (open?.key ?? null) && (page?.entry ?? null) === entryId) return;
      navigationIntent.current = !key ? "index" : entryId && !page?.entry ? "list" : "start";
      setLocalKey(key);
      onSectionChange?.(key);
      setEntryId(page?.entry ?? null);
      setCopied(false);
    }
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, [onSectionChange, entryId, open?.key]);
  const timeHint = (section: PublicSection) => {
    if (!["arrival", "departure"].includes(sectionKind(section.key))) return "";
    const first =
      section.content.items?.find((i) =>
        /arriv|départ|departure|check.?in|check.?out|llegada|salida|ankunft|abreise|partenza|chegada|saída/i.test(
          i.label,
        ),
      ) ?? section.content.items?.[0];
    if (
      !first ||
      (/parking|adresse|address|transport|contact|phone|key|clés/i.test(first.label) &&
        !/arriv|départ|departure|check|salida|llegada/i.test(first.text))
    )
      return "";
    const times = first?.text.match(
      /\b(?:[01]?\d|2[0-3])(?:\s*h(?:\s*[0-5]\d)?|:[0-5]\d|\s*Uhr|\s*[ap]m)(?:\s*[ap]m)?\b/gi,
    );
    return times?.length === 1 ? times[0] : "";
  };
  const demoPage = showWifiQr || importPreview || guide.id === "nona-visual-demo";
  const guestReview = !demoPage && guide.review && guide.review.destinations.length > 0 && (
    <section className="hb-review">
      <Star size={24} />
      <strong>
        {
          {
            fr: "Avis public",
            en: "Public review",
            de: "Öffentliche Bewertung",
            it: "Recensione pubblica",
            es: "Reseña pública",
            pt: "Avaliação pública",
          }[locale]
        }
      </strong>
      <h2>{guide.review.title}</h2>
      <p>{guide.review.message}</p>
      {guide.review.destinations.map((destination) => {
        const href = demoPage ? null : safeWebUrl(destination.url);
        return href ? (
          <a
            key={destination.url}
            href={href}
            target="_blank"
            rel="noreferrer"
            className="hb-button"
          >
            {destination.label}
          </a>
        ) : null;
      })}
    </section>
  );
  const go = (key: string | null) => {
    if (!key && open && historyEnabled() && history.state?.nonaGuide?.key === open.key) {
      history.back();
      return;
    }
    recordPage(key, null);
    if (key && !open) indexScroll.current = rememberGuidePosition(topRef.current);
    navigationIntent.current = key === null && open ? "index" : "start";
    setLocalKey(key);
    onSectionChange?.(key);
    setEntryId(null);
    setEntryCategory(null);
    setCopied(false);
    hideMenu(false);
  };
  useEffect(() => {
    const intent = navigationIntent.current;
    if (!intent) return;
    const frame = requestAnimationFrame(() => {
      if (intent === "index" && indexScroll.current)
        restoreGuidePosition(indexScroll.current, topRef.current);
      else if (intent === "list") restoreGuidePosition(listScroll.current, topRef.current);
      else focusGuideStart(topRef.current);
      navigationIntent.current = null;
    });
    return () => cancelAnimationFrame(frame);
  }, [open?.key, entryId]);
  const selectEntry = (id: string | null) => {
    if (!id && historyEnabled() && history.state?.nonaGuide?.entry) {
      history.back();
      return;
    }
    recordPage(open?.key ?? null, id);
    if (id) {
      listScroll.current = rememberGuidePosition(topRef.current);
      navigationIntent.current = "start";
      setEntryId(id);
    } else {
      navigationIntent.current = "list";
      setEntryId(null);
    }
  };
  const menuOpener = useRef<HTMLElement | null>(null);
  const toggleMenu = (event: React.MouseEvent<HTMLButtonElement>) => {
    menuOpener.current = event.currentTarget;
    setQuery("");
    setMenu(true);
  };
  const navigation = (
    <>
      <button
        className={open ? "hb-icon-button nona-guest-back" : "hb-icon-button"}
        onClick={open ? () => go(null) : toggleMenu}
        aria-label={open ? t("guest.back") : t("guide.menu")}
      >
        {open ? <ArrowLeft size={20} /> : <Menu size={20} />}
        {open && <span>{t("common.back")}</span>}
      </button>
      <div className="hb-top-actions">
        {helpSlot}
        <button className="hb-icon-button" onClick={toggleMenu} aria-label={t("guide.search")}>
          <Search size={19} />
        </button>
        <LanguageSelect compact />
      </div>
    </>
  );
  const entries = open ? sectionEntries(open) : [];
  const selected = entries.find((item) => item.id === entryId);
  const isArrival = !!open && sectionKind(open.key) === "arrival";
  const askArrival =
    onAskArrival ?? (conciergeSlug ? () => setArrivalRequest((n) => n + 1) : undefined);
  const matchingSections = [
    ...shortcuts.map((x) => x.section),
    ...more,
    ...(serviceSection ? [serviceSection] : []),
    ...sections.filter((s) => sectionKind(s.key) === "welcome"),
  ].filter((section) =>
    `${section.title} ${(section.content.items ?? []).map((item) => `${item.label} ${item.text}`).join(" ")} ${sectionEntries(
      section,
    )
      .map((entry) => `${entry.title} ${entry.text}`)
      .join(" ")}`
      .toLocaleLowerCase(locale)
      .includes(query.trim().toLocaleLowerCase(locale)),
  );
  return (
    <div className="hb-guide" ref={topRef}>
      {open ? (
        <>
          {!selected && <header className="hb-guide-header">{navigation}</header>}
          {selected ? (
            <EntryDetail
              allowPhone={!demoPage}
              section={open}
              entry={selected}
              location={guide.subtitle}
              onBack={() => selectEntry(null)}
            />
          ) : (
            <div className="hb-guide-body hb-section-page">
              <div className="hb-list-heading">
                <h1 className="hb-page-title" tabIndex={-1}>
                  {cleanTitle(open.title)}{" "}
                  {timeHint(open) && <span className="text-primary"> · {timeHint(open)}</span>}
                </h1>
              </div>
              {isArrival && (address || askArrival) && (
                <div className="mb-4 flex flex-wrap gap-2">
                  {address && !demoPage && (
                    <a
                      className="hb-button hb-button-light"
                      target="_blank"
                      rel="noreferrer"
                      href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`}
                    >
                      <MapPin size={16} />
                      {t("guest.route")}
                    </a>
                  )}
                  {askArrival && (
                    <button type="button" className="hb-button" onClick={askArrival}>
                      <MessageCircle size={16} />
                      {t("guest.askArrival")}
                    </button>
                  )}
                </div>
              )}
              {!open.translations?.some((item) => item.locale === locale && !item.isStale) &&
              locale !== guide.originalLocale &&
              open.content.items?.length ? (
                <p className="mb-3 text-sm text-muted-foreground">
                  {
                    {
                      fr: "Texte original de l’hôte",
                      en: "Original host text",
                      es: "Texto original del anfitrión",
                      de: "Originaltext des Gastgebers",
                      it: "Testo originale dell’host",
                      pt: "Texto original do anfitrião",
                    }[locale]
                  }
                  {Object.hasOwn(LOCALE_NAMES, guide.originalLocale) &&
                    ` · ${LOCALE_NAMES[guide.originalLocale as keyof typeof LOCALE_NAMES]}`}
                </p>
              ) : null}
              {["wifi", "arrival"].includes(sectionKind(open.key)) && privateLink}
              <div className="hb-section-content">
                {sectionKind(open.key) === "places" || sectionKind(open.key) === "activities" ? (
                  <EntryList
                    key={open.key}
                    entries={entries}
                    section={open}
                    onSelect={selectEntry}
                    category={entryCategory}
                    onCategoryChange={setEntryCategory}
                  />
                ) : (
                  <div
                    className={
                      open.media?.length &&
                      ["wifi", "arrival", "departure", "house", "rules", "amenities"].includes(
                        sectionKind(open.key),
                      )
                        ? "hb-section-detail-layout"
                        : undefined
                    }
                  >
                    <div className="hb-section-information">
                      {importPreview &&
                      sectionKind(open.key) !== "services" &&
                      !open.content.items?.length ? (
                        <p className="rounded-xl bg-muted p-4">
                          {locale === "fr"
                            ? "À compléter dans ton livret après l’import."
                            : "Add this to your guide after importing."}
                        </p>
                      ) : sectionKind(open.key) === "wifi" ? (
                        <WifiTemplate
                          items={open.content.items ?? []}
                          t={t}
                          copied={copied}
                          onCopy={() => setCopied(true)}
                          qrItems={
                            showWifiQr
                              ? guide.sections.find((section) => section.key === open.key)?.content
                                  .items
                              : undefined
                          }
                        />
                      ) : sectionKind(open.key) === "arrival" ? (
                        <>
                          <ArrivalTemplate items={open.content.items ?? []} t={t} />
                        </>
                      ) : ["house", "rules", "amenities"].includes(sectionKind(open.key)) ? (
                        <HouseTemplate items={open.content.items ?? []} />
                      ) : sectionKind(open.key) === "departure" ? (
                        <>
                          <DepartureTemplate
                            items={open.content.items ?? []}
                            onFeedback={onFeedback}
                            t={t}
                          />
                          {guestReview}
                        </>
                      ) : sectionKind(open.key) === "services" ? (
                        <>
                          <GenericTemplate items={open.content.items ?? []} />
                          <ServiceList
                            services={guide.services ?? []}
                            onRequest={onRequest}
                            t={t}
                          />
                        </>
                      ) : (
                        <GenericTemplate items={open.content.items ?? []} />
                      )}
                      {!demoPage && sectionKind(open.key) === "contact" && (
                        <ContactButtons section={open} t={t} />
                      )}
                    </div>
                    {(sectionKind(open.key) !== "services" || !guide.services?.length) && (
                      <SectionMedia
                        section={open}
                        wide={
                          !["wifi", "arrival", "departure", "house", "rules", "amenities"].includes(
                            sectionKind(open.key),
                          )
                        }
                      />
                    )}
                  </div>
                )}{" "}
              </div>
              <div className="hb-quick-contact">
                {sectionKind(open.key) !== "contact" && contact && (
                  <button className="hb-button hb-button-light" onClick={() => go(contact.key)}>
                    <Phone size={16} />
                    {t("section.contact")}
                  </button>
                )}
                {(!contact || sectionKind(open.key) === "contact") &&
                  guide.messagingEnabled &&
                  onMessage && (
                    <button className="hb-button hb-button-light" onClick={onMessage}>
                      <MessageCircle size={16} />
                      {t("guest.sendMessage")}
                    </button>
                  )}
                {!isArrival && address && !demoPage && (
                  <a
                    className="hb-button hb-button-light"
                    target="_blank"
                    rel="noreferrer"
                    href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`}
                  >
                    <MapPin size={16} />
                    {t("guest.route")}
                  </a>
                )}
              </div>
            </div>
          )}
        </>
      ) : (
        <>
          <header className="nona-guide-topbar">
            <button className="nona-brand-home" onClick={() => go(null)} aria-label="NONA">
              <NonaWordmark />
            </button>
            <nav className="nona-guide-navigation" aria-label={guide.name}>
              <button aria-current="page" onClick={() => go(null)}>
                {visual.home}
              </button>
              {serviceSection && (
                <button onClick={() => go(serviceSection.key)}>{visual.services}</button>
              )}
              {sections.some((section) => sectionKind(section.key) === "places") && (
                <button
                  onClick={() =>
                    go(sections.find((section) => sectionKind(section.key) === "places")!.key)
                  }
                >
                  {visual.nearby}
                </button>
              )}
            </nav>
            <div className="nona-guide-top-actions">
              {helpSlot}
              {(contact || (guide.messagingEnabled && onMessage)) && (
                <button
                  className="nona-contact-button"
                  aria-label={t("section.contact")}
                  onClick={() => (contact ? go(contact.key) : onMessage?.())}
                >
                  <Mail size={18} />
                  {t("section.contact")}
                </button>
              )}
              <button
                className="hb-icon-button nona-mobile-menu"
                onClick={toggleMenu}
                aria-label={t("guide.menu")}
              >
                <Menu size={25} />
              </button>
            </div>
          </header>
          <div className="nona-property-layout">
            <section className="nona-property-intro">
              <div className="nona-property-heading">
                <h1 tabIndex={-1}>{displayName ?? guide.name}</h1>
                {(guide.subtitle || address) && (
                  <p>
                    <MapPin size={17} />
                    {guide.subtitle || address}
                  </p>
                )}
              </div>
              {shortcuts.length > 0 && (
                <nav className="nona-guest-shortcuts" aria-label={ux.quickAccess}>
                  {shortcuts.map(({ section, Icon }) => (
                    <button
                      key={section.key}
                      data-guide-target={`shortcut:${section.key}`}
                      onClick={() => go(section.key)}
                    >
                      <Icon size={17} aria-hidden="true" />
                      {cleanTitle(section.title)}
                      {timeHint(section) && <strong>{timeHint(section)}</strong>}
                    </button>
                  ))}
                </nav>
              )}
              {privateLink}
              <div className="nona-property-visual">
                <section
                  className={`hb-cover nona-property-cover ${cover ? "hb-cover-photo" : "hb-cover-empty"}`}
                >
                  {activePhoto && (
                    <img
                      src={activePhoto}
                      alt={hasPropertyPhotos ? guide.name : t("media.ambience")}
                      className="hb-cover-image"
                      fetchPriority="high"
                    />
                  )}
                  {(demoPage || !hasPropertyPhotos) && !importPreview && (
                    <p className="hb-ambience-label">{t("media.ambience")}</p>
                  )}
                  {photos.length > 1 && (
                    <button
                      className="nona-photo-button"
                      onClick={() => setHeroIndex((index) => (index + 1) % photos.length)}
                      aria-label={visual.next}
                    >
                      <ImageIcon size={16} />
                      {visual.photos}
                      <span className="sr-only">
                        {" "}
                        {(heroIndex % photos.length) + 1}/{photos.length}
                      </span>
                    </button>
                  )}
                </section>
                {photos.length > 1 && (
                  <div className="nona-photo-navigation" aria-label={visual.photos}>
                    <button
                      className="nona-gallery-arrow"
                      onClick={() =>
                        setHeroIndex((index) => (index + photos.length - 1) % photos.length)
                      }
                      aria-label={visual.previous}
                    >
                      <ChevronLeft />
                    </button>
                    <div className="nona-photo-thumbnails">
                      {photos.map((photo, index) => (
                        <button
                          key={photo}
                          aria-label={`${visual.photos} ${index + 1}`}
                          aria-pressed={heroIndex % photos.length === index}
                          onClick={() => setHeroIndex(index)}
                        >
                          <img src={photo} alt="" loading="lazy" />
                        </button>
                      ))}
                    </div>
                    <button
                      className="nona-gallery-arrow"
                      onClick={() => setHeroIndex((index) => (index + 1) % photos.length)}
                      aria-label={visual.next}
                    >
                      <ChevronRight />
                    </button>
                  </div>
                )}
              </div>
            </section>
            <div className="hb-guide-body hb-index">
              <div className="hb-index-content">
                <PresentationVideo video={resolvePropertyMedia(sections).video} />

                {more.length > 0 && (
                  <section className="nona-guide-topics">
                    <h2>{t("guide.allInfo")}</h2>
                    <div className="hb-section-grid">
                      {more.map((section) => (
                        <SectionCard
                          key={section.key}
                          section={section}
                          onClick={() => go(section.key)}
                        />
                      ))}
                    </div>
                  </section>
                )}
                {serviceSection && (
                  <section className="nona-home-services" aria-label={t("section.services")}>
                    <div className="nona-services-heading">
                      <h2>{visual.additionalServices}</h2>
                      <button onClick={() => go(serviceSection.key)}>
                        {visual.all}
                        <ChevronRight size={16} />
                      </button>
                    </div>
                    {(guide.services?.length ?? 0) > 0 ? (
                      <ServiceList
                        services={guide.services ?? []}
                        onRequest={onRequest}
                        t={t}
                        rail
                        discovery
                        onDiscover={onRequest ?? (() => go(serviceSection.key))}
                        actionLabel={visual.discover}
                      />
                    ) : (
                      <button className="hb-button" onClick={() => go(serviceSection.key)}>
                        {t("guide.servicesExplore")}
                        <ArrowRight size={17} />
                      </button>
                    )}
                  </section>
                )}
                {sections
                  .find((section) => sectionKind(section.key) === "welcome")
                  ?.content.items?.some((item) => item.text) && (
                  <details className="hb-welcome-info">
                    <summary>{t("section.welcome")}</summary>
                    <GenericTemplate
                      items={
                        sections.find((section) => sectionKind(section.key) === "welcome")?.content
                          .items ?? []
                      }
                    />
                  </details>
                )}
                {hasPropertyGallery && (
                  <details className="hb-home-media">
                    <summary>{t("media.heading")}</summary>
                    <PropertyMediaGallery sections={sections} includeVideo={false} />
                  </details>
                )}
                {!sections.length && <p className="hb-empty">{t("guest.empty")}</p>}
                {!sections.some((s) => sectionKind(s.key) === "departure") && (
                  <>
                    {guestReview}
                    {onFeedback && (
                      <button className="hb-button hb-button-light" onClick={onFeedback}>
                        {t("guest.privateFeedback")}
                      </button>
                    )}
                  </>
                )}
                <p className="hb-signature">NONA · {t("guest.noInstall")}</p>
              </div>
            </div>
          </div>
        </>
      )}
      {conciergeSlug && (
        <Suspense fallback={null}>
          <NonaConcierge
            launcherHost={launcherHost}
            key={conciergeSlug}
            guide={guide}
            slug={conciergeSlug}
            arrivalRequest={arrivalRequest}
            {...(guide.messagingEnabled && onMessage
              ? { onContact: onMessage }
              : contact
                ? { onContact: () => go(contact.key) }
                : {})}
          />
        </Suspense>
      )}
      <Dialog open={menu} onOpenChange={setMenu}>
        <DialogContent
          className="hb-guide hb-guide-menu"
          aria-describedby={undefined}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            if (menuOpener.current?.isConnected) menuOpener.current.focus({ preventScroll: true });
            menuOpener.current = null;
          }}
        >
          <DialogTitle>
            {
              {
                fr: "Mon séjour",
                en: "My stay",
                es: "Mi estancia",
                de: "Mein Aufenthalt",
                it: "Il mio soggiorno",
                pt: "A minha estadia",
              }[locale]
            }
          </DialogTitle>
          <LanguageSelect compact />
          <label className="hb-search">
            <Search size={20} />
            <input
              autoComplete="off"
              aria-label={t("guide.search")}
              placeholder={t("guide.search")}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          <div className="hb-menu-results">
            {matchingSections.map((section) => (
              <button
                key={section.key}
                onClick={() => {
                  menuOpener.current = null;
                  go(section.key);
                }}
              >
                {cleanTitle(section.title)}
                <ArrowRight size={18} />
              </button>
            ))}
            {matchingSections.length === 0 && (
              <div className="hb-menu-empty">
                <p role="status">{ux.emptyGuideSearch}</p>
                {query && (
                  <button className="hb-button hb-button-light" onClick={() => setQuery("")}>
                    {ux.resetSearch}
                  </button>
                )}
              </div>
            )}
            {!query && offlineAction}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function SectionCard({ section, onClick }: { section: PublicSection; onClick: () => void }) {
  const kind = sectionKind(section.key);
  const icons: Record<string, typeof Wifi> = {
    arrival: CalendarDays,
    wifi: Wifi,
    departure: Luggage,
    house: House,
    places: Compass,
    contact: Phone,
    parking: Car,
    pool: Waves,
    climate: Snowflake,
    amenities: Coffee,
    rules: ClipboardList,
  };
  const Icon = icons[kind] ?? BookOpen;
  const title = cleanTitle(section.title);
  return (
    <button
      className={`hb-section-card hb-tone-${sectionTone(section.key)} `}
      data-guide-target={`section:${section.key}`}
      onClick={onClick}
    >
      <Icon className="nona-section-icon" strokeWidth={1.8} aria-hidden="true" />
      <span className="hb-section-card-label">{title}</span>
      <span className="hb-card-arrow">
        <ArrowRight size={16} />
      </span>
    </button>
  );
}

function EntryList({
  entries,
  section,
  onSelect,
  category,
  onCategoryChange,
}: {
  entries: GuideEntry[];
  section: PublicSection;
  onSelect: (id: string) => void;
  category: string | null;
  onCategoryChange: (category: string | null) => void;
}) {
  const { t } = useI18n();
  const categories = [
    ...new Set(entries.flatMap((entry) => (entry.category ? [entry.category] : []))),
  ];
  return (
    <>
      {categories.length > 0 && (
        <div className="hb-filters">
          <button aria-pressed={category === null} onClick={() => onCategoryChange(null)}>
            {t("guide.all")}
          </button>
          {categories.map((value) => (
            <button
              key={value}
              aria-pressed={category === value}
              onClick={() => onCategoryChange(value)}
            >
              {value}
            </button>
          ))}
        </div>
      )}
      <div className="hb-entry-grid">
        {entries
          .filter((entry) => !category || entry.category === category)
          .map((entry) => {
            const photo = entry.mediaIds?.flatMap(
              (id) =>
                section.media?.filter(
                  (item) => item.id === id && item.type === "image" && item.url,
                ) ?? [],
            )[0];
            return (
              <article
                className={`hb-entry-card ${photo ? "hb-entry-illustrated" : ""}`}
                key={entry.id}
              >
                <button
                  className="hb-entry-open"
                  data-guide-target={`entry:${entry.id}`}
                  onClick={() => onSelect(entry.id)}
                >
                  {photo?.url && <img src={photo.url} alt="" loading="lazy" />}
                  <span className="hb-entry-title">{entry.title}</span>
                  {entry.category && <span className="hb-entry-meta">{entry.category}</span>}
                  {!photo && <span className="hb-entry-summary">{entry.text}</span>}
                </button>
                <SaveEntry sectionId={section.id} entryId={entry.id} />
              </article>
            );
          })}
      </div>
      <SectionMedia
        section={{
          ...section,
          media: (section.media ?? []).filter(
            (item) => !entries.some((entry) => entry.mediaIds?.includes(item.id)),
          ),
        }}
      />
    </>
  );
}

function EntryDetail({
  allowPhone,
  section,
  entry,
  location,
  onBack,
}: {
  section: PublicSection;
  allowPhone: boolean;
  entry: GuideEntry;
  location: string | undefined;
  onBack: () => void;
}) {
  const { t } = useI18n();
  const media = [...new Set(entry.mediaIds ?? [])].flatMap(
    (id) => section.media?.filter((item) => item.id === id) ?? [],
  );
  const cover = media.find((item) => item.type === "image" && item.url);
  const mapUrl =
    safeWebUrl(entry.mapUrl) ||
    (entry.address
      ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(entry.address)}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([entry.title, location].filter(Boolean).join(" "))}`);
  return (
    <article className="hb-entry-detail">
      {cover?.url && (
        <img className="hb-detail-cover" src={cover.url} alt={cover.altText || entry.title} />
      )}
      <div className="hb-detail-controls">
        <button
          className="hb-icon-button nona-guest-back"
          onClick={onBack}
          aria-label={t("common.back")}
        >
          <ArrowLeft size={20} />
          <span>{t("common.back")}</span>
        </button>
        <SaveEntry sectionId={section.id} entryId={entry.id} />
      </div>
      <div className="hb-detail-panel">
        <h1 className="hb-page-title" tabIndex={-1}>
          {entry.title}
        </h1>
        {entry.category && <p className="hb-entry-meta">{entry.category}</p>}
        {entry.address && (
          <p className="hb-entry-meta">
            <MapPin size={16} />
            {entry.address}
          </p>
        )}
        {allowPhone && entry.phone && (
          <a
            className="hb-button hb-button-light"
            href={`tel:${entry.phone.replace(/[^+\d]/g, "")}`}
          >
            <Phone size={18} />
            {t("guest.call")}
          </a>
        )}
        <p className="hb-detail-description">{entry.text}</p>
        <div className="hb-detail-gallery">
          <SectionMedia section={{ ...section, media }} />
        </div>
        {mapUrl && (
          <a href={mapUrl} target="_blank" rel="noreferrer" className="hb-button">
            <MapPin size={18} />
            {t(entry.mapUrl || entry.address ? "guest.route" : "guest.findPlace")}
          </a>
        )}
      </div>
    </article>
  );
}

function SaveEntry({ sectionId, entryId }: { sectionId: string; entryId: string }) {
  const { t } = useI18n();
  const [saved, setSaved] = useState(false);
  const savedKey = `hostbuddy.saved-place.${sectionId}.${entryId}`;
  useEffect(() => {
    try {
      setSaved(window.localStorage.getItem(savedKey) === "true");
    } catch {
      /* Private browsing keeps the choice in memory. */
    }
  }, [savedKey]);
  const toggleSaved = () => {
    const next = !saved;
    setSaved(next);
    try {
      window.localStorage.setItem(savedKey, String(next));
    } catch {
      /* The guide still works without browser storage. */
    }
  };
  return (
    <button
      className="hb-save-entry hb-icon-button"
      aria-label={t("guide.save")}
      aria-pressed={saved}
      onClick={toggleSaved}
    >
      {saved ? <Check size={20} /> : <Bookmark size={20} />}
    </button>
  );
}
