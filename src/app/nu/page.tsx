import type { Metadata } from "next";
import Sub from "@/components/public/Sub";
import { getKey, hasDb, q } from "@/lib/server/db";
import { notFound } from "next/navigation";
import { fmt } from "@/lib/server/util";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Nu — Georgia Chalkia", description: "Vad jag gör just nu, vad jag bygger och vad som är nytt." };

export default async function Page() {
  if (!hasDb()) notFound();
  const now = await getKey<{ text: string; available: string; updated: string }>("now");
  const lab = await q<{ id: number; title: string; body: string; url: string; stage: string }>("select * from lab where public order by updated_at desc");
  const log = await q<{ id: number; day: string; title: string; body: string }>("select * from changelog where public order by day desc, id desc limit 50");
  return (
    <Sub title={<>Just <em className="serif-em">nu.</em></>}>
      {now?.available && <p><span className="chip">{now.available}</span></p>}
      <p>{now?.text || "Här kommer snart en uppdatering."}</p>
      {now?.updated && <p className="pf-note">Uppdaterad {fmt(now.updated, { dateStyle: "long" })}</p>}
      {lab.length > 0 && <><h2>Build lab</h2><ul className="sub-list">{lab.map((l) => <li key={l.id}><h3>{l.title} <span className="chip">{l.stage}</span></h3><p>{l.body}</p>{l.url && <a href={l.url} target="_blank" rel="noopener noreferrer">Titta närmare</a>}</li>)}</ul></>}
      {log.length > 0 && <><h2>Changelog</h2><ul className="sub-list">{log.map((l) => <li key={l.id}><span className="mono pf-note">{l.day}</span><h3>{l.title}</h3><p>{l.body}</p></li>)}</ul></>}
    </Sub>
  );
}
