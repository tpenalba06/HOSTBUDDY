// @vitest-environment jsdom
import { act, type ComponentType } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  mode: "forgot",
  navigate: vi.fn(),
  resetPasswordForEmail: vi.fn().mockResolvedValue({ error: null }),
}));
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: unknown) => ({ options, useSearch: () => state }),
  useNavigate: () => state.navigate,
  Link: ({ children }: { children: string }) => <span>{children}</span>,
}));
vi.mock("@/lib/i18n", () => ({ useI18n: () => ({ t: (key: string) => key }) }));
vi.mock("@/components/shared/Logo", () => ({ Logo: () => null }));
vi.mock("@/components/i18n/LanguageSelect", () => ({ LanguageSelect: () => null }));
vi.mock("@/integrations/lovable", () => ({ lovable: {} }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      getSession: async () => ({ data: { session: null } }),
      resetPasswordForEmail: state.resetPasswordForEmail,
    },
  },
}));
import { Route } from "./auth";

it("allows login after a successful recovery request without reloading the route", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const Page = Route.options.component as ComponentType;
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  try {
    await act(async () => root.render(<Page />));
    const email = container.querySelector("input")!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(
        email,
        "manager@example.invalid",
      );
      email.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await act(async () => container.querySelector("form")!.requestSubmit());
    expect(state.resetPasswordForEmail).toHaveBeenCalledOnce();
    expect(container.querySelector("form button:disabled")).toBeTruthy();
    state.mode = "login";
    await act(async () => root.render(<Page />));
    expect(container.querySelector("form button:enabled")?.textContent).toBe("auth.signIn");
    expect(container.querySelector("[role=status]")).toBeNull();
  } finally {
    await act(async () => root.unmount());
    container.remove();
    vi.unstubAllGlobals();
  }
});
