import { getSession } from "@/lib/server/auth";
import { one } from "@/lib/server/db";

const z = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, "");
const esc = (s: string) => s.replace(/[\;,]/g, "\\$&").replace(/\r?\n/g, "\\n");

export async function GET(req: Request) {
  if (!(await getSession())) return new Response("Logga in igen.", { status: 401 });
  const s = await one<{ id: number; starts_at: Date; minutes: number; name: string | null; company: string | null; email: string | null; message: string | null }>("select * from slots where id=$1", [Number(new URL(req.url).searchParams.get("id")) || 0]);
  if (!s) return new Response("Finns inte.", { status: 404 });
  const a = new Date(s.starts_at), b = new Date(a.getTime() + s.minutes * 60000);
  const body = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Georgia Chalkia//Portfolio//SV", "BEGIN:VEVENT", `UID:slot-${s.id}@portfolio`, `DTSTAMP:${z(new Date())}`, `DTSTART:${z(a)}`, `DTEND:${z(b)}`, `SUMMARY:${esc(`Samtal med ${s.name ?? ""} ${s.company ?? ""}`.trim())}`, `DESCRIPTION:${esc(`${s.email ?? ""}\n${s.message ?? ""}`)}`, "END:VEVENT", "END:VCALENDAR", ""].join("\r\n");
  return new Response(body, { headers: { "content-type": "text/calendar; charset=utf-8", "content-disposition": `attachment; filename="samtal-${s.id}.ics"` } });
}
