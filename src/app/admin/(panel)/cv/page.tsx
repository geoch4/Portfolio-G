import { activateCv, delCv } from "../../actions";
import { Act, Copy, CvUpload } from "@/components/admin/F";
import { Card, Page as P, Stat } from "@/components/admin/ui";
import { PROFILE } from "@/lib/data";
import { requireAdmin } from "@/lib/server/auth";
import { one, q } from "@/lib/server/db";
import { fmt } from "@/lib/server/util";

export default async function Page() {
  await requireAdmin();
  const files = await q<{ id: number; at: Date; name: string; size: number; active: boolean }>("select id,at,name,size,active from cv_files order by id desc");
  const n = await one<{ a: number; b: number }>("select count(*)::int a, (count(*) filter (where at>now()-interval '30 days'))::int b from visits where label='CV'");
  const own = files.some((f) => f.active);
  return (
    <P title="Mitt CV" lead="Den PDF som används här är den besökarna får när de klickar på CV.">
      <div className="a-stats"><Stat n={n?.b} l="öppningar senaste 30 dagarna" /><Stat n={n?.a} l="öppningar totalt i statistiken" /></div>
      <Card title="Ladda upp ny version" side={<div className="a-btns"><a className="a-btn" href="/cv" target="_blank" rel="noopener">Visa nuvarande</a><Copy text="/cv">Kopiera länk</Copy></div>}><CvUpload /></Card>
      <Card title="Versioner"><div className="a-scroll"><table className="a-table"><tbody>
        {files.map((f) => <tr key={f.id}><td><b>{f.name}</b><br /><span className="a-note">{fmt(f.at)}, {Math.round(f.size / 1024)} kB</span></td><td>{f.active ? "Används nu" : <div className="a-btns"><Act action={activateCv} id={f.id}>Använd</Act><Act action={delCv} id={f.id} confirm="Ta bort för gott?">Ta bort</Act></div>}</td></tr>)}
        <tr><td><b>{PROFILE.resume.slice(1)}</b><br /><span className="a-note">Originalet i koden</span></td><td>{own ? <Act action={activateCv} id={0}>Använd</Act> : "Används nu"}</td></tr>
      </tbody></table></div></Card>
    </P>
  );
}
