"use client";
import { useEffect, useState } from "react";
import { saveContent } from "@/app/admin/actions";
import type { Content } from "@/lib/content";

type Item = Record<string, string> & { _k: string };
type ListKey = "projects" | "path" | "certifications";
type Field = { k: string; l: string; rows?: number; hint?: string; opts?: string[] };

const PROFILE: Field[] = [
  { k: "role", l: "Titel 1" }, { k: "roleSecond", l: "Titel 2" }, { k: "resumeSummary", l: "Om mig", rows: 8 }, { k: "extraLine", l: "Extra rad under Om mig" }, { k: "quote", l: "Citat", rows: 3 },
  { k: "currentRole", l: "Nuvarande roll" }, { k: "education", l: "Utbildning" }, { k: "location", l: "Plats" }, { k: "city", l: "Ort på ID-kortet" }, { k: "graduation", l: "Examen på ID-kortet" }, { k: "idBack", l: "ID-kortets baksida", rows: 5, hint: "en rad per punkt" },
];
const LISTS: Record<ListKey, { name: string; one: string; max: number; fields: Field[] }> = {
  projects: { name: "Projekt", one: "projekt", max: 6, fields: [{ k: "title", l: "Titel" }, { k: "kicker", l: "Underrubrik" }, { k: "status", l: "Läge, t.ex. Pågående" }, { k: "description", l: "Beskrivning", rows: 5 }, { k: "features", l: "Punkter", rows: 6, hint: "en per rad" }, { k: "tech", l: "Teknik", rows: 4, hint: "en per rad" }, { k: "github", l: "GitHub-länk" }] },
  path: { name: "Erfarenhet och utbildning", one: "rad", max: 30, fields: [{ k: "kind", l: "Typ", opts: ["Erfarenhet", "Utbildning"] }, { k: "when", l: "Period" }, { k: "title", l: "Titel" }, { k: "place", l: "Arbetsgivare eller skola" }, { k: "detail", l: "Beskrivning", rows: 4 }, { k: "bullets", l: "Punkter", rows: 3, hint: "en per rad" }] },
  certifications: { name: "Certifieringar", one: "certifiering", max: 40, fields: [{ k: "title", l: "Titel" }, { k: "issuer", l: "Utfärdare eller poäng" }] },
};
const MULTI = ["features", "tech", "bullets", "idBack"];
let seq = 0;
const join = (v: unknown) => (Array.isArray(v) ? v.map((x) => (typeof x === "string" ? x : (x as { label: string }).label)).join("\n") : typeof v === "string" ? v : "");
const toItem = (o: object, fields: Field[]): Item => ({ _k: `i${seq++}`, id: join((o as Record<string, unknown>).id), ...Object.fromEntries(fields.map((f) => [f.k, join((o as Record<string, unknown>)[f.k])])) });
const toData = (o: Record<string, string>) => Object.fromEntries(Object.entries(o).filter(([k]) => k !== "_k").map(([k, v]) => [k, MULTI.includes(k) ? v.split("\n") : v]));

function Input({ f, v, set }: { f: Field; v: string; set: (v: string) => void }) {
  return <label className="a-l">{f.l}{f.hint ? ` (${f.hint})` : ""}{f.opts ? <select value={v} onChange={(e) => set(e.target.value)}>{f.opts.map((o) => <option key={o}>{o}</option>)}</select>
    : f.rows ? <textarea rows={f.rows} value={v} onChange={(e) => set(e.target.value)} /> : <input value={v} onChange={(e) => set(e.target.value)} />}</label>;
}

export default function ContentEditor({ initial }: { initial: Content }) {
  const [tab, setTab] = useState<"profile" | ListKey>("profile");
  const [profile, setProfile] = useState(() => toItem(initial.profile, PROFILE));
  const [lists, setLists] = useState(() => ({ projects: initial.projects.map((x) => toItem(x, LISTS.projects.fields)), path: initial.path.map((x) => toItem(x, LISTS.path.fields)), certifications: initial.certifications.map((x) => toItem(x, LISTS.certifications.fields)) }));
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);
  const touch = () => { setDirty(true); setMsg(""); };
  const change = (k: ListKey, fn: (l: Item[]) => Item[]) => { touch(); setLists((s) => ({ ...s, [k]: fn(s[k]) })); };
  const save = async () => {
    setBusy(true); setMsg("");
    try {
      const r = await saveContent(JSON.stringify({ profile: toData(profile), projects: lists.projects.map(toData), path: lists.path.map(toData), certifications: lists.certifications.map(toData) }));
      if (r.error) setMsg(r.error); else { setDirty(false); setMsg("Sparat. Sajten är uppdaterad."); }
    } catch { setMsg("Det gick inte att spara. Prova igen."); }
    setBusy(false);
  };
  const L = tab === "profile" ? null : LISTS[tab];
  return (
    <>
      <div className="a-btns" style={{ marginBottom: 18 }}>
        {(["profile", "projects", "path", "certifications"] as const).map((k) => <button key={k} type="button" aria-pressed={tab === k} className={`a-btn ${tab === k ? "on" : ""}`} onClick={() => setTab(k)}>{k === "profile" ? "Om mig" : LISTS[k].name}</button>)}
      </div>
      <fieldset className="a-fs" disabled={busy} style={{ gap: 0 }}>
      <section className="a-card">
        {!L || tab === "profile" ? <div className="a-fs">{PROFILE.map((f) => <Input key={f.k} f={f} v={profile[f.k]} set={(v) => { touch(); setProfile((p) => ({ ...p, [f.k]: v })); }} />)}</div> : <>
          {lists[tab].map((it, i) => <details className="a-item" key={it._k}><summary><span className="a-it"><b>{it.title || "Utan titel"}</b><small>{it.kicker ?? it.place ?? it.issuer}</small></span></summary><div className="a-ib">
            {L.fields.map((f) => <Input key={f.k} f={f} v={it[f.k]} set={(v) => change(tab, (l) => l.map((x) => (x._k === it._k ? { ...x, [f.k]: v } : x)))} />)}
            <div className="a-btns">
              <button type="button" className="a-btn" disabled={i === 0} onClick={() => change(tab, (l) => { const n = [...l]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; return n; })}>Flytta upp</button>
              <button type="button" className="a-btn" disabled={i === lists[tab].length - 1} onClick={() => change(tab, (l) => { const n = [...l]; [n[i + 1], n[i]] = [n[i], n[i + 1]]; return n; })}>Flytta ner</button>
              <button type="button" className="a-btn" onClick={() => change(tab, (l) => l.filter((x) => x._k !== it._k))}>Ta bort</button>
            </div></div></details>)}
          {lists[tab].length < L.max && <button type="button" className="a-btn" style={{ marginTop: 14 }} onClick={() => change(tab, (l) => [...l, toItem({ title: "", kind: "Erfarenhet" }, L.fields)])}>Lägg till {L.one}</button>}
        </>}
      </section>
      <div className="a-btns" style={{ position: "sticky", bottom: 12, background: "var(--card)", padding: 12, borderRadius: 99, boxShadow: "var(--hair),var(--lift)", marginBottom: 18 }}>
        <button type="button" className="a-btn pri" disabled={!dirty} onClick={save}>{busy ? "Sparar …" : "Spara allt"}</button>
        <span role="status" style={{ fontSize: 14 }}>{msg || (dirty ? "Du har osparade ändringar." : "")}</span>
      </div>
      </fieldset>
    </>
  );
}
