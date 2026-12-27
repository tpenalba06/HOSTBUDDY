import { missingGuideSteps, readyMessage } from "@/lib/data/guide-readiness";
import { GuestStayEditor } from "@/components/app/GuestStayEditor";
import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { queryOptions, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { QrCode } from "lucide-react";
import {
  getProperty,
  type PhotoImportReceipt,
  photoReceiptKey,
  publishProperty,
  renameProperty,
  saveFieldAnswer,
  saveMessagingSetting,
  saveReviewConfiguration,
  unpublishProperty,
  type PropertyField,
} from "@/lib/data/properties";
import { FriendlyError, Loading, friendlyMessage } from "@/components/app/Friendly";
import { QrCard } from "@/components/app/QrCard";
import { useI18n } from "@/lib/i18n";
import { ManagerGuidePreview } from "@/components/app/ManagerGuidePreview";
import { listServices } from "@/lib/data/operations";
import { GuideEditor, realGuideEditorActions } from "@/components/app/GuideEditor";
import { useOrg } from "@/components/app/useOrg";
import { MessagingEditor, ReviewEditor } from "@/components/app/PropertySettingsEditors";
import { QuestionScreen } from "@/components/app/PropertyQuestionScreen";
import {
  PropertyEditorScreen,
  PropertyInformationScreen,
} from "@/components/app/PropertyEditorScreen";
import { ServicesEditor } from "@/components/app/ServicesEditor";

type Step = "review" | "complete" | "ready" | "contact";
const propertyQuery = (id: string) =>
  queryOptions({ queryKey: ["property", id], queryFn: () => getProperty(id) });

export const Route = createFileRoute("/_authenticated/app/p/$id")({
  validateSearch: (s: Record<string, unknown>): { step?: Step } =>
    s["step"] === "contact" ||
    s["step"] === "complete" ||
    s["step"] === "ready" ||
    s["step"] === "review"
      ? { step: s["step"] }
      : {},
  loader: async ({ context, params }) => {
    const d = await context.queryClient.ensureQueryData(propertyQuery(params.id));
    if (!d) throw notFound();
  },
  pendingComponent: () => <Loading />,
  errorComponent: () => <FriendlyError />,
  notFoundComponent: () => <PropertyNotFound />,
  component: PropertyPage,
});

function PropertyNotFound() {
  const { t } = useI18n();
  return (
    <div className="mt-10 text-center">
      <h1 className="text-2xl font-semibold">{t("property.notFound")}</h1>
      <Link to="/app" className="btn btn-primary mt-6">
        {t("property.backProperties")}
      </Link>
    </div>
  );
}

const priority = (key: string) => (key === "arrival" ? 0 : key === "departure" ? 1 : 2);
const BADGE_CLASS = {
  found: "bg-success-soft text-success",
  to_verify: "bg-warning-soft text-warning",
  missing: "bg-muted text-muted-foreground",
} as const;

function useSaved() {
  const [saved, setSaved] = useState(false);
  const t = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(t.current), []);
  return [
    saved,
    () => {
      setSaved(true);
      clearTimeout(t.current);
      t.current = setTimeout(() => setSaved(false), 2200);
    },
  ] as const;
}

function PropertyPage() {
  const { t } = useI18n();
  const { id } = Route.useParams();
  const search = Route.useSearch();
  const nav = useNavigate({ from: Route.fullPath });
  const qc = useQueryClient();
  const { data } = useSuspenseQuery(propertyQuery(id));
  const org = useOrg();
  const { property, fields, review, destinations, sections, media, messagingEnabled } = data!;
  const step: Step = search.step ?? "review";
  const setStep = (s: Step) => nav({ search: { step: s } });
  const [saved, flashSaved] = useSaved();
  const [editing, setEditing] = useState<PropertyField | null>(null);
  const beforeLeave = useRef<(() => Promise<boolean>) | null>(null);
  const [mode, setMode] = useState<"guide" | "details" | "services" | "reviews">(
    step === "contact" ? "details" : "guide",
  );
  useEffect(() => {
    if (step === "contact") {
      setMode("details");
      requestAnimationFrame(() => document.getElementById("guide-messaging")?.focus());
    }
  }, [step, id]);

  const [preview, setPreview] = useState(false);
  const gaps = missingGuideSteps(sections);
  const [previewServices, setPreviewServices] = useState<
    NonNullable<import("@/components/guest/guide-model").GuideViewData["services"]>
  >([]);
  const openPreview = async () => {
    await qc.invalidateQueries({ queryKey: ["property", id] });
    const services = await listServices(property.organization_id, id);
    const photos = await import("@/lib/data/operations").then((m) =>
      m.listServicePhotos(property.organization_id, id),
    );
    setPreviewServices(
      services
        .filter((service) => service.is_active)
        .map((service) => ({
          id: service.id,
          name: service.name,
          description: service.description,
          price: Number(service.price),
          imagePath: photos.find((photo) => photo.path === service.image_path)?.url ?? null,
          pricingType: service.pricing_type as "fixed" | "per_person",
        })),
    );
    setPreview(true);
  };

  const refresh = (f: PropertyField) => {
    qc.setQueryData(
      propertyQuery(id).queryKey,
      (old) => old && { ...old, fields: old.fields.map((x) => (x.id === f.id ? f : x)) },
    );
    void qc.invalidateQueries({ queryKey: ["property", id] });
    void qc.invalidateQueries({ queryKey: ["properties"] });
    flashSaved();
  };

  const todo = useMemo(
    () =>
      fields
        .filter((f) => f.essential && f.status !== "found")
        .sort((a, b) => priority(a.key) - priority(b.key)),
    [fields],
  );
  const remaining = fields.filter((f) => f.status !== "found" && f.essential).length;
  if (org.role === "member")
    return (
      <div className="py-6">
        <Link to="/app" className="inline-block min-h-12 py-3 font-semibold text-primary">
          ← {t("app.myProperties")}
        </Link>
        <h1 className="mt-2 text-3xl font-semibold">{property.name}</h1>
        <p className="mt-2 text-muted-foreground">
          Vous pouvez consulter ce guide. Un Responsable ou le Patron peut modifier son contenu.
        </p>
        {property.status === "published" && (
          <a
            href={`/l/${property.slug}`}
            target="_blank"
            rel="noreferrer"
            className="btn btn-primary mt-6"
          >
            Voir le guide voyageur
          </a>
        )}
      </div>
    );

  if (preview)
    return (
      <ManagerGuidePreview
        data={{ property, fields, sections, media }}
        resolveMediaUrl={realGuideEditorActions.resolveMediaUrl}
        extras={{ services: previewServices }}
        onBack={() => setPreview(false)}
      />
    );

  const SavedBadge = (
    <div
      aria-live="polite"
      className={`fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-full bg-ink px-5 py-3 font-semibold text-ink-foreground shadow-phone transition ${saved ? "opacity-100" : "pointer-events-none opacity-0"}`}
    >
      ✓ {t("common.saved")}
    </div>
  );

  if (editing) {
    return (
      <>
        {SavedBadge}
        <QuestionScreen
          onSave={saveFieldAnswer}
          field={editing}
          onBack={() => setEditing(null)}
          onSaved={(f) => {
            refresh(f);
            setEditing(null);
          }}
        />
      </>
    );
  }

  if (step === "complete") {
    return (
      <>
        {SavedBadge}
        <CompletionFlow
          fields={todo}
          onExit={() => setStep("review")}
          onSaved={refresh}
          onDone={() => {
            setMode("guide");
            setStep("review");
          }}
        />
      </>
    );
  }

  if (step === "ready") {
    return (
      <>
        {SavedBadge}
        <ReadyScreen
          missing={missingGuideSteps(sections)}
          property={property}
          fields={fields}
          onEdit={() => {
            setMode("guide");
            setStep("review");
          }}
          onPublished={async (published) => {
            await Promise.all([
              qc.invalidateQueries({ queryKey: ["property", id] }),
              qc.invalidateQueries({ queryKey: ["properties"] }),
            ]);
            if (published) await nav({ to: "/app", search: { published: id } });
          }}
        />
      </>
    );
  }

  return (
    <>
      {SavedBadge}
      <PropertyEditorScreen
        property={property}
        mode={mode}
        onModeChange={async (next) => {
          if (mode === next || (beforeLeave.current && !(await beforeLeave.current()))) return;
          setMode(next);
          if (step === "contact") void nav({ search: { step: "review" }, replace: true });
        }}
        onBack={() => nav({ to: "/app" })}
        onPreview={openPreview}
        onRename={(name) => renameProperty(id, name)}
        onSaved={() => {
          flashSaved();
          void qc.invalidateQueries({ queryKey: ["property", id] });
          void qc.invalidateQueries({ queryKey: ["properties"] });
        }}
        backAction={
          <Link
            to="/app"
            className="inline-flex min-h-12 items-center rounded-xl border bg-card px-4 font-semibold text-primary shadow-sm transition hover:border-primary"
          >
            ← {t("app.myProperties")}
          </Link>
        }
        previewAction={
          <div className="grid w-full grid-cols-2 gap-2 @sm:w-auto">
            <a
              href={`/l/${property.slug}`}
              target="_blank"
              rel="noreferrer"
              className="btn btn-secondary min-h-12"
            >
              {t("edit.online")}
            </a>
            <button
              type="button"
              className="btn btn-secondary min-h-12"
              onClick={() => setStep("ready")}
            >
              <QrCode className="h-5 w-5" />
              {gaps.length ? t("property.publish") : t("edit.share")}
            </button>
          </div>
        }
      >
        {mode === "guide" && (
          <div className="mt-7">
            <GuideEditor
              beforeLeave={beforeLeave}
              photoReceipt={qc.getQueryData<PhotoImportReceipt>(photoReceiptKey(org.id, id))}
              data={{ property, fields, sections, media }}
              onChanged={() => qc.invalidateQueries({ queryKey: ["property", id] })}
              onPreview={openPreview}
              onPublish={async () => {
                await publishProperty(property, fields);
                await qc.invalidateQueries({ queryKey: ["property", id] });
                await qc.invalidateQueries({ queryKey: ["properties"] });
                if (property.status !== "published")
                  await nav({ to: "/app", search: { published: id } });
              }}
            />
          </div>
        )}
        {mode === "guide" && property.status === "published" && (
          <GuestStayEditor key={property.id} id={property.id} slug={property.slug} />
        )}
        {mode === "details" && (
          <>
            <>
              <PropertyInformationScreen
                fields={fields}
                onEdit={setEditing}
                onComplete={() => setStep(remaining ? "complete" : "ready")}
              />
              <div id="guide-messaging" tabIndex={-1} className="scroll-mt-24">
                <MessagingEditor
                  onSave={(enabled) => saveMessagingSetting(property.id, enabled)}
                  initial={messagingEnabled}
                  onSaved={() => {
                    flashSaved();
                    qc.invalidateQueries({ queryKey: ["property", id] });
                  }}
                />
              </div>
            </>
          </>
        )}
        {mode === "services" && (
          <div className="mt-7">
            <ServicesEditor organizationId={property.organization_id} propertyId={property.id} />
          </div>
        )}
        {mode === "reviews" && (
          <>
            <ReviewEditor
              onSave={(settings, links) => saveReviewConfiguration(property.id, settings, links)}
              initial={review}
              initialDestinations={destinations}
              onSaved={flashSaved}
            />
          </>
        )}
      </PropertyEditorScreen>
    </>
  );
}

function CompletionFlow({
  onExit,
  fields,
  onSaved,
  onDone,
}: {
  onExit: () => void;
  fields: PropertyField[];
  onSaved: (f: PropertyField) => void;
  onDone: () => void;
}) {
  const [queue] = useState(() => fields.map((f) => f.id));
  const [i, setI] = useState(0);
  const field = fields.find((f) => f.id === queue[i]) ?? null;
  useEffect(() => {
    if (i >= queue.length) onDone();
  }, [i, queue.length, onDone]);
  if (!field) return null;
  return (
    <QuestionScreen
      onSave={saveFieldAnswer}
      field={field}
      key={field.id}
      onBack={onExit}
      progress={{ i, n: queue.length }}
      onSaved={(f) => {
        onSaved(f);
        setI(i + 1);
      }}
      onSkip={() => setI(i + 1)}
    />
  );
}

function ReadyScreen({
  missing,
  property,
  fields,
  onEdit,
  onPublished,
}: {
  property: { id: string; name: string; slug: string; status: string } & Parameters<
    typeof publishProperty
  >[0];
  fields: PropertyField[];
  onEdit: () => void;
  missing: string[];
  onPublished: (published: boolean) => Promise<void>;
}) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const published = property.status === "published";
  const pending = fields.filter((f) => f.status !== "found").length;
  const publish = async () => {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await publishProperty(property, fields);
      await onPublished(true);
    } catch (e) {
      setError(friendlyMessage(e));
    } finally {
      setBusy(false);
    }
  };
  if (!published) {
    return (
      <div className="mt-6">
        <button className="min-h-12 font-semibold text-primary" onClick={onEdit}>
          ← Modifier le livret
        </button>
        <h1 className="mt-2 text-3xl font-semibold">
          {missing.length ? "Finaliser" : "Publier"} {property.name}
        </h1>
        <p className="mt-3 text-lg">
          {missing.length ? readyMessage(missing) : t("property.confirmed")}
        </p>
        {pending > 0 && (
          <p className="mt-3 rounded-xl bg-warning-soft p-3">
            {pending} information{pending > 1 ? "s" : ""} à vérifier ou manquante
            {pending > 1 ? "s" : ""} ne {pending > 1 ? "seront" : "sera"} pas affichée
            {pending > 1 ? "s" : ""}. Vous pourrez les ajouter plus tard.
          </p>
        )}
        {error && (
          <p role="alert" className="mt-3 rounded-xl bg-warning-soft p-3">
            {error}
          </p>
        )}
        <button
          className="btn btn-primary mt-6 w-full text-lg"
          disabled={busy || !!missing.length}
          onClick={publish}
        >
          {busy ? "…" : t("property.publish")}
        </button>
      </div>
    );
  }
  return (
    <div className="mt-8 text-center">
      <h1 className="mt-2 text-3xl font-semibold">{property.name}</h1>
      {missing.length ? (
        <p className="my-4 rounded-xl bg-warning-soft p-4">
          {readyMessage(missing)} La version en ligne reste consultable.
        </p>
      ) : (
        <div className="my-8">
          <p>Ce lien public ne contient pas les accès privés du séjour.</p>
          <QrCard slug={property.slug} name={property.name} />
        </div>
      )}
      <div className="mx-auto grid max-w-sm gap-3">
        <a
          href={`/l/${property.slug}`}
          target="_blank"
          rel="noreferrer"
          className="btn btn-primary text-lg"
        >
          {t("property.viewGuide")}
        </a>
        <button className="btn btn-secondary" onClick={onEdit}>
          {t("property.customize")}
        </button>
        {error && (
          <p role="alert" className="rounded-xl bg-warning-soft p-3">
            {error}
          </p>
        )}
        <button
          className="min-h-12 font-medium text-destructive underline"
          disabled={busy}
          onClick={async () => {
            if (!window.confirm("Mettre ce guide hors ligne ?")) return;
            setBusy(true);
            try {
              await unpublishProperty(property.id);
              await onPublished(false);
              onEdit();
            } catch (e) {
              setError(friendlyMessage(e));
            } finally {
              setBusy(false);
            }
          }}
        >
          {busy ? "Mise hors ligne…" : "Mettre le guide hors ligne"}
        </button>
        <Link to="/app" className="min-h-12 py-3 font-medium text-muted-foreground">
          Retour à mes logements
        </Link>
      </div>
    </div>
  );
}
