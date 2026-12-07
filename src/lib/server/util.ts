import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { headers } from "next/headers";
import { getKey, one, q } from "./db";

export const TZ = "Europe/Stockholm";
export const fmt = (d: Date | string, o: Intl.DateTimeFormatOptions = { dateStyle: "medium", timeStyle: "short" }) =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: TZ, ...o }).format(new Date(d));
/** YYYY-MM-DD in Stockholm */
export const today = (d = new Date()) => new Intl.DateTimeFormat("sv-SE", { timeZone: TZ, dateStyle: "short" }).format(d);

export const sha = (s: string) => createHash("sha256").update(s).digest("hex");

export function parseUa(ua: string) {
  const device = /iPad|Tablet/i.test(ua) ? "Surfplatta" : /Mobi|iPhone|Android/i.test(ua) ? "Mobil" : "Dator";
  const browser = /Edg\//.test(ua) ? "Edge" : /OPR\//.test(ua) ? "Opera" : /Firefox|FxiOS/.test(ua) ? "Firefox"
    : /LinkedInApp/i.test(ua) ? "LinkedIn-appen" : /Chrome|CriOS/.test(ua) ? "Chrome" : /Safari/.test(ua) ? "Safari" : "Annan";
  const bot = !ua || /bot|crawl|spider|slurp|preview|headless|lighthouse|monitor|facebookexternal|whatsapp|curl|wget|python|node/i.test(ua);
  return { device, browser, bot };
}

export async function client() {
  const h = await headers();
  const ua = h.get("user-agent") ?? "";
  const ip = h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  let city = "";
  try { city = decodeURIComponent(h.get("x-vercel-ip-city") ?? ""); } catch {}
  const code = h.get("x-vercel-ip-country") ?? "";
  let country = code;
  try { if (code) country = new Intl.DisplayNames(["sv"], { type: "region" }).of(code) ?? code; } catch {}
  return { ip, ua, city, country, place: [city, country].filter(Boolean).join(", "), optOut: h.get("dnt") === "1" || h.get("sec-gpc") === "1", ...parseUa(ua) };
}

/**
 * Daily anonymous id. The salt is random, replaced every day and the old one is deleted,
 * so yesterday's ids can't be traced back to an IP address, not even by Georgia.
 */
export async function visitorId(ip: string, ua: string) {
  const key = `salt:${today()}`;
  let salt = await getKey<string>(key);
  if (!salt) {
    await q("insert into settings(key,value) values($1,$2::jsonb) on conflict do nothing", [key, JSON.stringify(randomBytes(24).toString("hex"))]);
    await q("delete from settings where key like 'salt:%' and key<>$1", [key]);
    salt = await getKey<string>(key);
  }
  return sha(`${salt}|${ip}|${ua}`).slice(0, 20);
}

/** Records one hit and says whether the caller is still within `max` per `minutes`. */
export async function allow(key: string, max: number, minutes: number) {
  await q("insert into rate_log(key) values($1)", [key]);
  const r = await one<{ n: number }>(
    "select count(*)::int n from rate_log where key=$1 and at > now() - make_interval(mins => $2::int)", [key, minutes]);
  if (Math.random() < 0.05) await q("delete from rate_log where at < now() - interval '2 days'");
  return (r?.n ?? 0) <= max;
}

export async function notify(to: string, subject: string, text: string, replyTo?: string) {
  const key = process.env.RESEND_API_KEY;
  if (!key || !to) return;
  try {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({ from: "Portfolio <onboarding@resend.dev>", to, subject, text, reply_to: replyTo }),
      signal: AbortSignal.timeout(5000),
    });
  } catch { /* the lead is already saved; the mail is a bonus */ }
}
