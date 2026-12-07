import { delLab, saveLab } from "../../actions";
import { Act, F } from "@/components/admin/F";
import { Card, Chk, Empty, In, Item, Page as P, Row2, Sel, Ta } from "@/components/admin/ui";
import { STAGES } from "@/lib/models";
import { requireAdmin } from "@/lib/server/auth";
import { q } from "@/lib/server/db";

type Lab = { id: number; title: string; body: string; url: string; stage: string; public: boolean };

export default async function Page() {
  await requireAdmin();
  const rows = await q<Lab>("select * from lab order by updated_at desc");
  const fields = (l?: Lab) => <><Row2><In l="Rubrik" n="title" v={l?.title} required /><Sel l="Läge" n="stage" v={l?.stage} opts={STAGES} /></Row2><Ta l="Beskrivning" n="body" v={l?.body} rows={3} /><In l="Länk (GitHub eller demo)" n="url" v={l?.url} /><Chk l="Visa på sidan Nu" n="public" v={l?.public} /></>;
  return (
    <P title="Build lab" lead="Idéer och experiment, från första tanke till klart. Välj själv vilka som ska synas.">
      <Card title="Nytt experiment"><F action={saveLab} reset>{fields()}<button className="a-btn pri">Lägg till</button></F></Card>
      <div className="a-kan">{STAGES.map((st) => { const list = rows.filter((r) => r.stage === st); return <Card key={st} title={`${st} (${list.length})`}>
        {list.length === 0 && <Empty>Tomt.</Empty>}
        {list.map((l) => <Item key={l.id} title={l.title} sub={l.body.slice(0, 80)} badge={l.public ? "Synlig" : undefined}>
          <F action={saveLab}><input type="hidden" name="id" value={l.id} />{fields(l)}<button className="a-btn pri">Spara</button></F>
          <div className="a-btns"><Act action={delLab} id={l.id} confirm="Ta bort för gott?">Ta bort</Act></div>
        </Item>)}
      </Card>; })}</div>
    </P>
  );
}
