"use client";
import { useState, type ReactNode } from "react";
import type { Result } from "@/app/public-actions";

export default function PublicForm({ action, button, children }: { action: (fd: FormData) => Promise<Result>; button: string; children?: ReactNode }) {
  const [r, setR] = useState<Result>({});
  const [busy, setBusy] = useState(false);
  if (r.ok) return <p className="pf-ok" role="status">{r.ok}</p>;
  return (
    <form className="pf" onSubmit={async (e) => {
      e.preventDefault();
      setBusy(true);
      try { setR(await action(new FormData(e.currentTarget))); }
      catch { setR({ error: "Det gick inte att skicka. Mejla mig gärna i stället." }); }
      setBusy(false);
    }}>
      {children}
      <div className="pf-2">
        <label>Namn<input name="name" required maxLength={100} autoComplete="name" /></label>
        <label>E-post<input name="email" type="email" required maxLength={150} autoComplete="email" /></label>
      </div>
      <label>Företag (valfritt)<input name="company" maxLength={120} autoComplete="organization" /></label>
      <label>Meddelande<textarea name="message" rows={4} maxLength={3000} /></label>
      <label className="pf-hp" aria-hidden="true">Webbplats<input name="website" tabIndex={-1} autoComplete="off" /></label>
      {r.error && <p role="alert" className="pf-err">{r.error}</p>}
      <p className="pf-note">Uppgifterna används bara för att svara dig. <a href="/integritet">Läs mer</a></p>
      <button className="btn btn-primary" disabled={busy}>{busy ? "Skickar …" : button}</button>
    </form>
  );
}
