import { addLead, delLead, draftReply, saveLead } from "../../actions";
import { Act, F } from "@/components/admin/F";
import { Card, Empty, In, Item, Page as P, Row2, Sel, Ta } from "@/components/admin/ui";
import { LEAD_STATUSES } from "@/lib/models";
import { hasAi } from "@/lib/server/ai";
import { requireAdmin } from "@/lib/server/auth";
import { q } from "@/lib/server/db";
import { fmt } from "@/lib/server/util";

export const maxDuration = 60;
type Lead = { id: number; at: Date; name: string; email: string; company: string; message: string; source: string; status: string; notes: string; draft: string };

export default async function Page() {
  await requireAdmin();
  const rows = await q<Lead>("select * from leads order by (status='Avslutad'), (status<>'Ny'), id desc");
  return (
    <P title="Leads" lead="Alla som hört av sig via formuläret, bokat ett samtal eller som du själv lagt till.">
      <Card title={`Alla (${rows.length})`} side={rows.length > 0 && <a className="a-btn" href="/api/admin/export?typ=leads">Ladda ner för Excel</a>}>
        {rows.length === 0 && <Empty>Inga leads än.</Empty>}
        {rows.map((l) => <Item key={l.id} title={[l.name, l.company].filter(Boolean).join(", ")} sub={`${l.source} · ${fmt(l.at)}`} badge={l.status}>
          {l.email && <p>{l.email}</p>}{l.message && <p className="a-quote">{l.message}</p>}
          <F key={l.draft} action={saveLead}><input type="hidden" name="id" value={l.id} />
            <Sel l="Status" n="status" v={l.status} opts={LEAD_STATUSES} /><Ta l="Anteckningar" n="notes" v={l.notes} rows={3} /><Ta l="Svar (utkast)" n="draft" v={l.draft} rows={5} />
            <button className="a-btn pri">Spara</button></F>
          <div className="a-btns">
            {hasAi() && l.message && <Act action={draftReply} id={l.id} confirm={l.draft ? "Ersätt utkastet?" : undefined}>Skriv svar med AI</Act>}
            {l.email && <a className="a-btn" href={`mailto:${l.email}?subject=${encodeURIComponent("Tack för ditt meddelande")}&body=${encodeURIComponent(l.draft)}`}>Svara i mejlen</a>}
            <Act action={delLead} id={l.id} confirm="Ta bort för gott?">Ta bort</Act>
          </div>
        </Item>)}
      </Card>
      <Card title="Lägg till själv"><F action={addLead} reset><Row2><In l="Namn" n="name" required /><In l="Företag" n="company" /><In l="E-post" n="email" type="email" /></Row2><Ta l="Vad handlar det om?" n="message" rows={3} /><button className="a-btn pri">Lägg till</button></F></Card>
    </P>
  );
}
