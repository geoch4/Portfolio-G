import type { ReactNode } from "react";

export function Page({ title, lead, children }: { title: string; lead?: ReactNode; children: ReactNode }) {
  return <><header className="a-head"><h1>{title}</h1>{lead && <p>{lead}</p>}</header>{children}</>;
}
export function Card({ title, children, side }: { title?: string; children: ReactNode; side?: ReactNode }) {
  return <section className="a-card">{title && <div className="a-ch"><h2>{title}</h2>{side}</div>}{children}</section>;
}
export function In({ l, n, v, type = "text", ...p }: { l: string; n: string; v?: string | number | null; type?: string } & Omit<React.InputHTMLAttributes<HTMLInputElement>, "type">) {
  return <label className="a-l">{l}<input name={n} type={type} defaultValue={v ?? ""} {...p} /></label>;
}
export function Ta({ l, n, v, rows = 4, ...p }: { l: string; n: string; v?: string | null; rows?: number } & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <label className="a-l">{l}<textarea name={n} rows={rows} defaultValue={v ?? ""} {...p} /></label>;
}
export function Sel({ l, n, v, opts }: { l: string; n: string; v?: string; opts: (string | { id: string; name: string })[] }) {
  return <label className="a-l">{l}<select name={n} defaultValue={v}>{opts.map((o) => typeof o === "string" ? <option key={o}>{o}</option> : <option key={o.id} value={o.id}>{o.name}</option>)}</select></label>;
}
export function Chk({ l, n, v }: { l: string; n: string; v?: boolean }) {
  return <label className="a-c"><input type="checkbox" name={n} defaultChecked={v} />{l}</label>;
}
export const Row2 = ({ children }: { children: ReactNode }) => <div className="a-2">{children}</div>;
export const Stat = ({ n, l }: { n: ReactNode; l: string }) => <div className="a-stat"><b>{n}</b><span>{l}</span></div>;
export const Empty = ({ children }: { children: ReactNode }) => <p className="a-empty">{children}</p>;
export function Item({ title, sub, badge, children }: { title: ReactNode; sub?: ReactNode; badge?: ReactNode; children: ReactNode }) {
  return <details className="a-item"><summary><span className="a-it"><b>{title}</b>{sub && <small>{sub}</small>}</span>{badge && <span className="a-badge">{badge}</span>}</summary><div className="a-ib">{children}</div></details>;
}
export function Bars({ title, rows, none }: { title: string; rows: { l: string; n: number }[]; none: string }) {
  const max = Math.max(1, ...rows.map((r) => r.n));
  return <Card title={title}>{rows.length === 0 ? <Empty>{none}</Empty> : <ul className="a-bars">{rows.map((r) => <li key={r.l}><span>{r.l}</span><i style={{ width: `${(r.n / max) * 100}%` }} /><b>{r.n}</b></li>)}</ul>}</Card>;
}
