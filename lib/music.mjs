// Original lo-fi track and sound effects made in code (no licence needed), ducked under the voice.
const TAU = Math.PI * 2, hz = n => 440 * 2 ** ((n - 69) / 12);
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 1073741823.5 - 1;
export function mixAudio(scenes, shots, total, rate) {
  const N = Math.ceil(total * rate), voice = new Float32Array(N), L = new Float32Array(N), R = new Float32Array(N), fxL = new Float32Array(N), fxR = new Float32Array(N);
  for (const s of scenes) voice.set(s.pcm.subarray(0, N - Math.round(s.start * rate)), Math.round(s.start * rate));
  const add = (l, r, at, len, fn, pan = 0) => { const i0 = Math.round(at * rate); for (let i = 0; i < len * rate && i0 + i < N; i++) if (i0 + i >= 0) { const v = fn(i / rate, i); l[i0 + i] += v * (1 - pan) ; r[i0 + i] += v * (1 + pan); } };
  const beat = 60 / 88, bar = beat * 4, chords = [[53, 60, 64, 67, 72], [52, 59, 62, 67, 71], [50, 57, 60, 65, 69], [48, 55, 59, 64, 67]];
  for (let b = 0; b * bar < total; b++) {
    const t0 = b * bar, ch = chords[b % 4];
    for (const [at, g] of [[0, 1], [beat * 2.5, .6]]) ch.slice(1).forEach((n, k) => { const f = hz(n); // electric piano
      add(L, R, t0 + at + k * .012, 2.4, t => Math.sin(TAU * f * t + 1.1 * Math.exp(-t * 5) * Math.sin(TAU * f * 2 * t)) * Math.exp(-t * 1.7) * Math.min(1, t * 150) * .05 * g, (k - 1.5) * .22); });
    for (const [at, d] of [[0, .9], [beat * 1.75, .4], [beat * 2.5, .9]]) { const f = hz(ch[0] - 12); add(L, R, t0 + at, d, t => Math.tanh(1.6 * Math.sin(TAU * f * t)) * Math.min(1, t * 80) * Math.exp(-t * 2.2) * Math.min(1, (d - t) * 30) * .15); }
    for (const at of [0, 1.75, 2.5]) add(L, R, t0 + at * beat, .3, t => Math.sin(TAU * (46 * t + 4.2 * (1 - Math.exp(-t * 32)))) * Math.exp(-t * 11) * .34);
    for (const at of [1, 3]) { let y = 0; add(L, R, t0 + at * beat + .008, .22, t => { const n = rnd(); y += .45 * (n - y); return (y * Math.exp(-t * 22) * .2 + Math.sin(TAU * 190 * t) * Math.exp(-t * 34) * .12); }); }
    for (let h = 0; h < 8; h++) { let p = 0; add(L, R, t0 + (h / 2 + (h % 2 ? .07 : 0)) * beat, .06, t => { const n = rnd(), v = n - p; p = n; return v * Math.exp(-t * 85) * (h % 2 ? .035 : .055); }, .25); }
  }
  const whoosh = (at, g) => { let y = 0, z = 0; add(fxL, fxR, at - .2, .38, t => { const u = t / .38, k = .04 + .4 * Math.sin(Math.PI * u) ** 2; y += k * (rnd() - y); z += .03 * (y - z); return (y - z) * Math.sin(Math.PI * u) ** 2 * g; }); };
  const step = at => { let y = 0; add(fxL, fxR, at, .14, t => { y += .22 * (rnd() - y); return y * Math.exp(-t * 45) * .55 + Math.sin(TAU * 85 * t) * Math.exp(-t * 40) * .3; }); };
  const ding = at => [76, 83, 88].forEach((n, k) => add(fxL, fxR, at + k * .07, 1.1, t => Math.sin(TAU * hz(n) * t) * Math.exp(-t * 5) * Math.min(1, t * 300) * .09, (k - 1) * .3));
  shots.forEach((s, i) => { if (i) whoosh(s.start, s.first ? .5 : .28); if (s.clip.includes("walk")) for (let t = .1; t < s.dur - .1; t += .62) step(s.start + t); if (s.clip === "cheer") ding(s.start + .1); });
  const out = new Float32Array(N * 2); let env = 0, room = 0;
  for (let i = 0; i < N; i++) {
    const v = Math.abs(voice[i]); env += (v > env ? 1 / (.008 * rate) : 1 / (.35 * rate)) * (v - env);
    const duck = 1 / (1 + env * 14), fade = Math.min(1, i / rate * 6, (total - i / rate) * 1.4); room += .02 * (rnd() - room);
    const c = voice[i] * 1.15 + room * .02;
    out[i * 2] = Math.tanh(c + (L[i] * .75 * duck + fxL[i] * .55) * fade); out[i * 2 + 1] = Math.tanh(c + (R[i] * .75 * duck + fxR[i] * .55) * fade);
  }
  return out;
}
