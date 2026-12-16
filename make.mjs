// One command: npm run make -- "topic"  ->  output/<topic>.mp4
import fs from "node:fs";
import { spawn } from "node:child_process";
import ffmpeg from "ffmpeg-static";
import { writeScript } from "./lib/script.mjs";
import { speak, RATE } from "./lib/voice.mjs";
import { mixAudio } from "./lib/music.mjs";
import { cutShots } from "./lib/footage.mjs";
import { makeCaptions, W, H } from "./lib/captions.mjs";

const topic = process.argv.slice(2).join(" ").trim();
if (!topic) { console.error('Usage: npm run make -- "wear your loudest socks"'); process.exit(1); }
if (fs.existsSync(".env")) process.loadEnvFile(".env");
const slug = topic.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "video";
const FPS = 30, GAP = .22;
fs.mkdirSync("tmp", { recursive: true }); fs.mkdirSync("output", { recursive: true });

console.log("1/5 script"); const { scenes } = await writeScript(topic, slug);
console.log("2/5 voice"); let frame = 0; const shots = [];
for (const [i, s] of scenes.entries()) {
  Object.assign(s, await speak(s.say, ffmpeg)); s.start = frame / FPS; s.voice = s.pcm.length / RATE;
  const frames = Math.round((s.voice + (i === scenes.length - 1 ? 1.1 : s.clips.includes("cheer") ? .7 : GAP)) * FPS);
  // A second clip comes in as a sentence or phrase starts, so the cut lands on the words.
  const breaks = s.words.slice(1).filter((w, k) => /[.,!?]$/.test(s.words[k].x)).map(w => Math.round(w.a * FPS));
  const cut = s.clips.length > 1 ? (breaks.sort((a, b) => Math.abs(a - frames / 2) - Math.abs(b - frames / 2))[0] ?? frames >> 1) : frames;
  s.clips.slice(0, 2).forEach((clip, k) => { const n = k ? frames - cut : cut; shots.push({ clip, first: !k, frames: n, dur: n / FPS, start: (frame + (k ? cut : 0)) / FPS }); });
  frame += frames;
}
const total = frame / FPS;
console.log("3/5 music and sound effects"); fs.writeFileSync("tmp/mix.f32", Buffer.from(mixAudio(scenes, shots, total, RATE).buffer));
console.log("4/5 footage"); const list = await cutShots(shots, FPS, ffmpeg);
console.log(`5/5 captions and final edit (${total.toFixed(1)}s)`); const out = `output/${slug}.mp4`;
const ff = spawn(ffmpeg, ["-y", "-loglevel", "error", "-f", "concat", "-i", list, "-f", "rawvideo", "-pix_fmt", "rgba", "-s", `${W}x${H}`, "-r", FPS, "-i", "-", "-f", "f32le", "-ar", RATE, "-ac", 2, "-i", "tmp/mix.f32",
  "-filter_complex", "[0:v][1:v]overlay=format=auto,noise=alls=3:allf=t,format=yuv420p[v];[2:a]loudnorm=I=-14:TP=-1.5:LRA=9[a]", "-map", "[v]", "-map", "[a]",
  "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-maxrate", "10M", "-bufsize", "20M", "-ar", RATE, "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", out].map(String), { stdio: ["pipe", "inherit", "inherit"] });
const done = new Promise((ok, no) => ff.on("close", c => c ? no(new Error("ffmpeg failed")) : ok()));
const draw = makeCaptions(scenes, total);
for (let f = 0; f < frame; f++) if (!ff.stdin.write(Buffer.from(draw(f / FPS)))) await new Promise(r => ff.stdin.once("drain", r));
ff.stdin.end(); await done; console.log("Done: " + out);
