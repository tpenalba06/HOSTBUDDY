import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import type { PublicGuide, PublicSection } from "@/lib/data/public-guide.functions";
vi.mock("@/lib/i18n", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/i18n")>()),
  useI18n: () => ({ locale: "fr", t: (key: string) => key }),
}));
vi.mock("@/components/i18n/LanguageSelect", () => ({ LanguageSelect: () => null }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: new Proxy(
    {},
    {
      get() {
        throw new Error("Guide presentation must not access Supabase");
      },
    },
  ),
}));
import { GuideView } from "./GuideView";
import { guideCover, localizedSections, sectionEntries } from "./guide-model";
import { toPublicSections } from "./guide-adapters";
import type { GuideSection, SectionMedia } from "@/lib/data/properties";

const section: PublicSection = {
  id: "wifi",
  key: "wifi",
  title: "Wi-Fi",
  content: { items: [{ label: "Wi-Fi", text: "Réseau Maison / mot de passe secret" }] },
};
const guide: PublicGuide = {
  id: "real-property",
  name: "Maison réelle",
  originalLocale: "fr",
  sections: [section],
};
describe("shared guest guide compatibility", () => {
  it("names the host language only when showing untranslated content", () => {
    const fallback = renderToStaticMarkup(
      <GuideView guide={{ ...guide, originalLocale: "de" }} sectionKey="wifi" />,
    );
    expect(fallback).toContain("Texte original de l’hôte · Deutsch");
    expect(renderToStaticMarkup(<GuideView guide={guide} sectionKey="wifi" />)).not.toContain(
      "Texte original de l’hôte",
    );
  });
  it("renders clearly identified HostBuddy ambience without fabricating property facts", () => {
    const html = renderToStaticMarkup(<GuideView guide={guide} />);
    expect(html).toContain("Maison réelle");
    expect(html).toContain("media.ambience");
    expect(html).toContain('data-guide-target="shortcut:wifi"');
    expect(html).not.toContain("/hostbuddy-media/wifi.webp");
    expect(html).not.toMatch(/Villa Mare|soleil2026|breakfast|arrival.jpg|spa.jpg/);
    expect(guideCover(guide)).toBe("/hostbuddy-media/apartment.webp");
  });
  it("keeps a legacy combined Wi-Fi value intact without fabricating a separate password", () => {
    const html = renderToStaticMarkup(<GuideView guide={guide} sectionKey="wifi" />);
    expect(html).toContain("Réseau Maison / mot de passe secret");
    expect(html).not.toContain("guest.wifiPassword");
    expect(html).toContain("guest.copy");
  });
  it("offers a QR only on the opted-in surface and does not pre-render the QR image", () => {
    const wifi = {
      ...guide,
      sections: [
        {
          ...section,
          content: { items: [{ label: "Wi-Fi", text: "SSID: Maison\nMot de passe: synthetic" }] },
        },
      ],
    };
    const publicView = renderToStaticMarkup(<GuideView guide={wifi} sectionKey="wifi" />);
    const preview = renderToStaticMarkup(<GuideView guide={wifi} sectionKey="wifi" showWifiQr />);
    expect(publicView).not.toContain("guest.showWifiQr");
    expect(preview).toContain("guest.showWifiQr");
    expect(preview).not.toContain("data:image/png");
  });
  it("numbers only configured arrival steps and keeps help ahead of their content", () => {
    const arrival = {
      ...guide,
      sections: [
        {
          ...section,
          key: "arrival",
          content: {
            items: [
              { label: "Empty preset", text: " " },
              { label: "Entrance", text: "Blue door" },
              { label: "Keys", text: "Ask the host" },
            ],
          },
        },
      ],
    };
    const html = renderToStaticMarkup(
      <GuideView guide={arrival} sectionKey="arrival" onAskArrival={() => {}} />,
    );
    expect(html).not.toContain("Empty preset");
    expect(html).toMatch(/1\. .*Entrance/);
    expect(html).toMatch(/2\. .*Keys/);
    expect(html.indexOf("guest.askArrival")).toBeLessThan(html.indexOf("Blue door"));
  });
  it("preserves the original Wi-Fi information when only the password can be normalized", () => {
    const text = "Wi-Fi : RECETTE_FINAL ; mot de passe SYNTHETIQUE_2026.";
    const combined = {
      ...guide,
      sections: [{ ...section, content: { items: [{ label: "Wi-Fi", text }] } }],
    };
    const html = renderToStaticMarkup(<GuideView guide={combined} sectionKey="wifi" />);
    expect(html).toContain(text);
    expect(html).toContain("guest.wifiPassword");
  });
  it("preserves custom sections, their full text, video and captions", () => {
    const custom: PublicSection = {
      id: "custom",
      key: "custom-owner",
      title: "Informations particulières",
      content: { items: [{ label: "Consigne", text: "Texte existant intégral" }] },
      media: [
        {
          id: "v",
          type: "video",
          path: "org/property/v",
          url: "https://media.example/video",
          mimeType: "video/mp4",
          sortOrder: 0,
        },
      ],
    };
    const html = renderToStaticMarkup(
      <GuideView guide={{ ...guide, sections: [custom] }} sectionKey={custom.key} />,
    );
    expect(html).toContain("Texte existant intégral");
    expect(html).toContain("<video");
    expect(html).toContain("controls");
  });
  it("retains rich entries and legacy text while rejecting unsafe action URLs", () => {
    const places: PublicSection = {
      id: "p",
      key: "places",
      title: "Adresses",
      content: {
        items: [{ label: "Adresse existante", text: "Description existante" }],
        entries: [
          {
            title: "Adresse ajoutée",
            text: "Nouveau contenu",
            mapUrl: "javascript:alert(1)",
            mediaIds: ["photo", "123"],
          },
        ],
      },
    };
    const entries = sectionEntries(places);
    expect(entries.map((item) => item.title)).toEqual(["Adresse ajoutée", "Adresse existante"]);
    expect(entries[0]?.mapUrl).toBeUndefined();
    expect(entries[0]?.mediaIds).toEqual(["photo", "123"]);
  });
  it("uses valid translations and falls back to original content when stale", () => {
    const translated = {
      ...section,
      translations: [
        {
          locale: "en",
          title: "Wi-Fi English",
          content: { items: [{ label: "Network", text: "Original network" }] },
          sourceType: "human" as const,
          isStale: false,
        },
      ],
    };
    expect(localizedSections({ ...guide, sections: [translated] }, "en")[0]?.title).toBe(
      "Wi-Fi English",
    );
    translated.translations[0]!.isStale = true;
    expect(localizedSections({ ...guide, sections: [translated] }, "en")[0]?.title).toBe("Wi-Fi");
  });
  it("localizes system labels while preserving custom titles and authored content", () => {
    const translate = (key: string) => (key === "section.wifi" ? "Wireless network" : key);
    const custom = { ...section, key: "custom-123", title: "Notre histoire" };
    const result = localizedSections({ ...guide, sections: [section, custom] }, "en", translate);
    expect(result[0]?.title).toBe("Wireless network");
    expect(result[0]?.content).toEqual(section.content);
    expect(result[1]?.title).toBe("Notre histoire");
  });
  it("keeps real service requests and original textual content without stock photographs", () => {
    const serviceGuide = {
      ...guide,
      sections: [
        {
          ...section,
          key: "services",
          title: "Services",
          content: { items: [{ label: "Conditions", text: "Sur réservation" }] },
        },
      ],
      services: [
        {
          id: "s",
          name: "Petit déjeuner réel",
          description: "Description réelle",
          price: 20,
          pricingType: "fixed" as const,
        },
      ],
    };
    const html = renderToStaticMarkup(
      <GuideView guide={serviceGuide} sectionKey="services" onRequest={() => {}} />,
    );
    expect(html).toContain("Petit déjeuner réel");
    expect(html).toContain("Sur réservation");
    expect(html).toContain("guest.request");
    expect(html).not.toContain("<img");
  });
  it("adapts isolated previews without hiding custom sections or leaking invisible sections", () => {
    const raw = [
      {
        id: "b",
        section_key: "custom-b",
        title: "Custom",
        sort_order: 2,
        is_visible: true,
        content: { items: [{ label: "", text: "Conservé" }] },
      },
      {
        id: "a",
        section_key: "wifi",
        title: "Wi-Fi",
        sort_order: 1,
        is_visible: true,
        content: section.content,
      },
      {
        id: "hidden",
        section_key: "contact",
        title: "Privé",
        sort_order: 0,
        is_visible: false,
        content: { items: [] },
      },
    ] as GuideSection[];
    const media = [
      {
        id: "m",
        section_id: "b",
        media_type: "image",
        storage_path: "blob:local-demo",
        sort_order: 0,
        mime_type: "image/jpeg",
        caption: "Légende",
        alt_text: "Image locale",
      },
    ] as SectionMedia[];
    const converted = toPublicSections(raw, media);
    expect(converted.map((item) => item.key)).toEqual(["wifi", "custom-b"]);
    expect(converted[1]?.media?.[0]?.caption).toBe("Légende");
    expect(raw[0]?.id).toBe("b");
  });
});

describe("presentation video placement", () => {
  const welcome: PublicSection = { id: "welcome", key: "welcome", title: "Welcome", content: {} };
  const services: PublicSection = {
    id: "services",
    key: "services",
    title: "Services",
    content: {},
  };
  const video: NonNullable<PublicSection["media"]>[number] = {
    id: "intro",
    path: "intro.mp4",
    url: "https://media.example/intro.mp4",
    type: "video",
    mimeType: "video/mp4",
    sortOrder: 0,
    processingStatus: "ready",
  };
  it("adds no empty video block to existing guides without video", () => {
    const html = renderToStaticMarkup(
      <GuideView guide={{ ...guide, sections: [welcome, services, section] }} />,
    );
    expect(html).not.toContain("hb-presentation-video");
    expect(html).not.toContain("<video");
  });
  it("renders the main video once, after the hero and before full-width services", () => {
    const html = renderToStaticMarkup(
      <GuideView
        guide={{ ...guide, sections: [{ ...welcome, media: [video] }, services, section] }}
      />,
    );
    expect(html.indexOf("hb-cover")).toBeLessThan(html.indexOf("hb-presentation-video"));
    expect(html.indexOf("hb-presentation-video")).toBeLessThan(html.indexOf("nona-home-services"));
    expect(html.indexOf("hb-section-grid")).toBeLessThan(html.indexOf("nona-home-services"));
    expect(html.match(/<video/g)).toHaveLength(1);
    expect(html).toContain("playsInline");
    expect(html).not.toContain("autoPlay");
  });
  it("explicit removal hides legacy alternative videos too", () => {
    const html = renderToStaticMarkup(
      <GuideView
        guide={{
          ...guide,
          sections: [
            {
              ...welcome,
              content: { propertyMedia: { version: 1, presentationVideoId: null } },
              media: [video],
            },
            services,
          ],
        }}
      />,
    );
    expect(html).not.toContain("<video");
    expect(html).not.toContain("hb-home-media");
  });
});
