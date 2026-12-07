import "server-only";
import { mergeContent, type Content, type SavedContent } from "../content";
import { getKey, hasDb } from "./db";

export async function getSaved(): Promise<SavedContent> {
  return (await getKey<SavedContent>("content")) ?? {};
}
export async function getContent(): Promise<Content> {
  if (!hasDb()) return mergeContent();
  try { return mergeContent(await getSaved(), true); } catch { return mergeContent(); }
}
