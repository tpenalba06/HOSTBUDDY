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
  mocks.photos.mockResolvedValue({ imported: 1, failed: 0 });
});
it.each([false, true])(
  "reopens the edited draft and adds photos only with rights %s",
  async (photoRightsConfirmed) => {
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
    );
    expect(result).toEqual(mocks.property);
    expect(mocks.insert).not.toHaveBeenCalled();
    expect(mocks.photos).toHaveBeenCalledTimes(photoRightsConfirmed ? 1 : 0);
  },
);
