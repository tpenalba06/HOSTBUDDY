import { beforeEach, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  property: { id: "existing-test-draft", organization_id: "test-org", name: "Saved manager edit" },
  photos: vi.fn(),
  insert: vi.fn(),
}));
vi.mock("@/lib/integrations/billing.functions", () => ({ reconcileBilling: vi.fn() }));
vi.mock("@/lib/import-engine/url-import.functions", () => ({ importPropertyPhotos: mocks.photos }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => ({
      select: () => ({
        eq: () => ({
          eq: () => ({
            limit: () => ({ maybeSingle: async () => ({ data: mocks.property, error: null }) }),
          }),
        }),
      }),
      insert: mocks.insert,
    }),
  },
}));
import { createPropertyFromExtraction } from "./properties";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.photos.mockResolvedValue({ imported: 1, alreadyPresent: 0, failed: 0 });
});
it.each([false, true])(
  "reopens the edited draft and adds photos only with rights %s",
  async (photoRightsConfirmed) => {
    const receipt = vi.fn();
    const result = await createPropertyFromExtraction(
      "test-org",
      "website",
      {
        propertyName: "New source title",
        fields: [],
        photos: ["https://media.example.org/main.jpg"],
        photoRightsConfirmed,
      },
      "https://example.org/listing",
      receipt,
    );
    expect(receipt).toHaveBeenCalledWith(
      mocks.property.id,
      photoRightsConfirmed
        ? { status: "complete", detected: 1, imported: 1, alreadyPresent: 0, failed: 0 }
        : { status: "excluded", detected: 1 },
    );
    expect(result).toEqual(mocks.property);
    expect(mocks.insert).not.toHaveBeenCalled();
    expect(mocks.photos).toHaveBeenCalledTimes(photoRightsConfirmed ? 1 : 0);
  },
);

it("counts only unique references, distinguishing existing and failed copies without leaking URLs", async () => {
  const receipt = vi.fn();
  mocks.photos.mockResolvedValueOnce({ imported: 1, alreadyPresent: 1, failed: 1 });
  const photos = ["a", "b", "a", "c"].map((k) => "https://example.org/" + k);
  await createPropertyFromExtraction(
    "test-org",
    "website",
    { propertyName: "test", fields: [], photos, photoRightsConfirmed: true },
    "https://example.org/listing",
    receipt,
  );
  expect(mocks.photos.mock.calls[0]?.[0].data.urls).toEqual([...new Set(photos)]);
  expect(receipt).toHaveBeenCalledWith(mocks.property.id, {
    status: "complete",
    detected: 3,
    imported: 1,
    alreadyPresent: 1,
    failed: 1,
  });
  expect(mocks.insert).not.toHaveBeenCalled();
});
it("keeps unavailable and uncertain results distinct", async () => {
  const receipt = vi.fn();
  const run = (photos: string[]) =>
    createPropertyFromExtraction(
      "test-org",
      "website",
      { propertyName: "test", fields: [], photos, photoRightsConfirmed: true },
      "https://example.org/listing",
      receipt,
    );
  await run([]);
  expect(mocks.photos).not.toHaveBeenCalled();
  expect(receipt).toHaveBeenCalledWith(mocks.property.id, { status: "empty", detected: 0 });
  mocks.photos.mockRejectedValueOnce(new Error("network"));
  await run(["https://example.org/a"]);
  expect(receipt).toHaveBeenLastCalledWith(mocks.property.id, { status: "unknown", detected: 1 });
  mocks.photos.mockResolvedValueOnce({ imported: 0, failed: 0, alreadyPresent: 0 });
  await run(["https://example.org/a"]);
  expect(receipt).toHaveBeenLastCalledWith(mocks.property.id, { status: "unknown", detected: 1 });
});
