import { ACHIEVEMENTS, CERTIFICATIONS, PATH, PROFILE, PROJECTS, SKILL_GROUPS, type Achievement, type Certification, type Project, type TimelineStop } from "./data";

type Widen<T> = T extends string ? string : T extends readonly (infer U)[] ? readonly Widen<U>[] : T extends object ? { -readonly [K in keyof T]: Widen<T[K]> } : T;
export type Profile = Widen<typeof PROFILE>;
export type Content = { profile: Profile; projects: Project[]; path: TimelineStop[]; certifications: Certification[]; achievements: Achievement[] };
export type SavedContent = { profile?: Partial<Profile>; projects?: Project[]; path?: TimelineStop[]; certifications?: Certification[] };
export type Flags = { contactForm: boolean; booking: boolean; tracking: boolean; live: boolean };

export const PROFILE_FIELDS = ["role", "roleSecond", "location", "city", "currentRole", "education", "resumeSummary", "extraLine", "quote", "graduation"] as const;
export const CONTACT_FIELDS = ["email", "phone", "linkedin", "github"] as const;

/** data.ts is the original; whatever is saved in admin replaces it. */
export function mergeContent(saved?: SavedContent | null, live = false): Content {
  const certifications = saved?.certifications ?? CERTIFICATIONS;
  const profile = { ...(PROFILE as Profile), ...saved?.profile };
  if (live) profile.resume = "/cv";
  return {
    profile,
    projects: saved?.projects ?? PROJECTS,
    path: saved?.path ?? PATH,
    certifications,
    achievements: ACHIEVEMENTS.map((a) => (a.label === "Certifieringar & kurser" ? { ...a, value: certifications.length } : a)),
  };
}

export function logoFor(label: string): string {
  const l = label.toLowerCase();
  for (const p of PROJECTS) for (const t of p.tech) if (t.label.toLowerCase() === l) return t.logo;
  for (const g of SKILL_GROUPS) for (const s of g.skills) if (s.name.toLowerCase() === l) return s.logo;
  return "api";
}
