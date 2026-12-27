import { missingGuideSteps, readyMessage } from "@/lib/data/guide-readiness";
import { reconcileBilling } from "@/lib/integrations/billing.functions";
import { prepareMediaUpload, preparedVideoMetadata } from "@/lib/media/prepare-upload";
import type { UploadPreparation } from "@/lib/media/video-policy";
import type { PropertyMediaConfig } from "@/components/guest/property-media";
// Concierge data layer (browser client, protected by RLS).
import { supabase } from "@/integrations/supabase/client";
import { createClient } from "@supabase/supabase-js";
import type { Database, Json, Tables } from "@/integrations/supabase/types";
import { validateMediaUpload } from "./media-validation";
import { importPropertyPhotos } from "@/lib/import-engine/url-import.functions";
import { initialGuideSections } from "./section-policy";
import { FIELD_DEFS, FIELD_BY_KEY } from "@/lib/import-engine/fields";
import type { ExtractionResult, ImportSource } from "@/lib/import-engine/types";
import { importedPropertyId } from "@/lib/import-engine/import-identity";
import {
  buildGuideContent,
  fieldUpdatesForGuideSection,
  mergeFieldIntoGuideContent,
  type GuideContentItem,
} from "@/lib/data/guide-content";

export type Property = Tables<"properties">;
export type PropertyField = Tables<"property_fields">;
export type ReviewSettings = Tables<"property_review_settings">;
export type ReviewDestination = Tables<"property_review_destinations">;
export type GuideSection = Tables<"guide_sections">;
export type SectionMedia = Tables<"section_media">;

export class FriendlyError extends Error {}
const fail = (
  e: unknown,
  msg = "Votre connexion a été interrompue. Vos informations déjà enregistrées sont conservées.",
): never => {
  console.error(e);
  throw new FriendlyError(msg);
};

export async function ensureOrganization() {
  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();
  if (sessionError || !session) return fail(sessionError);
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser(session.access_token);
  if (userError || !user) return fail(userError);
  const first = (user.user_metadata?.["first_name"] as string | undefined) ?? "";
  // Keep all bootstrap requests bound to the same user during account switches.
  const rest = createClient<Database>(
    import.meta.env["VITE_SUPABASE_URL"],
    import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"],
    {
      accessToken: async () => session.access_token,
    },
  );
  const { data: orgId, error } = await rest.rpc("ensure_my_organization", {
    _first_name: first,
  });
  if (error || !orgId) return fail(error);
  const [{ data: org, error: e2 }, { data: membership, error: e3 }] = await Promise.all([
    rest
      .from("organizations")
      .select("id,name,trial_ends_at,preferred_locale,operator_type")
      .eq("id", orgId)
      .single(),
    rest
      .from("organization_members")
      .select("role")
      .eq("organization_id", orgId)
      .eq("user_id", user.id)
      .single(),
  ]);
  if (e2 || e3) return fail(e2 ?? e3);
  const { data: current } = await supabase.auth.getSession();
  if (current.session?.user.id !== user.id) return fail(new Error("organization_session_changed"));
  return { ...org, role: membership.role, firstName: first };
}

export async function listProperties(orgId: string) {
  const { data, error } = await supabase
    .from("properties")
    .select(
      "*, property_fields(key,value), guide_sections(id,section_key,content,is_visible), section_media(id,section_id,media_type,storage_path,sort_order)",
    )
    .eq("organization_id", orgId)
    .neq("status", "archived")
    .order("created_at", { ascending: false });
  if (error) return fail(error);
  const covers = data.map((property) => {
    const welcome = property.guide_sections.find(
      (section) => section.section_key.split("-")[0] === "welcome",
    );
    const coverId = (welcome?.content as { propertyMedia?: PropertyMediaConfig } | null)
      ?.propertyMedia?.coverId;
    const photos = property.section_media.filter((media) => media.media_type === "image");
    return (
      photos.find((media) => media.id === coverId) ??
      photos.find((media) => media.section_id === welcome?.id) ??
      photos[0]
    );
  });
  const paths = covers.flatMap((cover) => (cover ? [cover.storage_path] : []));
  const signed = paths.length
    ? await supabase.storage.from("guide-media").createSignedUrls(paths, 900)
    : null;
  const urls = new Map(signed?.data?.map((item) => [item.path, item.signedUrl]) ?? []);
  return data.map((property, index) => ({
    ...property,
    missingSteps: missingGuideSteps(property.guide_sections),
    location: property.property_fields.find((field) => field.key === "address")?.value ?? null,
    coverUrl: covers[index] ? (urls.get(covers[index]!.storage_path) ?? null) : null,
  }));
}

export async function getProperty(id: string) {
  const [
    { data: property, error },
    { data: fields, error: e2 },
    { data: review },
    { data: destinations },
    { data: sections },
    { data: media },
    { data: messaging },
  ] = await Promise.all([
    supabase.from("properties").select("*").eq("id", id).maybeSingle(),
    supabase.from("property_fields").select("*").eq("property_id", id),
    supabase.from("property_review_settings").select("*").eq("property_id", id).maybeSingle(),
    supabase
      .from("property_review_destinations")
      .select("*")
      .eq("property_id", id)
      .order("sort_order"),
    supabase.from("guide_sections").select("*").eq("property_id", id).order("sort_order"),
    supabase.from("section_media").select("*").eq("property_id", id).order("sort_order"),
    supabase
      .from("property_messaging_settings")
      .select("is_enabled")
      .eq("property_id", id)
      .maybeSingle(),
  ]);
  if (error || e2) return fail(error ?? e2);
  if (!property) return null;
  const order = FIELD_DEFS.map((f) => f.key);
  return {
    property,
    fields: (fields ?? []).sort(
      (a: PropertyField, b: PropertyField) => order.indexOf(a.key) - order.indexOf(b.key),
    ),
    review: review ?? null,
    destinations: destinations ?? [],
    sections: sections ?? [],
    media: media ?? [],
    messagingEnabled: messaging?.is_enabled ?? false,
  };
}

export async function ensureGuideSections(propertyId: string, fields: PropertyField[]) {
  const { data: current, error } = await supabase
    .from("guide_sections")
    .select("*")
    .eq("property_id", propertyId)
    .order("sort_order");
  if (error) return fail(error);
  if (current.length) return current;
  const { data, error: insertError } = await supabase
    .from("guide_sections")
    .insert(
      initialGuideSections(propertyId, fields).map((section) => ({
        ...section,
        content: section.content as Json,
      })),
    )
    .select("*");
  if (insertError) return fail(insertError);
  return data.sort((a, b) => a.sort_order - b.sort_order);
}

export async function saveGuideSection(
  section: GuideSection,
  values: {
    title: string;
    items: GuideContentItem[];
    isVisible: boolean;
    icon?: string;
    ctaLabel?: string;
    propertyMedia?: PropertyMediaConfig;
  },
) {
  const { data: latest, error: readError } = await supabase
    .from("guide_sections")
    .select("content")
    .eq("id", section.id)
    .single();
  if (readError) return fail(readError);
  if (values.propertyMedia) {
    const { data, error } = await supabase
      .from("guide_sections")
      .update({
        content: {
          ...(latest.content as object),
          propertyMedia: values.propertyMedia,
        } as unknown as Json,
      })
      .eq("id", section.id)
      .select("*")
      .single();
    if (error) return fail(error);
    return data;
  }
  const base = latest.content;
  const content = {
    ...buildGuideContent(section.section_key, base, values.items),
    explicitlyEnabled: values.isVisible,
  };
  const fieldUpdates = fieldUpdatesForGuideSection(
    section.section_key,
    section.content,
    values.items,
  );
  const { data, error } = await supabase
    .from("guide_sections")
    .update({
      title: values.title.trim().slice(0, 120) || "Sans titre",
      content: content as Json,
      is_visible: values.isVisible,
      icon: values.icon?.slice(0, 8) ?? section.icon,
      cta_label: values.ctaLabel?.trim().slice(0, 80) || null,
    })
    .eq("id", section.id)
    .select("*")
    .single();
  if (error) return fail(error);

  for (const update of fieldUpdates) {
    const value = update.value;
    const { error: fieldError } = await supabase
      .from("property_fields")
      .update({
        value,
        status: value ? "found" : "missing",
        manually_verified: !!value,
        manually_overridden: true,
      })
      .eq("property_id", section.property_id)
      .eq("key", update.key);
    if (fieldError) return fail(fieldError);
  }
  return data;
}

export async function addGuideSection(
  propertyId: string,
  order: number,
  template?: { key: string; title: string; icon: string },
) {
  const key =
    template?.key && !template.key.startsWith("custom")
      ? `${template.key}-${crypto.randomUUID().slice(0, 4)}`
      : `custom-${crypto.randomUUID().slice(0, 8)}`;
  const { data, error } = await supabase
    .from("guide_sections")
    .insert({
      property_id: propertyId,
      section_key: key,
      title: template?.title ?? "Nouvelle section",
      icon: template?.icon ?? "📌",
      content: { items: [], explicitlyEnabled: true },
      sort_order: order,
    })
    .select("*")
    .single();
  if (error) return fail(error);
  return data;
}

export async function reorderGuideSections(sections: GuideSection[]) {
  const results = await Promise.all(
    sections.map((section, index) =>
      supabase.from("guide_sections").update({ sort_order: index }).eq("id", section.id),
    ),
  );
  const error = results.find((result) => result.error)?.error;
  if (error) fail(error);
}

export async function deleteGuideSection(sectionId: string) {
  const { data: media, error: mediaError } = await supabase
    .from("section_media")
    .select("storage_path")
    .eq("section_id", sectionId);
  if (mediaError) return fail(mediaError);
  if (media.length) {
    const { error: storageError } = await supabase.storage
      .from("guide-media")
      .remove(media.map((item) => item.storage_path));
    if (storageError) return fail(storageError);
  }
  const { error } = await supabase.from("guide_sections").delete().eq("id", sectionId);
  if (error) fail(error);
}

export async function uploadSectionMedia(
  orgId: string,
  propertyId: string,
  sectionId: string,
  file: File,
  options: UploadPreparation = {},
) {
  const ensureNotCancelled = () => {
    if (options.signal?.aborted)
      throw new FriendlyError("Envoi annulé. Votre média précédent est conservé.");
  };
  ensureNotCancelled();
  file = await prepareMediaUpload(file, options);
  ensureNotCancelled();
  await validateMediaUpload(file);
  ensureNotCancelled();
  options.onProgress?.({ phase: "uploading", percent: 0 });
  const isImage = file.type.startsWith("image/");
  const ext =
    file.name
      .split(".")
      .pop()
      ?.toLowerCase()
      .replace(/[^a-z0-9]/g, "") || (isImage ? "jpg" : "mp4");
  const path = `${orgId}/${propertyId}/${sectionId}/${crypto.randomUUID()}.${ext}`;
  const { error: uploadError } = await supabase.storage
    .from("guide-media")
    .upload(path, file, { contentType: file.type, upsert: false });
  if (uploadError) return fail(uploadError, "L’envoi du fichier a échoué. Réessayez.");
  // The storage SDK cannot abort its upload request. If cancellation occurs
  // during transfer, remove only this new object and never replace the old one.
  if (options.signal?.aborted) {
    await supabase.storage.from("guide-media").remove([path]);
    ensureNotCancelled();
  }
  const { data, error } = await supabase
    .from("section_media")
    .insert({
      organization_id: orgId,
      property_id: propertyId,
      section_id: sectionId,
      media_type: isImage ? "image" : "video",
      storage_path: path,
      mime_type: file.type,
      file_size: file.size,
    })
    .select("*")
    .single();
  if (error) {
    await supabase.storage.from("guide-media").remove([path]);
    return fail(error);
  }
  const removeCancelledMedia = async () => {
    if (!options.signal?.aborted) return;
    await supabase.from("section_media").delete().eq("id", data.id);
    await supabase.storage.from("guide-media").remove([path]);
    ensureNotCancelled();
  };
  await removeCancelledMedia();
  const video = preparedVideoMetadata(file);
  if (video) {
    const { data: latest, error: readError } = await supabase
      .from("guide_sections")
      .select("content")
      .eq("id", sectionId)
      .single();
    const content = (latest?.content ?? {}) as Record<string, Json>;
    const { error: metadataError } = readError
      ? { error: readError }
      : await supabase
          .from("guide_sections")
          .update({
            content: {
              ...content,
              mediaMetadata: { ...((content["mediaMetadata"] as object) ?? {}), [data.id]: video },
            } as unknown as Json,
          })
          .eq("id", sectionId);
    if (metadataError) {
      await supabase.from("section_media").delete().eq("id", data.id);
      await supabase.storage.from("guide-media").remove([path]);
      return fail(
        metadataError,
        "La vidéo n’a pas pu être enregistrée. Votre vidéo précédente est conservée.",
      );
    }
  }
  await removeCancelledMedia();
  options.onProgress?.({ phase: "uploading", percent: 100 });
  return data;
}

export async function updateSectionMedia(
  media: SectionMedia,
  values: { caption?: string; altText?: string; sortOrder?: number },
) {
  const { data, error } = await supabase
    .from("section_media")
    .update({
      caption: values.caption?.slice(0, 240) ?? media.caption,
      alt_text: values.altText?.slice(0, 240) ?? media.alt_text,
      sort_order: values.sortOrder ?? media.sort_order,
    })
    .eq("id", media.id)
    .select("*")
    .single();
  if (error) return fail(error);
  return data;
}

export async function removeSectionMedia(media: SectionMedia) {
  const { data: retained, error: retentionError } = await supabase.rpc("is_published_media", {
    _path: media.storage_path,
  });
  if (retentionError) return fail(retentionError);
  if (!retained) {
    const { error: storageError } = await supabase.storage
      .from("guide-media")
      .remove([media.storage_path]);
    if (storageError) return fail(storageError);
  }
  const { error } = await supabase.from("section_media").delete().eq("id", media.id);
  if (error) fail(error);
}

export async function saveOrganizationContact(
  orgId: string,
  values: { name?: string; email: string; phone: string },
) {
  const email = values.email.trim().toLowerCase();
  const phone = values.phone.trim().replace(/[()\s.-]/g, "");
  if (!/^\S+@\S+\.\S+$/.test(email))
    throw new FriendlyError("Cette adresse e-mail ne semble pas correcte.");
  if (!/^\+?\d{9,15}$/.test(phone))
    throw new FriendlyError(
      "Indiquez un numéro de téléphone complet, avec indicatif si nécessaire.",
    );

  const normalizedPhone = /^0[1-9]\d{8}$/.test(phone) ? `+33${phone.slice(1)}` : phone;
  const contactName = values.name?.trim().slice(0, 120) || null;
  const { error } = await supabase
    .from("organizations")
    .update({
      contact_name: contactName,
      contact_email: email,
      contact_phone: normalizedPhone,
      contact_setup_completed_at: new Date().toISOString(),
    })
    .eq("id", orgId);
  if (error) fail(error);

  // Organization contact is inherited by every property unless that property's
  // contact field has been explicitly customized by a human.
  const contactText = [
    contactName,
    `Téléphone / WhatsApp : ${normalizedPhone}`,
    `E-mail : ${email}`,
  ]
    .filter(Boolean)
    .join("\n");
  const properties = await listProperties(orgId);
  const ids = properties.map((property) => property.id);
  if (!ids.length) return;

  const { data: inheritedFields, error: inheritedError } = await supabase
    .from("property_fields")
    .select("*")
    .in("property_id", ids)
    .eq("key", "contact")
    .eq("manually_overridden", false);
  if (inheritedError) return fail(inheritedError);

  for (const field of inheritedFields ?? []) {
    const { data: updated, error: fieldError } = await supabase
      .from("property_fields")
      .update({
        value: contactText,
        status: "found",
        source_type: "manual",
        source_url: null,
        confidence: 1,
        manually_verified: true,
        manually_overridden: false,
      })
      .eq("id", field.id)
      .select("*")
      .single();
    if (fieldError) return fail(fieldError);
    await syncFieldToGuide(updated);
  }
}

export async function saveOrganizationPreferences(
  orgId: string,
  values: { preferredLocale?: string; operatorType?: string },
) {
  const { error } = await supabase
    .from("organizations")
    .update({
      ...(values.preferredLocale ? { preferred_locale: values.preferredLocale } : {}),
      ...(values.operatorType ? { operator_type: values.operatorType } : {}),
    })
    .eq("id", orgId);
  if (error) fail(error);
}

export async function saveMessagingSetting(propertyId: string, isEnabled: boolean) {
  const { error } = await supabase
    .from("property_messaging_settings")
    .upsert({ property_id: propertyId, is_enabled: isEnabled });
  if (error) fail(error);
}

export async function reorderSectionMedia(items: SectionMedia[]) {
  const results = await Promise.all(
    items.map((item, index) =>
      supabase.from("section_media").update({ sort_order: index }).eq("id", item.id),
    ),
  );
  const error = results.find((result) => result.error)?.error;
  if (error) fail(error);
}

export async function saveReviewConfiguration(
  propertyId: string,
  settings: { title: string; message: string; isEnabled: boolean },
  destinations: { label: string; url: string }[],
) {
  const safeDestinations = destinations
    .filter((d) => d.label.trim() && /^https:\/\//i.test(d.url.trim()))
    .slice(0, 5);
  const { error } = await supabase.from("property_review_settings").upsert({
    property_id: propertyId,
    title: settings.title.trim().slice(0, 120),
    message: settings.message.trim().slice(0, 500),
    is_enabled: settings.isEnabled && safeDestinations.length > 0,
  });
  if (error) return fail(error);
  const { error: deleteError } = await supabase
    .from("property_review_destinations")
    .delete()
    .eq("property_id", propertyId);
  if (deleteError) return fail(deleteError);
  if (safeDestinations.length) {
    const { error: insertError } = await supabase.from("property_review_destinations").insert(
      safeDestinations.map((d, index) => ({
        property_id: propertyId,
        label: d.label.trim().slice(0, 80),
        url: d.url.trim().slice(0, 1000),
        sort_order: index,
      })),
    );
    if (insertError) return fail(insertError);
  }
}

const slugify = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40) || "logement";

export async function startImportRun(
  orgId: string,
  source: ImportSource,
  opts: { url?: string; rawText?: string },
) {
  const { data, error } = await supabase
    .from("import_runs")
    .insert({
      organization_id: orgId,
      source_type: source,
      source_url: opts.url ?? null,
      raw_text: opts.rawText ?? null,
      status: "running",
    })
    .select("id")
    .single();
  if (error) return fail(error);
  return data.id;
}

export async function finishImportRun(
  runId: string,
  status: "succeeded" | "insufficient" | "failed",
  extra: { propertyId?: string; error?: string } = {},
) {
  await supabase
    .from("import_runs")
    .update({
      status,
      completed_at: new Date().toISOString(),
      property_id: extra.propertyId ?? null,
      error_message: extra.error ?? null,
    })
    .eq("id", runId);
}

// An editor-only receipt contains counts, never listing URLs or guest content.
export type PhotoImportReceipt =
  | { detected: number; status: "empty" | "excluded" | "unknown" }
  | {
      detected: number;
      status: "complete";
      imported: number;
      alreadyPresent: number;
      failed: number;
    };

export const photoReceiptKey = (orgId: string, id: string) => ["photo-receipt", orgId, id] as const;

/** Creates a draft property with every catalogue field (missing ones included). */
export async function createPropertyFromExtraction(
  orgId: string,
  source: ImportSource,
  result: ExtractionResult | null,
  sourceUrl: string | null,
  onPhotos?: (propertyId: string, receipt: PhotoImportReceipt) => void,
) {
  const name = result?.propertyName?.trim() || "Mon logement";
  // Reopening an existing source never overwrites the manager's edits.
  if (sourceUrl) {
    const { data: existing, error: existingError } = await supabase
      .from("properties")
      .select("*")
      .eq("organization_id", orgId)
      .eq("source_url", sourceUrl)
      .limit(1)
      .maybeSingle();
    if (existingError) return fail(existingError);
    if (existing) {
      await attachImportedPhotos(existing, source, result, sourceUrl, onPhotos);
      return existing;
    }
  }
  const importedId = sourceUrl ? await importedPropertyId(orgId, source, sourceUrl) : undefined;
  const slug = `${slugify(name)}-${crypto.randomUUID().slice(0, 6)}`;
  const { data: property, error } = await supabase
    .from("properties")
    .insert({
      ...(importedId ? { id: importedId } : {}),
      organization_id: orgId,
      name,
      slug,
      source_type: source,
      source_url: sourceUrl,
    })
    .select("*")
    .single();
  if (error) return fail(error);
  // The SQL outbox survives network failures; the manager polling/scheduler retries.
  void reconcileBilling({ data: { organizationId: orgId } }).catch(() => {});
  const byKey = new Map(result?.fields.map((f) => [f.key, f]) ?? []);
  const now = new Date().toISOString();
  const rows = FIELD_DEFS.map((def) => {
    const imported = byKey.get(def.key);
    const value = imported?.value ?? null;
    return {
      property_id: property.id,
      key: def.key,
      category: def.category,
      label: def.label,
      essential: def.essential && !["parking", "contact"].includes(def.key),
      question: def.question,
      value,
      status: imported?.status ?? "missing",
      raw_value: imported?.rawValue ?? null,
      confidence: imported?.confidence ?? 0,
      source_type: imported?.value ? source : null,
      source_url: imported?.value ? sourceUrl : null,
      imported_at: imported?.value ? now : null,
      manually_verified: imported?.manuallyVerified ?? false,
      manually_overridden: imported?.manuallyOverridden ?? false,
    };
  });
  const { error: e2 } = await supabase.from("property_fields").insert(rows);
  if (e2) return fail(e2);
  const { data: createdFields, error: fieldLoadError } = await supabase
    .from("property_fields")
    .select("*")
    .eq("property_id", property.id);
  if (fieldLoadError) return fail(fieldLoadError);
  await ensureGuideSections(property.id, createdFields ?? []);
  await attachImportedPhotos(property, source, result, sourceUrl, onPhotos);
  return property;
}

async function attachImportedPhotos(
  property: Property,
  source: ImportSource,
  result: ExtractionResult | null,
  sourceUrl: string | null,
  report?: (propertyId: string, receipt: PhotoImportReceipt) => void,
) {
  if (source === "pms" || !sourceUrl) return;
  const urls = [...new Set(result?.photos ?? [])];
  const detected = urls.length;
  if (!detected || !result?.photoRightsConfirmed) {
    report?.(property.id, { detected, status: detected ? "excluded" : "empty" });
    return;
  }
  const outcome = await importPropertyPhotos({
    data: { propertyId: property.id, sourceUrl, urls, rightsConfirmed: true },
  }).catch(() => null);
  if (!outcome || outcome.imported + outcome.alreadyPresent + outcome.failed !== detected) {
    report?.(property.id, { detected, status: "unknown" });
    return;
  }
  const { imported, alreadyPresent, failed } = outcome;
  report?.(property.id, { detected, status: "complete", imported, alreadyPresent, failed });
}

async function syncFieldToGuide(field: PropertyField) {
  const definition = FIELD_BY_KEY[field.key];
  if (!definition) return;
  const { data: sections, error } = await supabase
    .from("guide_sections")
    .select("*")
    .eq("property_id", field.property_id)
    .order("sort_order");
  if (error) return fail(error);
  const matchingSections =
    sections?.filter(
      (item) =>
        item.section_key === definition.section.key ||
        item.section_key.split("-")[0] === definition.section.key,
    ) ?? [];
  if (!matchingSections.length) {
    if (field.status !== "found" || !field.value) return;
    const { error: insertError } = await supabase.from("guide_sections").insert({
      property_id: field.property_id,
      section_key: definition.section.key,
      title: definition.section.title,
      icon: definition.section.icon,
      sort_order: definition.section.order,
      is_visible: true,
      content: buildGuideContent(definition.section.key, {}, [
        { fieldKey: field.key, label: field.label, text: field.value },
      ]) as Json,
    });
    if (insertError) return fail(insertError);
    return;
  }
  for (const section of matchingSections) {
    const content = mergeFieldIntoGuideContent(section.section_key, section.content, {
      key: field.key,
      label: field.label,
      value: field.value,
    });
    const { error: updateError } = await supabase
      .from("guide_sections")
      .update({ content: content as Json })
      .eq("id", section.id);
    if (updateError) return fail(updateError);
  }
}

/** Human answer: always wins over imported values and keeps an existing guide in sync. */
export async function saveFieldAnswer(field: PropertyField, value: string) {
  const v = value.trim();
  const overridden =
    field.raw_value != null ? v !== (field.value ?? "").trim() || field.manually_overridden : true;
  const { data, error } = await supabase
    .from("property_fields")
    .update({
      value: v || null,
      status: v ? "found" : "missing",
      manually_verified: !!v,
      manually_overridden: overridden,
    })
    .eq("id", field.id)
    .select("*")
    .single();
  if (error) return fail(error);
  await syncFieldToGuide(data);
  return data;
}

export async function renameProperty(id: string, name: string) {
  const { error } = await supabase
    .from("properties")
    .update({ name: name.trim().slice(0, 120) || "Mon logement" })
    .eq("id", id);
  if (error) fail(error);
}

/** Preserve edited sections and media; publish only after all editor writes have completed. */
const publishing = new Map<string, Promise<void>>();
export function publishProperty(property: Property, fields: PropertyField[]): Promise<void> {
  const current = publishing.get(property.id);
  if (current) return current;
  const task = (async () => {
    const steps = missingGuideSteps(await ensureGuideSections(property.id, fields));
    if (steps.length) throw new FriendlyError(readyMessage(steps));
    // Reconcile on the server before the authoritative DB gate. Free guides still
    // work when Stripe is unavailable; paid publications fail closed in the DB.
    try {
      await reconcileBilling({ data: { organizationId: property.organization_id } });
    } catch {
      // The DB distinguishes an unpaid plan from a pending synchronization.
    }
    const { error } = await supabase.rpc("publish_property", { _property: property.id });
    if (error?.message === "hb_subscription_required")
      throw new FriendlyError("payments.subscriptionRequired");
    if (error?.message === "hb_billing_sync_required")
      throw new FriendlyError("payments.syncRequired");
    if (error)
      return fail(error, "La publication a échoué. Vos modifications sont conservées. Réessayez.");
  })();
  publishing.set(property.id, task);
  void task.finally(() => publishing.delete(property.id)).catch(() => {});
  return task;
}

export async function unpublishProperty(propertyId: string) {
  const { error } = await supabase
    .from("properties")
    .update({ status: "draft" })
    .eq("id", propertyId);
  if (error) fail(error);
}
