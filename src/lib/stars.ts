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

/** Counts a wrong answer. The second miss saves the item to Review automatically (once: if the student
 *  removes it afterwards, it stays removed). Returns true when this miss just added it. */
export function noteMiss(chapterId: string, id: string) {
  const p = chapterProgress(chapterId), m = (p.misses ??= {});
  m[id] = (m[id] ?? 0) + 1;
  const added = m[id] === 2 && !(p.stars ?? []).includes(id);
  if (added) p.stars = [...(p.stars ?? []), id];
  save();
  return added;
}
