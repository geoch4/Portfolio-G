import "server-only";
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getKey, hasDb, one, q, setKey } from "./db";
import { allow, client, sha, visitorId } from "./util";

export const COOKIE = "gc_admin";
const DAYS = 14;
export const MIN_PASSWORD = 12;

/** What is still missing before anyone can log in. */
export function setupProblem(): string | null {
  if (!hasDb()) return "db";
  if ((process.env.ADMIN_PASSWORD ?? "").length < MIN_PASSWORD) return "password";
  return null;
}

const eq = (a: Buffer, b: Buffer) => a.length === b.length && timingSafeEqual(a, b);

export async function checkPassword(input: string) {
  const stored = await getKey<{ salt: string; hash: string }>("pw");
  if (stored) return eq(scryptSync(input, stored.salt, 64), Buffer.from(stored.hash, "hex"));
  const env = process.env.ADMIN_PASSWORD ?? "";
  return env.length >= MIN_PASSWORD && eq(Buffer.from(sha(input)), Buffer.from(sha(env)));
}

export async function setPassword(pw: string) {
  const salt = randomBytes(16).toString("hex");
  await setKey("pw", { salt, hash: scryptSync(pw, salt, 64).toString("hex") });
}

export async function login(password: string): Promise<string | null> {
  if (setupProblem()) return "Admin är inte färdiginställd än.";
  const c = await client();
  const who = await visitorId(c.ip, "login");
  if (!(await allow(`login:${who}`, 5, 15)) || !(await allow("login:alla", 100, 15)))
    return "För många försök. Vänta 15 minuter och prova igen.";
  const ok = await checkPassword(password);
  const device = `${c.browser}, ${c.device.toLowerCase()}`;
  await q("insert into login_log(ok,device,place) values($1,$2,$3)", [ok, device, c.place]);
  if (!ok) return "Fel lösenord.";
  await q("delete from rate_log where key=$1", [`login:${who}`]);
  await q("delete from sessions where expires_at < now()");
  const token = randomBytes(32).toString("base64url");
  await q("insert into sessions(id,expires_at,device,place) values($1, now() + make_interval(days => $2::int), $3, $4)", [sha(token), DAYS, device, c.place]);
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" && process.env.LOCAL_DB !== "1", path: "/", maxAge: DAYS * 86400,
  });
  return null;
}

export const getSession = cache(async (): Promise<string | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token || !hasDb()) return null;
  const id = sha(token);
  const r = await one<{ old: boolean }>("select seen_at < now() - interval '5 minutes' as old from sessions where id=$1 and expires_at > now()", [id]);
  if (!r) return null;
  if (r.old) await q("update sessions set seen_at=now() where id=$1", [id]);
  return id;
});

/** Call first in every admin page, action and route. */
export async function requireAdmin(): Promise<string> {
  const id = await getSession();
  if (!id) redirect("/admin/login");
  return id;
}
