import { LanguageSelect } from "@/components/i18n/LanguageSelect";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { ArrowLeft } from "lucide-react";
import { DemoExperience } from "@/components/demo/DemoExperience";

import { useI18n } from "@/lib/i18n";
import { uxCopy } from "@/lib/ux-copy";
const title = "Démo interactive NONA";
const description = "Essayez le guide voyageur et le même éditeur que les gestionnaires NONA.";
export const Route = createFileRoute("/demo")({
  validateSearch: (
    search: Record<string, unknown>,
  ): { device?: "mobile"; preview?: "guide" | "manager"; mode?: "guest" | "manager" } => ({
    ...(search["mode"] === "guest" || search["mode"] === "manager" ? { mode: search["mode"] } : {}),
    ...(search["device"] === "mobile" ? { device: "mobile" as const } : {}),
    ...(search["preview"] === "manager" || search["preview"] === "guide"
      ? { preview: search["preview"] }
      : {}),
  }),
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DemoPage,
});
function DemoPage() {
  const { t, locale } = useI18n();
  const ux = uxCopy(locale);
  const { device, preview, mode } = Route.useSearch();
  const navigate = Route.useNavigate();
  const selected = preview ? (preview === "manager" ? "manager" : "guest") : (mode ?? "guest");
  const toggle = useRef<HTMLAnchorElement>(null);
  const previous = useRef(preview);
  useEffect(() => {
    if (previous.current !== preview) toggle.current?.focus({ preventScroll: true });
    previous.current = preview;
    if (!preview) return;
    const escape = (event: KeyboardEvent) => {
      if (
        event.key !== "Escape" ||
        event.defaultPrevented ||
        document.querySelector(
          '[aria-modal="true"], [role="dialog"][data-state="open"], [role="menu"][data-state="open"]',
        )
      )
        return;
      toggle.current?.click();
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [preview]);
  return (
    <div className="nona-demo-page min-h-screen bg-background text-foreground">
      <a href="#demo-content" className="nona-skip-link">
        {ux.skipContent}
      </a>

      <main id="demo-content" className="mx-auto max-w-7xl" tabIndex={-1}>
        <h1 className="sr-only">{t("demo.pageTitle")}</h1>
        <div
          style={
            !preview && device === "mobile" ? { maxWidth: 390, marginInline: "auto" } : undefined
          }
        >
          <DemoExperience
            standalone={!!preview}
            action={
              <div className="flex items-center gap-3">
                {!preview && (
                  <Link
                    to="/"
                    className="inline-flex min-h-11 items-center gap-1"
                    aria-label={t("common.backSite")}
                  >
                    <ArrowLeft size={18} />
                  </Link>
                )}
                {!preview && selected === "manager" && <LanguageSelect compact />}
                <Link
                  to="/demo"
                  ref={toggle}
                  data-demo-exit={preview ? "true" : undefined}
                  replace={!!preview}
                  search={{
                    ...(device ? { device } : {}),
                    ...(preview
                      ? { mode: selected }
                      : { preview: selected === "manager" ? "manager" : "guide" }),
                  }}
                  className="min-h-11 py-3 text-sm font-bold"
                >
                  {t(preview ? "edit.closeFullscreen" : "edit.fullscreen")}
                </Link>
              </div>
            }
            initialMode={selected}
            onModeChange={(next) => {
              void navigate({
                search: (previous) => ({ ...previous, mode: next }),
                resetScroll: false,
              });
            }}
          />
        </div>
      </main>
    </div>
  );
}
