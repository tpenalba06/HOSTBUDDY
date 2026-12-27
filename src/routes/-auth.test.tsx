// @vitest-environment jsdom
import { act, type ComponentType } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  mode: "forgot",
  user: null as string | null,
  listener: null as null | ((event: string, session: { user: { id: string } } | null) => void),
  updateUser: vi.fn().mockResolvedValue({ error: null }),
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
      getSession: async () => ({
        data: { session: state.user ? { user: { id: state.user } } : null },
      }),
      updateUser: state.updateUser,
      onAuthStateChange: (callback: typeof state.listener) => {
        state.listener = callback;
        return {
          data: {
            subscription: {
              unsubscribe: () => {
                state.listener = null;
              },
            },
          },
        };
      },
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

it.each(["expired", "missing", "ordinary", "recovered", "switched", "second-link"])(
  "guards the reset form for %s sessions",
  async (scenario) => {
    vi.useFakeTimers();
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    vi.clearAllMocks();
    state.mode = "reset";
    state.user = scenario === "missing" ? null : "account-a";
    history.replaceState(
      null,
      "",
      scenario === "expired" ? "/auth?mode=reset#error_code=otp_expired" : "/auth?mode=reset",
    );
    const Page = Route.options.component as ComponentType;
    const container = document.createElement("div");
    document.body.append(container);
    const root = createRoot(container);
    try {
      await act(async () => root.render(<Page />));
      expect(container.querySelector("input")).toBeNull();
      if (scenario === "recovered" || scenario === "switched" || scenario === "second-link") {
        await act(async () => state.listener?.("PASSWORD_RECOVERY", { user: { id: "account-a" } }));
        await act(async () => {
          vi.runOnlyPendingTimers();
        });
        const input = container.querySelector("input")!;
        expect(input.autocomplete).toBe("new-password");
        await act(async () => {
          Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(
            input,
            "example-only",
          );
          input.dispatchEvent(new Event("input", { bubbles: true }));
        });
        if (scenario === "switched") state.user = "account-b";
        if (scenario === "second-link") {
          state.user = "account-b";
          await act(async () =>
            state.listener?.("PASSWORD_RECOVERY", { user: { id: "account-b" } }),
          );
        } else await act(async () => container.querySelector("form")!.requestSubmit());
      } else {
        await act(async () => {
          vi.runOnlyPendingTimers();
        });
      }
      if (scenario === "recovered") {
        expect(state.updateUser).toHaveBeenCalledOnce();
      } else {
        expect(state.updateUser).not.toHaveBeenCalled();
        expect(container.querySelector("form")).toBeNull();
        expect(container.textContent).toContain("auth.requestNewLink");
        expect(container.querySelector("[role=alert]")?.textContent).toContain(
          "auth.recoveryExpired",
        );
      }
      expect(state.resetPasswordForEmail).not.toHaveBeenCalled();
    } finally {
      await act(async () => root.unmount());
      container.remove();
      history.replaceState(null, "", "/");
      state.user = null;
      state.mode = "forgot";
      vi.useRealTimers();
      vi.unstubAllGlobals();
    }
  },
);
