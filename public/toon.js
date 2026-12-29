// Turns a photo of the real packet into a talking toon. Everything happens on the phone: the photo is never sent anywhere.
import { kindOf } from './court.js';

// Finds the packet in a small picture. The edge of the picture is background, the middle is the packet, and colours decide the rest.
// d: RGBA bytes. Returns 1 for packet and 0 for background per pixel, or null when the result does not look like one solid thing.
export function outline(d, w, h) {
  const n = w * h, B = 12, bin = new Uint16Array(n), p = new Float32Array(n), fixed = new Uint8Array(n);
  for (let i = 0; i < n; i++) bin[i] = (d[i * 4] * B >> 8) * B * B + (d[i * 4 + 1] * B >> 8) * B + (d[i * 4 + 2] * B >> 8);
  const mx = Math.round(w * .07), my = Math.round(h * .07);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, u = (x / w - .5) / .5, v = (y / h - .5) / .5;
    if (x < mx || y < my || x >= w - mx || y >= h - my) fixed[i] = 1; else p[i] = Math.max(.15, 1 - .75 * Math.max(Math.abs(u), Math.abs(v)) ** 3);
  }
  // how easily "packet" spreads between neighbours: freely over flat colour, hardly at all across an edge
  const right = new Float32Array(n), down = new Float32Array(n), diff = (a, b) => { let s = 0; for (let k = 0; k < 3; k++) s += (d[a * 4 + k] - d[b * 4 + k]) ** 2; return s; };
  let mean = 0; for (let i = 0; i < n - w; i++) mean += diff(i, i + w); mean = mean / n * 2 + 40;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (x < w - 1) right[i] = Math.exp(-diff(i, i + 1) / mean) + .02; if (y < h - 1) down[i] = Math.exp(-diff(i, i + w) / mean) + .02; }
  const guess = new Float32Array(n), near = new Float32Array(B * B * B), far = new Float32Array(B * B * B);
  const spread = t => { const o = new Float32Array(t.length); for (let r = 0; r < B; r++) for (let g = 0; g < B; g++) for (let b = 0; b < B; b++) { let s = 0, c = 0; for (let a = -1; a <= 1; a++) for (let e = -1; e <= 1; e++) for (let f = -1; f <= 1; f++) { const R = r + a, G = g + e, L = b + f; if (R < 0 || G < 0 || L < 0 || R >= B || G >= B || L >= B) continue; const k = a || e || f ? .25 : 1; s += t[(R * B + G) * B + L] * k; c += k; } o[(r * B + g) * B + b] = s / c; } return o; };
  for (let round = 0; round < 4; round++) {
    near.fill(0); far.fill(0); let a = 0, b = 0;
    for (let i = 0; i < n; i++) { near[bin[i]] += p[i]; a += p[i]; const q = (1 - p[i]) * (fixed[i] ? 2 : 1); far[bin[i]] += q; b += q; }
    const N = spread(near), F = spread(far);
    for (let i = 0; i < n; i++) { const x = N[bin[i]] / a + 1e-6, y = F[bin[i]] / b + 1e-6; guess[i] = fixed[i] ? 0 : x / (x + y); }
    for (let i = 0; i < n; i++) if (!fixed[i]) p[i] = guess[i];
    for (let k = 0; k < 40; k++) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; if (fixed[i]) continue;
      const l = right[i - 1], r = right[i], t = down[i - w], u = down[i];
      p[i] = (guess[i] * .12 + p[i - 1] * l + p[i + 1] * r + p[i - w] * t + p[i + w] * u) / (.12 + l + r + t + u);
    }
  }
  const keep = part(p, w, h, x => x > .5, [n / 2 + w / 2 | 0]); if (!keep) return null;
  const outside = part(keep, w, h, x => !x, [0]);                               // holes in the packet belong to the packet
  const mid = [n / 2 + w / 2 | 0], round = (m, r, cut) => soften(soften(m, w, h, r), w, h, r).map(x => (x > cut ? 1 : 0));
  let m = Float32Array.from(outside, x => (x ? 0 : 1)); m = round(round(m, 4, .62), 4, .36);                // shaves off thin bits such as fingertips
  m = part(m, w, h, x => x > 0, mid); if (!m) return null;
  const full = hull(m, w, h), area = m.reduce((s, x) => s + x, 0), solid = area / full.reduce((s, x) => s + x, 0);
  if (area < n * .1 || solid < .66) return null;
  return solid < .9 ? full : m;                                                  // packets do not have bites taken out of them
}
// The mask with every dent filled in, like a rubber band around it.
function hull(m, w, h) {
  const pts = []; for (let y = 0; y < h; y++) { let a = -1, b = -1; for (let x = 0; x < w; x++) if (m[y * w + x]) { if (a < 0) a = x; b = x; } if (a >= 0) pts.push([a, y], [b, y]); }
  pts.sort((p, q) => p[0] - q[0] || p[1] - q[1]); const turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = list => { const c = []; for (const p of list) { while (c.length > 1 && turn(c.at(-2), c.at(-1), p) <= 0) c.pop(); c.push(p); } return c.slice(0, -1); }, ring = [...half(pts), ...half([...pts].reverse())];
  const out = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) out[y * w + x] = ring.every((p, i) => turn(p, ring[(i + 1) % ring.length], [x, y]) >= 0) ? 1 : 0; return out;
}
// The connected area around the first seed that passes the test, or null.
function part(p, w, h, ok, seeds) {
  const out = new Uint8Array(w * h), todo = seeds.filter(i => ok(p[i])); if (!todo.length) return null; todo.forEach(i => { out[i] = 1; });
  while (todo.length) { const i = todo.pop(), x = i % w; for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < w * h && !out[j] && ok(p[j])) { out[j] = 1; todo.push(j); } }
  return out;
}
function soften(m, w, h, r) {
  const a = new Float32Array(w * h), b = new Float32Array(w * h), c = 2 * r + 1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0; for (let k = -r; k <= r; k++) s += m[y * w + Math.min(w - 1, Math.max(0, x + k))]; a[y * w + x] = s / c; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0; for (let k = -r; k <= r; k++) s += a[Math.min(h - 1, Math.max(0, y + k)) * w + x]; b[y * w + x] = s / c; }
  return b;
}

const canvas = (width, height) => { const c = Object.assign(document.createElement('canvas'), { width, height }); return [c, c.getContext('2d', { willReadFrequently: true })]; };
const SIDE = 720, FOOT = .88, CELL = 360, FACES = ['0', '1', '2', 'b', 'smug', 'frus', 'ang', 'tired', 'cry'];
const sheet = (() => { let p; return () => (p ||= new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = '/cast/faces.webp'; })); })();

// photo: a canvas whose middle holds the packet, with some background around it.
async function build(photo) {
  const k = 200 / Math.max(photo.width, photo.height), [small, sx] = canvas(Math.round(photo.width * k), Math.round(photo.height * k)); sx.drawImage(photo, 0, 0, small.width, small.height);
  const w = small.width, h = small.height, mask = outline(sx.getImageData(0, 0, w, h).data, w, h), [stencil, tx] = canvas(w, h); tx.fillStyle = '#fff';
  if (mask) { const px = tx.createImageData(w, h); mask.forEach((m, i) => { px.data.fill(255, i * 4, i * 4 + 3); px.data[i * 4 + 3] = m * 255; }); tx.putImageData(px, 0, 0); }
  else { const x = w * .12, y = h * .1, W = w * .76, H = h * .8, teeth = 14; tx.beginPath(); tx.moveTo(x, y + 3); for (let i = 1; i <= teeth; i++) tx.lineTo(x + W * i / teeth, y + (i % 2 ? 0 : 3)); tx.quadraticCurveTo(x + W - 3, y + H / 2, x + W, y + H - 3); for (let i = teeth - 1; i >= 0; i--) tx.lineTo(x + W * i / teeth, y + H - (i % 2 ? 0 : 3)); tx.quadraticCurveTo(x + 3, y + H / 2, x, y + 3); tx.fill(); }   // no clear outline: cut a packet shape instead
  const a = tx.getImageData(0, 0, w, h).data; let x0 = w, x1 = 0, y0 = h, y1 = 0; for (let i = 0; i < w * h; i++) if (a[i * 4 + 3] > 127) { const x = i % w, y = i / w | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); }
  // the cut-out, sized to stand like the rest of the cast
  const z = Math.min(SIDE * .72 / (x1 - x0), SIDE * .74 / (y1 - y0)), W = (x1 - x0) * z, H = (y1 - y0) * z, left = (SIDE - W) / 2, top = SIDE * FOOT - H, [cut, cx] = canvas(SIDE, SIDE);
  const place = (c, img) => { c.imageSmoothingQuality = 'high'; c.drawImage(img, left - x0 * z, top - y0 * z, w * z, h * z); };
  cx.filter = 'blur(2px)'; place(cx, stencil); cx.filter = 'none'; cx.globalCompositeOperation = 'source-in'; place(cx, photo);
  const px = cx.getImageData(left + W * .3, top + H * .12, W * .4, H * .5).data, tone = [0, 0, 0]; let c = 0; for (let i = 0; i < px.length; i += 16) if (px[i + 3] > 200) { for (let j = 0; j < 3; j++) tone[j] += px[i + j]; c++; }
  const rgb = tone.map(t => Math.round(Math.min(255, t / (c || 1) * 1.12 + 14))), colour = `rgb(${rgb})`, limb = `rgb(${rgb.map(t => Math.round(t * .72))})`;
  const [body, bx] = canvas(SIDE, SIDE), [white, wx] = canvas(SIDE, SIDE); wx.drawImage(cut, 0, 0); wx.globalCompositeOperation = 'source-in'; wx.fillStyle = '#fff4e0'; wx.fillRect(0, 0, SIDE, SIDE);
  for (let i = 0; i < 20; i++) bx.drawImage(white, Math.cos(i * Math.PI / 10) * 8, Math.sin(i * Math.PI / 10) * 8); bx.drawImage(cut, 0, 0);   // a sticker edge hides rough cutting
  const size = Math.min(W * 1.12, H * .98), fx = SIDE / 2 - size / 2, fy = top + Math.max(-size * .04, (H - size * .8) * .32), art = await sheet(), frames = {};
  await Promise.all(FACES.map(async (name, i) => {
    const [f, x] = canvas(CELL, CELL), [lid, l] = canvas(CELL, CELL), [out, o] = canvas(SIDE, SIDE);
    l.drawImage(art, i * CELL, CELL, CELL, CELL, 0, 0, CELL, CELL); l.globalCompositeOperation = 'source-in'; l.fillStyle = colour; l.fillRect(0, 0, CELL, CELL);
    x.drawImage(art, i * CELL, 0, CELL, CELL, 0, 0, CELL, CELL); x.globalCompositeOperation = 'multiply'; x.drawImage(lid, 0, 0);
    o.drawImage(body, 0, 0); o.shadowColor = 'rgba(30,5,0,.45)'; o.shadowBlur = 12; o.shadowOffsetY = 7; o.imageSmoothingQuality = 'high'; o.drawImage(f, fx, fy, size, size);
    frames[name] = URL.createObjectURL(await new Promise(r => out.toBlob(r, 'image/png')));
  }));
  return { frames, limb, w: W / SIDE, h: H / SIDE, clean: !!mask };
}

/* ---------- who wears which toon ---------- */
const worn = new WeakMap(), made = new Map(); let count = 0;
export const skin = id => made.get(id);
export const lookOf = label => worn.get(label) || kindOf(label);
export async function wear(label, photo) {
  const toon = await build(photo), old = worn.get(label), id = 'toon' + ++count;
  made.set(id, toon); worn.set(label, id); if (old) { Object.values(made.get(old).frames).forEach(u => URL.revokeObjectURL(u)); made.delete(old); }
  return toon;
}
export const art = (name, frame) => made.get(name)?.frames[frame] ?? `/cast/${name}_${frame}.webp`;
