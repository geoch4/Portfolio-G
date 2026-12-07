import Side from "@/components/admin/Side";
import { requireAdmin } from "@/lib/server/auth";
import { one } from "@/lib/server/db";

export default async function Layout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const c = await one<{ leads: number; book: number }>("select (select count(*)::int from leads where status='Ny') leads, (select count(*)::int from slots where status='bokad' and starts_at>now()) book");
  return <div className="adm"><Side counts={{ "/admin/leads": c?.leads ?? 0, "/admin/bokning": c?.book ?? 0 }} /><main className="a-main">{children}</main></div>;
}
