import { useEffect, useState } from "react";
import { z } from "zod";
import { ArrivalTemplate, WifiTemplate } from "./GuideContent";
import { useI18n } from "@/lib/i18n";

const responseSchema = z.object({
  entryInstructions: z.string().nullable(),
  wifiSsid: z.string().nullable(),
  wifiPassword: z.string().nullable(),
  expiresAt: z.string(),
});
type Stay = z.infer<typeof responseSchema>;

export function GuestStayPanel({
  slug,
  onContact,
  onAccess,
}: {
  slug: string;
  onContact: (() => void) | undefined;
  onAccess: (active: boolean) => void;
}) {
  const [token, setToken] = useState<string>();
  useEffect(() => {
    const receive = () => {
      const match = /^#stay=([0-9a-f]{64})$/.exec(window.location.hash);
      if (!match) return;
      setToken(match[1]);
      // The fragment never reaches the server and is removed after reading.
      window.history.replaceState(window.history.state, "", location.pathname + location.search);
    };
    receive();
    window.addEventListener("hashchange", receive);
    return () => window.removeEventListener("hashchange", receive);
  }, []);

  return token ? (
    <AuthorizedStay
      key={slug + token}
      slug={slug}
      token={token}
      onContact={onContact}
      onAccess={onAccess}
    />
  ) : null;
}

function AuthorizedStay({
  slug,
  token,
  onContact,
  onAccess,
}: {
  slug: string;
  token: string;
  onContact: (() => void) | undefined;
  onAccess: (active: boolean) => void;
}) {
  const { locale, t } = useI18n();
  const [stay, setStay] = useState<Stay>();
  useEffect(() => {
    onAccess(!!stay);
    return () => onAccess(false);
  }, [stay, onAccess]);
  const [unavailable, setUnavailable] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    let request: AbortController | undefined;
    let expiry: ReturnType<typeof setTimeout> | undefined;
    const clear = () => {
      if (expiry) clearTimeout(expiry);
      setStay(undefined);
      setCopied(false);
      setUnavailable(true);
    };
    const refresh = async () => {
      request?.abort();
      const current = new AbortController();
      request = current;
      try {
        const response = await fetch("/api/public/stay-access", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ slug, token }),
          cache: "no-store",
          signal: AbortSignal.any([current.signal, AbortSignal.timeout(8000)]),
        });
        const parsed = response.ok ? responseSchema.safeParse(await response.json()) : null;
        if (!active || current.signal.aborted) return;
        const remaining = parsed?.success ? Date.parse(parsed.data.expiresAt) - Date.now() : NaN;
        if (!parsed?.success || !Number.isFinite(remaining) || remaining <= 0) {
          clear();
          return;
        }
        if (expiry) clearTimeout(expiry);
        setStay(parsed.data);
        setUnavailable(false);
        expiry = setTimeout(clear, Math.min(remaining, 2_147_483_647));
      } catch {
        if (active && !current.signal.aborted) clear();
      }
    };
    const offline = () => {
      request?.abort();
      clear();
    };
    void refresh();
    const interval = setInterval(refresh, 30_000);
    window.addEventListener("focus", refresh);
    window.addEventListener("offline", offline);
    window.addEventListener("online", refresh);
    return () => {
      active = false;
      request?.abort();
      clearInterval(interval);
      if (expiry) clearTimeout(expiry);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("offline", offline);
      window.removeEventListener("online", refresh);
    };
  }, [slug, token]);

  const [title, error, checking] = {
    fr: [
      "Mon séjour privé",
      "Accès indisponible. Vérifie ta connexion ou contacte ton hôte.",
      "Vérification de ton accès…",
    ],
    en: [
      "My private stay",
      "Access unavailable. Check your connection or contact your host.",
      "Checking your access…",
    ],
    es: [
      "Mi estancia privada",
      "Acceso no disponible. Comprueba tu conexión o contacta al anfitrión.",
      "Verificando el acceso…",
    ],
    de: [
      "Mein privater Aufenthalt",
      "Kein Zugriff. Prüfe deine Verbindung oder kontaktiere deinen Gastgeber.",
      "Zugang wird geprüft…",
    ],
    it: [
      "Il mio soggiorno privato",
      "Accesso non disponibile. Controlla la connessione o contatta l’host.",
      "Verifica in corso…",
    ],
    pt: [
      "A minha estadia privada",
      "Acesso indisponível. Verifica a ligação ou contacta o anfitrião.",
      "A verificar o acesso…",
    ],
  }[locale];
  const wifi =
    stay?.wifiSsid && stay.wifiPassword
      ? [
          { label: t("guest.network"), text: stay.wifiSsid },
          { label: t("guest.wifiPassword"), text: stay.wifiPassword },
        ]
      : null;
  return (
    <section aria-labelledby="guest-stay-title" className="mx-auto max-w-3xl space-y-4 px-4 py-5">
      <h2 tabIndex={-1} id="guest-stay-title" className="font-display text-2xl">
        {title}
      </h2>
      {!stay && (
        <p role="status">
          {unavailable ? error : checking}
          {unavailable && onContact && (
            <button className="btn btn-secondary ml-2" onClick={onContact}>
              {t("guest.sendMessage")}
            </button>
          )}
        </p>
      )}
      {stay?.entryInstructions && (
        <ArrivalTemplate
          items={[{ label: t("guest.arrivalInstructions"), text: stay.entryInstructions }]}
          t={t}
        />
      )}
      {wifi && (
        <WifiTemplate
          items={wifi}
          qrItems={wifi}
          t={t}
          copied={copied}
          onCopy={() => setCopied(true)}
        />
      )}
    </section>
  );
}
