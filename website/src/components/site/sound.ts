/** A quiet station: air in the tunnel, wheels on the joints of the rail, and a two-note chime. */
export function station(): () => void {
  const a = new AudioContext(), out = a.createGain(); out.gain.value = 0; out.connect(a.destination); out.gain.linearRampToValueAtTime(0.22, a.currentTime + 1.5);
  const noise = a.createBuffer(1, a.sampleRate * 4, a.sampleRate), d = noise.getChannelData(0); let last = 0; for (let i = 0; i < d.length; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.2; }
  const air = a.createBufferSource(); air.buffer = noise; air.loop = true; const low = a.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 420; const swell = a.createOscillator(), depth = a.createGain(); swell.frequency.value = 0.07; depth.gain.value = 190; swell.connect(depth).connect(low.frequency); air.connect(low).connect(out); air.start(); swell.start();
  const hit = (at: number, f: number, len: number, level: number, type: OscillatorType) => { const o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(level, at + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, at + len); o.connect(g).connect(out); o.start(at); o.stop(at + len + 0.05); };
  const rail = () => { const n = a.currentTime + 0.05; for (const x of [0, 0.16, 0.92, 1.08]) hit(n + x, 72, 0.13, 0.5, 'triangle'); }, chime = () => { const n = a.currentTime + 0.05; hit(n, 659, 1.3, 0.16, 'sine'); hit(n + 0.42, 523, 1.7, 0.16, 'sine'); };
  chime(); const r = setInterval(rail, 1900), c = setInterval(chime, 24000);
  return () => { clearInterval(r); clearInterval(c); out.gain.linearRampToValueAtTime(0.0001, a.currentTime + 0.5); setTimeout(() => void a.close(), 700); };
}
