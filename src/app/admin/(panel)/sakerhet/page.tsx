import Link from "next/link";
import { clearTraffic, endSession } from "../../actions";
import { Act } from "@/components/admin/F";
import { Card, Page as P } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/server/auth";
import { getKey, isLocalDb, q } from "@/lib/server/db";
import { getSettings } from "@/lib/server/settings";
import { fmt } from "@/lib/server/util";

export default async function Page() {
  const me = await requireAdmin();
  const [sess, log, pw, s] = await Promise.all([
    q<{ id: string; seen_at: Date; device: string; place: string }>("select * from sessions where expires_at>now() order by seen_at desc"),
    q<{ id: number; at: Date; ok: boolean; device: string; place: string }>("select * from login_log order by id desc limit 30"), getKey("pw"), getSettings(),
  ]);
  const failed = log.filter((l) => !l.ok && Date.now() - +new Date(l.at) < 7 * 864e5).length;
  const checks: [boolean, string, string][] = [
    [!!pw, "Eget lösenord valt i admin", "Du använder lösenordet från Vercel. Byt det under Georgia."],
    [!isLocalDb(), "Databasen ligger i molnet", "Lokal databas. Bara för test på din egen dator."],
    [failed < 5, "Inga ovanliga inloggningsförsök", `${failed} misslyckade försök senaste veckan.`],
    [s.retention <= 365, `Besök raderas efter ${s.retention} dagar`, `Besök sparas i ${s.retention} dagar. Ett år räcker oftast.`],
  ];
  return (
    <P title="Säkerhet">
      <Card title="Kontroll"><table className="a-table"><tbody>{checks.map(([ok, a, b]) => <tr key={a}><td style={{ width: 110 }}><span className="a-badge">{ok ? "OK" : "Se över"}</span></td><td>{ok ? a : b}</td></tr>)}</tbody></table><p style={{ marginTop: 12 }}><Link className="a-btn" href="/admin/georgia">Byt lösenord</Link></p></Card>
      <Card title="Inloggade enheter" side={sess.length > 1 && <Act action={endSession} id="andra" confirm="Logga ut alla andra?">Logga ut andra enheter</Act>}><table className="a-table"><tbody>{sess.map((x) => <tr key={x.id}><td><b>{x.device}</b>{x.place && <><br />{x.place}</>}</td><td>Senast {fmt(x.seen_at)}</td><td>{x.id === me ? "Den här enheten" : <Act action={endSession} id={x.id}>Logga ut</Act>}</td></tr>)}</tbody></table></Card>
      <Card title="Inloggningar"><div className="a-scroll"><table className="a-table"><tbody>{log.map((l) => <tr key={l.id}><td>{fmt(l.at)}</td><td>{l.ok ? "Lyckades" : <b>Fel lösenord</b>}</td><td>{l.device}</td><td>{l.place}</td></tr>)}</tbody></table></div></Card>
      <Card title="Dina data"><p className="a-note" style={{ marginBottom: 12 }}>Säkerhetskopian innehåller allt utom lösenord och PDF-filer. Den har personuppgifter, så spara den säkert.</p><div className="a-btns"><a className="a-btn" href="/api/admin/export">Ladda ner säkerhetskopia</a><Act action={clearTraffic} confirm="Radera alla besök för gott?">Radera all besöksstatistik</Act></div></Card>
    </P>
  );
}
