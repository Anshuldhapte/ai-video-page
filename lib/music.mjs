// Original beat made in code, so there is no music licence to worry about. Kept quiet under the voice.
export function addMusic(parts, total, rate) {
  const mix = new Float32Array(Math.ceil(total * rate)); let at = 0;
  for (const p of parts) { mix.set(p, at); at += p.length; }
  const beat = 60 / 104, bass = [55, 55, 65.4, 49], lead = [440, 523, 659, 523, 784, 659, 523, 587];
  for (let i = 0; i < mix.length; i++) {
    const t = i / rate, b = t % beat, e = t % (beat / 2), n = Math.floor(t / beat), k = Math.floor(t / (beat / 2));
    const kick = Math.sin(2 * Math.PI * (50 * b + 4 * (1 - Math.exp(-b * 30)))) * Math.exp(-b * 9);
    const hat = (Math.random() * 2 - 1) * Math.exp(-e * 70) * 0.25;
    const low = Math.sin(2 * Math.PI * bass[Math.floor(n / 4) % 4] * 2 * t) * Math.exp(-b * 3) * 0.6;
    const pluck = Math.sin(2 * Math.PI * lead[k % 8] * t) * Math.exp(-e * 12) * 0.3;
    mix[i] += (kick + hat + low + pluck) * 0.085 * Math.min(1, (total - t) * 2);
  }
  return mix;
}
