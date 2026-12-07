import { cookies } from "next/headers";
import { PROFILE } from "@/lib/data";
import { hasDb, one, q } from "@/lib/server/db";
import { COOKIE } from "@/lib/server/auth";
import { getSettings } from "@/lib/server/settings";
import { client, visitorId } from "@/lib/server/util";

export const dynamic = "force-dynamic";

/** The current CV: the version chosen in admin, otherwise the PDF in /public. */
export async function GET() {
  try {
    if (hasDb()) {
      const c = await client();
      if (!c.bot && !c.optOut && !(await cookies()).get(COOKIE) && (await getSettings()).tracking)
        await q("insert into visits(visitor,type,path,label,country,city,device,browser) values($1,'click','/cv','CV',$2,$3,$4,$5)",
          [await visitorId(c.ip, c.ua), c.country, c.city, c.device, c.browser]);
      const f = await one<{ data: Uint8Array }>("select data from cv_files where active order by id desc limit 1");
      if (f) return new Response(new Uint8Array(f.data), { headers: { "content-type": "application/pdf", "content-disposition": 'inline; filename="CV-Georgia-Chalkia.pdf"', "cache-control": "no-store" } });
    }
  } catch { /* fall through to the file */ }
  return new Response(null, { status: 307, headers: { location: PROFILE.resume, "cache-control": "no-store" } });
}
