import { publicPreviewSchema, type PublicImportPreview } from "./public-preview";
import { FIELD_DEFS } from "./fields";
import { confidentialText } from "../public-guide-privacy";
import type { ExtractionResult } from "./types";
const key = "nona.preview.v1";
const lifetime = 30 * 60 * 1000;
const labels = {
  kitchen: "Cuisine",
  laundry: "Lave-linge",
  parking: "Parking",
  climate: "Climatisation",
  heating: "Chauffage",
  television: "Télévision",
  pool: "Piscine",
  noSmoking: "Non-fumeur",
  noParties: "Fêtes interdites",
};
function clean(text?: string) {
  return text &&
    !confidentialText(text) &&
    !/(?:https?:|@|\b(?:mdp|ssid|token)\b|(?:\d[ .()+-]*){8,})/iu.test(text)
    ? text.trim()
    : undefined;
}
export function transferable(input: PublicImportPreview): PublicImportPreview {
  const p = publicPreviewSchema.parse(input);
  const text = Object.fromEntries(
    Object.entries(p.text ?? {}).filter(
      ([k, v]) => !["contact", "emergency", "access"].includes(k) && clean(v),
    ),
  );
  return {
    name: clean(p.name),
    text,
    locality: clean(p.locality),
    capacity: p.capacity,
    amenities: p.amenities,
    rules: p.rules,
    arrival: p.arrival,
    departure: p.departure,
    places: p.places?.filter((place) => clean(place)),
    wifiAvailable: p.wifiAvailable,
    illustration: p.illustration,
  };
}
export function forgetPreview() {
  try {
    sessionStorage.removeItem(key);
  } catch {
    /* storage disabled */
  }
}
export function keepPreview(input: PublicImportPreview) {
  try {
    sessionStorage.setItem(key, JSON.stringify({ created: Date.now(), data: transferable(input) }));
    return true;
  } catch {
    return false;
  }
}
export function readPreview() {
  try {
    const item = JSON.parse(sessionStorage.getItem(key) ?? "null");
    if (
      item &&
      Number.isFinite(item.created) &&
      item.created <= Date.now() &&
      Date.now() - item.created < lifetime
    )
      return transferable(item.data);
  } catch {
    /* invalid or unavailable */
  }
  forgetPreview();
  return null;
}
export function reviewPreview(p: PublicImportPreview): ExtractionResult {
  const values: Record<string, string | undefined> = { ...p.text };
  function add(k: string, value?: string) {
    if (value && !values[k]?.includes(value))
      values[k] = [values[k], value].filter(Boolean).join("\n");
  }
  if (!values["arrival"]) add("arrival", p.arrival);
  if (!values["departure"]) add("departure", p.departure);
  if (p.locality && !values["address"]?.includes(p.locality)) add("description", p.locality);
  if (p.capacity) add("capacity", p.capacity + " personnes");
  for (const a of p.amenities ?? [])
    add(["parking", "kitchen", "climate", "pool"].includes(a) ? a : "equipment", labels[a]);
  for (const r of p.rules ?? []) add("rules", labels[r]);
  for (const place of p.places ?? []) add("recommendations", place);
  if (p.wifiAvailable) add("equipment", "Wi-Fi");
  return {
    propertyName: p.name ?? null,
    fields: FIELD_DEFS.map(({ key }) => {
      const value = values[key] || null;
      return {
        key,
        value,
        rawValue: value,
        status: value ? "to_verify" : "missing",
        confidence: value ? 0.7 : 0,
      };
    }),
  };
}

// Reuse the same public fields when editing a saved preview or returning from review.
export function previewEditText(candidate: ExtractionResult) {
  const lines = new Set<string>();
  if (candidate.propertyName) lines.add(candidate.propertyName);
  for (const { key, value } of candidate.fields) {
    if (!value) continue;
    if ((key === "arrival" || key === "departure") && /^\d{2}:\d{2}$/.test(value)) {
      lines.add((key === "arrival" ? "Arrivée : " : "Départ : ") + value);
    } else {
      for (const line of value.split("\n")) {
        if (line.trim()) lines.add(line.trim() === "Wi-Fi" ? "Wi-Fi disponible" : line.trim());
      }
    }
  }
  return [...lines].join("\n");
}
