"use client";
import { useState } from "react";
import { explainItem, type ExplainInput } from "@/app/explain/actions";

const cache = new Map<string, string>();

/** Tiny formatter for Claude's reply: paragraphs, "- " bullets and **bold**. */
function Rich({ text }: { text: string }) {
  const bold = (s: string) => s.split(/(\*\*[^*]+\*\*)/g).map((p, i) => (p.startsWith("**") && p.endsWith("**") ? <b key={i}>{p.slice(2, -2)}</b> : p));
  const blocks = text.split(/\n{2,}/);
  return (
    <>
      {blocks.map((b, i) => {
        const lines = b.split("\n").filter((l) => l.trim());
        if (lines.length && lines.every((l) => /^\s*[-•*]\s+/.test(l))) return <ul key={i}>{lines.map((l, j) => <li key={j}>{bold(l.replace(/^\s*[-•*]\s+/, ""))}</li>)}</ul>;
        return <p key={i}>{lines.map((l, j) => <span key={j}>{j > 0 && <br />}{bold(l)}</span>)}</p>;
      })}
    </>
  );
}

/** "Explain" button: asks Claude to walk through this question and its answer in detail. */
export default function Explain({ input, onOpen }: { input: ExplainInput; onOpen?: () => void }) {
  const key = JSON.stringify([input.prompt, input.choices, input.answer, input.picked]);
  const [text, setText] = useState<string | null>(cache.get(key) ?? null);
  const [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const [open, setOpen] = useState(false);
  async function go() {
    onOpen?.();
    setOpen(true);
    if (text || busy) return;
    setBusy(true); setErr("");
    const r = await explainItem(input).catch(() => ({ error: "Couldn't get an explanation. Try again." }) as { text?: string; error?: string });
    setBusy(false);
    if (r.text) { cache.set(key, r.text); setText(r.text); } else setErr(r.error ?? "Couldn't get an explanation.");
  }
  return (
    <div className="explain">
      {!open && (
        <button type="button" className="btn-ghost explain-btn" onClick={go}>
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 3l1.9 4.6L18.5 9.5 13.9 11.4 12 16l-1.9-4.6L5.5 9.5l4.6-1.9z" /><path d="M19 15l.8 2 2 .8-2 .8L19 21l-.8-2.4-2-.8 2-.8z" /></svg>
          Explain
        </button>
      )}
      {open && (
        <div className="explain-box enter" aria-live="polite">
          <span className="eyebrow">Claude explains</span>
          {busy ? <div className="explain-wait"><i /><i /><i /> <span>Thinking it through…</span></div>
            : err ? <p className="text-bad">{err} <button type="button" className="link" onClick={() => { setOpen(false); setErr(""); }}>Try again</button></p>
            : text ? <div className="explain-text"><Rich text={text} /></div> : null}
        </div>
      )}
    </div>
  );
}
