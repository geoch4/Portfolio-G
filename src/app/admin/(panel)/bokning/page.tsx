import { addSlots, setSlot } from "../../actions";
import { Act, Copy, F } from "@/components/admin/F";
import { Card, Empty, In, Item, Page as P, Row2 } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/server/auth";
import { q } from "@/lib/server/db";
import { fmt, today } from "@/lib/server/util";

type Slot = { id: number; starts_at: Date; minutes: number; status: string; name: string | null; email: string | null; company: string | null; message: string | null; past: boolean };

export default async function Page() {
  await requireAdmin();
  const all = await q<Slot>("select *, starts_at<now() as past from slots order by starts_at");
  const long = (d: Date) => fmt(d, { weekday: "short", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
  const free = all.filter((s) => s.status === "ledig" && !s.past), booked = all.filter((s) => s.status !== "ledig" && !s.past), past = all.filter((s) => s.past && s.status !== "ledig").reverse();
  const mail = (s: Slot) => `mailto:${s.email}?subject=${encodeURIComponent("Vårt samtal")}&body=${encodeURIComponent(`Hej ${s.name}!\n\nTack för din bokning. Jag bekräftar ${long(s.starts_at)} (svensk tid).\n\nVänliga hälsningar\nGeorgia`)}`;
  const row = (s: Slot) => <Item key={s.id} title={`${long(s.starts_at)}, ${s.name}`} sub={s.company} badge={s.status[0].toUpperCase() + s.status.slice(1)}>
    <p>{s.email}</p>{s.message && <p className="a-quote">{s.message}</p>}
    <div className="a-btns">
      {s.status === "bokad" && <Act action={setSlot} id={s.id} value="bekräftad" className="a-btn pri">Markera som bekräftad</Act>}
      <a className="a-btn" href={mail(s)}>Mejla bekräftelse</a><a className="a-btn" href={`/api/admin/ics?id=${s.id}`}>Till kalendern</a>
      {s.status !== "avbokad" && <Act action={setSlot} id={s.id} value="avbokad" confirm="Avboka?">Avboka</Act>}
      {!s.past && <Act action={setSlot} id={s.id} value="ledig" confirm="Radera bokningen och gör tiden ledig?">Gör ledig igen</Act>}
      <Act action={setSlot} id={s.id} value="bort" confirm="Ta bort för gott?">Ta bort</Act>
    </div>
  </Item>;
  return (
    <P title="Bokning" lead="Lägg upp tider. Besökare bokar dem på sidan Boka, och du bekräftar via mejl.">
      <Card title="Kommande samtal" side={<Copy text="/boka">Kopiera bokningslänk</Copy>}>{booked.length ? booked.map(row) : <Empty>Inga bokade samtal.</Empty>}</Card>
      <Card title="Lägg till tider"><F action={addSlots}>
        <Row2><In l="Datum" n="day" type="date" min={today()} required /><In l="Tider" n="times" placeholder="09:00, 13:30" required /></Row2>
        <Row2><In l="Minuter per samtal" n="minutes" type="number" v={30} min={10} max={180} /><In l="Upprepa i antal veckor" n="weeks" type="number" v={1} min={1} max={12} /></Row2>
        <button className="a-btn pri">Lägg till</button>
      </F></Card>
      <Card title={`Lediga tider (${free.length})`}>{free.length === 0 ? <Empty>Inga lediga tider. Besökare ombeds mejla i stället.</Empty> :
        <table className="a-table"><tbody>{free.map((s) => <tr key={s.id}><td>{long(s.starts_at)}</td><td>{s.minutes} min</td><td><Act action={setSlot} id={s.id} value="bort" confirm="Ta bort?">Ta bort</Act></td></tr>)}</tbody></table>}</Card>
      {past.length > 0 && <Card title="Tidigare">{past.map(row)}</Card>}
    </P>
  );
}
