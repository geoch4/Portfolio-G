import Link from "next/link";
import { delLog, saveLog, saveNow } from "../actions";
import { Act, F } from "@/components/admin/F";
import { Card, Chk, Empty, In, Item, Page as P, Row2, Stat, Ta } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/server/auth";
import { getKey, one, q } from "@/lib/server/db";
import { today } from "@/lib/server/util";

type Log = { id: number; day: string; title: string; body: string; public: boolean };

export default async function Page() {
  await requireAdmin();
  const now = await getKey<{ text: string; available: string }>("now");
  const log = await q<Log>("select * from changelog order by day desc, id desc");
  const s = await one<{ v: number; l: number; b: number; r: number }>("select (select count(distinct visitor)::int from visits where at>now()-interval '7 days') v,(select count(*)::int from leads where status='Ny') l,(select count(*)::int from slots where status in ('bokad','bekräftad') and starts_at>now()) b,(select count(*)::int from recruits where status<>'Avslutad') r");
  const fields = (l?: Log) => <>
    <Row2><In l="Rubrik" n="title" v={l?.title} required /><In l="Datum" n="day" type="date" v={l?.day ?? today()} /></Row2>
    <Ta l="Text" n="body" v={l?.body} rows={3} /><Chk l="Visa på sajten" n="public" v={l?.public ?? true} />
  </>;
  return (
    <P title="Nu och changelog" lead={<>Det du skriver här syns på <Link href="/nu" target="_blank" style={{ textDecoration: "underline" }}>sidan Nu</Link>.</>}>
      <div className="a-stats"><Stat n={s?.v} l="besök senaste 7 dagarna" /><Stat n={s?.l} l="nya leads" /><Stat n={s?.b} l="kommande samtal" /><Stat n={s?.r} l="aktiva rekryteringar" /></div>
      <Card title="Nu"><F action={saveNow}>
        <Ta l="Vad gör du just nu?" n="text" v={now?.text} rows={5} />
        <In l="Tillgänglighet (valfritt)" n="available" v={now?.available} placeholder="t.ex. Öppen för nya roller från januari" />
        <button className="a-btn pri">Spara</button>
      </F></Card>
      <Card title="Ny rad i changelog"><F action={saveLog} reset>{fields()}<button className="a-btn pri">Lägg till</button></F></Card>
      <Card title="Changelog">
        {log.length === 0 && <Empty>Inget här än. Lägg till det senaste du har gjort på sajten.</Empty>}
        {log.map((l) => <Item key={l.id} title={l.title} sub={l.day} badge={l.public ? "Synlig" : "Dold"}>
          <F action={saveLog}><input type="hidden" name="id" value={l.id} />{fields(l)}<button className="a-btn pri">Spara</button></F>
          <div className="a-btns"><Act action={delLog} id={l.id} confirm="Ta bort för gott?">Ta bort</Act></div>
        </Item>)}
      </Card>
    </P>
  );
}
