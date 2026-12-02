// Keep this conservative boundary aligned with 0029_public_guide_privacy.sql.
// It applies before signing media, feeding the concierge, or saving offline.
export const confidentialText = (value: string) =>
  /password|passwort|mot[\s_-]*de[\s_-]*passe|contrase[ñn]a|senha|codice|c[oó]digo|access[_ -]?code|wifi[_ -]?password|keybox|lockbox|schl[üu]sselbox|confidentiel|confidential|confidenziale|confidencial|secret|(?:^|[^\p{L}\p{N}])(?:code|pin|digicode)(?:[^\p{L}\p{N}]|$)/iu.test(
    value,
  );

export function redactPublicValue(value: unknown): unknown {
  if (typeof value === "string") return confidentialText(value) ? undefined : value;
  if (Array.isArray(value))
    return value.map(redactPublicValue).filter((item) => item !== undefined);
  if (!value || typeof value !== "object") return value;
  const source = value as Record<string, unknown>;
  if (
    (source["content"] as Record<string, unknown> | undefined)?.["visibility"] === "private" ||
    (source["content"] as Record<string, unknown> | undefined)?.["private"] === true ||
    /^(wifi|access|keys)$/i.test(String(source["fieldKey"] ?? "")) ||
    /cl[eé]s?.*acc[eè]s|key collection|entry instructions|schl[üu]ssel.*zugang|entrega.*llaves|ritiro.*chiavi|entrega.*chaves/i.test(
      String(source["label"] ?? ""),
    ) ||
    source["visibility"] === "private" ||
    source["private"] === true ||
    ["label", "title", "fieldKey"].some((key) => confidentialText(String(source[key] ?? ""))) ||
    /^(wifi|access|keys|keybox|lockbox)(-|$)/i.test(String(source["key"] ?? ""))
  )
    return undefined;
  const result = Object.fromEntries(
    Object.entries(source).flatMap(([key, item]) => {
      if (confidentialText(key)) return [];
      const clean = redactPublicValue(item);
      return clean === undefined ? [] : [[key, clean]];
    }),
  );
  if (
    "content" in source &&
    JSON.stringify(result["content"]) !== JSON.stringify(source["content"])
  ) {
    delete result["translations"];
    delete result["media"];
    const content = result["content"] as Record<string, unknown> | undefined;
    if (content) {
      delete content["propertyMedia"];
      delete content["mediaMetadata"];
    }
  }
  return result;
}

export function publicGuideProjection<T>(guide: T): T {
  return redactPublicValue(guide) as T;
}
