import { session } from './sound.js';
// Records one short clip. Stops by itself after 10 seconds, or 1.4 seconds after the speaker goes quiet.
const MAX = 10000, QUIET = 1400;
const kind = () => ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus'].find(t => globalThis.MediaRecorder?.isTypeSupported(t));
export const canRecord = () => !!(navigator.mediaDevices?.getUserMedia && kind());

export async function record(onLevel) {
  session('play-and-record');
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }).catch(e => { session('playback'); throw e; });
  const type = kind(), rec = new MediaRecorder(stream, { mimeType: type }), parts = [], ctx = new AudioContext(), ear = ctx.createAnalyser(), wave = new Uint8Array(1024);
  ear.fftSize = 1024; ctx.createMediaStreamSource(stream).connect(ear); ctx.resume().catch(() => {});
  let spoke = false, hears = false, quietSince = 0, dropped = false; const from = Date.now();
  const stop = () => { if (rec.state !== 'inactive') rec.stop(); };
  const timer = setInterval(() => {
    ear.getByteTimeDomainData(wave); let sum = 0; for (const x of wave) sum += (x - 128) ** 2;
    const loud = Math.sqrt(sum / wave.length) / 128, t = Date.now(); onLevel(Math.min(1, loud * 6));
    if (loud > 0) hears = true;   // some phones never let us measure the level; then the clip is sent anyway
    if (loud > .022) { spoke = true; quietSince = t; }
    if (t - from > MAX || (spoke && t - quietSince > QUIET)) stop();
  }, 60);
  const done = new Promise(r => {
    rec.ondataavailable = e => e.data.size && parts.push(e.data);
    rec.onstop = () => { clearInterval(timer); stream.getTracks().forEach(t => t.stop()); ctx.close(); session('playback'); onLevel(0); r(dropped || (hears && !spoke) ? null : new Blob(parts, { type: type.split(';')[0] })); };
  });
  rec.start(250);
  return { stop, drop() { dropped = true; stop(); }, done };
}
