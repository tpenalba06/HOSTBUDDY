import { readPreview } from "@/lib/import-engine/preview-transfer";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { Logo } from "@/components/shared/Logo";
import { supabase } from "@/integrations/supabase/client";
import { LanguageSelect } from "@/components/i18n/LanguageSelect";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/auth")({
  validateSearch: (
    s: Record<string, unknown>,
  ): { mode?: "login" | "signup" | "forgot" | "reset" } =>
    s["mode"] === "login" ||
    s["mode"] === "signup" ||
    s["mode"] === "forgot" ||
    s["mode"] === "reset"
      ? { mode: s["mode"] as "login" | "signup" | "forgot" | "reset" }
      : {},
  head: () => ({
    meta: [
      { title: "Essayer NONA gratuitement" },
      {
        name: "description",
        content: "Créez votre compte en 30 secondes. 1 logement gratuit, sans carte bancaire.",
      },
      { property: "og:title", content: "Essayer NONA gratuitement" },
      { property: "og:description", content: "1 logement gratuit, sans carte bancaire." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

const signupSchema = z.object({
  firstName: z.string().trim().min(1, "Indiquez votre prénom").max(60),
  email: z.string().trim().email("Cette adresse e-mail ne semble pas correcte").max(255),
  password: z.string().min(8, "Le mot de passe doit contenir au moins 8 caractères").max(100),
});

const directTest = import.meta.env["VITE_NONA_DIRECT_TEST"] === "1";
function deviceRequest(action: "status" | "login" | "forget", pair?: string, pass?: string) {
  return fetch("/api/owner-device", {
    method: "POST",
    credentials: "same-origin",
    cache: "no-store",
    redirect: "error",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(
      directTest && action === "login"
        ? { action: "direct", alias: "NONA", pass }
        : { action, pair },
    ),
  });
}
function AuthPage() {
  const { mode } = Route.useSearch();
  // Recovery status, errors and passwords belong to one form only.
  return <AuthForm key={mode ?? "signup"} mode={mode} />;
}

function AuthForm({ mode }: { mode: "login" | "signup" | "forgot" | "reset" | undefined }) {
  const { t, locale } = useI18n();
  const [closed, setClosed] = useState(
    import.meta.env["VITE_SUPABASE_PROJECT_ID"] === "mhhtnqfdkyudwyqlmnce",
  );
  const destination = () => (readPreview() ? ("/app/import-text" as const) : ("/app" as const));
  const [googleEnabled, setGoogleEnabled] = useState(false);
  const nav = useNavigate();
  const [form, setForm] = useState({ firstName: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [checkEmail, setCheckEmail] = useState(false);
  const isSignup = !mode || mode === "signup";
  const recovery = mode === "forgot" || mode === "reset";
  const [testLogin, setTestLogin] = useState(false);
  const [trusted, setTrusted] = useState(false);
  const [pair, setPair] = useState("");
  const [activation, setActivation] = useState("");
  useEffect(() => {
    if (
      mode !== "login" ||
      import.meta.env["VITE_NONA_OWNER_TRIAL"] !== "1" ||
      import.meta.env["VITE_SUPABASE_URL"] !== "https://mhhtnqfdkyudwyqlmnce.supabase.co" ||
      !/^nona-concierge-test-20261020-[a-z0-9]+\.vercel\.app$/.test(location.hostname)
    )
      return;
    setTestLogin(true);
    if (directTest) return;
    if (import.meta.env["VITE_NONA_DEVICE"] === "1") {
      const code = new URLSearchParams(location.hash.slice(1)).get("device");
      if (code) {
        history.replaceState(history.state, "", location.pathname + location.search);
        if (/^[A-Za-z0-9_-]{43}$/.test(code)) setPair(code);
      }
      void deviceRequest("status")
        .then(async (r) => {
          if (r.ok) setTrusted((await r.json()).trusted === true);
        })
        .catch(() => {});
    }
    const hash = new URLSearchParams(location.hash.slice(1)).get("nona-test");
    if (hash) {
      history.replaceState(history.state, "", location.pathname + location.search);
      if (/^[A-Za-z0-9_-]{32,160}$/.test(hash)) setActivation(hash);
    }
  }, [mode]);
  const [resetSent, setResetSent] = useState(false);
  // Only a recovery callback can open this form. A normal session may
  // still be present after Supabase rejects an expired link.
  const [recoveryUser, setRecoveryUser] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    if (mode !== "reset") return;
    const failure = [window.location.search, window.location.hash.slice(1)].some((part) => {
      const params = new URLSearchParams(part);
      return params.has("error") || params.has("error_code");
    });
    if (failure) {
      setRecoveryUser(null);
      return;
    }
    let disposed = false;
    let accepted = false;
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (disposed) return;
      if (event === "PASSWORD_RECOVERY" && session) {
        accepted = true;
        setRecoveryUser((current) =>
          current === undefined || current === session.user.id ? session.user.id : null,
        );
      } else if (event === "SIGNED_OUT" || (event === "SIGNED_IN" && accepted)) {
        setRecoveryUser((current) => (current && current === session?.user.id ? current : null));
      }
    });
    // The SDK dispatches PASSWORD_RECOVERY asynchronously after saving the session.
    let timer: ReturnType<typeof setTimeout>;
    const expire = () => {
      if (disposed || accepted) return;
      data.subscription.unsubscribe();
      setRecoveryUser(null);
    };
    void supabase.auth.getSession().then((result) => {
      if (disposed || accepted) return;
      if (result.error || !result.data.session) expire();
      else timer = setTimeout(expire, 1500);
    }, expire);
    return () => {
      disposed = true;
      clearTimeout(timer);
      data.subscription.unsubscribe();
    };
  }, [mode]);
  useEffect(() => {
    const url = import.meta.env["VITE_SUPABASE_URL"];
    const apikey = import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"];
    if (recovery || !url || !apikey || url === "https://nona-demo.invalid") return;
    const controller = new AbortController();
    // Fail closed without delaying password sign-in or requesting an OAuth session.
    void fetch(new URL("/auth/v1/settings", url), {
      headers: { apikey },
      signal: controller.signal,
      redirect: "error",
      cache: "no-store",
    })
      .then(async (response) => (response.ok ? await response.json() : null))
      .then((enabled) => {
        if (!controller.signal.aborted) {
          setGoogleEnabled(enabled?.external?.google === true);
          if (typeof enabled?.disable_signup === "boolean") setClosed(enabled.disable_signup);
        }
      })
      .catch(() => {
        /* Email sign-in remains available. */
      });
    return () => controller.abort();
  }, [recovery]);
  useEffect(() => {
    if (recovery) return;
    let current = true;
    supabase.auth.getSession().then(({ data }) => {
      if (current && data.session) nav({ to: destination(), replace: true });
    });
    return () => {
      current = false;
    };
  }, [nav, recovery]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || resetSent || (mode === "reset" && !recoveryUser)) return;
    setError("");
    if (recovery) {
      if (mode === "forgot" && !z.string().email().safeParse(form.email.trim()).success)
        return setError(t("auth.invalidEmail"));
      if (mode === "reset" && form.password.length < 8) return setError(t("auth.shortPassword"));
      setBusy(true);
      try {
        if (mode === "forgot") {
          const result = await supabase.auth.resetPasswordForEmail(form.email.trim(), {
            redirectTo: `${window.location.origin}/auth?mode=reset`,
          });
          if (result.error) throw result.error;
          setResetSent(true);
        } else {
          const session = await supabase.auth.getSession();
          if (session.error || session.data.session?.user.id !== recoveryUser) {
            setRecoveryUser(null);
            return;
          }
          const result = await supabase.auth.updateUser({ password: form.password });
          if (result.error) throw result.error;
          nav({ to: destination() });
        }
      } catch {
        setError(t("auth.failed"));
      } finally {
        setBusy(false);
      }
      return;
    }
    if (testLogin && form.email.trim().toUpperCase() === "NONA") {
      if (!directTest && form.password !== "NONA") return setError(t("auth.invalidLogin"));
      if (!activation && import.meta.env["VITE_NONA_DEVICE"] === "1") {
        setBusy(true);
        try {
          const response = await deviceRequest("login", pair || undefined, form.password);
          if (directTest && response.status === 403) return setError(t("auth.invalidLogin"));
          if (response.status === 403)
            return setError(
              "Ouvre le mail d’activation NONA dans ce navigateur pour autoriser cet appareil.",
            );
          if (!response.ok) throw new Error();
          const result = await supabase.auth.setSession(await response.json());
          if (result.error || !result.data.session) throw new Error();
          setPair("");
          await nav({ to: destination(), replace: true });
        } catch {
          setError("Connexion TEST indisponible. Réessaie dans un instant.");
        } finally {
          setBusy(false);
        }
        return;
      }
      if (!activation)
        return setError(
          "Ouvre le lien privé NONA reçu par e-mail sur cet appareil, puis saisis NONA dans les deux champs.",
        );
      setBusy(true);
      try {
        const result = await supabase.auth.verifyOtp({ type: "email", token_hash: activation });
        if (result.error || !result.data.session) throw new Error();
        setActivation("");
        await nav({ to: destination(), replace: true });
      } catch {
        setError("Lien de connexion expiré ou déjà utilisé. Un nouveau lien privé est nécessaire.");
      } finally {
        setBusy(false);
      }
      return;
    }
    const parsed = isSignup
      ? signupSchema.safeParse(form)
      : signupSchema.omit({ firstName: true }).safeParse(form);
    if (!parsed.success)
      return setError(
        t(
          parsed.error.issues[0]?.path[0] === "email"
            ? "auth.invalidEmail"
            : parsed.error.issues[0]?.path[0] === "password"
              ? "auth.shortPassword"
              : "auth.firstRequired",
        ),
      );
    setBusy(true);
    try {
      if (isSignup) {
        const { data, error } = await supabase.auth.signUp({
          email: form.email.trim(),
          password: form.password,
          options: {
            emailRedirectTo: window.location.origin + "/app",
            data: { first_name: form.firstName.trim() },
          },
        });
        if (error) throw error;
        if (!data.session) return setCheckEmail(true);
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: form.email.trim(),
          password: form.password,
        });
        if (error) throw error;
      }
      nav({ to: destination() });
    } catch (err) {
      const msg = (err as { message?: string }).message ?? "";
      setError(
        (err as { code?: string }).code === "signup_disabled" ||
          /signups? (?:not allowed|disabled|are disabled)/i.test(msg)
          ? t("auth.signupClosed")
          : /already registered/i.test(msg)
            ? t("auth.existingError")
            : /invalid login/i.test(msg)
              ? t("auth.invalidLogin")
              : /not confirmed/i.test(msg)
                ? t("auth.confirmEmail")
                : /weak|pwned/i.test(msg)
                  ? t("auth.weakPassword")
                  : t("auth.failed"),
      );
    } finally {
      setBusy(false);
    }
  };

  const google = async () => {
    if (busy || !googleEnabled) return;
    setBusy(true);
    setError("");
    try {
      const r = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: window.location.origin + "/auth?mode=login" },
      });
      if (r.error) setError(t("auth.googleFailed"));
    } catch {
      setError(t("auth.googleFailed"));
    } finally {
      setBusy(false);
    }
  };

  if (checkEmail) {
    return (
      <main className="nona-auth mx-auto max-w-md px-5 py-8 text-center">
        <div className="flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex min-h-12 items-center gap-1 font-semibold text-primary"
          >
            ← {t("common.back")}
          </Link>
          <LanguageSelect compact />
        </div>
        <div className="mt-4">
          <Logo />
        </div>
        <p className="mt-12 text-5xl">📬</p>
        <h1 className="mt-4 text-3xl font-semibold">{t("auth.checkTitle")}</h1>
        <p className="mt-3 text-lg">
          {t("auth.checkBody")} <strong>{form.email}</strong>
        </p>
      </main>
    );
  }

  if (isSignup && closed)
    return (
      <main className="nona-auth mx-auto max-w-md px-5 py-10">
        <Logo />
        <h1 className="mt-8 text-3xl">
          {locale === "fr" ? "Accès sur invitation" : "Invitation only"}
        </h1>
        <p className="my-4">{t("auth.signupClosed")}</p>
        <Link className="btn btn-primary w-full" to="/auth" search={{ mode: "login" }}>
          {t("auth.signIn")}
        </Link>
        <Link className="btn btn-secondary mt-4 w-full" to="/demo" search={{ mode: "guest" }}>
          {t("demo.guest")}
        </Link>
      </main>
    );
  return (
    <main className="nona-auth mx-auto max-w-md px-5 py-8">
      <div className="flex items-center justify-between">
        <Link to="/" className="inline-flex min-h-12 items-center gap-1 font-semibold text-primary">
          ← {t("common.backSite")}
        </Link>
        <LanguageSelect compact />
      </div>
      <div className="mt-4">
        <Logo />
      </div>
      <h1 className="mt-10 text-3xl font-semibold">
        {recovery
          ? t("auth.resetTitle")
          : isSignup
            ? t("auth.signupTitle")
            : `${t("auth.loginTitle")} 👋`}
      </h1>
      {closed && !recovery && (
        <p className="mt-2 text-sm">
          {locale === "fr"
            ? "Bêta sur invitation. Utilisez votre compte NONA après l’accès Vercel."
            : "Private beta. Use your NONA account after Vercel access."}
        </p>
      )}
      {isSignup && <p className="mt-2 text-muted-foreground">{t("auth.subtitle")}</p>}
      {!recovery && googleEnabled && (
        <>
          <button
            type="button"
            disabled={busy}
            className="btn btn-secondary mt-6 w-full"
            onClick={google}
          >
            {t("auth.google")}
          </button>
          <p className="my-5 text-center text-muted-foreground">{t("auth.or")}</p>
        </>
      )}
      {mode === "forgot" && (
        <p className="mt-3 mb-6 text-muted-foreground">{t("auth.resetHelp")}</p>
      )}
      {mode === "reset" && recoveryUser === undefined && (
        <p role="status" className="my-4">
          {t("common.loading")}
        </p>
      )}
      {mode === "reset" && recoveryUser === null && (
        <div className="my-5 space-y-4">
          <p role="alert" className="rounded-xl bg-warning-soft p-3">
            {t("auth.recoveryExpired")}
          </p>
          <Link
            to="/auth"
            search={{ mode: "forgot" }}
            replace
            className="btn btn-primary min-h-12 w-full"
          >
            {t("auth.requestNewLink")}
          </Link>
        </div>
      )}
      {recovery && import.meta.env["VITE_SUPABASE_PROJECT_ID"] === "mhhtnqfdkyudwyqlmnce" && (
        <p className="mb-4 text-sm">{t("edit.protected")}</p>
      )}
      {resetSent && (
        <p role="status" className="mb-5 rounded-xl bg-secondary p-4">
          {t("auth.resetSent")}
        </p>
      )}
      {(mode !== "reset" || recoveryUser) && (
        <form onSubmit={submit} className="mt-5 space-y-4">
          {isSignup && (
            <label className="block">
              <span className="mb-1 block font-medium">{t("auth.firstName")}</span>
              <input
                className="field"
                autoComplete="given-name"
                value={form.firstName}
                onChange={(e) => setForm({ ...form, firstName: e.target.value })}
              />
            </label>
          )}
          {mode !== "reset" && (
            <label className="block">
              <span className="mb-1 block font-medium">
                {testLogin ? "Identifiant ou e-mail" : t("common.email")}
              </span>
              <input
                className="field"
                type={testLogin ? "text" : "email"}
                autoCapitalize="none"
                autoCorrect="off"
                autoComplete={testLogin ? "username" : "email"}
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </label>
          )}
          {mode !== "forgot" && (
            <label className="block">
              <span className="mb-1 block font-medium">
                {mode === "reset"
                  ? t("auth.newPassword")
                  : isSignup
                    ? t("auth.choosePassword")
                    : t("common.password")}
              </span>
              <input
                className="field"
                type="password"
                autoComplete={isSignup || mode === "reset" ? "new-password" : "current-password"}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </label>
          )}
          {error && (
            <p role="alert" className="rounded-xl bg-warning-soft p-3">
              {error}
            </p>
          )}
          <button className="btn btn-primary w-full text-lg" disabled={busy || resetSent}>
            {busy
              ? t("common.saving")
              : mode === "forgot"
                ? t("auth.sendReset")
                : mode === "reset"
                  ? t("auth.updatePassword")
                  : isSignup
                    ? t("auth.create")
                    : t("auth.signIn")}
          </button>
        </form>
      )}
      {testLogin && (trusted || pair) && (
        <div className="mt-4 text-sm">
          {trusted ? (
            <button
              type="button"
              className="min-h-11 underline"
              disabled={busy}
              onClick={async () => {
                try {
                  const response = await deviceRequest("forget");
                  if (!response.ok) throw new Error();
                  setTrusted(false);
                  setPair("");
                  setError("");
                } catch {
                  setError(t("auth.failed"));
                }
              }}
            >
              Oublier cet appareil NONA
            </button>
          ) : (
            <p>
              Appareil personnel uniquement. En te connectant, tu autorises ce navigateur pendant 90
              jours, même après déconnexion.
            </p>
          )}
        </div>
      )}
      {mode === "login" && (
        <Link
          to="/auth"
          search={{ mode: "forgot" }}
          className="inline-flex min-h-12 items-center text-sm font-semibold text-primary underline"
        >
          {t("auth.forgot")}
        </Link>
      )}
      <a
        href="/legal"
        target="_blank"
        rel="noopener noreferrer"
        title={t("legal.newTab")}
        className="mt-4 inline-block min-h-12 py-3 text-sm text-primary underline"
      >
        {t("legal.title")} <span aria-hidden="true">↗</span>
        <span className="sr-only"> ({t("legal.newTab")})</span>
      </a>
      {(!closed || recovery) && (
        <p className="mt-6 text-center">
          {!recovery && (isSignup ? `${t("auth.existing")} ` : `${t("auth.new")} `)}
          <Link
            to="/auth"
            search={{ mode: isSignup || recovery ? "login" : "signup" }}
            className="inline-block min-h-12 py-3 font-semibold text-primary underline"
          >
            {isSignup || recovery ? t("auth.signIn") : t("auth.create")}
          </Link>
        </p>
      )}
    </main>
  );
}
