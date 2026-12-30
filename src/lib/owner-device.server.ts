import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { readPublicJson } from "./public-json";
import { z } from "zod";

const project = "prj_JNddG5i5NkQyvQI83Blh7X02GVzV";
const backend = "https://mhhtnqfdkyudwyqlmnce.supabase.co";
const cookie = "__Host-nona-device";
const ttl = 90 * 86400;
const config = z.object({
  email: z.string().email(),
  id: z.string().uuid(),
  password: z.string().min(24),
  key: z.string().min(40),
  digest: z.string().length(64),
  until: z.number().int(),
  direct: z.literal(true).optional(),
  sha: z.string().length(40),
});
const same = (a: string, b: string) =>
  a.length === b.length &&
  /^[a-f0-9]{64}$/.test(a) &&
  timingSafeEqual(Buffer.from(a), Buffer.from(b));
export async function ownerDevice(request: Request, env = process.env) {
  const headers = new Headers({ "cache-control": "private, no-store", "x-robots-tag": "noindex" });
  const fail = (status: number) => new Response(null, { status, headers });
  const host = env["VERCEL_URL"] ?? "";
  const origin = "https://" + host;
  if (
    request.method !== "POST" ||
    env["VERCEL_ENV"] !== "preview" ||
    env["VERCEL_PROJECT_ID"] !== project ||
    env["SUPABASE_URL"] !== backend ||
    !env["SUPABASE_PUBLISHABLE_KEY"] ||
    !/^nona-concierge-test-20261020-[a-z0-9]+\.vercel\.app$/.test(host) ||
    !env["NONA_TRUSTED_DEVICE"]
  )
    return fail(404);
  if (
    request.headers.get("origin") !== origin ||
    request.headers.get("host") !== host ||
    request.headers.get("sec-fetch-site") !== "same-origin"
  )
    return fail(403);
  try {
    const c = config.parse(JSON.parse(env["NONA_TRUSTED_DEVICE"]));
    if (env["VERCEL_GIT_COMMIT_SHA"] !== c.sha) return fail(404);
    const input = z
      .object({
        action: z.enum(["login", "forget", "status", "direct"]),
        alias: z.string().max(32).optional(),
        pass: z.string().max(64).optional(),
        pair: z
          .string()
          .regex(/^[A-Za-z0-9_-]{43}$/)
          .optional(),
      })
      .strict()
      .safeParse(await readPublicJson(request, 512));
    if (!input.success) return fail(400);
    if (c.direct || input.data.action === "direct") {
      if (
        !c.direct ||
        input.data.action !== "direct" ||
        Date.now() >= c.until ||
        !input.data.alias ||
        !input.data.pass ||
        !same(
          c.digest,
          createHash("sha256")
            .update(JSON.stringify([input.data.alias, input.data.pass]))
            .digest("hex"),
        )
      )
        return fail(403);
    }
    const setCookie = (value: string, seconds: number) =>
      headers.set(
        "set-cookie",
        cookie + "=" + value + "; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=" + seconds,
      );
    if (input.data.action === "forget") {
      setCookie("", 0);
      return fail(204);
    }
    const sign = (payload: string) =>
      createHmac("sha256", c.key)
        .update(origin + "|" + c.id + "|" + payload)
        .digest("hex");
    const raw =
      request.headers
        .get("cookie")
        ?.split(";")
        .map((s) => s.trim())
        .find((s) => s.startsWith(cookie + "="))
        ?.slice(cookie.length + 1) ?? "";
    const match = /^(\d{13}\.[a-f0-9]{32})\.([a-f0-9]{64})$/.exec(raw);
    const trusted =
      !!match && Number(match[1]!.split(".")[0]) > Date.now() && same(match[2]!, sign(match[1]!));
    if (input.data.action === "status") return Response.json({ trusted }, { headers });
    if (
      !c.direct &&
      !trusted &&
      (!input.data.pair ||
        Date.now() >= c.until ||
        !same(c.digest, createHash("sha256").update(input.data.pair).digest("hex")))
    )
      return fail(403);
    // Only a regular, dedicated TEST account. No administrative key or caller-selected identity.
    const res = await fetch(backend + "/auth/v1/token?grant_type=password", {
      method: "POST",
      redirect: "error",
      cache: "no-store",
      headers: { "content-type": "application/json", apikey: env["SUPABASE_PUBLISHABLE_KEY"] },
      body: JSON.stringify({ email: c.email, password: c.password }),
    });
    if (!res.ok) return fail(res.status === 429 ? 429 : 503);
    const session = await res.json();
    if (session.user?.id !== c.id || !session.access_token || !session.refresh_token)
      return fail(403);
    if (!c.direct && !trusted) {
      const payload = Date.now() + ttl * 1000 + "." + randomBytes(16).toString("hex");
      setCookie(payload + "." + sign(payload), ttl);
    }
    return Response.json(
      { access_token: session.access_token, refresh_token: session.refresh_token },
      { headers },
    );
  } catch {
    return fail(503);
  }
}
