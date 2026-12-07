import { resetContent } from "../../actions";
import ContentEditor from "@/components/admin/ContentEditor";
import { Act } from "@/components/admin/F";
import { Card, Page as P } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/server/auth";
import { getContent } from "@/lib/server/content";

export default async function Page() {
  await requireAdmin();
  return (
    <P title="Innehåll" lead="Ändra texterna på sajten. Ändringarna syns direkt när du sparar.">
      <ContentEditor initial={await getContent()} />
      <Card title="Börja om"><p className="a-note" style={{ marginBottom: 12 }}>Tar tillbaka originaltexterna. Dina kontaktuppgifter behålls.</p><Act action={resetContent} confirm="Ja, ta tillbaka originalet">Återställ texterna</Act></Card>
    </P>
  );
}
