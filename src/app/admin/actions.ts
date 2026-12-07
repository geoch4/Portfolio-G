"use server";
import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { CONTACT_FIELDS, PROFILE_FIELDS, logoFor, mergeContent, type Profile, type SavedContent } from "@/lib/content";
import type { Project } from "@/lib/data";
import { LEAD_STATUSES, MODELS, STAGES, STATUSES } from "@/lib/models";
import { write } from "@/lib/server/ai";
import { checkPassword, COOKIE, getSession, login, MIN_PASSWORD, requireAdmin, setPassword } from "@/lib/server/auth";
import { getSaved } from "@/lib/server/content";
import { one, q, setKey } from "@/lib/server/db";
import { allow, today } from "@/lib/server/util";
import { getSettings } from "@/lib/server/settings";

type R = { error?: string; ok?: string; go?: string } | void;
const t = (fd: FormData, k: string, n = 300) => String(fd.get(k) ?? "").trim().slice(0, n);
const id = (fd: FormData) => Number(fd.get("id")) || 0;
const on = (fd: FormData, k: string) => fd.get(k) === "on";
const pick = (v: string, list: string[]) => (list.includes(v) ? v : list[0]);
const num = (fd: FormData, k: string, min: number, max: number, def: number) => { const v = Number(t(fd, k, 12).replace(",", ".")); return Number.isFinite(v) && t(fd, k) ? Math.min(max, Math.max(min, v)) : def; };
const isDay = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));
const badUrl = (s: string) => s !== "" && !/^https?:\/\//i.test(s);
const refresh = () => revalidatePath("/admin", "layout");
const site = () => { revalidatePath("/"); refresh(); };

/* ---------- inloggning ---------- */
export async function loginAction(fd: FormData): Promise<R> {
  const error = await login(String(fd.get("password") ?? "").slice(0, 200));
  return error ? { error } : { go: "/admin" };
}
export async function logout(): Promise<R> {
  const s = await getSession();
  if (s) await q("delete from sessions where id=$1", [s]);
  (await cookies()).delete(COOKIE);
  return { go: "/admin/login" };
}
export async function endSession(fd: FormData): Promise<R> {
  const me = await requireAdmin();
  const sid = t(fd, "id", 80);
  if (sid === "andra") await q("delete from sessions where id<>$1", [me]);
  else await q("delete from sessions where id=$1 and id<>$2", [sid, me]);
  refresh();
}
export async function changePassword(fd: FormData): Promise<R> {
  const me = await requireAdmin();
  if (!(await allow("pwbyte", 10, 15))) return { error: "För många försök. Vänta 15 minuter." };
  const a = String(fd.get("new") ?? "");
  if (!(await checkPassword(String(fd.get("old") ?? "").slice(0, 200)))) return { error: "Det nuvarande lösenordet stämmer inte." };
  if (a.length < MIN_PASSWORD || a.length > 200) return { error: `Lösenordet behöver minst ${MIN_PASSWORD} tecken.` };
  if (a !== fd.get("new2")) return { error: "De nya lösenorden är inte likadana." };
  await setPassword(a);
  await q("delete from sessions where id<>$1", [me]);
  refresh();
  return { ok: "Lösenordet är bytt. Andra enheter är utloggade." };
}

/* ---------- nu och changelog ---------- */
export async function saveNow(fd: FormData): Promise<R> {
  await requireAdmin();
  await setKey("now", { text: t(fd, "text", 3000), available: t(fd, "available", 80), updated: new Date().toISOString() });
  refresh();
}
export async function saveLog(fd: FormData): Promise<R> {
  await requireAdmin();
  const v = [t(fd, "day") || today(), t(fd, "title", 150), t(fd, "body", 3000), on(fd, "public")];
  if (!v[1]) return { error: "Skriv en rubrik." };
  if (!isDay(String(v[0]))) return { error: "Kontrollera datumet." };
  if (id(fd)) await q("update changelog set day=$1,title=$2,body=$3,public=$4 where id=$5", [...v, id(fd)]);
  else await q("insert into changelog(day,title,body,public) values($1,$2,$3,$4)", v);
  refresh();
}
export async function delLog(fd: FormData): Promise<R> { await requireAdmin(); await q("delete from changelog where id=$1", [id(fd)]); refresh(); }

/* ---------- rekrytering ---------- */
export async function addRecruit(fd: FormData): Promise<R> {
  await requireAdmin();
  const company = t(fd, "company", 100);
  if (!company) return { error: "Skriv företagets namn." };
  const base = company.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 30) || "pitch";
  await q("insert into recruits(slug,company,role) values($1,$2,$3)", [`${base}-${randomBytes(4).toString("hex")}`, company, t(fd, "role", 120)]);
  refresh();
}
export async function saveRecruit(fd: FormData): Promise<R> {
  await requireAdmin();
  if (!t(fd, "company")) return { error: "Skriv företagets namn." };
  if (badUrl(t(fd, "ad_url", 500))) return { error: "Länken till annonsen ska börja med https://" };
  const pitch = t(fd, "pitch", 6000);
  if (on(fd, "public") && !pitch) return { error: "Skriv en pitch innan du publicerar." };
  await q("update recruits set company=$2,role=$3,contact=$4,ad_url=$5,ad_text=$6,status=$7,next_step=$8,next_date=$9,notes=$10,pitch=$11,public=$12 where id=$1",
    [id(fd), t(fd, "company", 100), t(fd, "role", 120), t(fd, "contact", 200), t(fd, "ad_url", 500), t(fd, "ad_text", 12000), pick(t(fd, "status"), STATUSES), t(fd, "next_step"), t(fd, "next_date", 10), t(fd, "notes", 5000), pitch, on(fd, "public")]);
  refresh();
}
export async function draftPitch(fd: FormData): Promise<R> {
  await requireAdmin();
  const r = await one<{ company: string; role: string; ad_text: string }>("select company,role,ad_text from recruits where id=$1", [id(fd)]);
  if (!r) return { error: "Hittar inte raden." };
  const a = await write("Pitch", `Skriv en pitch på 120–170 ord till företaget nedan. Den visas på en personlig sida med rubriken "Hej [företag]", så börja direkt utan hälsning. Koppla det företaget söker till två eller tre saker jag faktiskt har gjort. Avsluta med en enkel fråga om ett samtal.\n<underlag>Företag: ${r.company}\nRoll: ${r.role}\nAnnons: ${r.ad_text || "saknas"}</underlag>`);
  if (!a.text) return { error: a.error };
  // a draft never goes public by itself
  await q("update recruits set pitch=$2, public=false where id=$1", [id(fd), a.text]);
  refresh();
}
export async function delRecruit(fd: FormData): Promise<R> { await requireAdmin(); await q("delete from recruits where id=$1", [id(fd)]); refresh(); }

/* ---------- bokning ---------- */
export async function addSlots(fd: FormData): Promise<R> {
  await requireAdmin();
  const day = t(fd, "day"), times = t(fd, "times").split(/[,\s]+/).filter(Boolean);
  if (!isDay(day)) return { error: "Välj ett datum." };
  if (!times.length || times.length > 12 || times.some((x) => !/^([01]?\d|2[0-3])[:.][0-5]\d$/.test(x))) return { error: "Skriv tider som 09:00, 13:30" };
  const weeks = Math.round(num(fd, "weeks", 1, 12, 1)), min = Math.round(num(fd, "minutes", 10, 180, 30));
  let n = 0;
  for (let w = 0; w < weeks; w++) for (const x of times) {
    const r = await q("insert into slots(starts_at,minutes) select (($1::text)::timestamp + make_interval(days => $2::int)) at time zone 'Europe/Stockholm', $3::int where (($1::text)::timestamp + make_interval(days => $2::int)) at time zone 'Europe/Stockholm' > now() on conflict do nothing returning id", [`${day} ${x.replace(".", ":")}`, w * 7, min]);
    n += r.length;
  }
  refresh();
  return n ? { ok: n === 1 ? "1 tid tillagd" : `${n} tider tillagda` } : { error: "Inga nya tider. De finns redan eller har passerat." };
}
export async function setSlot(fd: FormData): Promise<R> {
  await requireAdmin();
  const v = t(fd, "value");
  if (v === "bort") await q("delete from slots where id=$1", [id(fd)]);
  else if (v === "ledig") await q("update slots set status='ledig',name=null,email=null,company=null,message=null,booked_at=null where id=$1", [id(fd)]);
  else if (v === "bekräftad" || v === "avbokad") await q("update slots set status=$2 where id=$1 and status in ('bokad','bekräftad')", [id(fd), v]);
  refresh();
}

/* ---------- cv ---------- */
export async function activateCv(fd: FormData): Promise<R> {
  await requireAdmin();
  await q("update cv_files set active=(id=$1)", [id(fd)]);
  refresh();
}
export async function delCv(fd: FormData): Promise<R> { await requireAdmin(); await q("delete from cv_files where id=$1", [id(fd)]); refresh(); }

/* ---------- innehåll ---------- */
const S = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");
const L = (v: unknown, n = 12) => (Array.isArray(v) ? v : []).map((x) => S(x, 200)).filter(Boolean).slice(0, n);

export async function saveContent(json: string): Promise<{ error?: string }> {
  await requireAdmin();
  if (json.length > 200_000) return { error: "För mycket text." };
  let b: Record<string, unknown>;
  try { b = JSON.parse(json); } catch { return { error: "Kunde inte läsa innehållet." }; }
  const saved = await getSaved();
  const cur = mergeContent(saved);
  const arr = (k: string) => (Array.isArray(b[k]) ? (b[k] as Record<string, unknown>[]) : []);
  const p = (b.profile ?? {}) as Record<string, unknown>;
  const profile: Record<string, unknown> = { ...saved.profile };
  for (const k of PROFILE_FIELDS) profile[k] = S(p[k], 2500);
  if (!profile.role || !profile.roleSecond) return { error: "Båda titlarna behövs." };
  profile.idBack = L(p.idBack, 6);
  const projects: Project[] = [];
  for (const [i, x] of arr("projects").slice(0, 6).entries()) {
    const old = cur.projects.find((o) => o.id === x.id);
    const title = S(x.title, 80), github = S(x.github, 300);
    if (!title) return { error: "Alla projekt behöver en titel." };
    if (badUrl(github)) return { error: `Länken för ${title} ska börja med https://` };
    projects.push({
      id: old?.id ?? `p-${randomBytes(4).toString("hex")}`, index: String(i + 1).padStart(2, "0"), title, kicker: S(x.kicker, 120), status: S(x.status, 40) || undefined,
      description: S(x.description, 2000), features: L(x.features), tech: L(x.tech, 8).map((label) => old?.tech.find((o) => o.label === label) ?? { label, logo: logoFor(label) }),
      uses: old?.uses ?? [], github: github || undefined, ui: old?.ui ?? "crud",
    });
  }
  if (!projects.length) return { error: "Minst ett projekt behövs." };
  const path: SavedContent["path"] = arr("path").slice(0, 30).map((x) => ({
    kind: x.kind === "Utbildning" ? "Utbildning" as const : "Erfarenhet" as const, when: S(x.when, 60) || undefined, title: S(x.title, 120), place: S(x.place, 120), detail: S(x.detail, 1500),
    bullets: L(x.bullets).length ? L(x.bullets) : undefined,
  })).filter((x) => x.title);
  const certifications = arr("certifications").slice(0, 40).map((x) => ({ title: S(x.title, 160), issuer: S(x.issuer, 80) })).filter((x) => x.title);
  await setKey("content", { ...saved, profile, projects, path, certifications });
  site();
  return {};
}
export async function resetContent(): Promise<R> {
  await requireAdmin();
  const { profile } = await getSaved();
  const keep = Object.fromEntries([...CONTACT_FIELDS, "phoneHref", "githubLabel", "linkedinLabel"].flatMap((k) => { const v = profile?.[k as keyof Profile]; return v === undefined ? [] : [[k, v]]; }));
  await setKey("content", { profile: keep });
  site();
  return { go: "/admin/innehall" };
}
export async function saveContactInfo(fd: FormData): Promise<R> {
  await requireAdmin();
  const email = t(fd, "email", 150), phone = t(fd, "phone", 40), linkedin = t(fd, "linkedin"), github = t(fd, "github");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Kontrollera e-postadressen." };
  if (!linkedin || !github || badUrl(linkedin) || badUrl(github)) return { error: "Länkarna ska börja med https://" };
  const label = (u: string) => u.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
  const saved = await getSaved();
  await setKey("content", { ...saved, profile: { ...saved.profile, email, phone, phoneHref: `tel:${phone.replace(/[^\d+]/g, "")}`, linkedin, github, linkedinLabel: label(linkedin), githubLabel: label(github) } });
  site();
}

/* ---------- build lab ---------- */
export async function saveLab(fd: FormData): Promise<R> {
  await requireAdmin();
  const v = [t(fd, "title", 120), t(fd, "body", 3000), t(fd, "url", 500), pick(t(fd, "stage"), STAGES), on(fd, "public")];
  if (!v[0]) return { error: "Skriv en rubrik." };
  if (badUrl(String(v[2]))) return { error: "Länken ska börja med https://" };
  if (id(fd)) await q("update lab set title=$1,body=$2,url=$3,stage=$4,public=$5,updated_at=now() where id=$6", [...v, id(fd)]);
  else await q("insert into lab(title,body,url,stage,public) values($1,$2,$3,$4,$5)", v);
  refresh();
}
export async function delLab(fd: FormData): Promise<R> { await requireAdmin(); await q("delete from lab where id=$1", [id(fd)]); refresh(); }

/* ---------- leads ---------- */
export async function addLead(fd: FormData): Promise<R> {
  await requireAdmin();
  if (!t(fd, "name")) return { error: "Skriv ett namn." };
  await q("insert into leads(name,email,company,message) values($1,$2,$3,$4)", [t(fd, "name", 100), t(fd, "email", 150), t(fd, "company", 120), t(fd, "message", 3000)]);
  refresh();
}
export async function saveLead(fd: FormData): Promise<R> {
  await requireAdmin();
  await q("update leads set status=$2,notes=$3,draft=$4 where id=$1", [id(fd), pick(t(fd, "status"), LEAD_STATUSES), t(fd, "notes", 5000), t(fd, "draft", 6000)]);
  refresh();
}
export async function draftReply(fd: FormData): Promise<R> {
  await requireAdmin();
  const l = await one<{ name: string; company: string; message: string }>("select name,company,message from leads where id=$1", [id(fd)]);
  if (!l) return { error: "Hittar inte raden." };
  const a = await write("Svar på lead", `Skriv ett kort, vänligt svar på meddelandet nedan, högst 90 ord. Börja med "Hej" och förnamnet, avsluta med "Georgia". Lova inga tider eller priser.\n<underlag>Från: ${l.name}, ${l.company}\n${l.message}</underlag>`);
  if (!a.text) return { error: a.error };
  await q("update leads set draft=$2 where id=$1", [id(fd), a.text]);
  refresh();
}
export async function delLead(fd: FormData): Promise<R> { await requireAdmin(); await q("delete from leads where id=$1", [id(fd)]); refresh(); }

/* ---------- inställningar ---------- */
export async function saveSettings(fd: FormData): Promise<R> {
  await requireAdmin();
  const s = await getSettings();
  const email = t(fd, "notifyEmail", 150);
  await setKey("site", {
    tracking: on(fd, "tracking"), contactForm: on(fd, "contactForm"), booking: on(fd, "booking"), notifyEmail: email,
    retention: Math.round(num(fd, "retention", 7, 730, s.retention)), model: pick(t(fd, "model"), MODELS.map((m) => m.id)),
    budgetSek: num(fd, "budgetSek", 0, 5000, s.budgetSek), usdSek: num(fd, "usdSek", 1, 50, s.usdSek),
  });
  site();
}
export async function clearTraffic(): Promise<R> {
  await requireAdmin();
  await q("delete from visits");
  refresh();
}
