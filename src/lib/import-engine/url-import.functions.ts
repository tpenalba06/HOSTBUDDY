import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { ImportSource, UrlImportOutcome } from "./types";
import { photoRoleLabels, photoSectionKeys } from "./photo-roles";

export const importFromUrl = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ url: z.string().url().max(2000), source: z.string().max(20) }).parse(d),
  )
  .handler(async ({ data }): Promise<UrlImportOutcome> => {
    const { runUrlImport } = await import("./url-source.server");
    return runUrlImport({ url: data.url, source: data.source as ImportSource });
  });

export const demoImportFromAirbnbUrl = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ url: z.string().url().max(2000) }).parse(d))
  .handler(async ({ data }): Promise<UrlImportOutcome> => {
    const url = new URL(data.url);
    const isAirbnb = /(^|\.)airbnb\./i.test(url.hostname);
    const isRoom = /^\/rooms\/\d+(?:\/|$)/i.test(url.pathname);
    if (!isAirbnb || !isRoom) {
      return { ok: false, source: "airbnb", reason: "invalid" };
    }
    const { runUrlImport } = await import("./url-source.server");
    return runUrlImport({ url: url.toString(), source: "airbnb" });
  });

/** Authenticated, tenant protected copy of host-authorized photos into private media storage. */
export const importPropertyPhotos = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        propertyId: z.string().uuid(),
        sourceUrl: z.string().url().max(2000),
        urls: z.array(z.string().url().max(2000)).max(30),
        rightsConfirmed: z.literal(true),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { createHash } = await import("node:crypto");
    const [
      { UA, robotsAllows, fetchAccessibleListingHtml },
      { safePublicFetch },
      { lodgingPhotoCandidates },
      { lodgingDom },
      { sunverGuestDocument },
    ] = await Promise.all([
      import("./url-source.server"),
      import("./safe-public-fetch"),
      import("./photo-candidates"),
      import("./lodging-dom"),
      import("./html-document"),
    ]);
    const sb = context.supabase;
    const { data: property, error } = await sb
      .from("properties")
      .select("id,organization_id,source_url")
      .eq("id", data.propertyId)
      .single();
    if (error || !property || property.source_url !== data.sourceUrl)
      throw new Error("Logement introuvable.");
    const page = await fetchAccessibleListingHtml(new URL(data.sourceUrl));
    if ("reason" in page)
      throw new Error("Import des photos indisponible. Ajoutez-les manuellement.");
    const { html, resolvedUrl } = page;
    const candidates = new Map(
      lodgingPhotoCandidates(lodgingDom(html), resolvedUrl).map((photo) => [photo.url, photo.role]),
    );
    for (const url of sunverGuestDocument(html, resolvedUrl)?.photos ?? [])
      if (!candidates.has(url)) candidates.set(url, "cover");
    const { data: sections, error: sectionError } = await sb
      .from("guide_sections")
      .select("id,section_key")
      .eq("property_id", property.id)
      .order("sort_order");
    const section = (key: string) =>
      sections?.find((item) => item.section_key.split("-")[0] === key)?.id;
    const welcome = section("welcome");
    if (sectionError || !welcome) throw new Error("Créez d’abord la rubrique Bienvenue.");
    let imported = 0;
    let alreadyPresent = 0;
    let failed = 0;
    const ordered = [...new Set(data.urls)].sort(
      (a, b) => Number(candidates.get(b) === "cover") - Number(candidates.get(a) === "cover"),
    );
    for (const url of ordered) {
      const role = candidates.get(url);
      if (!role) {
        failed++;
        continue;
      }
      try {
        if (!(await robotsAllows(new URL(url)))) throw new Error("blocked");
        const file = await safePublicFetch(
          url,
          { headers: { "user-agent": UA, accept: "image/*" } },
          5 * 1024 * 1024,
          robotsAllows,
        );
        const mime = file.response.headers.get("content-type")?.split(";")[0];
        const ext = (
          {
            "image/jpeg": "jpg",
            "image/png": "png",
            "image/webp": "webp",
            "image/avif": "avif",
          } as Record<string, string>
        )[mime ?? ""];
        if (!file.response.ok || !ext) throw new Error("image");
        const sectionId = photoSectionKeys(role).map(section).find(Boolean) ?? welcome;
        const digest = createHash("sha256").update(url).digest("hex");
        const path = `${property.organization_id}/${property.id}/${sectionId}/import-${digest}.${ext}`;
        const identity = createHash("sha256").update(path).digest("hex");
        const mediaId = [
          identity.slice(0, 8),
          identity.slice(8, 12),
          "4" + identity.slice(13, 16),
          "8" + identity.slice(17, 20),
          identity.slice(20, 32),
        ].join("-");
        const { data: existing, error: existingError } = await sb
          .from("section_media")
          .select("id")
          .eq("property_id", property.id)
          .eq("storage_path", path)
          .maybeSingle();
        if (existingError) throw existingError;
        if (existing) {
          alreadyPresent++;
          continue;
        }
        const { error: uploadError } = await sb.storage
          .from("guide-media")
          .upload(path, file.buffer, { contentType: mime!, upsert: true });
        if (uploadError) throw uploadError;
        const { data: inserted, error: insertError } = await sb
          .from("section_media")
          .upsert(
            {
              id: mediaId,
              organization_id: property.organization_id,
              property_id: property.id,
              section_id: sectionId,
              caption: role === "cover" ? null : photoRoleLabels[role][0],
              media_type: "image",
              storage_path: path,
              mime_type: mime!,
              file_size: file.buffer.length,
              sort_order: imported + alreadyPresent,
            },
            { onConflict: "id", ignoreDuplicates: true },
          )
          .select("id");
        if (insertError) throw insertError;
        if (inserted?.length) imported++;
        else alreadyPresent++;
      } catch {
        failed++;
      }
    }
    return { imported, alreadyPresent, failed };
  });
