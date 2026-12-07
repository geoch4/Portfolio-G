"use client";
import { useEffect } from "react";

/** Cookie-free visit counter: stores nothing in the visitor's browser. */
export default function Tracker({ link = "", sections = false }: { link?: string; sections?: boolean }) {
  useEffect(() => {
    const p = new URLSearchParams(location.search);
    const k = link || p.get("k") || "";
    const send = (type: string, label = "") => {
      const body = JSON.stringify({ type, label, path: location.pathname, link: k, ref: type === "view" ? document.referrer : "", utm: type === "view" ? p.get("utm_source") ?? "" : "" });
      fetch("/api/track", { method: "POST", body, keepalive: true, headers: { "content-type": "application/json" } }).catch(() => {});
    };
    const t = window.setTimeout(() => send("view"), 0); // a timer, so React's dev double-mount counts once
    const onClick = (e: MouseEvent) => {
      const href = (e.target as Element | null)?.closest?.("a")?.getAttribute("href") ?? "";
      if (href.startsWith("mailto:")) send("click", "E-post");
      else if (href.startsWith("tel:")) send("click", "Telefon");
      else if (href.includes("linkedin.com")) send("click", "LinkedIn");
      else if (href.includes("github.com")) send("click", "GitHub");
    };
    document.addEventListener("click", onClick);
    let io: IntersectionObserver | undefined;
    if (sections) {
      const seen = new Set<string>();
      io = new IntersectionObserver((es) => es.forEach((e) => {
        if (e.isIntersecting && !seen.has(e.target.id)) { seen.add(e.target.id); send("section", e.target.id); }
      }), { rootMargin: "-45% 0px -45% 0px" });
      document.querySelectorAll("main section[id]").forEach((el) => io!.observe(el));
    }
    return () => { clearTimeout(t); document.removeEventListener("click", onClick); io?.disconnect(); };
  }, [link, sections]);
  return null;
}
