import { describe, expect, it } from "vitest";
import { publicGuideProjection } from "./public-guide-privacy";

describe("public guide confidentiality boundary", () => {
  it("keeps public facts but removes private sections, translations, photos and marked instructions", () => {
    const guide = {
      id: "p",
      sections: [
        { key: "wifi-a", content: { items: [{ label: "Réseau", text: "private-network" }] } },
        { key: "access", content: { items: [{ label: "Entrée", text: "private-location" }] } },
        {
          key: "arrival",
          title: "Arrivée",
          content: {
            items: [
              { label: "Horaire", text: "16 h" },
              { label: "Détail", text: "private-instruction", visibility: "private" },
              { label: "Mot de passe", text: "private-password" },
            ],
            propertyMedia: { photo: "private-photo" },
          },
          translations: [{ content: { text: "private-instruction" } }],
          media: [{ path: "private-photo" }],
        },
      ],
    };
    const output = publicGuideProjection(guide);
    expect(JSON.stringify(output)).not.toContain("private-");
    expect(output.sections).toHaveLength(1);
    expect(JSON.stringify(output)).toContain("16 h");
    expect(JSON.stringify(guide)).toContain("private-password");
  });
  it.each(["Mot de passe", "Password", "Contraseña", "Passwort", "Codice", "Senha"])(
    "blocks legacy %s labels",
    (label) => {
      expect(
        publicGuideProjection({
          items: [
            { label, text: "credential" },
            { label: "Adresse", text: "Nice" },
          ],
        }),
      ).toEqual({ items: [{ label: "Adresse", text: "Nice" }] });
    },
  );
  it("keeps arrival hours but excludes canonical access instructions and entire marked sections", () => {
    expect(
      publicGuideProjection({
        sections: [
          {
            key: "arrival",
            content: {
              items: [
                { fieldKey: "access", label: "Entrée", text: "Sous le pot rouge" },
                { label: "Clés et accès", text: "Près du portail" },
                { fieldKey: "arrival", label: "Heure", text: "16 h" },
              ],
            },
          },
          {
            key: "custom",
            title: "Note",
            content: { visibility: "private", text: "Consigne réservée" },
          },
        ],
      }),
    ).toEqual({
      sections: [
        {
          key: "arrival",
          content: { items: [{ fieldKey: "arrival", label: "Heure", text: "16 h" }] },
        },
      ],
    });
  });
});
