import "server-only";
import { PROFILE } from "../data";
import { getKey, hasDb } from "./db";

export const DEFAULTS = {
  tracking: true,
  retention: 180,
  contactForm: true,
  booking: true,
  notifyEmail: PROFILE.email as string,
  model: "claude-sonnet-5-5",
  budgetSek: 50,
  usdSek: 10,
};
export type Settings = typeof DEFAULTS;

export async function getSettings(): Promise<Settings> {
  return { ...DEFAULTS, ...(await getKey<Partial<Settings>>("site")) };
}

/** What the public site may show. Never throws: without a database everything extra is hidden. */
export async function publicFlags() {
  if (!hasDb()) return { contactForm: false, booking: false, tracking: false, live: false };
  try {
    const { contactForm, booking, tracking } = await getSettings();
    return { contactForm, booking, tracking, live: true };
  } catch {
    return { contactForm: false, booking: false, tracking: false, live: false };
  }
}
