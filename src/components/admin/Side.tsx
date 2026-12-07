"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { logout } from "@/app/admin/actions";
import { Act } from "./F";

const NAV: [string, string][] = [
  ["/admin", "Nu och changelog"], ["/admin/rekrytering", "Rekrytering och pitch"], ["/admin/bokning", "Bokning"], ["/admin/trafik", "Trafik"],
  ["/admin/cv", "Mitt CV"], ["/admin/innehall", "Innehåll"], ["/admin/lab", "Build lab"], ["/admin/leads", "Leads"],
  ["/admin/ai", "AI och kostnad"], ["/admin/sakerhet", "Säkerhet"], ["/admin/installningar", "Inställningar"],
];

export default function Side({ counts }: { counts: Record<string, number> }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  return (
    <aside className={open ? "a-side open" : "a-side"}>
      <div className="a-brand"><span>Admin</span><button type="button" className="a-menu" aria-expanded={open} aria-controls="a-nav" onClick={() => setOpen(!open)}>{open ? "Stäng" : "Meny"}</button></div>
      <nav id="a-nav" aria-label="Admin" onClick={(e) => { if ((e.target as Element).closest("a")) setOpen(false); }}>
        {NAV.map(([h, l]) => <Link key={h} href={h} prefetch={false} aria-current={path === h ? "page" : undefined}>{l}{counts[h] ? <span className="a-n">{counts[h]}</span> : null}</Link>)}
        <div className="a-foot">
          <a href="/" target="_blank" rel="noopener">Öppna sajten <span aria-hidden="true">↗</span></a>
          <Link href="/admin/georgia" prefetch={false} aria-current={path === "/admin/georgia" ? "page" : undefined}><Image src="/portrait-bust.webp" alt="" width={26} height={26} className="a-ava" />Georgia</Link>
          <Act action={logout} className="a-out">Logga ut</Act>
        </div>
      </nav>
    </aside>
  );
}
