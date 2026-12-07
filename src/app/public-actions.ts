"use server";
import { one, q } from "@/lib/server/db";
import { getSettings } from "@/lib/server/settings";
import { allow, client, fmt, notify, visitorId } from "@/lib/server/util";

export type Result = { ok?: string; error?: string };
const get = (fd: FormData, k: string, n: number) => String(fd.get(k) ?? "").trim().slice(0, n);

async function read(fd: FormData, kind: string) {
  const v = { name: get(fd, "name", 100).replace(/[\r\n]+/g, " "), email: get(fd, "email", 150), company: get(fd, "company", 120), message: get(fd, "message", 3000) };
  if (!v.name) return { v, error: "Skriv ditt namn." };
  if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(v.email)) return { v, error: "Kontrollera e-postadressen." };
  const c = await client();
  if (!(await allow(`${kind}:${await visitorId(c.ip, "form")}`, 5, 60))) return { v, error: "För många försök. Prova igen om en stund." };
  return { v };
}

export async function sendContact(fd: FormData): Promise<Result> {
  if (get(fd, "website", 10)) return { ok: "Tack!" }; // honeypot
  try {
    const s = await getSettings();
    if (!s.contactForm) return { error: "Formuläret är stängt just nu." };
    const { v, error } = await read(fd, "kontakt");
    if (error) return { error };
    if (!v.message) return { error: "Skriv ett meddelande." };
    await q("insert into leads(name,email,company,message,source) values($1,$2,$3,$4,'Kontaktformulär')", [v.name, v.email, v.company, v.message]);
    await notify(s.notifyEmail, `Nytt meddelande från ${v.name}`, `${v.name} ${v.company}\n${v.email}\n\n${v.message}`, v.email);
    return { ok: "Tack! Jag hör av mig så snart jag kan." };
  } catch { return { error: "Det gick inte att skicka. Mejla mig gärna i stället." }; }
}

export async function book(fd: FormData): Promise<Result> {
  if (get(fd, "website", 10)) return { ok: "Tack!" };
  try {
    const s = await getSettings();
    if (!s.booking) return { error: "Bokningen är stängd just nu." };
    const id = Number(get(fd, "slot", 12));
    if (!Number.isInteger(id) || id < 1) return { error: "Välj en tid." };
    const { v, error } = await read(fd, "boka");
    if (error) return { error };
    // one statement, so two people can never get the same time
    const r = await one<{ starts_at: Date }>(
      "update slots set status='bokad',name=$2,email=$3,company=$4,message=$5,booked_at=now() where id=$1 and status='ledig' and starts_at>now() returning starts_at",
      [id, v.name, v.email, v.company, v.message]);
    if (!r) return { error: "Tiden hann tyvärr bli bokad. Välj en annan." };
    const when = fmt(r.starts_at, { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
    await q("insert into leads(name,email,company,message,source) values($1,$2,$3,$4,'Bokning')", [v.name, v.email, v.company, `Bokade ${when}. ${v.message}`.trim()]);
    await notify(s.notifyEmail, `Ny bokning: ${v.name}, ${when}`, `${v.name} ${v.company}\n${v.email}\n${when}\n\n${v.message}`, v.email);
    return { ok: `Tack! Du har önskat ${when}. Jag bekräftar via e-post.` };
  } catch { return { error: "Det gick inte att boka. Mejla mig gärna i stället." }; }
}
