// One command: node make.mjs "topic"  ->  output/<topic>.mp4
import fs from "node:fs";
import { spawn, spawnSync } from "node:child_process";
import ffmpeg from "ffmpeg-static";
import { writeScript } from "./lib/script.mjs";
import { speak, RATE } from "./lib/voice.mjs";
import { addMusic } from "./lib/music.mjs";
import { makeRenderer, W, H } from "./lib/visuals.mjs";

const topic = process.argv.slice(2).join(" ").trim();
if (!topic) { console.error('Usage: npm run make -- "wear your loudest socks"'); process.exit(1); }
if (fs.existsSync(".env")) process.loadEnvFile(".env");
const slug = topic.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "video";
const FPS = 30;
fs.mkdirSync("tmp", { recursive: true }); fs.mkdirSync("output", { recursive: true });

console.log("1/4 script"); const { scenes } = await writeScript(topic, slug);
console.log("2/4 voice");
const parts = []; let t = 0;
for (const s of scenes) {
  const pcm = await speak(s.say, ffmpeg);
  s.start = t; s.voice = pcm.length / RATE; s.dur = s.voice + 0.18; t += s.dur;
  parts.push(pcm, new Float32Array(Math.round(0.18 * RATE)));
}
const total = t + 0.6; scenes.at(-1).dur += 0.6;
console.log("3/4 music"); const wav = `tmp/${slug}.f32`;
fs.writeFileSync(wav, Buffer.from(addMusic(parts, total, RATE).buffer));

console.log(`4/4 visuals and captions (${total.toFixed(1)}s)`);
const out = `output/${slug}.mp4`;
const ff = spawn(ffmpeg, ["-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", `${W}x${H}`, "-r", FPS, "-i", "-",
  "-f", "f32le", "-ar", RATE, "-ac", "1", "-i", wav, "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p",
  "-af", "loudnorm=I=-15:TP=-1.5", "-ar", "48000", "-c:a", "aac", "-b:a", "160k", "-shortest", "-movflags", "+faststart", out].map(String), { stdio: ["pipe", "inherit", "inherit"] });
const done = new Promise((ok, no) => ff.on("close", c => c ? no(new Error("ffmpeg failed")) : ok()));
const draw = makeRenderer(scenes, total);
for (let f = 0; f < Math.ceil(total * FPS); f++)
  if (!ff.stdin.write(draw(f / FPS))) await new Promise(r => ff.stdin.once("drain", r));
ff.stdin.end(); await done;
console.log("Done: " + out);
