// Topic -> scenes. A saved scripts/<topic>.json is reused; otherwise an AI model writes one.
import fs from "node:fs";
const CLIPS = JSON.parse(fs.readFileSync("clips.json", "utf8"));
const prompt = topic => `Write a 25-second vertical video script for Side Quest, a playful Bengaluru sock and streetwear page. Each video gives one tiny, safe real-life "side quest". Topic: ${JSON.stringify(topic)}.
Exactly 8 scenes: a 2-second hook, the boring problem, the quest reveal, the quest, how to do it, a funny beat, "Quest complete.", then a call to follow Side Quest. Dry, witty, spoken like a friend. No invented facts or prices.
Pick 1 or 2 clips per scene, never reusing one, from: ${Object.entries(CLIPS).map(([k, v]) => k + " (" + v.about + ")").join("; ")}.
Reply with only JSON: {"scenes":[{"say":"max 14 words","clips":["clip_name"]}]}`;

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
    if (typeof x.say !== "string" || !x.say.trim() || !Array.isArray(x.clips) || !x.clips.length || x.clips.some(k => !Object.hasOwn(CLIPS, k))) throw new Error("bad scene");
  }
  return s;
}
export async function writeScript(topic, slug) {
  const file = `scripts/${slug}.json`;
  if (fs.existsSync(file)) return check(JSON.parse(fs.readFileSync(file, "utf8")));
  let script;
  for (let i = 0; i < 2 && !script; i++) try {
    const raw = await askAI(prompt(topic));
    script = check(JSON.parse(raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1)));
    console.log("   written by the AI model");
  } catch (e) { console.log("   AI writer unavailable: " + e.message); }
  if (!script) { script = template(topic); console.log("   used the built-in story template"); }
  fs.writeFileSync(file, JSON.stringify(script, null, 2));
  return script;
}

// Works with no key and no AI, so one command always ends in a video. Topics should start with a verb.
function template(topic) {
  const q = topic[0].toUpperCase() + topic.slice(1).replace(/[.!?]+$/, "");
  return { scenes: [
    { say: "Your day is on autopilot.", clips: ["white_socks"] },
    { say: "Wake up. Scroll. Work. Scroll. Repeat.", clips: ["choosing", "meeting"] },
    { say: "So, here's today's side quest.", clips: ["red_socks_walk"] },
    { say: q + ".", clips: ["street_dance"] },
    { say: "Yes, today. No, you don't need a reason.", clips: ["pink_socks"] },
    { say: "Worst case, you get a story.", clips: ["smiles"] },
    { say: "Quest complete.", clips: ["cheer"] },
    { say: "Not everything needs a reason. Follow Side Quest for the next one.", clips: ["feet_wall", "rainbow_socks"] },
  ] };
}
