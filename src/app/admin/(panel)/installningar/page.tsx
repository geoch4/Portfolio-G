import { saveSettings } from "../../actions";
import { F } from "@/components/admin/F";
import { Card, Chk, In, Page as P, Row2, Sel } from "@/components/admin/ui";
import { MODELS } from "@/lib/models";
import { requireAdmin } from "@/lib/server/auth";
import { getSettings } from "@/lib/server/settings";

export default async function Page() {
  await requireAdmin();
  const s = await getSettings();
  return (
    <P title="Inställningar"><Card><F action={saveSettings}>
      <h2>På sajten</h2>
      <Chk l="Visa kontaktformulär" n="contactForm" v={s.contactForm} /><Chk l="Ta emot bokningar" n="booking" v={s.booking} /><Chk l="Räkna besök" n="tracking" v={s.tracking} />
      <Row2><In l="Spara besök i antal dagar" n="retention" type="number" v={s.retention} min={7} max={730} /><In l="Skicka notiser till" n="notifyEmail" type="email" v={s.notifyEmail} /></Row2>
      <p className="a-note">{process.env.RESEND_API_KEY ? "Du får mejl vid nya leads och bokningar." : "Mejlnotiser aktiveras när RESEND_API_KEY finns i Vercel."}</p>
      <h2>AI</h2>
      <Row2><Sel l="Modell" n="model" v={s.model} opts={MODELS} /><In l="Budget per månad (kr)" n="budgetSek" type="number" v={s.budgetSek} min={0} max={5000} /><In l="Ungefärlig dollarkurs (kr)" n="usdSek" v={s.usdSek} inputMode="decimal" /></Row2>
      <button className="a-btn pri">Spara</button>
    </F></Card></P>
  );
}
