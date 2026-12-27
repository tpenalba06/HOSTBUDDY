import { describe, it, expect, vi, afterEach } from "vitest";
import {
  previewEditText,
  transferable,
  keepPreview,
  readPreview,
  forgetPreview,
  reviewPreview,
} from "./preview-transfer";
import { previewPastedDocument } from "./public-preview";
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
describe("temporary handoff", () => {
  it("keeps a reviewable public subset, expires and discards without creating a property", () => {
    const memory = new Map<string, string>();
    vi.stubGlobal("sessionStorage", {
      getItem: (key: string) => memory.get(key),
      setItem: (k: string, v: string) => memory.set(k, v),
      removeItem: (k: string) => memory.delete(k),
    });
    vi.useFakeTimers();
    const preview = previewPastedDocument(
      "Bienvenue à la Villa Azur, située au 12 rue des Oliviers à Nice. Arrivée à partir de 16 h. Le logement dispose d’une piscine. Départ avant 11 h.",
    );
    expect(
      keepPreview({
        ...preview,
        text: {
          ...preview.text,
          contact: "fake@example.invalid",
          access: "private data",
          description: "Mot de passe fictif",
        },
      }),
    ).toBe(true);
    const draft = readPreview()!;
    expect(JSON.stringify([...memory.values()])).not.toMatch(/fake|private data|fictif/);
    expect(draft.name).toBe("Villa Azur");
    const candidate = reviewPreview(draft);
    for (const [key, expected] of [
      ["arrival", "16"],
      ["departure", "11"],
      ["address", "Oliviers"],
    ]) {
      const field = candidate.fields.find((f) => f.key === key)!;
      expect(field.value).toContain(expected);
      expect(field.status).toBe("to_verify");
    }
    vi.advanceTimersByTime(1800000);
    expect(readPreview()).toBeNull();
    expect(memory.size).toBe(0);
    keepPreview(preview);
    forgetPreview();
    expect(readPreview()).toBeNull();
  });
  it("keeps public facts through editing and regeneration without duplicating hours", () => {
    const preview = transferable(
      previewPastedDocument(
        "Bienvenue à la Villa Azur, située au 12 rue des Oliviers à Nice.\nArrivée : 16h\nDépart : avant 10h\n3 voyageurs\nWi-Fi disponible\nContact : test@example.invalid\nBoîte à clés : 1234",
      ),
    );
    const candidate = reviewPreview(preview);
    expect(candidate.fields.find((f) => f.key === "capacity")?.value).toBe("3 personnes");
    const text = previewEditText(candidate);
    expect(text.match(/Arrivée/g)).toHaveLength(1);
    expect(text.match(/Départ/g)).toHaveLength(1);
    expect(text).not.toMatch(/1234|example.invalid/);
    expect(previewPastedDocument(text)).toMatchObject({
      name: "Villa Azur",
      capacity: 3,
      wifiAvailable: true,
      arrival: "16:00",
      departure: "10:00",
    });
  });
  it("labels structured times and retains places, amenities and rules", () => {
    const text = previewEditText(
      reviewPreview({
        arrival: "16:00",
        departure: "10:00",
        places: ["Place du Port"],
        amenities: ["pool"],
        rules: ["noSmoking"],
        locality: "Nice",
      }),
    );
    for (const fact of ["Nice", "Piscine", "Non-fumeur", "Place du Port"])
      expect(text).toContain(fact);
    expect(previewPastedDocument(text)).toMatchObject({ arrival: "16:00", departure: "10:00" });
  });
  it("does not navigate on storage denial", () => {
    vi.stubGlobal("sessionStorage", null);
    expect(keepPreview({ name: "Example" })).toBe(false);
    expect(readPreview()).toBeNull();
  });
});
