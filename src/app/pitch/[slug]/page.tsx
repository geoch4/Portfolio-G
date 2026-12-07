import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Sub from "@/components/public/Sub";
import { getSession } from "@/lib/server/auth";
import { hasDb, one } from "@/lib/server/db";
import { getContent } from "@/lib/server/content";
import { publicFlags } from "@/lib/server/settings";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Georgia Chalkia", robots: { index: false, follow: false } };

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  if (!hasDb()) notFound();
  const { slug } = await params;
  const r = await one<{ company: string; role: string; pitch: string; public: boolean }>("select company,role,pitch,public from recruits where slug=$1", [slug]);
  if (!r || (!r.public && !(await getSession()))) notFound();
  const [{ profile }, flags] = await Promise.all([getContent(), publicFlags()]);
  return (
    <Sub title={<>Hej <em className="serif-em">{r.company}.</em></>} link={slug}>
      {!r.public && <p><span className="chip">Förhandsvisning, bara du ser den här</span></p>}
      {r.role && <p className="mono pf-note">{r.role}</p>}
      <p>{r.pitch}</p>
      <p><strong>{profile.name}</strong></p>
      <div className="sub-cta">
        {flags.booking && <Link className="btn btn-primary" href="/boka">Boka ett samtal</Link>}
        <a className="btn btn-ghost" href="/cv">Mitt CV</a>
        <Link className="btn btn-ghost" href={`/?k=${slug}`}>Se portfolion</Link>
        <a className="btn btn-ghost" href={`mailto:${profile.email}`}>Mejla mig</a>
      </div>
      <p className="pf-note" style={{ marginTop: 40 }}><Link href="/integritet">Integritet</Link></p>
    </Sub>
  );
}
