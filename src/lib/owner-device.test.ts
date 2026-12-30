import { afterEach, expect, it, vi } from "vitest";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { ownerDevice } from "./owner-device.server";
const host = "nona-concierge-test-20261020-test.vercel.app";
const origin = "https://" + host;
const pair = randomBytes(32).toString("base64url");
const c = {
  email: "test@example.invalid",
  password: randomBytes(32).toString("hex"),
  id: randomUUID(),
  digest: createHash("sha256").update(pair).digest("hex"),
  key: randomBytes(32).toString("hex"),
  sha: "a".repeat(40),
  until: Date.now() + 60000,
};
const env = {
  VERCEL_URL: host,
  VERCEL_ENV: "preview",
  VERCEL_PROJECT_ID: "prj_JNddG5i5NkQyvQI83Blh7X02GVzV",
  SUPABASE_URL: "https://mhhtnqfdkyudwyqlmnce.supabase.co",
  SUPABASE_PUBLISHABLE_KEY: "test",
  NONA_TRUSTED_DEVICE: JSON.stringify(c),
  VERCEL_GIT_COMMIT_SHA: c.sha,
};
function call(body: object, cookie = "", extra = {}, from = origin) {
  return ownerDevice(
    new Request(origin + "/api/owner-device", {
      method: "POST",
      headers: {
        host,
        origin: from,
        "sec-fetch-site": "same-origin",
        "content-type": "application/json",
        cookie,
      },
      body: JSON.stringify(body),
    }),
    { ...env, ...extra },
  );
}
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
it("denies missing pairing, wrong origin, wrong deployment and expired pairing before login", async () => {
  const login = vi.fn();
  vi.stubGlobal("fetch", login);
  expect((await call({ action: "login" })).status).toBe(403);
  expect((await call({ action: "login", pair }, "", {}, "https://other.invalid")).status).toBe(403);
  for (const patch of [
    { VERCEL_ENV: "production" },
    { VERCEL_PROJECT_ID: "wrong" },
    { VERCEL_GIT_COMMIT_SHA: "other" },
    { SUPABASE_URL: "https://other.invalid" },
  ])
    expect((await call({ action: "login", pair }, "", patch)).status).toBe(404);
  expect(
    (
      await call({ action: "login", pair }, "", {
        NONA_TRUSTED_DEVICE: JSON.stringify({ ...c, until: 0 }),
      })
    ).status,
  ).toBe(403);
  expect(login).not.toHaveBeenCalled();
});
it("recognizes a paired device only until its signed expiry and keeps credentials private", async () => {
  vi.useFakeTimers();
  vi.stubGlobal(
    "fetch",
    vi.fn(async () =>
      Response.json({ user: { id: c.id }, access_token: "test", refresh_token: "example" }),
    ),
  );
  const first = await call({ action: "login", pair });
  expect(first.status).toBe(200);
  const header = first.headers.get("set-cookie")!;
  expect(header).toContain("Secure; HttpOnly; SameSite=Strict");
  expect(header).not.toContain(pair);
  expect(await first.text()).not.toContain(c.password);
  const cookie = header.split(";")[0]!;
  expect((await call({ action: "login" }, cookie)).status).toBe(200);
  expect((await call({ action: "login" }, cookie + "0")).status).toBe(403);
  expect((await call({ action: "forget" }, cookie)).headers.get("set-cookie")).toContain(
    "Max-Age=0",
  );
  vi.advanceTimersByTime(91 * 86400000);
  expect((await call({ action: "login" }, cookie)).status).toBe(403);
});
it("limits direct login to the configured private preview account and time window", async () => {
  const input = { action: "direct", alias: "test", pass: "sample" };
  const digest = createHash("sha256")
    .update(JSON.stringify([input.alias, input.pass]))
    .digest("hex");
  const extra = { NONA_TRUSTED_DEVICE: JSON.stringify({ ...c, direct: true, digest }) };
  const login = vi.fn(async () =>
    Response.json({ user: { id: c.id }, access_token: "test", refresh_token: "sample" }),
  );
  vi.stubGlobal("fetch", login);
  expect((await call(input)).status).toBe(403);
  expect((await call({ ...input, pass: "wrong" }, "", extra)).status).toBe(403);
  expect((await call({ action: "login", pair }, "", extra)).status).toBe(403);
  expect((await call(input, "", { ...extra, VERCEL_ENV: "production" })).status).toBe(404);
  expect((await call(input, "", extra, "https://other.invalid")).status).toBe(403);
  expect(
    (
      await call(input, "", {
        NONA_TRUSTED_DEVICE: JSON.stringify({ ...c, direct: true, digest, until: 0 }),
      })
    ).status,
  ).toBe(403);
  expect(login).not.toHaveBeenCalled();
  const response = await call(input, "", extra);
  expect(response.status).toBe(200);
  expect(response.headers.has("set-cookie")).toBe(false);
  expect(login).toHaveBeenCalledTimes(1);
});
