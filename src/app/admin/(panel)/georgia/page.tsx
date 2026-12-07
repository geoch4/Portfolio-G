import Image from "next/image";
import { changePassword, saveContactInfo } from "../../actions";
import { F } from "@/components/admin/F";
import { Card, In, Page as P, Row2 } from "@/components/admin/ui";
import { MIN_PASSWORD, requireAdmin } from "@/lib/server/auth";
import { getContent } from "@/lib/server/content";

export default async function Page() {
  await requireAdmin();
  const { profile: p } = await getContent();
  return (
    <P title="Georgia">
      <Card><div style={{ display: "flex", gap: 18, alignItems: "center" }}><Image src="/portrait-bust.webp" alt="" width={76} height={95} style={{ borderRadius: 14 }} /><div><h2>{p.name}</h2><p className="a-note">{p.role} och {p.roleSecond.toLowerCase()}<br />{p.location}</p></div></div></Card>
      <Card title="Kontaktuppgifter på sajten"><F action={saveContactInfo}><Row2><In l="E-post" n="email" type="email" v={p.email} required /><In l="Telefon" n="phone" v={p.phone} /></Row2><Row2><In l="LinkedIn" n="linkedin" v={p.linkedin} /><In l="GitHub" n="github" v={p.github} /></Row2><button className="a-btn pri">Spara</button></F></Card>
      <Card title="Byt lösenord"><F action={changePassword} reset><In l="Nuvarande lösenord" n="old" type="password" autoComplete="current-password" required /><Row2><In l={`Nytt lösenord, minst ${MIN_PASSWORD} tecken`} n="new" type="password" autoComplete="new-password" required /><In l="Nytt lösenord igen" n="new2" type="password" autoComplete="new-password" required /></Row2><button className="a-btn pri">Byt lösenord</button></F></Card>
    </P>
  );
}
