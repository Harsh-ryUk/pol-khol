// The courtroom: one rendered room, small cut-outs for every expression, and a camera that moves over it.
const plan = fetch('/court/set.json').then(r => r.json());
import { skin } from '/toon.js';
const FRAMES = ['0', '1', '2', 'b'], RAIL = .736, FLOOR = .769, SIZE = .4;   // rail top, dock floor and toon size, as shares of the room picture

export async function enter(stage, kind) {
  const set = await plan, [W, H] = set.size, room = document.createElement('div'); room.className = 'room';
  const pic = name => { const at = set.at[name], i = Object.assign(new Image(), { alt: '', src: `/court/${name}.webp` }); i.style.cssText = `left:${at[0] * 100}%;top:${at[1] * 100}%;width:${at[2] * 100}%;height:${at[3] * 100}%`; return i; };
  room.append(Object.assign(new Image(), { alt: '', src: '/court/room.webp', className: 'on wall' }));
  const toon = skin(kind), dock = document.createElement('div'); dock.className = 'dock';
  const stand = f => { const i = Object.assign(new Image(), { alt: '', src: toon.frames[f] }), S = SIZE * W, lift = Math.min(FLOOR - RAIL, Math.max(0, .15 - (toon.h * S / H - (FLOOR - RAIL)))); i.style.cssText = `left:${50 - SIZE / .5 * 50}%;width:${SIZE / .5 * 100}%;bottom:calc(${(RAIL - FLOOR + lift) / RAIL * 100}% - ${.12 * S / H / RAIL * 100}%)`; dock.append(i); return i; };
  if (toon) room.append(dock);
  const gasp = pic('gasp'); room.append(gasp);
  const cast = {};
  for (const who of ['judge', 'lawyer', 'defence', 'stomach', 'packet']) {
    const pics = {}; for (const f of FRAMES) if (who === 'packet' || f !== '0') { if (who === 'packet' && toon) pics[f] = stand(f); else room.append(pics[f] = pic(`${who === 'packet' ? kind : who}_${f}`)); }
    let now = '0', since = 0; pics[0]?.classList.add('on');
    const to = f => { if (f === now) return; pics[f]?.classList.add('on'); pics[now]?.classList.remove('on'); now = f; since = performance.now(); };
    (function blink() { setTimeout(() => { if (!room.isConnected) return; if (now === '0') { to('b'); setTimeout(() => now === 'b' && to('0'), 130); } blink(); }, 1500 + Math.random() * 3500); })();
    // loudness 0..1 to a mouth shape, held for a moment so it does not flicker
    cast[who] = { level: x => { const f = x < .1 ? '0' : x < .38 ? '1' : '2'; if (f !== now && (x === 0 || performance.now() - since > 70)) to(f); } };
  }
  stage.querySelector('.room')?.remove(); stage.prepend(room);

  let shot = ['wide'];
  const aim = () => {
    const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
    const rw = Math.max(w, h * W / H), rh = rw * H / W, who = shot.filter(s => set.face[s]);
    let box = [.02, .19, .98, .87], fill = 1;
    if (who.length) { box = who.map(s => set.face[s]).reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]); fill = who.length > 1 ? .94 : .70; }
    const z = who.length ? Math.min(1.75, Math.max(1, Math.min(w * fill / ((box[2] - box[0]) * rw), h * .74 / ((box[3] - box[1]) * rh)))) : 1;
    const hold = (v, room, view) => Math.min(0, Math.max(view - room, v));
    const x = hold(w / 2 - (box[0] + box[2]) / 2 * rw * z, rw * z, w), y = hold(h / 2 - (box[1] + box[3]) / 2 * rh * z, rh * z, h);
    room.style.width = rw + 'px'; room.style.height = rh + 'px'; room.style.transform = `translate(${x}px,${y}px) scale(${z})`;
  };
  const eye = new ResizeObserver(aim); eye.observe(stage); aim(); requestAnimationFrame(() => requestAnimationFrame(() => room.classList.add('live')));
  return { cast, look(...who) { shot = who; aim(); }, shock(ms = 1500) { gasp.classList.add('on'); setTimeout(() => gasp.classList.remove('on'), ms); }, ready: Promise.all([...room.querySelectorAll('img')].map(i => i.decode().catch(() => {}))) };
}
