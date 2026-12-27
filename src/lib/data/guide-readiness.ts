import { publicGuideProjection } from "../public-guide-privacy";
import type { GuideSection } from "./properties";

// Inspect the same public content the guest receives, after all pending edits.
export function missingGuideSteps(
  sections: Pick<GuideSection, "section_key" | "is_visible" | "content">[],
) {
  const missing: string[] = [];
  for (const [key, label] of [
    ["arrival", "Arrivée"],
    ["departure", "Départ"],
  ] as const) {
    const present = sections.some((section) => {
      if (!section.is_visible || section.section_key.split("-")[0] !== key) return false;
      const visible = publicGuideProjection({ key, content: section.content })?.content as
        { items?: { text?: string }[] } | undefined;
      return visible?.items?.some(
        (item) =>
          typeof item.text === "string" &&
          /[\p{L}\p{N}]{2}/u.test(item.text) &&
          !/^(?:à compléter|à vérifier|n\/a|test|à venir)$/iu.test(item.text.trim()),
      );
    });
    if (!present) missing.push(label);
  }
  return missing;
}
export function readyMessage(missing: string[]) {
  return (
    "Avant de publier, ajoutez une indication visible dans " +
    missing.join(" et ") +
    ". Gardez les codes dans l’accès privé."
  );
}
