// Text -> natural Indian-English speech (free Edge voices), decoded to raw samples.
import { spawnSync } from "node:child_process";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";
export const RATE = 24000;
export async function speak(text, ffmpeg) {
  const tts = new MsEdgeTTS();
  await tts.setMetadata(process.env.VOICE || "en-IN-PrabhatNeural", OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);
  const { audioStream } = tts.toStream(text, { rate: "+12%" });
  const chunks = []; for await (const c of audioStream) chunks.push(c);
  tts.close();
  const r = spawnSync(ffmpeg, ["-loglevel", "error", "-i", "-", "-af", "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse", "-f", "f32le", "-ac", "1", "-ar", String(RATE), "-"], { input: Buffer.concat(chunks), maxBuffer: 1e8 });
  if (r.status !== 0 || !r.stdout.length) throw new Error("Voice step failed: " + r.stderr);
  return new Float32Array(new Uint8Array(r.stdout).buffer);
}
