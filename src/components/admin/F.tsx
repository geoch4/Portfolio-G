"use client";
import { useState, useTransition, type ReactNode } from "react";

export type R = { error?: string; ok?: string; go?: string } | void;
type Action = (fd: FormData) => Promise<R>;

/** Form that keeps its values, shows "Sparat" or the error, and asks first when it deletes. */
export function F({ action, children, reset, className = "a-form" }: { action: Action; children: ReactNode; reset?: boolean; className?: string }) {
  const [msg, setMsg] = useState<{ error?: string; ok?: string }>({});
  const [busy, start] = useTransition();
  return (
    <form className={className} aria-busy={busy} onSubmit={(e) => {
      e.preventDefault();
      const form = e.currentTarget;
      const fd = new FormData(form, (e.nativeEvent as SubmitEvent).submitter);
      setMsg({});
      start(async () => {
        try {
          const r = await action(fd);
          if (r?.go) { window.location.assign(r.go); return; }
          setMsg(r?.error ? { error: r.error } : { ok: r?.ok ?? "Sparat" });
          if (reset && !r?.error) form.reset();
        } catch { setMsg({ error: "Något gick fel. Ladda om sidan och prova igen." }); }
      });
    }}>
      <fieldset disabled={busy} className="a-fs">{children}</fieldset>
      <p className={msg.error ? "a-msg err" : "a-msg"} role="status">{busy ? "Arbetar …" : msg.error ?? msg.ok ?? ""}</p>
    </form>
  );
}

/** One-click action. With `confirm`, the first click asks and the second one does it. */
export function Act({ action, id, children, confirm, value, className = "a-btn" }: { action: Action; id?: number | string; value?: string; children: ReactNode; confirm?: string; className?: string }) {
  const [ask, setAsk] = useState(false);
  const [err, setErr] = useState("");
  const [busy, start] = useTransition();
  return (
    <>
      <button type="button" className={className + (ask ? " danger" : "")} disabled={busy} onBlur={() => setAsk(false)} onClick={() => {
        if (confirm && !ask) return setAsk(true);
        setAsk(false);
        const fd = new FormData();
        if (id !== undefined) fd.set("id", String(id));
        if (value !== undefined) fd.set("value", value);
        start(async () => {
          try { const r = await action(fd); if (r?.go) window.location.assign(r.go); else setErr(r?.error ?? ""); }
          catch { setErr("Något gick fel."); }
        });
      }}>{busy ? "…" : ask ? confirm : children}</button>
      {err && <span className="a-msg err" role="alert">{err}</span>}
    </>
  );
}

export function Copy({ text, children }: { text: string; children: ReactNode }) {
  const [done, setDone] = useState(false);
  return <button type="button" className="a-btn" onClick={async () => {
    try { await navigator.clipboard.writeText(text.startsWith("/") ? location.origin + text : text); setDone(true); setTimeout(() => setDone(false), 1800); } catch {}
  }}>{done ? "Kopierad" : children}</button>;
}

export function CvUpload() {
  const [msg, setMsg] = useState("");
  return (
    <form className="a-form" onSubmit={async (e) => {
      e.preventDefault();
      const fd = new FormData(e.currentTarget);
      const f = fd.get("file") as File;
      if (!f?.size) return setMsg("Välj en PDF först.");
      if (f.size > 4_000_000) return setMsg("Filen är för stor. Högst 4 MB.");
      setMsg("Laddar upp …");
      try {
        const r = await fetch("/api/admin/cv", { method: "POST", body: fd });
        if (r.ok) location.reload(); else setMsg(await r.text());
      } catch { setMsg("Det gick inte att ladda upp."); }
    }}>
      <label className="a-l">PDF, högst 4 MB<input type="file" name="file" accept="application/pdf" /></label>
      <button className="a-btn pri">Ladda upp och använd</button>
      <p className="a-msg" role="status">{msg}</p>
    </form>
  );
}
