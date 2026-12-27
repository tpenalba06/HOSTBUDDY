import { describe, expect, it } from "vitest";
import { FIELD_DEFS } from "./import-engine/fields";
import { editorFieldCopy } from "./editor-field-copy";
import { LOCALES, translations } from "./i18n";
import { createVillaMare, demoGuide } from "@/components/demo/villa-mare-fixture";
describe("guide languages", () => {
  it.each(LOCALES)("uses the selected language in the guest guide and editor (%s)", (locale) => {
    expect(demoGuide(createVillaMare(locale)).originalLocale).toBe(locale);
    for (const field of FIELD_DEFS) {
      const copy = editorFieldCopy(field, locale);
      expect(copy.label.trim()).toBeTruthy();
      expect(copy.question.trim()).toBeTruthy();
      if (locale !== "fr") expect(copy.question).not.toBe(field.question);
    }
    for (const key of [
      "draftSaved",
      "privateOnly",
      "optional",
      "verifyValue",
      "confirmValue",
      "later",
      "privateHint",
      "complete",
      "remaining",
    ])
      expect(translations[locale]["edit." + key]?.trim()).toBeTruthy();
  });
  it("preserves host wording and unknown fields", () => {
    for (const key of ["arrival", "custom"]) {
      const field = { key, label: "Mon titre", question: "Ma consigne" };
      expect(editorFieldCopy(field, "en")).toEqual({
        label: field.label,
        question: field.question,
      });
    }
  });
});
