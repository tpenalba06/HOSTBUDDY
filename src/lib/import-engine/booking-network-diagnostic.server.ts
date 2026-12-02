import { createHash } from "node:crypto";
import { safePublicFetch } from "./safe-public-fetch.ts";
import { robotsTextAllows } from "./robots-policy.ts";

/** Fixed public target, read only. Same request profile as the existing importer. */
export async function inspectBookingNetwork() {
  const listing = new URL("https://www.booking.com/hotel/fr/negresco.fr.html");
  const headers = { "user-agent": "HostBuddyBot/1.0 (+import a la demande du proprietaire)" };
  const started = Date.now();
  const context = { node: process.version, at: new Date().toISOString() };
  try {
    const fetched = await safePublicFetch(
      new URL("/robots.txt", listing).href,
      { headers, signal: AbortSignal.timeout(5000) },
      256_000,
    );
    const response = fetched.response;
    const text = new TextDecoder().decode(fetched.buffer);
    const html = Boolean(response.headers.get("content-type")?.includes("text/html"));
    const usable = response.status === 404 || (response.ok && !html);
    const allowed = usable && (response.status === 404 || robotsTextAllows(text, listing));
    const robots = {
      status: response.status,
      contentType: response.headers.get("content-type"),
      server: response.headers.get("server"),
      wafAction: response.headers.get("x-amzn-waf-action"),
      bytes: fetched.buffer.length,
      sha256: createHash("sha256").update(fetched.buffer).digest("hex"),
      html,
      challengeMarkers:
        /captcha|aws-waf|verify.*human|javascript is disabled|challenge.js|enable javascript/i.test(
          text,
        ),
      allowed,
      latencyMs: Date.now() - started,
    };
    if (!allowed) return { ...context, robots, listingRequested: false };
    const page = await safePublicFetch(
      listing.href,
      {
        headers: { ...headers, accept: "text/html", "accept-language": "fr-FR,fr;q=0.9" },
        signal: AbortSignal.timeout(12000),
      },
      1_500_000,
      async () => false,
    );
    const body = new TextDecoder().decode(page.buffer);
    return {
      ...context,
      robots,
      listingRequested: true,
      listing: {
        status: page.response.status,
        contentType: page.response.headers.get("content-type"),
        server: page.response.headers.get("server"),
        wafAction: page.response.headers.get("x-amzn-waf-action"),
        bytes: page.buffer.length,
        sha256: createHash("sha256").update(page.buffer).digest("hex"),
        challengeMarkers:
          /captcha|aws-waf|verify.*human|javascript is disabled|challenge.js|enable javascript/i.test(
            body,
          ),
        jsonLdBlocks: (body.match(/application\/ld\+json/gi) ?? []).length,
        latencyMs: Date.now() - started - robots.latencyMs,
      },
    };
  } catch (error) {
    return {
      ...context,
      failed: true,
      errorKind:
        error instanceof Error && /timeout|abort/i.test(error.name)
          ? "timeout"
          : "network_or_safety",
      latencyMs: Date.now() - started,
    };
  }
}
