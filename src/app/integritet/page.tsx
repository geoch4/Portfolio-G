import type { Metadata } from "next";
import Sub from "@/components/public/Sub";
import { getContent } from "@/lib/server/content";
import { hasDb } from "@/lib/server/db";
import { DEFAULTS, getSettings } from "@/lib/server/settings";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Integritet — Georgia Chalkia" };

export default async function Page() {
  const { profile } = await getContent();
  const s = hasDb() ? await getSettings().catch(() => DEFAULTS) : DEFAULTS;
  return (
    <Sub title="Integritet" track={false}>
      <h2>Besöksstatistik</h2>
      <p>Jag räknar besök för att se vilka delar av sajten som läses. Inga kakor används och inget sparas i din webbläsare. Din IP-adress sparas inte. Det som sparas är sida, tid, ungefärlig ort, typ av enhet, webbläsare och vilken sajt du kom ifrån, i högst {s.retention} dagar. Har du slagit på ”Spåra inte” i webbläsaren räknas du inte.</p>
      <h2>Personliga länkar</h2>
      <p>Har du fått en länk från mig som är skriven till ditt företag kan jag se att just den länken har öppnats.</p>
      <h2>Formulär och bokning</h2>
      <p>Namn, e-post, företag och meddelande sparas för att jag ska kunna svara dig. Jag kan använda ett AI-verktyg (Claude från Anthropic) som hjälp när jag skriver ett svar. Uppgifterna tas bort när de inte längre behövs.</p>
      <h2>Dina rättigheter</h2>
      <p>Ansvarig är {profile.name}. Mejla <a href={`mailto:${profile.email}`}>{profile.email}</a> om du vill se, rätta eller ta bort dina uppgifter. Du kan också klaga hos Integritetsskyddsmyndigheten (IMY).</p>
    </Sub>
  );
}
