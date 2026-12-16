// Draws every 1080x1920 frame: halftone background, headline, animated sock, word-by-word captions.
import { createCanvas, GlobalFonts } from "@napi-rs/canvas";
import fs from "node:fs";
export const W = 1080, H = 1920;
for (const f of ["C:/Windows/Fonts/impact.ttf", "/System/Library/Fonts/Supplemental/Impact.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"])
  if (fs.existsSync(f)) { GlobalFonts.registerFromPath(f, "Big"); break; }
const INK = "#141210", CREAM = "#f7f0e3", RED = "#cf2233", YEL = "#f7b71d";
const THEMES = [[CREAM, INK, RED], [YEL, INK, RED], [RED, CREAM, YEL], [INK, CREAM, YEL]];
const pop = x => { x = Math.min(1, Math.max(0, x)); return 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2; };

function star(c, x, y, r, rot = 0) {
  c.beginPath();
  for (let i = 0; i < 10; i++) { const a = rot + i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * .45 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  c.closePath(); c.fill();
}
function sock(c, pattern) { // drawn around 0,0, about 420 wide and 640 tall
  const base = { plain: "#35322f", flames: RED, berries: "#fffaf0", checks: "#fffaf0", stars: "#2746c7" }[pattern];
  c.beginPath(); c.moveTo(-150, -320); c.lineTo(70, -320); c.lineTo(75, 60);
  c.bezierCurveTo(85, 130, 250, 150, 265, 235); c.bezierCurveTo(275, 320, 190, 330, 130, 325);
  c.lineTo(-40, 310); c.bezierCurveTo(-150, 300, -175, 220, -155, 110); c.closePath();
  c.lineJoin = "round"; c.lineWidth = 40; c.strokeStyle = "#fff"; c.stroke();
  c.lineWidth = 16; c.strokeStyle = INK; c.stroke(); c.fillStyle = base; c.fill();
  c.save(); c.clip();
  if (pattern === "checks") { c.fillStyle = INK; for (let y = -5; y < 6; y++) for (let x = -3; x < 5; x++) if ((x + y) & 1) c.fillRect(x * 65, y * 65, 65, 65); }
  if (pattern === "stars") { c.fillStyle = YEL; for (let i = 0; i < 18; i++) star(c, -120 + (i % 3) * 125 + (Math.floor(i / 3) % 2) * 50, -210 + Math.floor(i / 3) * 105, 34, i); }
  if (pattern === "berries") for (let i = 0; i < 18; i++) { const x = -120 + (i % 3) * 125 + (Math.floor(i / 3) % 2) * 50, y = -205 + Math.floor(i / 3) * 105;
    c.fillStyle = RED; c.beginPath(); c.moveTo(x - 30, y - 14); c.quadraticCurveTo(x, y - 34, x + 30, y - 14); c.quadraticCurveTo(x + 24, y + 20, x, y + 36); c.quadraticCurveTo(x - 24, y + 20, x - 30, y - 14); c.fill(); c.fillStyle = "#2f8f3f"; star(c, x, y - 24, 19); }
  if (pattern === "flames") { c.fillStyle = YEL; c.beginPath(); c.moveTo(-200, -330); for (let i = 0; i < 6; i++) { const x = -170 + i * 50; c.quadraticCurveTo(x, -60 - (i % 2) * 70, x + 22, -90 - (i % 2) * 90); c.quadraticCurveTo(x + 30, -190, x + 50, -170); } c.lineTo(150, -330); c.fill(); star(c, 120, 240, 50); }
  c.fillStyle = pattern === "plain" ? "#4a4642" : pattern === "flames" ? INK : RED; c.fillRect(-200, -330, 320, 75);
  c.restore();
}
function fit(c, text, max, size) { do c.font = `${size}px Big`; while (c.measureText(text).width > max && (size -= 4) > 40); return size; }

export function makeRenderer(scenes, total) {
  const cv = createCanvas(W, H), c = cv.getContext("2d");
  for (const s of scenes) { // caption timing: share each line's voice time by word length, with extra for pauses
    const words = s.say.split(/\s+/), w = words.map(x => x.length + 2 + (/[.,!?]$/.test(x) ? 5 : 0)), sum = w.reduce((a, b) => a + b);
    let t = 0; s.words = words.map((x, i) => { const r = { x: x.toUpperCase(), a: t }; t += w[i] / sum * s.voice; return r; });
  }
  return time => {
    let n = scenes.findIndex(s => time < s.start + s.dur); if (n < 0) n = scenes.length - 1;
    const s = scenes[n], t = time - s.start, [bg, fg, acc] = THEMES[n % 4];
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = bg; c.fillRect(0, 0, W, H);
    c.save(); c.translate(W / 2, 900); c.rotate(time * .12); c.fillStyle = acc; c.globalAlpha = .22; // spinning rays
    for (let i = 0; i < 12; i++) { c.rotate(Math.PI / 6); c.beginPath(); c.moveTo(0, 0); c.lineTo(-150, -1500); c.lineTo(150, -1500); c.fill(); } c.restore();
    c.textAlign = "center"; c.textBaseline = "middle";
    c.fillStyle = fg; c.font = "46px Big"; c.fillText("★ SIDE QUEST ★", W / 2, 190);
    c.fillStyle = fg; c.globalAlpha = .25; c.fillRect(140, 240, 800, 14); c.globalAlpha = 1; c.fillStyle = acc; c.fillRect(140, 240, 800 * time / total, 14); // quest progress bar
    const z = fit(c, s.big, 860, 170); c.save(); c.translate(W / 2, 400); c.rotate(-.035); const p = n === 0 ? pop(.5 + t / .3) : pop(t / .3); c.scale(p, p);
    const bw = c.measureText(s.big).width + 70; c.fillStyle = fg; c.fillRect(-bw / 2, -z * .65, bw, z * 1.3); c.fillStyle = bg; c.fillText(s.big, 0, 4); c.restore();
    c.save(); c.translate(W / 2 - 40, 900 + Math.sin(time * 4) * 16); c.rotate(Math.sin(time * 2.6) * .09); const q = (n === 0 ? 1 : pop(t / .4)) * (1.12 + t * .02); c.scale(q, q); sock(c, s.pattern); c.restore();
    c.fillStyle = acc; for (let i = 0; i < 6; i++) star(c, i % 2 ? 930 + Math.sin(time * 2 + i) * 20 : 140 + Math.cos(time * 2 + i) * 20, 640 + i * 110, 30 + 10 * Math.sin(time * 5 + i), time + i);
    let k = 0; s.words.forEach((x, i) => { if (t >= x.a) k = i; }); // captions: three words at a time, current one highlighted
    const g = s.words.slice(Math.floor(k / 3) * 3, Math.floor(k / 3) * 3 + 3), line = g.map(x => x.x).join("  ");
    const cz = fit(c, line, 820, 112), lw = c.measureText(line).width; c.fillStyle = INK; c.beginPath(); c.roundRect(W / 2 - lw / 2 - 45, 1440 - cz * .75, lw + 90, cz * 1.5, 28); c.fill();
    c.textAlign = "left"; let x = W / 2 - lw / 2; g.forEach((v, i) => { c.fillStyle = i === k % 3 ? YEL : "#fff"; c.fillText(v.x, x, 1444); x += c.measureText(v.x + "  ").width; });
    c.save(); c.translate(0, 1665); c.rotate(-.03); c.fillStyle = fg; c.fillRect(-60, -48, W + 120, 96); c.fillStyle = bg; c.font = "58px Big"; // scrolling ticker
    c.fillText("NOT EVERYTHING NEEDS A REASON  ★  ".repeat(5), -60 - (time * 150) % c.measureText("NOT EVERYTHING NEEDS A REASON  ★  ").width, 3); c.restore();
    if (s.pattern === "stars") for (let i = 0; i < 70; i++) { // confetti when the quest is complete
      c.save(); c.translate((i * 197) % W + Math.sin(t * 3 + i) * 40, ((i * 331) % H + t * (500 + i % 5 * 90)) % H); c.rotate(t * 5 + i); c.fillStyle = [RED, "#2746c7", "#fff", "#2f8f3f"][i % 4]; c.fillRect(-14, -8, 28, 16); c.restore(); }
    if (n && t < .2) { const u = t / .2; c.fillStyle = fg; c.beginPath(); c.moveTo(W * 1.4 * u, 0); c.lineTo(W * 1.4, 0); c.lineTo(W * 1.4, H); c.lineTo(W * 1.4 * u - 300, H); c.fill(); } // wipe between scenes
    return cv.data();
  };
}
