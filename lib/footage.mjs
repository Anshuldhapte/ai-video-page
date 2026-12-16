// Fetches real footage from Pexels (free licence), then cuts each shot to 1080x1920 with one shared grade.
import fs from "node:fs";
import { spawnSync } from "node:child_process";
const CLIPS = JSON.parse(fs.readFileSync("clips.json", "utf8"));
async function fetchClip(id) {
  fs.mkdirSync("tmp/src", { recursive: true }); const file = `tmp/src/${id}.mp4`;
  if (fs.existsSync(file)) return file;
  const r = await fetch(`https://www.pexels.com/download/video/${id}/`, { headers: { "user-agent": "Mozilla/5.0" }, signal: AbortSignal.timeout(180000) });
  if (!r.ok || !r.headers.get("content-type")?.startsWith("video")) throw new Error(`Could not download Pexels clip ${id} (${r.status})`);
  fs.writeFileSync(file + ".part", Buffer.from(await r.arrayBuffer())); fs.renameSync(file + ".part", file); return file;
}
export async function cutShots(shots, fps, ffmpeg) {
  await Promise.all([...new Set(shots.map(s => CLIPS[s.clip].id))].map(fetchClip));
  shots.forEach((s, i) => {
    const c = CLIPS[s.clip], d = s.frames / fps, k = c.zoom ?? 1, z = i % 2 ? `${k}*(1.06-0.05*on/${s.frames})` : `${k}*(1.01+0.05*on/${s.frames})`; // slow push in, then out
    const vf = `fps=${fps},scale=2160:3840:force_original_aspect_ratio=increase,crop=2160:3840,tpad=stop_mode=clone:stop_duration=${d},zoompan=z='${z}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=1080x1920:fps=${fps},` +
      `eq=contrast=1.05:saturation=1.08,colorbalance=rs=.015:bs=-.015,unsharp=5:5:.35,setsar=1,format=yuv420p`;
    s.file = `tmp/shot${i}.mp4`;
    const r = spawnSync(ffmpeg, ["-y", "-loglevel", "error", "-ss", c.start, "-i", `tmp/src/${c.id}.mp4`, "-an", "-vf", vf, "-frames:v", s.frames, "-c:v", "libx264", "-preset", "ultrafast", "-crf", "12", "-video_track_timescale", "30000", s.file].map(String));
    if (r.status !== 0) throw new Error("Cutting failed: " + r.stderr);
  });
  fs.writeFileSync("tmp/list.txt", shots.map(s => `file '${s.file.replace("tmp/", "")}'`).join("\n"));
  return "tmp/list.txt";
}
