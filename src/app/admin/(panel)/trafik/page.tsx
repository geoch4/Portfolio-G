import Link from "next/link";
import { Bars, Card, Empty, Page as P, Stat } from "@/components/admin/ui";
import { SECTIONS } from "@/lib/data";
import { requireAdmin } from "@/lib/server/auth";
import { one, q } from "@/lib/server/db";
import { getSettings } from "@/lib/server/settings";
import { fmt, today } from "@/lib/server/util";

type V = { visitor: string; first: Date; last: Date; place: string; source: string | null; device: string; browser: string; company: string | null; sections: string | null; clicks: string | null; pages: string | null };
const secName = (s: string) => (SECTIONS as Record<string, { label: string }>)[s]?.label ?? (s === "top" ? "Start" : s);

export default async function Page({ searchParams }: { searchParams: Promise<{ dagar?: string }> }) {
  await requireAdmin();
  const want = Number((await searchParams).dagar);
  const days = [7, 30, 90].includes(want) ? want : 30;
  const s = await getSettings();
  const since = "at >= ((now() at time zone 'Europe/Stockholm')::date - ($1::int - 1))::timestamp at time zone 'Europe/Stockholm'";
  const top = (expr: string, cond: string) => q<{ l: string; n: number }>(`select ${expr} l, count(distinct visitor)::int n from visits where ${since} and ${cond} group by 1 order by 2 desc, 1 limit 8`, [days]);
  const [tot, perDay, src, places, sec, clicks, dev, vs] = await Promise.all([
    one<{ v: number; p: number; c: number; k: number }>(`select count(distinct visitor)::int v, (count(*) filter (where type='view'))::int p, (count(distinct visitor) filter (where label='CV'))::int c, (count(distinct visitor) filter (where link<>''))::int k from visits where ${since}`, [days]),
    q<{ d: string; n: number }>(`select to_char(at at time zone 'Europe/Stockholm','YYYY-MM-DD') d, count(distinct visitor)::int n from visits where ${since} group by 1`, [days]),
    top("case when source='' then 'Direkt eller okänd' else source end", "type='view' and path='/'"),
    top("concat_ws(', ', nullif(city,''), nullif(country,''))", "(city<>'' or country<>'')"),
    top("label", "type='section'"), top("label", "type='click'"), top("device", "device<>''"),
    q<V>(`select visitor, min(at) "first", max(at) "last", max(concat_ws(', ', nullif(city,''), nullif(country,''))) place, max(nullif(source,'')) source, max(device) device, max(browser) browser,
      (select string_agg(r.company, ', ') from recruits r where r.slug in (select link from visits x where x.visitor=v.visitor)) company,
      string_agg(distinct label, ',') filter (where type='section') sections, string_agg(distinct label, ', ') filter (where type='click') clicks, string_agg(distinct path, ', ') filter (where type='view') pages
      from visits v where ${since} group by visitor order by max(at) desc limit 60`, [days]),
  ]);
  const t0 = Date.parse(today());
  const series = Array.from({ length: days }, (_, i) => { const d = new Date(t0 - (days - 1 - i) * 864e5).toISOString().slice(0, 10); return { d, n: perDay.find((x) => x.d === d)?.n ?? 0 }; });
  const max = Math.max(1, ...series.map((x) => x.n));
  return (
    <P title="Trafik" lead="Besökare är anonyma. Vill du veta vilket företag som tittar, skicka en länk från Rekrytering, då syns företagets namn här.">
      {!s.tracking && <Card><p>Besöksräkningen är avstängd. Slå på den under Inställningar.</p></Card>}
      <div className="a-btns" style={{ marginBottom: 18 }}>{[7, 30, 90].map((d) => <Link key={d} className={`a-btn ${d === days ? "on" : ""}`} href={`/admin/trafik?dagar=${d}`}>{d} dagar</Link>)}</div>
      <div className="a-stats"><Stat n={tot?.v} l="besökare" /><Stat n={tot?.p} l="sidvisningar" /><Stat n={tot?.c} l="öppnade CV:t" /><Stat n={tot?.k} l="via dina företagslänkar" /></div>
      <Card title="Besökare per dag">
        <div className="a-chart" role="img" aria-label={`Besökare per dag, högst ${max}`}>{series.map((x) => <div key={x.d} title={`${x.d}: ${x.n}`}><i style={{ height: x.n ? `${(x.n / max) * 100}%` : 0 }} /></div>)}</div>
        <div className="a-axis"><span>{series[0].d}</span><span>Högsta dag: {Math.max(...series.map((x) => x.n))}</span><span>{series[series.length - 1].d}</span></div>
      </Card>
      <Card title="Vem har varit inne">
        {vs.length === 0 ? <Empty>Inga besök än. Dina egna besök räknas inte när du är inloggad.</Empty> : <div className="a-scroll"><table className="a-table">
          <thead><tr><th>När</th><th>Företagslänk</th><th>Ort</th><th>Kom från</th><th>Enhet</th><th>Läste</th><th>Klickade</th></tr></thead>
          <tbody>{vs.map((v) => { const m = Math.round((+new Date(v.last) - +new Date(v.first)) / 60000); return <tr key={v.visitor}><td style={{ whiteSpace: "nowrap" }}>{fmt(v.first, { dateStyle: "short", timeStyle: "short" })}{m > 0 && <><br /><span className="a-note">{m} min</span></>}</td><td><b>{v.company}</b></td><td>{v.place || "Okänd"}</td><td>{v.source ?? "Direkt"}</td><td>{v.device}, {v.browser}</td><td>{v.sections ? v.sections.split(",").map(secName).join(", ") : v.pages}</td><td>{v.clicks}</td></tr>; })}</tbody>
        </table></div>}
      </Card>
      <div className="a-cols">
        <Bars title="Kom från" rows={src} none="Inget än." /><Bars title="Orter" rows={places} none="Syns när sajten ligger på Vercel." />
        <Bars title="Lästa delar" rows={sec.map((x) => ({ ...x, l: secName(x.l) }))} none="Inget än." /><Bars title="Klick" rows={clicks} none="Inget än." />
        <Bars title="Enheter" rows={dev} none="Inget än." />
      </div>
      <p className="a-note">Samma person en annan dag räknas som en ny besökare. Det är så statistiken fungerar utan kakor.</p>
    </P>
  );
}
