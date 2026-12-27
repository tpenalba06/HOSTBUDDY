import { expect, it, vi } from "vitest";

// Execute the handler with local network and storage fixtures. No provider calls.
vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => ({
    middleware() {
      return this;
    },
    inputValidator() {
      return this;
    },
    handler(fn: unknown) {
      return fn;
    },
  }),
}));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
vi.mock("./url-source.server", () => ({
  UA: "test",
  robotsAllows: async () => true,
  fetchAccessibleListingHtml: async () => ({
    html: "",
    resolvedUrl: new URL("https://example.invalid/"),
  }),
}));
vi.mock("./lodging-dom", () => ({ lodgingDom: () => ({}) }));
vi.mock("./html-document", () => ({ sunverGuestDocument: () => null }));
vi.mock("./photo-candidates", () => ({
  lodgingPhotoCandidates: () =>
    ["new", "present", "concurrent"].map((file) => ({
      role: "cover",
      url: "https://example.invalid/" + file,
    })),
}));
vi.mock("./safe-public-fetch", () => ({
  safePublicFetch: async () => ({
    response: new Response(null, { headers: { "content-type": "image/jpeg" } }),
    buffer: new Uint8Array(),
  }),
}));
import { importPropertyPhotos } from "./url-import.functions";
it("separates new media, existing files, concurrent duplicates and rejected references", async () => {
  const sourceUrl = "https://example.invalid/";
  const upload = vi.fn().mockResolvedValue({ error: null });
  const existing = vi
    .fn()
    .mockResolvedValueOnce({ data: null })
    .mockResolvedValueOnce({ data: { id: "present" } })
    .mockResolvedValueOnce({ data: null });
  const inserted = vi
    .fn()
    .mockResolvedValueOnce({ data: [{ id: "created" }] })
    .mockResolvedValueOnce({ data: [] });
  const supabase = {
    from: () => ({
      select() {
        return this;
      },
      eq() {
        return this;
      },
      single: async () => ({ data: { id: "test", source_url: sourceUrl, organization_id: "org" } }),
      order: async () => ({ data: [{ section_key: "welcome", id: "welcome" }] }),
      maybeSingle: existing,
      upsert: () => ({ select: inserted }),
    }),
    storage: { from: () => ({ upload }) },
  };
  const call = importPropertyPhotos as unknown as (input: unknown) => Promise<unknown>;
  const out = await call({
    context: { supabase },
    data: {
      propertyId: "test",
      sourceUrl,
      rightsConfirmed: true,
      urls: ["new", "new", "present", "concurrent", "unknown"].map((file) => sourceUrl + file),
    },
  });
  expect(out).toEqual({ imported: 1, alreadyPresent: 2, failed: 1 });
  expect(upload).toHaveBeenCalledTimes(2);
  expect(inserted).toHaveBeenCalledWith("id");
});
