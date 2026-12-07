import type { Metadata } from "next";
import { book } from "../public-actions";
import PublicForm from "@/components/public/PublicForm";
import Sub from "@/components/public/Sub";
import { q } from "@/lib/server/db";
import { getContent } from "@/lib/server/content";
import { publicFlags } from "@/lib/server/settings";
import { fmt } from "@/lib/server/util";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Boka ett samtal — Georgia Chalkia" };

export default async function Page() {
  const flags = await publicFlags();
  const { profile } = await getContent();
  const slots = flags.booking ? await q<{ id: number; starts_at: Date; minutes: number }>("select id,starts_at,minutes from slots where status='ledig' and starts_at > now() + interval '2 hours' order by starts_at limit 60") : [];
  const days = new Map<string, typeof slots>();
  for (const s of slots) { const d = fmt(s.starts_at, { weekday: "long", day: "numeric", month: "long" }); days.set(d, [...(days.get(d) ?? []), s]); }
  return (
    <Sub title={<>Boka ett <em className="serif-em">samtal.</em></>}>
      {slots.length === 0 ? <p>Det finns inga lediga tider just nu. Mejla mig på <a href={`mailto:${profile.email}`}>{profile.email}</a> så hittar vi en tid.</p> : (
        <PublicForm action={book} button="Boka tiden">
          <fieldset>
            <legend>Välj en tid (svensk tid)</legend>
            {[...days].map(([d, list]) => (
              <div key={d}><p className="sub-day">{d}</p><div className="sub-times">
                {list.map((s) => <label key={s.id}><input type="radio" name="slot" value={s.id} required /><span>{fmt(s.starts_at, { hour: "2-digit", minute: "2-digit" })} · {s.minutes} min</span></label>)}
              </div></div>
            ))}
          </fieldset>
        </PublicForm>
      )}
    </Sub>
  );
}
