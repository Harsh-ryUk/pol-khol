// The rendered cast. Each character is four pictures: mouth shut, half open, open, and a blink.
import { art, skin } from '/toon.js';
export function seat(box, name) {
  if (box.dataset.cast === name) return box.actor;
  const wrap = Object.assign(document.createElement('span'), { className: 'actor' + (skin(name) ? ' photo' : '') }); if (skin(name)) wrap.style.setProperty('--w', skin(name).w); const pics = {}; let now = '0', changed = 0;
  for (const f of ['0', '1', '2', 'b']) { const i = Object.assign(new Image(), { alt: '', decoding: 'async', src: art(name, f) }); pics[f] = i; wrap.append(i); }
  pics[0].className = 'on'; box.replaceChildren(wrap); box.dataset.cast = name;
  const to = f => { if (f !== now) { pics[now].className = ''; pics[f].className = 'on'; now = f; } };
  (function blink() { setTimeout(() => { if (!box.isConnected || box.actor?.wrap !== wrap) return; if (now === '0') { to('b'); setTimeout(() => now === 'b' && to('0'), 130); } blink(); }, 1800 + Math.random() * 3200); })();
  // loudness 0..1 to a mouth shape, held for a moment so it does not flicker
  const level = x => { const t = performance.now(), f = x < .1 ? '0' : x < .38 ? '1' : '2'; if (f !== now && (t - changed > 70 || x === 0)) { to(f); changed = t; } };
  return box.actor = { wrap, level };
}
