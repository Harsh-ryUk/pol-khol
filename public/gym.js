import { skin } from '/toon.js';
import { puppet } from '/puppet.js';
// The packet doing the workout itself. Each move is one sheet of 8 pictures (4 across, 2 down), played like a flip-book.
const LOOP = { cardio: [8, 8, 8, 8, 8], heavy: [5, 5, 5, 4, 5], desi: [8, 5, 8, 8, 8], bail: [4] };
const BACK = new Set(['heavy1', 'heavy2', 'heavy3', 'heavy5', 'desi2']);   // plays forwards then backwards
const FPS = { heavy4: 6, bail: 3 };
export const load = (kind, name) => { if (skin(kind)) return Promise.resolve(); const i = new Image(); i.src = `/gym/${kind}_${name}.webp`; return i.decode().catch(() => {}); };

export function trainer(box) {
  const place = Object.assign(new Image(), { alt: '', className: 'place' }), body = Object.assign(document.createElement('div'), { className: 'body' });
  box.replaceChildren(place, body); let timer, turn = 0;
  const stop = () => { turn++; clearInterval(timer); };
  // type: cardio, heavy, desi or bail. minute: 0 to 4.
  async function play(kind, type, minute = 0, label = '', at = type) {
    box.querySelector('.puppet')?.remove(); body.hidden = !!skin(kind);
    if (skin(kind)) { turn++; clearInterval(timer); place.src = `/gym/${at === 'desi' ? 'aangan' : 'gym'}.webp`; const p = puppet(kind, type, minute); p.setAttribute('role', 'img'); p.setAttribute('aria-label', label); box.classList.remove('held'); return box.append(p); }
    const mine = ++turn, name = type === 'bail' ? 'bail' : type + (minute + 1), n = LOOP[type][minute];
    await load(kind, name); if (mine !== turn) return;
    clearInterval(timer); place.src = `/gym/${at === 'desi' ? 'aangan' : 'gym'}.webp`;
    body.style.backgroundImage = `url(/gym/${kind}_${name}.webp)`; body.setAttribute('role', 'img'); body.setAttribute('aria-label', label);
    const order = Array.from({ length: n }, (_, i) => i); if (BACK.has(name)) order.push(...order.slice(1, -1).reverse());
    let i = 0; const draw = () => { const f = order[i++ % order.length]; body.style.backgroundPosition = `${(f % 4) * 100 / 3}% ${f > 3 ? 100 : 0}%`; }; draw();
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) timer = setInterval(draw, 1000 / (FPS[name] || (BACK.has(name) ? 7 : 9)));
  }
  return { play, stop, pause: on => { if (on) { clearInterval(timer); box.classList.add('held'); } } };
}
