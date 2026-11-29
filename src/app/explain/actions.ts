"use server";
import Anthropic from "@anthropic-ai/sdk";
import { headers } from "next/headers";

// "Explain": Claude walks a student through one question and its answer, from the Learn screen.
const MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5";
const cache = new Map<string, string>();
const hits = new Map<string, number[]>(); // per visitor: times of recent requests
const LIMIT = 40, WINDOW = 60 * 60 * 1000; // 40 explanations an hour each

export type ExplainInput = {
  course: string; prompt: string; choices: string[]; answer: number; picked?: number | null; note?: string; kind?: string;
};

const clip = (s: unknown, n: number) => String(s ?? "").slice(0, n);

export async function explainItem(input: ExplainInput): Promise<{ text?: string; error?: string }> {
  if (!process.env.ANTHROPIC_API_KEY) return { error: "Explanations aren't set up on this site yet." };
  const choices = (Array.isArray(input.choices) ? input.choices : []).slice(0, 6).map((c) => clip(c, 400));
  const answer = Number(input.answer);
  if (!choices.length || !(answer >= 0 && answer < choices.length)) return { error: "Couldn't read this question." };
  const picked = input.picked != null && input.picked >= 0 && input.picked < choices.length ? Number(input.picked) : null;
  const prompt = clip(input.prompt, 1500), course = clip(input.course, 160), note = clip(input.note, 1200);
  const key = JSON.stringify([course, prompt, choices, answer, picked]);
  const hit = cache.get(key);
  if (hit) return { text: hit };

  const h = await headers();
  const who = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip") || "anon";
  const now = Date.now(), recent = (hits.get(who) ?? []).filter((t) => now - t < WINDOW);
  if (recent.length >= LIMIT) return { error: "You've asked for a lot of explanations this hour. Try again a bit later." };
  hits.set(who, [...recent, now]);

  const L = "ABCDEF";
  const q = [
    course && `Course / chapter: ${course}`,
    input.kind === "term" ? "Type: match the definition to the term" : input.kind === "definition" ? "Type: match the term to its definition" : "Type: multiple-choice question",
    prompt ? `Question: ${prompt}` : "Question: (a picture; the student must identify it)",
    `Choices:\n${choices.map((c, i) => `${L[i]}. ${c}`).join("\n")}`,
    `Correct answer: ${L[answer]}. ${choices[answer]}`,
    picked != null && picked !== answer ? `The student picked: ${L[picked]}. ${choices[picked]}` : picked === answer ? "The student got it right." : "",
    note && `The study set's own note on this question: ${note}`,
  ].filter(Boolean).join("\n\n");

  try {
    const client = new Anthropic();
    const msg = await client.messages.create({
      model: MODEL, max_tokens: 900,
      system: "You are a patient, sharp tutor on a study site for college students. Explain one practice question so the student truly understands it. "
        + "Structure: start with one sentence giving the correct answer and the core idea. Then explain WHY it's right step by step; for any calculation, show every step with the numbers. "
        + "Then say briefly why the other choices are wrong, focusing most on the one the student picked if they missed it (name the likely mistake). End with a one-line memory tip. "
        + "Be accurate; if the study set's answer looks wrong, say so plainly. Plain text with short paragraphs; you may use **bold** and lines starting with '- ' for lists. No headings, no tables, no LaTeX. Under 300 words.",
      messages: [{ role: "user", content: q }],
    });
    const text = msg.content.map((b) => (b.type === "text" ? b.text : "")).join("").trim();
    if (!text) return { error: "No explanation came back. Try again." };
    if (cache.size > 2000) cache.clear();
    cache.set(key, text);
    return { text };
  } catch (e) {
    return { error: e instanceof Error && /overloaded|529|rate/i.test(e.message) ? "Claude is busy right now. Try again in a moment." : "Couldn't get an explanation. Try again." };
  }
}
