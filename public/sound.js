// One audio context for everything: beep, court sounds and voices.
let ctx, out, meter, hall, playing = null, loop;
// iPhones mute web sound when the phone is on silent, unless the page says it is playing real audio.
export function session(type) { try { if (navigator.audioSession) navigator.audioSession.type = type; } catch {} }
// Older iPhones have no such setting, but a silent looping clip has the same effect.
function unmute() {
  if (navigator.audioSession || loop || !/iP(hone|ad|od)|Macintosh.*Mobile/.test(navigator.userAgent)) return;
  const n = 4000, b = new DataView(new ArrayBuffer(44 + n)), put = (at, s) => [...s].forEach((c, i) => b.setUint8(at + i, c.charCodeAt(0)));
  put(0, 'RIFF'); b.setUint32(4, 36 + n, true); put(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, 8000, true); b.setUint32(28, 8000, true); b.setUint16(32, 1, true); b.setUint16(34, 8, true); put(36, 'data'); b.setUint32(40, n, true); for (let i = 0; i < n; i++) b.setUint8(44 + i, 128);
  loop = Object.assign(new Audio(URL.createObjectURL(new Blob([b], { type: 'audio/wav' }))), { loop: true }); loop.setAttribute('playsinline', ''); loop.play().catch(() => { loop = null; });
}
// The camera, the mic, a call or a locked screen can all pause sound. Every touch brings it back.
if (typeof document !== 'undefined') for (const e of ['touchend', 'click']) document.addEventListener(e, () => { if (ctx && ctx.state !== 'running') wake(); }, { capture: true, passive: true });
export function wake() {
  session('playback'); unmute();
  try {
    if (!ctx) { ctx = new AudioContext(); out = ctx.createDynamicsCompressor(); out.connect(ctx.destination); meter = ctx.createAnalyser(); meter.fftSize = 512; meter.connect(out); hall = room(); }
    ctx.resume().catch(() => {});
  } catch {}
}
// Deep shelf plus a short stone-hall echo, so the judge sounds heavy.
function room() {
  const inn = ctx.createBiquadFilter(), wet = ctx.createConvolver(), g = ctx.createGain(), n = ctx.sampleRate * 1.1, b = ctx.createBuffer(2, n, ctx.sampleRate);
  for (const c of [0, 1]) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2; }
  inn.type = 'lowshelf'; inn.frequency.value = 190; inn.gain.value = 5; wet.buffer = b; g.gain.value = .2; inn.connect(meter); inn.connect(wet).connect(g).connect(out); return inn;
}
function tone(freq, at, len, vol, type = 'sine', to = freq) {
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len);
}
function noise(at, len, vol, freq) {
  const n = ctx.createBufferSource(), b = ctx.createBuffer(1, ctx.sampleRate * len, ctx.sampleRate), d = b.getChannelData(0), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime + at;
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  f.type = 'bandpass'; f.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
  n.buffer = b; n.connect(f).connect(g).connect(out); n.start(t);
}
const safe = f => () => { if (ctx) f(); };
export const beep = safe(() => { tone(1960, 0, .12, .14, 'square'); navigator.vibrate?.(60); });
export const gavel = safe(() => { for (const t of [0, .26]) { tone(170, t, .16, .9, 'sine', 60); noise(t, .06, .8, 1400); } });
export const sting = safe(() => { tone(220, 0, .16, .3, 'sawtooth'); tone(165, .17, .4, .34, 'sawtooth', 155); });
export const gasp = safe(() => { noise(0, .55, .5, 900); noise(.05, .5, .35, 1700); for (let i = 0; i < 5; i++) tone(260 + i * 55, .04 + i * .02, .5, .035, 'sawtooth', 330 + i * 60); });
export const murmur = safe(() => { for (let i = 0; i < 26; i++) { const t = Math.random() * 1.7; tone(130 + Math.random() * 190, t, .12 + Math.random() * .14, .035, 'sawtooth', 110 + Math.random() * 170); } noise(0, 1.9, .16, 420); });
export const stamp = safe(() => { tone(110, 0, .3, 1, 'sine', 40); noise(0, .12, .9, 500); });
export const fanfare = safe(() => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .11, .3, .22, 'triangle')));

export const decode = bytes => (ctx ? ctx.decodeAudioData(bytes) : Promise.reject(new Error('no audio')));
export function hush() { const p = playing; playing = null; try { p?.stop(); } catch {} }
// Where the voice really starts and ends, in seconds. Clips carry a little silence on both sides.
function speech(b) {
  const d = b.getChannelData(0), n = d.length; let a = 0, z = n - 1; while (a < n && Math.abs(d[a]) < .012) a++; while (z > a && Math.abs(d[z]) < .012) z--;
  return [Math.max(0, a / b.sampleRate - .02), Math.min(b.duration, z / b.sampleRate + .07)];
}
// Plays a voice clip; onLevel gets 0..1 for the mouth. Resolves when it ends or is hushed: true if it was heard,
// false if the phone kept sound switched off, in which case it takes as long as the line would, so captions can be read.
export async function say(buffer, onLevel, heavy) {
  if (ctx.state !== 'running') { ctx.resume().catch(() => {}); for (let i = 0; i < 10 && ctx.state !== 'running'; i++) await new Promise(r => setTimeout(r, 50)); }
  if (ctx.state !== 'running') { await new Promise(r => setTimeout(r, buffer.duration * 1000)); return false; }
  await new Promise(done => {
    hush(); const s = ctx.createBufferSource(), wave = new Uint8Array(meter.fftSize); s.buffer = buffer; s.connect(heavy ? hall : meter); playing = s; let on = true;
    s.onended = () => { on = false; onLevel(0); if (playing === s) playing = null; done(); };
    const [from, to] = speech(buffer); s.start(0, from, to > from ? to - from : undefined);
    (function tick() { if (!on) return; meter.getByteTimeDomainData(wave); let m = 0; for (const x of wave) m = Math.max(m, Math.abs(x - 128)); onLevel(Math.min(1, m / 70)); requestAnimationFrame(tick); })();
    setTimeout(() => { if (on) s.onended(); }, (to - from) * 1000 + 1500);   // paused half way: never leave the scene waiting
  });
  return true;
}
