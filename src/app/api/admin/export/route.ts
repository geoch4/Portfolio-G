import { getSession } from "@/lib/server/auth";
import { q } from "@/lib/server/db";
import { today } from "@/lib/server/util";

/** A leading = + - @ would run as a formula in Excel. */
const cell = (v: unknown) => { let s = v instanceof Date ? v.toISOString() : String(v ?? ""); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };

export async function GET(req: Request) {
  if (!(await getSession())) return new Response("Logga in igen.", { status: 401 });
  const file = (name: string, type: string, body: string) => new Response(body, { headers: { "content-type": `${type}; charset=utf-8`, "content-disposition": `attachment; filename="${name}"`, "cache-control": "no-store" } });
  if (new URL(req.url).searchParams.get("typ") === "leads") {
    const cols = ["at", "name", "email", "company", "source", "status", "message", "notes"];
    const rows = await q(`select ${cols.join(",")} from leads order by id desc`);
    return file(`leads-${today()}.csv`, "text/csv", "﻿" + [["Datum", "Namn", "E-post", "Företag", "Källa", "Status", "Meddelande", "Anteckningar"].map(cell).join(";"), ...rows.map((r) => cols.map((c) => cell(r[c])).join(";"))].join("\r\n"));
  }
  const out: Record<string, unknown> = {};
  for (const t of ["changelog", "recruits", "slots", "leads", "lab", "visits", "ai_log"]) out[t] = await q(`select * from ${t}`);
  out.settings = await q("select key,value from settings where key in ('site','content','now')");
  return file(`portfolio-backup-${today()}.json`, "application/json", JSON.stringify(out, (_k, v) => (typeof v === "bigint" ? Number(v) : v), 2));
}
