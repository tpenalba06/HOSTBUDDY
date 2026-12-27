import { DEMO_PRICES } from "@/components/guest/villaMare";
import { DemoServiceBooking } from "@/components/demo/DemoServiceBooking";
import { readBookingConfig } from "@/lib/service-booking";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { GuideView } from "@/components/guest/GuideView";
import { createVillaMare, demoGuide } from "@/components/demo/villa-mare-fixture";
import { LOCALES, useI18n, type Locale } from "@/lib/i18n";

import { publicPreviewSchema, type PublicImportPreview } from "@/lib/import-engine/public-preview";
import { smartFillCover, smartFillSections } from "@/components/guest/smart-fill";
import type { PublicSection } from "@/lib/data/public-guide.functions";
import type { GuideViewData } from "@/components/guest/guide-model";
import { photoRoleLabels, photoSectionKeys } from "@/lib/import-engine/photo-roles";

export const Route = createFileRoute("/phone-preview")({
  validateSearch: (search: Record<string, unknown>): { lang: Locale } => ({
    lang: LOCALES.includes(search["lang"] as Locale) ? (search["lang"] as Locale) : "fr",
  }),
  head: () => ({ meta: [{ title: "Villa Mare — NONA" }, { name: "robots", content: "noindex" }] }),
  component: PhonePreview,
});

function PhonePreview() {
  const { lang } = Route.useSearch();
  const { locale, setLocale, t } = useI18n();
  const initialized = useRef<Locale | null>(null);
  useEffect(() => {
    if (initialized.current !== lang) {
      initialized.current = lang;
      setLocale(lang);
    }
  }, [lang, setLocale]);
  const [preview, setPreview] = useState<PublicImportPreview | null>(null);
  const [photos, setPhotos] = useState<string[]>([]);
  useEffect(() => {
    const receive = (event: MessageEvent) => {
      if (
        event.origin !== window.location.origin ||
        event.source !== window.parent ||
        event.data?.type !== "nona-import-preview"
      )
        return;
      const result = publicPreviewSchema.nullable().safeParse(event.data.preview);
      if (result.success) {
        setPreview(result.data);
        const prefix = `blob:${window.location.origin}/`;
        const urls: unknown = event.data.photos;
        setPhotos(
          result.data && Array.isArray(urls)
            ? urls
                .filter((url): url is string => typeof url === "string" && url.startsWith(prefix))
                .slice(0, 6)
            : [],
        );
      }
    };
    window.addEventListener("message", receive);
    if (window.parent !== window)
      window.parent.postMessage("nona-phone-ready", window.location.origin);
    return () => window.removeEventListener("message", receive);
  }, []);
  return <PhoneGuide key={JSON.stringify(preview)} preview={preview} photos={photos} />;
}

function PhoneGuide({
  preview,
  photos,
}: {
  preview: PublicImportPreview | null;
  photos: string[];
}) {
  const { locale, t } = useI18n();
  const [serviceId, setServiceId] = useState<string | null>(null);
  const [failedPhotos, setFailedPhotos] = useState<string[]>([]);
  const fr = locale === "fr";
  const text = preview?.text;
  const items = (...values: (string | undefined)[]) =>
    [...new Set(values.flatMap((value) => value?.split("\n") ?? []).filter(Boolean))].map(
      (value) => ({ label: "", text: value }),
    );
  const amenityLabels = fr
    ? {
        kitchen: "Cuisine",
        laundry: "Lave-linge",
        parking: "Parking",
        climate: "Climatisation",
        heating: "Chauffage",
        television: "Télévision",
        pool: "Piscine",
      }
    : {
        kitchen: "Kitchen",
        laundry: "Washing machine",
        parking: "Parking",
        climate: "Air conditioning",
        heating: "Heating",
        television: "Television",
        pool: "Pool",
      };
  const ruleLabels = fr
    ? { noSmoking: "Logement non-fumeur", noParties: "Fêtes interdites" }
    : { noSmoking: "No smoking", noParties: "No parties" };
  const illustration = (key: string): NonNullable<PublicSection["media"]> => {
    const url = smartFillSections[key];
    return url
      ? [
          {
            id: `illustration-${key}`,
            type: "image",
            path: url,
            url,
            mimeType: "image/webp",
            sortOrder: 0,
            caption: fr ? "Image illustrative" : "Illustrative image",
            altText: fr ? "Image illustrative" : "Illustrative image",
          },
        ]
      : [];
  };
  const guide: GuideViewData = preview
    ? {
        id: "import-preview",
        name: preview.name ?? (fr ? "Votre logement" : "Your property"),
        originalLocale: locale,
        coverUrl: smartFillCover(preview.illustration),
        subtitle: preview.experimentalPublic
          ? fr
            ? "TEST · Données publiques à vérifier · Image illustrative"
            : "TEST · Public source details to review · Illustrative image"
          : fr
            ? "Image d’illustration · Informations à vérifier"
            : "Illustration · Details to review",
        sections: [
          ...(text?.description
            ? [
                {
                  id: "welcome",
                  key: "welcome",
                  title: t("section.welcome"),
                  content: { items: items(text.description) },
                },
              ]
            : []),
          {
            id: "arrival",
            key: "arrival",
            title: t("section.arrival"),
            media: illustration("arrival"),
            content: { items: items(text?.arrival ?? preview.arrival, text?.access) },
          },
          {
            id: "transport",
            key: "transport",
            title: fr ? "Transports" : "Transport",
            content: { items: items(text?.transport) },
          },
          {
            id: "wifi",
            key: "wifi",
            title: t("section.wifi"),
            content: {
              items: items(
                preview.wifiAvailable ? (fr ? "Wi-Fi disponible" : "Wi-Fi available") : undefined,
              ),
            },
            media: illustration("wifi"),
          },
          {
            id: "departure",
            key: "departure",
            title: t("section.departure"),
            media: illustration("departure"),
            content: { items: items(text?.departure ?? preview.departure, text?.trash) },
          },
          {
            id: "address",
            key: "address",
            title: fr ? "Adresse" : "Address",
            content: {
              items: items(
                text?.address ??
                  (preview.locality
                    ? `${fr ? "Localité indiquée par la source" : "Locality from source"} · ${preview.locality}`
                    : undefined),
              ),
            },
          },
          {
            id: "access",
            key: "access",
            title: fr ? "Accès et clés" : "Access and keys",
            content: { items: items(text?.access) },
          },
          {
            id: "house",
            key: "house",
            title: t("section.house"),
            content: {
              items: preview.capacity
                ? [
                    {
                      label: fr ? "Capacité" : "Capacity",
                      text: fr ? `${preview.capacity} voyageur(s)` : `${preview.capacity} guest(s)`,
                    },
                  ]
                : [],
            },
          },
          ...(preview.amenities?.length ||
          text?.equipment ||
          text?.kitchen ||
          text?.parking ||
          text?.pool ||
          text?.climate
            ? [
                {
                  id: "amenities",
                  key: "amenities",
                  title: t("section.amenities"),
                  content: {
                    items: items(
                      text?.equipment,
                      text?.kitchen,
                      text?.parking,
                      text?.pool,
                      text?.climate,
                      ...(preview.amenities ?? []).map((key) => amenityLabels[key]),
                    ),
                  },
                  media: illustration("house"),
                },
              ]
            : []),
          ...(preview.rules?.length || text?.rules
            ? [
                {
                  id: "rules",
                  key: "rules",
                  title: t("section.rules"),
                  content: {
                    items: [
                      ...items(text?.rules),
                      ...(preview.rules ?? []).map((key) => ({ label: "", text: ruleLabels[key] })),
                    ],
                  },
                },
              ]
            : []),
          ...(text?.recommendations
            ? [
                {
                  id: "local",
                  key: "local",
                  title: t("section.places"),
                  content: { items: items(text.recommendations) },
                },
              ]
            : []),
          ...(preview.places?.length
            ? [
                {
                  id: "places",
                  key: "places",
                  title: t("section.places"),
                  content: {
                    entries: preview.places.map((title, i) => ({
                      id: String(i),
                      title,
                      text: fr
                        ? "Recommandation issue du livret source"
                        : "Recommendation from the source guide",
                    })),
                  },
                },
              ]
            : []),
          {
            id: "provided-services",
            key: "provided-services",
            title: fr ? "Services mentionnés dans votre texte" : "Services mentioned in your text",
            content: { items: items(text?.services) },
          },
          {
            id: "emergency",
            key: "emergency",
            title: fr ? "Urgences" : "Emergency information",
            content: { items: items(text?.emergency) },
          },
          {
            id: "contact",
            key: "contact",
            title: t("section.contact"),
            content: { items: items(text?.contact) },
          },
          { id: "services", key: "services", title: t("section.services"), content: { items: [] } },
        ].filter(
          (section) =>
            section.key === "services" ||
            section.content.items?.length ||
            section.content.entries?.length,
        ),
      }
    : demoGuide(createVillaMare(locale));
  const importedPhotos = (preview?.sourcePhotos ?? []).filter(
    (photo) => !failedPhotos.includes(photo.url),
  );
  if (preview && importedPhotos.length && !photos.length) {
    for (const [index, photo] of importedPhotos.entries()) {
      const key = photoSectionKeys(photo.role).find(
        (key) => key === "welcome" || guide.sections.some((section) => section.key === key),
      )!;
      let section = guide.sections.find((section) => section.key === key);
      if (!section) {
        section = { id: "welcome", key: "welcome", title: t("section.welcome"), content: {} };
        guide.sections.unshift(section);
      }
      if (!section.media?.some((item) => item.id.startsWith("source-photo-"))) section.media = [];
      section.media!.push({
        id: `source-photo-${index}`,
        type: "image",
        mimeType: "image/*",
        path: photo.url,
        url: photo.url,
        sortOrder: index,
        caption: fr ? "Photo de l’annonce" : "Listing photo",
        altText: photoRoleLabels[photo.role][fr ? 0 : 1],
      });
    }
    const cover = importedPhotos.find((photo) => photo.role === "cover") ?? importedPhotos[0]!;
    const welcome = guide.sections.find((section) => section.key === "welcome")!;
    if (!welcome.media?.length)
      welcome.media = [
        {
          id: "source-photo-cover",
          type: "image",
          mimeType: "image/*",
          path: cover.url,
          url: cover.url,
          sortOrder: 0,
        },
      ];
    guide.coverUrl = cover.url;
    guide.subtitle =
      preview.sourcePhotoUse === "test-evaluation"
        ? fr
          ? "TEST · Photos de l’annonce · Droits à vérifier"
          : "TEST · Listing photos · Reuse rights to verify"
        : (preview.locality ?? (fr ? "Informations à vérifier" : "Details to review"));
  }
  if (preview && photos.length) {
    const welcome = guide.sections.find((section) => section.key === "welcome") ?? {
      id: "welcome",
      key: "welcome",
      title: t("section.welcome"),
      content: {},
    };
    const media = photos.map((url, index) => ({
      id: `owner-photo-${index}`,
      type: "image" as const,
      path: url,
      url,
      mimeType: "image/*",
      sortOrder: index,
      caption: fr ? "Photo fournie par le propriétaire" : "Owner-provided photo",
    }));
    guide.sections = [
      { ...welcome, media },
      ...guide.sections.filter((section) => section.key !== "welcome"),
    ];
    guide.coverUrl = photos[0]!;
    if (preview.locality) guide.subtitle = preview.locality;
    else delete guide.subtitle;
  }
  const labels = {
    fr: [
      "Petit-déjeuner",
      "Transfert",
      "Départ tardif",
      "Viennoiseries, jus et boisson chaude",
      "Par trajet",
      "Par réservation",
      "Classique",
      "Végétarien",
      "Gare → logement",
      "Logement → gare",
      "Jusqu’à midi",
      "Jusqu’à 13 h",
    ],
    en: [
      "Breakfast",
      "Transfer",
      "Late checkout",
      "Pastries, juice and a hot drink",
      "Per trip",
      "Per booking",
      "Classic",
      "Vegetarian",
      "Station → property",
      "Property → station",
      "Until noon",
      "Until 1 pm",
    ],
    es: [
      "Desayuno",
      "Traslado",
      "Salida tardía",
      "Bollería, zumo y bebida caliente",
      "Por trayecto",
      "Por reserva",
      "Clásico",
      "Vegetariano",
      "Estación → alojamiento",
      "Alojamiento → estación",
      "Hasta las 12",
      "Hasta las 13",
    ],
    de: [
      "Frühstück",
      "Transfer",
      "Später Check-out",
      "Gebäck, Saft und Heißgetränk",
      "Pro Fahrt",
      "Pro Buchung",
      "Klassisch",
      "Vegetarisch",
      "Bahnhof → Unterkunft",
      "Unterkunft → Bahnhof",
      "Bis 12 Uhr",
      "Bis 13 Uhr",
    ],
    it: [
      "Colazione",
      "Trasferimento",
      "Partenza tardiva",
      "Dolci, succo e bevanda calda",
      "Per tratta",
      "Per prenotazione",
      "Classica",
      "Vegetariana",
      "Stazione → alloggio",
      "Alloggio → stazione",
      "Fino alle 12",
      "Fino alle 13",
    ],
    pt: [
      "Pequeno-almoço",
      "Transfer",
      "Saída tardia",
      "Pastelaria, sumo e bebida quente",
      "Por viagem",
      "Por reserva",
      "Clássico",
      "Vegetariano",
      "Estação → alojamento",
      "Alojamento → estação",
      "Até às 12 h",
      "Até às 13 h",
    ],
  }[locale];
  guide.services = [
    [DEMO_PRICES.breakfast, "per_person", "/demo-guide/breakfast.webp"],
    [DEMO_PRICES.transfer, "fixed", "/hostbuddy-media/arrival.webp"],
    [DEMO_PRICES.late, "fixed", "/hostbuddy-media/departure.webp"],
  ].map(([price, pricingType, imagePath], i) => ({
    id: "demo-service-" + i,
    name: labels[i] + " · " + (fr ? "Démo" : "Demo"),
    description: labels[i + 3] + " · " + t("media.ambience"),
    price: Number(price),
    pricingType: pricingType as "fixed" | "per_person",
    imagePath: String(imagePath),
    bookingConfig: readBookingConfig({
      maxQuantity: i === 0 ? 10 : 1,
      requestDate: true,
      seller: "NONA · Démonstration",
      options: labels.slice(6 + i * 2, 8 + i * 2).map((label, j) => ({
        id: `11111111-1111-4111-8111-11111111111${j}`,
        label,
        priceCents: 0,
      })),
    }),
  }));
  return (
    <div
      className="nona-phone-document"
      onError={(event) => {
        const target = event.target;
        if (
          target instanceof HTMLImageElement &&
          importedPhotos.some((photo) => photo.url === target.src)
        )
          setFailedPhotos((previous) => [...new Set([...previous, target.src])]);
      }}
    >
      <div hidden={!!serviceId}>
        <GuideView
          key={preview ? JSON.stringify(preview) : "villa"}
          guide={guide}
          importPreview={!!preview}
          onRequest={(id) => {
            setServiceId(id);
            window.scrollTo(0, 0);
          }}
        />
      </div>
      <DemoServiceBooking
        guide={guide}
        serviceId={serviceId}
        onClose={() => setServiceId(null)}
        immediate
      />
    </div>
  );
}
