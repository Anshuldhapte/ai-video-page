// Topic -> scenes. A saved scripts/<topic>.json is reused; otherwise an AI model writes one.
import fs from "node:fs";
export const PATTERNS = ["plain", "flames", "berries", "checks", "stars"];
const prompt = topic => `Write a 25-second vertical video script for Side Quest, a playful Bengaluru sock and streetwear page. Each video gives one tiny, safe real-life "side quest". Topic: ${JSON.stringify(topic)}.
Exactly 7 scenes: a 2-second hook, the boring problem, the quest reveal, the quest, a funny beat, the payoff, then a call to follow Side Quest. Witty, no invented facts or prices.
Reply with only JSON: {"scenes":[{"say":"max 14 words","big":"max 18 characters, caps","pattern":"one of ${PATTERNS.join(", ")}"}]}`;

async function askAI(text) {
  const key = process.env.GEMINI_API_KEY;
  const r = key
    ? await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${process.env.GEMINI_MODEL || "gemini-flash-latest"}:generateContent`, {
        method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": key }, signal: AbortSignal.timeout(60000),
        body: JSON.stringify({ contents: [{ parts: [{ text }] }], generationConfig: { responseMimeType: "application/json" } }) })
    : await fetch("https://text.pollinations.ai/" + encodeURIComponent(text), { signal: AbortSignal.timeout(60000) });
  if (!r.ok) throw new Error(`AI request failed (${r.status})`);
  return key ? (await r.json()).candidates[0].content.parts[0].text : r.text();
}
function check(s) {
  if (!Array.isArray(s?.scenes) || s.scenes.length < 4 || s.scenes.length > 9) throw new Error("bad scene list");
  for (const x of s.scenes) {
    if (typeof x.say !== "string" || !x.say.trim() || typeof x.big !== "string") throw new Error("bad scene");
    if (!PATTERNS.includes(x.pattern)) x.pattern = "stars";
  }
  return s;
}
export async function writeScript(topic, slug) {
  const file = `scripts/${slug}.json`;
  if (fs.existsSync(file)) return check(JSON.parse(fs.readFileSync(file, "utf8")));
  let last;
  for (let i = 0; i < 2; i++) try {
    const raw = await askAI(prompt(topic));
    const s = check(JSON.parse(raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1)));
    fs.writeFileSync(file, JSON.stringify(s, null, 2)); return s;
  } catch (e) { last = e; }
  throw new Error(`Could not write a script: ${last.message}. Add a free GEMINI_API_KEY to .env, or write ${file} by hand.`);
}
