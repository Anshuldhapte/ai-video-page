// Transparent overlay: clean word-by-word captions and a small page handle.
import { createCanvas, GlobalFonts } from "@napi-rs/canvas";
export const W = 1080, H = 1920;
for (const w of [600, 800]) GlobalFonts.registerFromPath(`node_modules/@fontsource/inter/files/inter-latin-${w}-normal.woff2`, "Cap" + w);
export function makeCaptions(scenes, total) {
  const cv = createCanvas(W, H), c = cv.getContext("2d");
  for (const s of scenes) { s.groups = []; let g = []; // up to 3 words, and never across a pause
    for (const w of s.words) { g.push(w); if (g.length === 3 || /[.,!?]$/.test(w.x)) { s.groups.push(g); g = []; } } if (g.length) s.groups.push(g); }
  return time => {
    c.clearRect(0, 0, W, H); c.textBaseline = "middle"; c.shadowColor = "rgba(0,0,0,.55)"; c.shadowBlur = 22; c.shadowOffsetY = 4;
        const s = scenes.findLast(x => time >= x.start) ?? scenes[0], t = time - s.start + .04, g = s.groups.findLast(x => t >= x[0].a);
    if (s === scenes.at(-1)) { c.textAlign = "center"; c.font = "52px Cap600"; c.fillStyle = "#fff"; c.fillText("@find.sidequest", W / 2, 1410); } // page name on the closing scene
    if (g && t < s.voice + .35) {
      let size = 92; do c.font = `${size}px Cap800`; while (c.measureText(g.map(w => w.x).join(" ")).width > 860 && (size -= 4));
      const gap = c.measureText(" ").width, wd = g.map(w => c.measureText(w.x).width), full = wd.reduce((a, b) => a + b) + gap * (g.length - 1);
      const p = Math.min(1, (t - g[0].a) / .12), k = .9 + .1 * (1 - (1 - p) ** 3); c.save(); c.translate(W / 2, 1290); c.scale(k, k); c.textAlign = "left"; let x = -full / 2;
      g.forEach((w, i) => { const on = t >= w.a && (i === g.length - 1 || t < g[i + 1].a); c.fillStyle = on ? "#ffd60a" : "#fff"; c.lineWidth = 9; c.lineJoin = "round"; c.strokeStyle = "rgba(0,0,0,.8)"; c.strokeText(w.x, x, 0); c.fillText(w.x, x, 0); x += wd[i] + gap; }); c.restore();
    }
    return cv.data();
  };
}
