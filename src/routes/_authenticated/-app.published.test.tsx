// @vitest-environment jsdom
import { act, type ComponentType } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { LOCALES, translateStatic } from "@/lib/i18n";

const state = vi.hoisted(() => ({ published: "one" }));
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: unknown) => ({ options, useSearch: () => state }),
  useNavigate: () => vi.fn(),
  Link: () => null,
}));
vi.mock("@tanstack/react-query", () => ({
  queryOptions: (value: unknown) => value,
  useQueryClient: () => ({}),
  useSuspenseQuery: ({ queryKey }: { queryKey: string[] }) => ({
    data:
      queryKey[0] === "properties"
        ? ["one", "two"].map((id) => ({ id, name: id, slug: id, status: "published" }))
        : [],
  }),
}));
vi.mock("@/lib/data/property-deletion.functions", () => ({}));
vi.mock("@/lib/data/properties", () => ({}));
vi.mock("@/components/app/useOrg", () => ({ useOrg: () => ({ id: "org", role: "owner" }) }));
vi.mock("@/components/app/ManagerScreens", () => ({ ManagerPropertiesScreen: () => null }));
vi.mock("@/components/app/Friendly", () => ({}));
vi.mock("@/components/app/QrCard", () => ({}));
import { Route } from "./app.index";

it.each(LOCALES)("provides published guide actions and NONA prices in %s", (locale) => {
  for (const key of [
    "manager.guidePublished",
    "manager.openGuide",
    "manager.linkCopied",
    "payments.copy",
    "payments.subscription",
    "payments.feeTerms",
    "payments.feeAccept",
    "payments.counter",
  ]) {
    const label = translateStatic(locale, key);
    expect(label).toBeTruthy();
    expect(label).not.toContain("HostBuddy");
    if (locale !== "fr") expect(label).not.toBe(translateStatic("fr", key));
  }
});

it("opens the public guide immediately and falls back to a selectable URL when copy is denied", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const writeText = vi.fn().mockRejectedValueOnce(new Error("denied")).mockResolvedValue(undefined);
  vi.stubGlobal("navigator", { clipboard: { writeText } });
  const Page = Route.options.component as ComponentType;
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  try {
    await act(async () => root.render(<Page />));
    const url = location.origin + "/l/one";
    expect(container.querySelector("a")?.href).toBe(url);
    await act(async () => container.querySelector("button")!.click());
    expect(writeText).toHaveBeenCalledWith(url);
    expect(container.querySelector("input[readonly]")?.getAttribute("value")).toBe(url);
    await act(async () => container.querySelector("button")!.click());
    expect(container.querySelector("button")?.textContent).toBe("Lien copié");
    state.published = "two";
    await act(async () => root.render(<Page />));
    expect(container.querySelector("a")?.href).toBe(location.origin + "/l/two");
    expect(container.querySelector("button")?.textContent).toBe("Copier le lien");
  } finally {
    await act(async () => root.unmount());
    container.remove();
    vi.unstubAllGlobals();
  }
});
