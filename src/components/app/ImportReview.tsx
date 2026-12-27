import { FIELD_DEFS } from "@/lib/import-engine/fields";
import type { ExtractionResult } from "@/lib/import-engine/types";
import { photoRoleLabels } from "@/lib/import-engine/photo-roles";
import { useI18n } from "@/lib/i18n";
import { useState } from "react";

const BADGE_CLASS = {
  found: "bg-success-soft text-success",
  to_verify: "bg-warning-soft text-warning",
  missing: "bg-muted text-muted-foreground",
} as const;

export function ImportReview({
  value,
  onChange,
  onConfirm,
  onBack,
  busy = false,
  snapshot = false,
}: {
  value: ExtractionResult;
  onChange: (next: ExtractionResult) => void;
  onConfirm: () => void;
  onBack: () => void;
  busy?: boolean;
  snapshot?: boolean;
}) {
  const { locale, t } = useI18n();

  const found = value.fields.filter((field) => field.status === "found").length;
  const verify = value.fields.filter((field) => field.status === "to_verify").length;
  const [all, setAll] = useState(false);
  const [initialKeys] = useState(
    () => new Set(value.fields.filter((f) => f.value).map((f) => f.key)),
  );
  const missing = value.fields.filter((field) => field.status === "missing").length;
  const essentialMissing = value.fields.filter((field) => {
    const def = FIELD_DEFS.find((item) => item.key === field.key);
    return def?.essential && field.status !== "found";
  }).length;

  const updateName = (propertyName: string) => onChange({ ...value, propertyName });

  const updateField = (key: string, nextValue: string) => {
    onChange({
      ...value,
      fields: value.fields.map((field) => {
        if (field.key !== key) return field;
        const trimmed = nextValue.trim();
        return {
          ...field,
          value: trimmed || null,
          status: trimmed ? "found" : "missing",
          confidence: trimmed ? 1 : 0,
          manuallyVerified: Boolean(trimmed),
          manuallyOverridden: true,
        };
      }),
    });
  };

  return (
    <div className="mt-6">
      <button className="min-h-12 font-semibold text-primary" onClick={onBack} disabled={busy}>
        ← {t("common.back")}
      </button>

      <div className="mt-2">
        <h1 className="mt-1 text-3xl font-semibold">{t("importFlow.reviewTitle")}</h1>
        <p className="mt-2 text-muted-foreground">{t("importFlow.reviewHelp")}</p>
      </div>

      <p className="mt-2 text-sm font-bold">
        {found > 0 && (
          <>
            {t("property.found")} · {found}{" "}
          </>
        )}
        {verify > 0 && (
          <>
            {t("property.verify")} · {verify}
          </>
        )}
      </p>
      {!!value.analysis?.warnings.length && (
        <p role="status" className="mt-4 rounded-xl bg-warning-soft p-3">
          L’analyse assistée n’a pas pu être terminée. Le contenu détecté reste disponible
          ci-dessous : vérifiez les informations avant de créer votre brouillon.
        </p>
      )}

      <label className="mt-6 block">
        <span className="mb-1 block font-semibold">{t("importFlow.propertyName")}</span>
        <input
          className="field text-lg"
          value={value.propertyName ?? ""}
          placeholder={t("importFlow.propertyPlaceholder")}
          onChange={(event) => updateName(event.target.value)}
        />
      </label>

      {!value.photos?.length && (
        <p className="mt-3 text-sm">
          {locale === "fr"
            ? "Aucune photo importée. Les visuels NONA sont illustratifs."
            : "No photos imported. NONA images are illustrative."}
        </p>
      )}
      {!!value.photos?.length && (
        <section className="surface mt-6 p-4">
          <h2 className="text-xl">
            {t("importFlow.photos")} ({value.photos.length})
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {snapshot
              ? locale === "fr"
                ? "Références repérées dans le fichier. Ajoute les images que tu es autorisé à réutiliser depuis la galerie du logement."
                : "References found in the file. Add images you are authorized to reuse from the property gallery."
              : locale === "fr"
                ? "Les photos sont copiées à la création du brouillon si tu confirmes les droits. Si le site bloque une image, ajoute le fichier depuis la galerie du logement."
                : "Photos are copied when the draft is created if you confirm the rights. If the source blocks an image, upload the file from the property gallery."}
          </p>
          {!!value.photoCandidates?.length && (
            <p className="mt-2 text-sm text-muted-foreground">
              {[
                ...new Set(
                  value.photoCandidates.map(
                    (photo) => photoRoleLabels[photo.role][locale === "fr" ? 0 : 1],
                  ),
                ),
              ].join(" · ")}
            </p>
          )}
          {!snapshot && (
            <p className="mt-3 font-semibold" role="status">
              {value.photoRightsConfirmed
                ? t("edit.photosIncluded") + " · " + value.photos.length
                : t("edit.photosExcluded")}
            </p>
          )}
          {!snapshot && (
            <label className="mt-4 flex items-center gap-3">
              <input
                type="checkbox"
                className="h-6 w-6"
                checked={value.photoRightsConfirmed ?? false}
                onChange={(e) => onChange({ ...value, photoRightsConfirmed: e.target.checked })}
              />
              <span>{t("importFlow.photoRights")}</span>
            </label>
          )}
        </section>
      )}
      <div className="mt-6 space-y-3">
        {FIELD_DEFS.filter((def) => all || initialKeys.has(def.key) || initialKeys.size === 0)
          .sort((a, b) => Number(initialKeys.has(b.key)) - Number(initialKeys.has(a.key)))
          .map((def) => {
            const field = value.fields.find((item) => item.key === def.key);
            if (!field) return null;
            return (
              <article key={def.key} className="surface p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold">
                      {t(`field.${def.key}`)}
                      {def.essential && (
                        <span className="text-sm text-muted-foreground">
                          {" "}
                          · {t("property.important")}
                        </span>
                      )}
                    </p>
                    {field.rawValue && field.rawValue !== field.value && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        {t("importFlow.sourceSaved")}
                      </p>
                    )}
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ${BADGE_CLASS[field.status]}`}
                  >
                    {t(`property.${field.status === "to_verify" ? "verify" : field.status}`)}
                  </span>
                </div>

                <textarea
                  className="field mt-3 min-h-24"
                  disabled={busy}
                  value={field.value ?? ""}
                  placeholder={t("importFlow.fieldPrompt").replace(
                    "{label}",
                    t(`field.${def.key}`),
                  )}
                  aria-label={t(`field.${def.key}`)}
                  onChange={(event) => updateField(def.key, event.target.value)}
                />
                {field.status === "to_verify" &&
                  field.value?.trim() &&
                  !field.issues?.includes("conflicting_sources") && (
                    <button
                      type="button"
                      className="mt-2 min-h-12 font-semibold text-primary underline"
                      disabled={busy}
                      onClick={() =>
                        onChange({
                          ...value,
                          fields: value.fields.map((item) =>
                            item.key === field.key
                              ? { ...item, status: "found", confidence: 1, manuallyVerified: true }
                              : item,
                          ),
                        })
                      }
                    >
                      {t("importFlow.confirmField")}
                    </button>
                  )}
                {field.issues?.includes("conflicting_sources") && (
                  <p className="mt-2 text-sm text-warning">
                    Plusieurs informations diffèrent dans la source. Choisissez la bonne valeur.
                  </p>
                )}

                {field.rawValue && (
                  <details className="mt-2 text-sm text-muted-foreground">
                    <summary className="cursor-pointer py-2 font-medium">
                      {t("importFlow.sourceText")}
                    </summary>
                    <p className="whitespace-pre-line rounded-lg bg-muted p-3">{field.rawValue}</p>
                    <p className="mt-2">
                      Confiance indicative : {Math.round(field.confidence * 100)} % ·{" "}
                      {field.evidence?.some((item) => item.method === "local-ai")
                        ? "Classement assisté par l'IA locale"
                        : "Extraction du document"}
                    </p>
                    {value.analysis?.sourceUrl && (
                      <p className="mt-1 break-all">Source : {value.analysis.sourceUrl}</p>
                    )}
                  </details>
                )}
              </article>
            );
          })}
      </div>

      {missing > 0 && initialKeys.size > 0 && (
        <button
          type="button"
          className="min-h-12 underline"
          aria-expanded={all}
          onClick={() => setAll(!all)}
        >
          {all ? t("common.back") : t("property.complete") + " (" + missing + ")"}
        </button>
      )}
      {essentialMissing > 0 && (
        <p className="text-sm">
          {t("importFlow.importantMissing").replace("{count}", String(essentialMissing))}
        </p>
      )}
      <button
        className="btn btn-primary mt-6 w-full text-lg"
        onClick={onConfirm}
        disabled={busy || !value.propertyName?.trim()}
      >
        {busy ? t("importFlow.creating") : t("importFlow.create")}
      </button>
      <p className="mt-3 text-center text-sm text-muted-foreground">
        {t("importFlow.manualReview")}
      </p>
    </div>
  );
}
