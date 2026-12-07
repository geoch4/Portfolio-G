import { getSession } from "@/lib/server/auth";
import { q } from "@/lib/server/db";

export async function POST(req: Request) {
  if (!(await getSession())) return new Response("Logga in igen.", { status: 401 });
  const f = (await req.formData()).get("file");
  if (!(f instanceof File) || f.size > 4_000_000) return new Response("Filen är för stor. Högst 4 MB.", { status: 400 });
  const data = Buffer.from(await f.arrayBuffer());
  if (data.subarray(0, 5).toString() !== "%PDF-") return new Response("Filen är inte en PDF.", { status: 400 });
  await q("update cv_files set active=false");
  await q("insert into cv_files(name,size,active,data) values($1,$2,true,$3)", [f.name.slice(0, 120), f.size, data]);
  return new Response("ok");
}
