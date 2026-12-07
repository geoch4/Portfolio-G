import Link from "next/link";
import { Card, Empty, Page as P, Stat } from "@/components/admin/ui";
import { MODELS } from "@/lib/models";
import { hasAi, monthUsd } from "@/lib/server/ai";
import { requireAdmin } from "@/lib/server/auth";
import { one, q } from "@/lib/server/db";
import { getSettings } from "@/lib/server/settings";
import { fmt } from "@/lib/server/util";

const kr = (n: number) => new Intl.NumberFormat("sv-SE", { style: "currency", currency: "SEK", maximumFractionDigits: 2 }).format(n);
const name = (id: string) => MODELS.find((m) => m.id === id)?.name ?? id;

export default async function Page() {
  await requireAdmin();
  const s = await getSettings();
  const month = (await monthUsd()) * s.usdSek;
  const tot = await one<{ n: number; usd: number }>("select count(*)::int n, coalesce(sum(usd),0)::float8 usd from ai_log");
  const log = await q<{ id: number; at: Date; feature: string; model: string; tokens_in: number; tokens_out: number; usd: number }>("select * from ai_log order by id desc limit 50");
  return (
    <P title="AI och kostnad" lead="Vad AI-utkasten i admin kostar. När månadens budget är slut stoppas nya utkast.">
      {!hasAi() && <Card title="AI är inte kopplad"><p>Skapa en API-nyckel på platform.claude.com och lägg den i Vercel som ANTHROPIC_API_KEY. Allt annat i admin fungerar ändå.</p></Card>}
      <div className="a-stats"><Stat n={kr(month)} l="den här månaden" /><Stat n={kr((tot?.usd ?? 0) * s.usdSek)} l="totalt" /><Stat n={tot?.n} l="utkast" /></div>
      <Card title="Månadsbudget" side={<Link className="a-btn" href="/admin/installningar">Ändra</Link>}>
        <p>{kr(month)} av {kr(s.budgetSek)}</p><div className="a-meter"><i style={{ width: `${s.budgetSek > 0 ? Math.min(100, (month / s.budgetSek) * 100) : 100}%` }} /></div>
        <p className="a-note">Modell: {name(s.model)}. Räknat på {s.usdSek} kr per dollar, utan moms. Fakturan från Anthropic är det som gäller.</p>
      </Card>
      <Card title="Senaste">{log.length === 0 ? <Empty>Inga utkast än.</Empty> : <div className="a-scroll"><table className="a-table"><thead><tr><th>När</th><th>Vad</th><th>Modell</th><th>Tokens in / ut</th><th>Kostnad</th></tr></thead><tbody>{log.map((l) => <tr key={l.id}><td>{fmt(l.at)}</td><td>{l.feature}</td><td>{name(l.model)}</td><td>{l.tokens_in} / {l.tokens_out}</td><td>{kr(l.usd * s.usdSek)}</td></tr>)}</tbody></table></div>}</Card>
    </P>
  );
}
