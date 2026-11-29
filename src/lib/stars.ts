"use client";
// Starred items ("t:<term id>" or "q:<question id>") per chapter, kept in the browser with the rest of the study progress.
// They make up the "Review" set in Topics.
import { chapterProgress, save } from "./store";

export const starsOf = (chapterId: string): string[] => chapterProgress(chapterId).stars ?? [];
export const isStarred = (chapterId: string, id: string) => starsOf(chapterId).includes(id);
export function toggleStar(chapterId: string, id: string) {
  const p = chapterProgress(chapterId), cur = p.stars ?? [];
  p.stars = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
  save();
}
