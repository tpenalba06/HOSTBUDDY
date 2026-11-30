import { getRequest, setResponseHeader } from "@tanstack/react-start/server";
import { normalizeUrl, pickAdapter } from "./url-adapters";
import { runUrlImport } from "./url-source.server";
import { publicImportPreview } from "./public-preview";
import { otaPlatformHost } from "./ota-listing";
import { otaImportAccess } from "./ota-access.server";

const attempts = new Map<string, number>();
let windowEnds = 0;
let total = 0;
let running = 0;

export async function runPublicPreview(input: string, photoRightsConfirmed = false) {
  setResponseHeader("Cache-Control", "no-store");
  const request = getRequest();
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin) return { status: "invalid" } as const;

  const original = new URL(input);
  if (original.protocol !== "https:" || original.username || original.password || original.port)
    return { status: "invalid" } as const;
  // Avoid sending links containing private query parameters to the fetcher.
  original.search = "";
  original.hash = "";
  const access = otaImportAccess(original.href);
  const listing = access?.listing;
  if (!listing && otaPlatformHost(original.hostname)) return { status: "invalid" } as const;
  const url = listing?.url ?? normalizeUrl(original.href);
  if (!url) return { status: "invalid" } as const;
  const source = pickAdapter(url).source;
  if (access?.mode === "authorization_required")
    return {
      status: "authorization_required",
      platform: access.listing.platform,
      stage: "configuration",
    } as const;

  const now = Date.now();
  if (now >= windowEnds) {
    attempts.clear();
    total = 0;
    windowEnds = now + 60_000;
  }
  const ip = request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const count = attempts.get(ip) ?? 0;
  if (count >= 3 || total >= 20 || running >= 3) return { status: "limited" } as const;
  attempts.set(ip, count + 1);
  total++;
  running++;
  try {
    const outcome = await runUrlImport({ url, source, localAi: false });
    const photoEvaluation =
      process.env["VERCEL_ENV"] === "preview" &&
      process.env["VITE_SUPABASE_PROJECT_ID"] === "mhhtnqfdkyudwyqlmnce" &&
      (!process.env["VERCEL_PROJECT_ID"] ||
        process.env["VERCEL_PROJECT_ID"] === "prj_JNddG5i5NkQyvQI83Blh7X02GVzV");
    return outcome.ok
      ? ({
          status: "ok",
          preview: {
            ...publicImportPreview(
              { ...outcome.result, photoRightsConfirmed, photoEvaluation },
              true,
            ),
            ...outcome.preview,
          },
          ...(outcome.transport ? { transport: outcome.transport } : {}),
        } as const)
      : ({
          status: outcome.reason,
          platform: outcome.source,
          ...("stage" in outcome ? { stage: outcome.stage } : {}),
          ...("httpStatus" in outcome ? { httpStatus: outcome.httpStatus } : {}),
        } as const);
  } finally {
    running--;
  }
}
