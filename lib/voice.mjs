// Text -> natural speech (free Edge neural voice) plus the exact time each word is spoken.
import { spawnSync } from "node:child_process";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";
export const RATE = 48000;
const all = async s => { const a = []; for await (const c of s) a.push(Buffer.from(c)); return a; };
async function synth(text) {
  const tts = new MsEdgeTTS();
  await tts.setMetadata(process.env.VOICE || "en-US-AndrewMultilingualNeural", OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3, { wordBoundaryEnabled: true });
  const { audioStream, metadataStream } = tts.toStream(text, { rate: "+6%" });
  const meta = []; metadataStream.on("data", c => meta.push(String(c))); metadataStream.on("error", () => {}); // this stream never "ends", so just collect it
  const audio = await all(audioStream); await new Promise(r => setTimeout(r, 50)); tts.close();
  return { audio, meta };
}
export async function speak(text, ffmpeg) {
  let got; // the free voice service sometimes drops a connection, so try up to 5 times
  for (let i = 1; !got; i++) try { got = await synth(text); } catch (e) { if (i === 5) throw e; await new Promise(r => setTimeout(r, i * 700)); }
  const { audio, meta } = got;
  // Warmth, presence and gentle compression, like a close phone mic.
  const r = spawnSync(ffmpeg, ["-loglevel", "error", "-i", "-", "-af", "highpass=f=75,equalizer=f=180:t=q:w=1:g=2,equalizer=f=4500:t=q:w=1:g=2,acompressor=threshold=-20dB:ratio=3:attack=8:release=120:makeup=2", "-f", "f32le", "-ac", "1", "-ar", String(RATE), "-"], { input: Buffer.concat(audio), maxBuffer: 2e8 });
  if (r.status !== 0 || !r.stdout.length) throw new Error("Voice step failed: " + r.stderr);
  const pcm = new Float32Array(new Uint8Array(r.stdout).buffer);
  let a = pcm.findIndex(x => Math.abs(x) > .012), b = pcm.findLastIndex(x => Math.abs(x) > .006);
  a = Math.max(0, a - RATE * .03 | 0); b = Math.min(pcm.length, b + RATE * .08 | 0);
  const spoken = meta.flatMap(m => { try { return JSON.parse(m).Metadata; } catch { return []; } }).filter(m => m.Type === "WordBoundary").map(m => m.Data.Offset / 1e7 - a / RATE);
  const tokens = text.split(/\s+/), dur = (b - a) / RATE;
  if (spoken.length !== tokens.length) console.log(`   word timing estimated for: ${text}`);
  // Fall back to even spacing if the voice splits words differently from us.
  const words = tokens.map((x, i) => ({ x, a: Math.max(0, spoken.length === tokens.length ? spoken[i] : dur * i / tokens.length) }));
  return { pcm: pcm.slice(a, b), words };
}
