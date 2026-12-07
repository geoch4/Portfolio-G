import { addRecruit, delRecruit, draftPitch, saveRecruit } from "../../actions";
import { Act, Copy, F } from "@/components/admin/F";
import { Card, Chk, Empty, In, Item, Page as P, Row2, Sel, Ta } from "@/components/admin/ui";
import { STATUSES } from "@/lib/models";
import { hasAi } from "@/lib/server/ai";
import { requireAdmin } from "@/lib/server/auth";
import { q } from "@/lib/server/db";
import { fmt, today } from "@/lib/server/util";

export const maxDuration = 60;
type Rec = { id: number; slug: string; company: string; role: string; contact: string; ad_url: string; ad_text: string; status: string; next_step: string; next_date: string; notes: string; pitch: string; public: boolean; opened: number; last: Date | null };

export default async function Page() {
  await requireAdmin();
  const rows = await q<Rec>("select r.*, (select count(distinct visitor)::int from visits v where v.link=r.slug) opened, (select max(at) from visits v where v.link=r.slug) last from recruits r order by (r.next_date='') , r.next_date, r.id desc");
  return (
    <P title="Rekrytering" lead="Samla företagen du pratar med och ge varje företag en egen pitchsida. Du ser när länken öppnas.">
      <Card title="Nytt företag"><F action={addRecruit} reset><Row2><In l="Företag" n="company" required /><In l="Roll" n="role" /></Row2><button className="a-btn pri">Lägg till</button></F></Card>
      {rows.length === 0 && <Card><Empty>Inga företag än. Lägg till det första ovan.</Empty></Card>}
      {STATUSES.map((st) => { const list = rows.filter((r) => r.status === st); return list.length === 0 ? null : (
        <Card key={st} title={`${st} (${list.length})`}>
          {list.map((r) => <Item key={r.id} title={r.company} sub={[r.role, r.next_step && `${r.next_date && r.next_date < today() ? "Försenat: " : ""}${r.next_step}${r.next_date ? ` ${r.next_date}` : ""}`].filter(Boolean).join(" · ")} badge={r.opened ? `Öppnad av ${r.opened}` : r.public ? "Pitch ute" : "Ingen pitch ute"}>
            {r.last && <p className="a-note">Pitchlänken öppnades senast {fmt(r.last)}.</p>}
            <div className="a-btns">
              <a className="a-btn" href={`/pitch/${r.slug}`} target="_blank" rel="noopener">Visa pitchsidan</a>
              {r.public && <Copy text={`/pitch/${r.slug}`}>Kopiera pitchlänk</Copy>}
              <Copy text={`/?k=${r.slug}`}>Kopiera spårbar länk till portfolion</Copy>
            </div>
            <F key={r.pitch} action={saveRecruit}>
              <input type="hidden" name="id" value={r.id} />
              <Row2><In l="Företag" n="company" v={r.company} required /><In l="Roll" n="role" v={r.role} /><Sel l="Status" n="status" v={r.status} opts={STATUSES} /></Row2>
              <Row2><In l="Nästa steg" n="next_step" v={r.next_step} /><In l="När" n="next_date" type="date" v={r.next_date} /></Row2>
              <Row2><In l="Kontaktperson" n="contact" v={r.contact} /><In l="Länk till annonsen" n="ad_url" v={r.ad_url} /></Row2>
              <Ta l="Annonstext (används av AI-utkastet)" n="ad_text" v={r.ad_text} rows={4} />
              <Ta l="Pitch" n="pitch" v={r.pitch} rows={9} />
              <Chk l="Publicera pitchsidan för den som har länken" n="public" v={r.public} />
              <Ta l="Egna anteckningar" n="notes" v={r.notes} rows={3} />
              <button className="a-btn pri">Spara</button>
            </F>
            <div className="a-btns">
              {hasAi() && <Act action={draftPitch} id={r.id} confirm={r.pitch ? "Ersätt nuvarande pitch?" : undefined}>Skriv utkast med AI</Act>}
              <Act action={delRecruit} id={r.id} confirm="Ta bort för gott?">Ta bort</Act>
            </div>
            {hasAi() ? <p className="a-note">Spara annonstexten först. Utkastet publiceras inte av sig självt.</p> : <p className="a-note">AI-utkast aktiveras när ANTHROPIC_API_KEY finns i Vercel.</p>}
          </Item>)}
        </Card>); })}
    </P>
  );
}
