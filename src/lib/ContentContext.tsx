"use client";
import { createContext, useContext, type ReactNode } from "react";
import { mergeContent, type Content, type Flags } from "./content";

type Value = Content & { flags: Flags };
const Ctx = createContext<Value>({ ...mergeContent(), flags: { contactForm: false, booking: false, tracking: false, live: false } });

export function ContentProvider({ value, children }: { value: Value; children: ReactNode }) {
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export const useContent = () => useContext(Ctx);
