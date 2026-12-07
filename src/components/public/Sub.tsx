import Link from "next/link";
import type { ReactNode } from "react";
import { PROFILE } from "@/lib/data";
import Tracker from "./Tracker";

export default function Sub({ title, children, link, track = true }: { title: ReactNode; children: ReactNode; link?: string; track?: boolean }) {
  return (
    <main className="sub">
      <div className="sub-top"><Link href={link ? `/?k=${link}` : "/"}>← {PROFILE.name}</Link></div>
      <h1>{title}</h1>
      <div className="sub-body">{children}</div>
      {track && <Tracker link={link} />}
    </main>
  );
}
