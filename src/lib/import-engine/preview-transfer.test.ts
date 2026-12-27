import { describe, it, expect, vi, afterEach } from "vitest";
import { keepPreview, readPreview, forgetPreview, reviewPreview } from "./preview-transfer";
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
  it("does not navigate on storage denial", () => {
    vi.stubGlobal("sessionStorage", null);
    expect(keepPreview({ name: "Example" })).toBe(false);
    expect(readPreview()).toBeNull();
  });
});
