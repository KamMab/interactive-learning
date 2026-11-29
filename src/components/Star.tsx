"use client";
import { useEffect, useState } from "react";
import { isStarred, toggleStar } from "@/lib/stars";
import { subscribe } from "@/lib/store";

/** ☆/★ on a question or card: saves it to this chapter's Review set (Topics → Review). */
export default function Star({ chapterId, id, className = "" }: { chapterId: string; id: string; className?: string }) {
  const [on, setOn] = useState(false);
  useEffect(() => { setOn(isStarred(chapterId, id)); return subscribe(() => setOn(isStarred(chapterId, id))); }, [chapterId, id]);
  return (
    <button type="button" className={`star${on ? " on" : ""} ${className}`} aria-pressed={on}
      title={on ? "Saved to Review (tap to remove)" : "Save to Review"} aria-label={on ? "Remove from Review" : "Save to Review"}
      onClick={(e) => { e.stopPropagation(); toggleStar(chapterId, id); }}>
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden><path d="M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 17l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /></svg>
      <span className="star-l">{on ? "Saved" : "Save"}</span>
    </button>
  );
}
