import { cookies } from "next/headers";
import { hasDb, one, q } from "@/lib/server/db";
import { getSettings } from "@/lib/server/settings";
import { client, visitorId } from "@/lib/server/util";
import { COOKIE } from "@/lib/server/auth";

const done = () => new Response(null, { status: 204 });
const str = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n) : "");

export async function POST(req: Request) {
  try {
    if (!hasDb() || (await cookies()).get(COOKIE)) return done(); // Georgia herself is not counted
    const c = await client();
    if (c.bot || c.optOut) return done();
    const b = (await req.json()) as Record<string, unknown>;
    const type = str(b.type, 10);
    if (!["view", "section", "click"].includes(type)) return done();
    const s = await getSettings();
    if (!s.tracking) return done();
    const visitor = await visitorId(c.ip, c.ua);
    const n = await one<{ n: number }>("select count(*)::int n from visits where visitor=$1", [visitor]);
    if ((n?.n ?? 0) > 200) return done();
    let source = str(b.utm, 40);
    if (!source) {
      try {
        const u = new URL(str(b.ref, 500));
        if (u.host !== req.headers.get("host")) source = u.host.replace(/^www\./, "").slice(0, 80);
      } catch {}
    }
    let link = "";
    const slug = str(b.link, 80);
    if (slug) link = (await one<{ slug: string }>("select slug from recruits where slug=$1", [slug]))?.slug ?? "";
    await q("insert into visits(visitor,type,path,label,source,link,country,city,device,browser) values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)",
      [visitor, type, str(b.path, 120) || "/", str(b.label, 40), source, link, c.country, c.city, c.device, c.browser]);
    if (Math.random() < 0.02) await q("delete from visits where at < now() - make_interval(days => $1::int)", [s.retention]);
  } catch { /* counting must never disturb the visitor */ }
  return done();
}
