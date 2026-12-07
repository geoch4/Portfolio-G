import { redirect } from "next/navigation";
import { F } from "@/components/admin/F";
import { In } from "@/components/admin/ui";
import { getSession, setupProblem } from "@/lib/server/auth";
import { loginAction } from "../actions";

export default async function Page() {
  const problem = setupProblem();
  if (problem) return (
    <main className="a-login">
      <h1>Nästan klart</h1>
      <p style={{ marginBottom: 16 }}>Admin behöver {problem === "db" ? "en databas och ett lösenord" : "ett lösenord på minst 12 tecken"} innan du kan logga in. Gör så här i Vercel:</p>
      <ol>
        {problem === "db" && <li>Öppna projektet, gå till <b>Storage</b> och skapa en <b>Neon</b>-databas. Koppla den till projektet.</li>}
        <li>Gå till <b>Settings → Environment Variables</b> och lägg till <b>ADMIN_PASSWORD</b>.</li>
        <li>Gå till <b>Deployments</b> och välj <b>Redeploy</b>.</li>
      </ol>
    </main>
  );
  if (await getSession()) redirect("/admin");
  return (
    <main className="a-login">
      <h1>Hej <em className="serif-em">Georgia.</em></h1>
      <F action={loginAction}><In l="Lösenord" n="password" type="password" autoComplete="current-password" required autoFocus /><button className="a-btn pri">Logga in</button></F>
    </main>
  );
}
