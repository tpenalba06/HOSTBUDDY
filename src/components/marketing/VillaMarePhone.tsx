import {
  previewEditText,
  reviewPreview,
  readPreview,
  keepPreview,
  forgetPreview,
} from "@/lib/import-engine/preview-transfer";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Link2, AlignLeft, Check, Maximize2 } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useI18n } from "@/lib/i18n";
import { MAX_IMPORT_CHARACTERS } from "@/lib/import-engine/document-extractor";
import {
  previewPastedDocument,
  type PublicImportPreview,
} from "@/lib/import-engine/public-preview";
import { importPublicPreview } from "@/lib/import-engine/public-preview.functions";
import { importFailureText } from "@/lib/import-engine/import-failure";

const formCopy = {
  fr: [
    "Essayez avec votre logement",
    "Aperçu gratuit et sans compte. Si le lien est bloqué, collez le texte de l’annonce.",
    "Coller un lien",
    "Coller du texte",
    "Lien public du logement",
    "Texte de l’annonce",
    "Je dispose des droits pour afficher les photos de cette annonce.",
    "Lecture…",
    "Générer mon aperçu",
  ],
  en: [
    "Try it with your property",
    "Free preview, no account needed. If a link is blocked, paste the listing text.",
    "Paste a link",
    "Paste text",
    "Public listing URL",
    "Listing text",
    "I have permission to display this listing’s photos.",
    "Reading…",
    "Generate preview",
  ],
  es: [
    "Pruébalo con tu alojamiento",
    "Vista previa gratuita y sin cuenta. Si el enlace está bloqueado, pega el texto del anuncio.",
    "Pegar un enlace",
    "Pegar texto",
    "Enlace público del alojamiento",
    "Texto del anuncio",
    "Tengo permiso para mostrar las fotos de este anuncio.",
    "Leyendo…",
    "Generar mi vista previa",
  ],
  de: [
    "Mit deiner Unterkunft ausprobieren",
    "Kostenlose Vorschau ohne Konto. Ist der Link gesperrt, füge den Anzeigentext ein.",
    "Link einfügen",
    "Text einfügen",
    "Öffentlicher Unterkunftslink",
    "Anzeigentext",
    "Ich darf die Fotos dieser Anzeige anzeigen.",
    "Wird gelesen…",
    "Vorschau erstellen",
  ],
  it: [
    "Prova con il tuo alloggio",
    "Anteprima gratuita senza account. Se il link è bloccato, incolla il testo dell’annuncio.",
    "Incolla un link",
    "Incolla testo",
    "Link pubblico dell’alloggio",
    "Testo dell’annuncio",
    "Ho il permesso di mostrare le foto di questo annuncio.",
    "Lettura…",
    "Genera la mia anteprima",
  ],
  pt: [
    "Experimenta com o teu alojamento",
    "Pré-visualização gratuita e sem conta. Se a ligação estiver bloqueada, cola o texto do anúncio.",
    "Colar uma ligação",
    "Colar texto",
    "Ligação pública do alojamento",
    "Texto do anúncio",
    "Tenho autorização para mostrar as fotografias deste anúncio.",
    "A ler…",
    "Gerar a minha pré-visualização",
  ],
} as const;

const welcome = {
  fr: [
    "Votre livret d’accueil",
    "en quelques clics.",
    "Collez le lien ou le texte de votre annonce. NONA crée un livret à partager avec vos voyageurs.",
    "Gratuit et sans inscription",
    "Agrandir la démo",
  ],
  en: [
    "Your welcome guide",
    "in a few clicks.",
    "Paste your listing. NONA creates a guide your guests can open on their phones.",
    "Free, no sign-up needed",
    "Expand demo",
  ],
  es: [
    "Tu guía de bienvenida",
    "en pocos clics.",
    "Pega tu anuncio. NONA crea una guía que tus huéspedes pueden abrir en el móvil.",
    "Gratis y sin registro",
    "Ampliar demo",
  ],
  de: [
    "Deine Gästemappe",
    "in wenigen Klicks.",
    "Füge dein Inserat ein. NONA erstellt einen Guide für das Smartphone deiner Gäste.",
    "Kostenlos und ohne Anmeldung",
    "Demo vergrößern",
  ],
  it: [
    "La tua guida di benvenuto",
    "in pochi clic.",
    "Incolla il tuo annuncio. NONA crea una guida che i tuoi ospiti possono aprire sul telefono.",
    "Gratis e senza registrazione",
    "Ingrandisci demo",
  ],
  pt: [
    "O teu guia de boas-vindas",
    "em poucos cliques.",
    "Cola o teu anúncio. A NONA cria um guia que os hóspedes podem abrir no telemóvel.",
    "Grátis e sem registo",
    "Ampliar demonstração",
  ],
} as const;

export function VillaMarePhone() {
  const { locale, t } = useI18n();
  const fr = locale === "fr";
  const copy = formCopy[locale];
  const [title, accent, intro, free, expand] = welcome[locale];
  const [linkValue, setLinkValue] = useState("");
  const [textValue, setTextValue] = useState("");
  const screen = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const previewArea = useRef<HTMLDivElement>(null);
  const pastedText = useRef<HTMLTextAreaElement>(null);
  const focusTextAfterFallback = useRef(false);
  const [scale, setScale] = useState(0);
  const [mode, setMode] = useState<"url" | "text">("url");
  const [canRestore, setCanRestore] = useState(false);
  function restorePreview() {
    const restored = readPreview();
    setCanRestore(false);
    if (restored) {
      setMessage("");
      setPreview(restored);
      setMode("text");
      setTextValue(previewEditText(reviewPreview(restored)));
    }
  }
  useEffect(restorePreview, []);
  const [preview, setPreview] = useState<PublicImportPreview | null>(null);
  const [photos, setPhotos] = useState<string[]>([]);
  const [photoError, setPhotoError] = useState("");
  useEffect(() => () => photos.forEach((url) => URL.revokeObjectURL(url)), [photos]);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!preview || !previewArea.current) return;
    if (window.matchMedia("(min-width: 900px)").matches) {
      if (previewArea.current.getBoundingClientRect().top < 0) {
        previewArea.current.scrollIntoView({ block: "center" });
      }
      return;
    }
    previewArea.current?.focus({ preventScroll: true });
    previewArea.current?.scrollIntoView({ block: "start" });
  }, [preview]);

  useEffect(() => {
    if (mode === "text" && !pending && focusTextAfterFallback.current) {
      focusTextAfterFallback.current = false;
      pastedText.current?.focus();
    }
  }, [mode, pending]);

  useEffect(() => {
    const element = screen.current;
    if (!element) return;
    const measure = () => setScale(element.getBoundingClientRect().width / 390);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const send = () =>
      frame.current?.contentWindow?.postMessage(
        { type: "nona-import-preview", preview, photos },
        window.location.origin,
      );
    const ready = (event: MessageEvent) => {
      if (
        event.origin === window.location.origin &&
        event.source === frame.current?.contentWindow &&
        event.data === "nona-phone-ready"
      )
        send();
    };
    window.addEventListener("message", ready);
    send();
    return () => window.removeEventListener("message", ready);
  }, [preview, photos]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const value = String(new FormData(event.currentTarget).get("listing") ?? "").trim();
    if (!value) return;
    setCanRestore(false);
    setPreview(null);
    setPhotos([]);
    setPending(true);
    setMessage("");
    try {
      let result: PublicImportPreview;
      if (mode === "text") {
        result = previewPastedDocument(value);
      } else {
        const response = await importPublicPreview({
          data: {
            url: value,
            photoRightsConfirmed: new FormData(event.currentTarget).get("photoRights") === "on",
          },
        });
        if (response.status !== "ok") {
          if (response.status !== "limited" && response.status !== "authorization_required") {
            focusTextAfterFallback.current = true;
            setMode("text");
          }
          setMessage(importFailureText(response, fr));
          return;
        }
        result = response.preview;
      }
      const count =
        [
          result.name,
          result.locality,
          result.arrival,
          result.departure,
          result.capacity,
          result.wifiAvailable,
        ].filter(Boolean).length +
        (result.places?.length ?? 0) +
        (result.amenities?.length ?? 0) +
        (result.rules?.length ?? 0) +
        Object.keys(result.text ?? {}).length;
      if (!count) {
        setMessage(
          fr
            ? "Ajoutez quelques détails, par exemple le nom du logement, l’adresse ou les horaires."
            : "Add a few details, such as the property name, address, or arrival time.",
        );
        return;
      }
      forgetPreview();
      setPhotos([]);
      setPhotoError("");
      setPreview(result);
      setMessage(
        fr
          ? `${count} information(s) extraite(s). À vérifier avant publication.`
          : `${count} detail(s) extracted. Review before publishing.`,
      );
    } catch {
      setMessage(
        fr
          ? "Aperçu indisponible. Vérifie le lien ou colle le texte."
          : "Preview unavailable. Check the link or paste the text.",
      );
    } finally {
      setCanRestore(!!readPreview());
      setPending(false);
    }
  }

  return (
    <div className="nona-welcome-grid">
      <div className="nona-welcome-copy">
        <h1>
          {title} <span>{accent}</span>
        </h1>
        <p className="nona-intro">{intro}</p>
        <form id="try-your-property" onSubmit={submit} className="nona-try">
          <h2 className="sr-only">{copy[0]}</h2>
          <div className="nona-modes">
            <button
              type="button"
              aria-pressed={mode === "url"}
              disabled={pending || !scale}
              className={`btn min-h-11 ${mode === "url" ? "btn-primary" : "btn-secondary"}`}
              onClick={() => {
                setMode("url");
                setMessage("");
              }}
            >
              <Link2 size={18} />
              {copy[2]}
            </button>
            <button
              type="button"
              aria-pressed={mode === "text"}
              disabled={pending || !scale}
              className={`btn min-h-11 ${mode === "text" ? "btn-primary" : "btn-secondary"}`}
              onClick={() => {
                setMode("text");
                setMessage("");
              }}
            >
              <AlignLeft size={18} />
              {copy[3]}
            </button>
          </div>
          <label className="block space-y-1 text-sm font-semibold">
            <span className="sr-only">{mode === "url" ? copy[4] : copy[5]}</span>
            {mode === "url" ? (
              <input
                key="url"
                type="url"
                name="listing"
                required
                maxLength={2000}
                placeholder={fr ? "Collez le lien de votre annonce" : copy[4]}
                value={linkValue}
                onChange={(event) => setLinkValue(event.target.value)}
                disabled={pending}
                className="w-full rounded-lg border bg-background px-3 py-2"
              />
            ) : (
              <textarea
                ref={pastedText}
                key="text"
                name="listing"
                required
                maxLength={MAX_IMPORT_CHARACTERS}
                rows={4}
                placeholder={copy[5]}
                value={textValue}
                onChange={(event) => setTextValue(event.target.value)}
                disabled={pending}
                className="w-full rounded-lg border bg-background px-3 py-2"
              />
            )}
          </label>
          {mode === "url" && linkValue.trim() && (
            <label className="nona-rights flex items-start gap-2 text-sm" key={linkValue.trim()}>
              <input type="checkbox" name="photoRights" className="mt-0.5" />
              {copy[6]}
            </label>
          )}
          {mode === "url" && /booking\.com/i.test(linkValue) && (
            <p role="status">
              {fr
                ? "Booking peut bloquer la lecture. Le texte de l’annonce reste utilisable."
                : "Booking may block access. You can also paste the listing text."}
            </p>
          )}
          <button className="btn btn-primary min-h-12 w-full" disabled={pending || !scale}>
            {pending ? copy[7] : copy[8]} <ArrowRight size={20} />
          </button>
          {canRestore && (
            <button type="button" className="min-h-11 underline" onClick={restorePreview}>
              {fr ? "Retrouver mon aperçu précédent" : "Restore my previous preview"}
            </button>
          )}
          {!message && (
            <p className="nona-free">
              <Check size={16} />
              {free}
            </p>
          )}
          {message && (
            <p className="text-sm" role="status">
              {message}
            </p>
          )}
          {preview && (
            <div className="space-y-2 border-t pt-3">
              <a
                href="#property-preview"
                className="btn btn-secondary min-h-11 w-full min-[900px]:hidden"
              >
                {fr ? "Voir mon aperçu" : "View my preview"}
              </a>
              <Link
                to="/auth"
                search={{ mode: "login" }}
                onClick={(event) => {
                  if (!keepPreview(preview)) {
                    event.preventDefault();
                    setMessage(
                      fr
                        ? "Le stockage est indisponible. Gardez cet onglet ouvert."
                        : "Storage unavailable. Keep this tab open.",
                    );
                  }
                }}
                className="btn btn-primary min-h-11 w-full"
              >
                {fr ? "Reprendre après connexion" : "Continue after login"}
              </Link>
              <p className="text-xs text-muted-foreground">
                {fr
                  ? "En continuant, vous gardez les informations publiques 30 min dans cet onglet, sans photos ni contacts. Accès sur invitation."
                  : "Continue to keep public details in this tab for 30 min, without photos or contacts. Invitation only."}
              </p>
            </div>
          )}
          {preview && (
            <p className="text-sm">
              {preview.sourcePhotos?.length
                ? (fr ? "Photos détectées" : "Photos detected") +
                  " · " +
                  preview.sourcePhotos.length
                : fr
                  ? "Visuels NONA illustratifs sauf photos ajoutées."
                  : "Illustrations unless you add photos."}
            </p>
          )}
          {preview && (
            <details className="space-y-2">
              <summary className="cursor-pointer text-sm">
                {fr ? "Personnaliser les photos" : "Customize photos"}
              </summary>
              <label className="block text-sm font-semibold">
                {fr ? "Ajouter mes photos" : "Add my photos"}
                <input
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp"
                  className="field mt-1 w-full"
                  onChange={(event) => {
                    const files = Array.from(event.currentTarget.files ?? []);
                    event.currentTarget.value = "";
                    if (!files.length) return;
                    if (
                      files.length > 6 ||
                      files.some(
                        (file) =>
                          !/^(image\/(jpeg|png|webp))$/.test(file.type) ||
                          !file.size ||
                          file.size > 5_000_000,
                      )
                    ) {
                      setPhotoError(
                        fr
                          ? "Choisis jusqu’à 6 photos JPEG, PNG ou WebP de 5 Mo chacune."
                          : "Choose up to 6 JPEG, PNG or WebP photos, each under 5 MB.",
                      );
                      return;
                    }
                    setPhotoError("");
                    setPhotos(files.map((file) => URL.createObjectURL(file)));
                  }}
                />
              </label>
              <p className="text-xs">
                {fr
                  ? "Utilise des photos que tu as le droit de montrer. Elles restent dans ce navigateur."
                  : "Use photos you have permission to show. They stay in this browser."}
              </p>
              {photos.length > 0 && (
                <button type="button" className="min-h-11 underline" onClick={() => setPhotos([])}>
                  {fr ? "Retirer mes photos" : "Remove my photos"}
                </button>
              )}
              {photoError && <p role="alert">{photoError}</p>}
            </details>
          )}
          {preview && (
            <button
              type="button"
              className="min-h-11 underline"
              onClick={() => {
                forgetPreview();
                setLinkValue("");
                setTextValue("");
                setPreview(null);
                setPhotos([]);
                setPhotoError("");
                setMessage("");
              }}
            >
              {fr ? "Revenir à Villa Mare" : "Back to Villa Mare"}
            </button>
          )}
        </form>
      </div>
      <div className="nona-stage" data-generated={!!preview}>
        <div id="property-preview" ref={previewArea} tabIndex={-1}>
          <div className="hb-marketing-phone shadow-phone">
            <div ref={screen} className="hb-marketing-phone-screen">
              <iframe
                ref={frame}
                src={`/phone-preview?lang=${locale}`}
                title={
                  preview
                    ? fr
                      ? "Aperçu de votre logement"
                      : "Your property preview"
                    : `${t("demo.guest")} — Villa Mare`
                }
                width={390}
                height={844}
                allow="clipboard-write"
                style={{ transform: `scale(${scale})`, visibility: scale ? "visible" : "hidden" }}
              />
            </div>
          </div>
          {!preview && (
            <Link to="/demo" search={{ mode: "guest" }} className="nona-expand">
              <Maximize2 size={16} />
              {expand}
            </Link>
          )}
          {preview && (
            <div className="grid gap-2 min-[900px]:hidden">
              <a className="nona-expand" href="#try-your-property">
                {fr ? "Modifier ma saisie" : t("common.edit")}
              </a>
              <p className="text-sm">
                {fr
                  ? "Sur invitation · infos publiques conservées 30 min dans cet onglet, sans photos ni contacts."
                  : "Invitation only · public details in this tab for 30 min, no photos or contacts."}
              </p>
              <Link
                to="/auth"
                search={{ mode: "login" }}
                onClick={(event) => {
                  if (!keepPreview(preview)) {
                    event.preventDefault();
                    setMessage(
                      fr
                        ? "Le stockage est indisponible. Gardez cet onglet ouvert."
                        : "Storage unavailable. Keep this tab open.",
                    );
                  }
                }}
                className="btn btn-primary min-h-11 w-full"
              >
                {fr ? "Reprendre après connexion" : "Continue after login"}
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
