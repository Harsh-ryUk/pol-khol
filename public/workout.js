import { amounts } from '/label.js';
import { evidence } from '/court.js';
import { taunts, tauntBeat } from '/scripts.js';
import { voicebox } from '/voices.js';
import { WORKOUTS, ADVICE, plan, readMe, minutesFor, burn, bmiNote } from '/saza.js';
import { seat } from '/actors.js';
import { trainer, load } from '/gym.js';
import { lookOf } from '/toon.js';
import { bail, show as frame } from '/poster.js';
import { wake, beep, gavel, fanfare, say, hush } from '/sound.js';
const $ = id => document.getElementById(id), el = (t, p = {}, ...k) => { const n = Object.assign(document.createElement(t), p); n.append(...k); return n; };
const n0 = x => Math.round(x).toLocaleString('en-IN'), KEY = 'polkhol.me', MINUTE = 60000;

const show = trainer($('show')), train = trainer($('train')), fallen = trainer($('fallen'));
let me = null, now = null, type = 'cardio', timer, lock, turn = 0, parade;
try { me = readMe(JSON.parse(localStorage.getItem(KEY))); } catch {}
const keep = () => { try { me ? localStorage.setItem(KEY, JSON.stringify(me)) : localStorage.removeItem(KEY); } catch {} };
const step = id => { for (const s of ['me', 'order', 'round', 'bail']) $(s).hidden = s !== id; scrollTo(0, 0); };
export function stop() { turn++; clearInterval(timer); clearInterval(parade); for (const t of [show, train, fallen]) t.stop(); hush(); lock?.release().catch(() => {}); lock = null; }

export function sentence(label, grams) {
  stop(); const e = evidence(label, grams);
  now = { kcal: amounts(label, grams).energy_kcal, name: label.name || 'Packet', e, look: lookOf(label), clip: voicebox(label, grams, e) };
  seat($('coach-1'), now.look);
  me ? order() : ask();
}
function ask() { stop(); $('kg').value = me?.kg ?? ''; $('cm').value = me?.cm ?? ''; $('minor').checked = !!me?.minor; $('me-error').textContent = ''; step('me'); $('me-title').focus({ preventScroll: true }); }
$('me').onsubmit = ev => {
  ev.preventDefault(); const got = readMe({ kg: $('kg').value, cm: $('cm').value, minor: $('minor').checked });
  const wrong = $('kg').value && !got.kg ? ['kg', 'Wazan 25 se 300 kg ke beech likho.'] : $('cm').value && !got.cm ? ['cm', 'Height 100 se 230 cm ke beech likho. 5 foot 6 inch matlab 168 cm.'] : null;
  if (wrong) { $('me-error').textContent = wrong[1]; return $(wrong[0]).focus(); }
  me = got; keep(); order();
};
$('skip').onclick = () => { me = readMe({}); order(); };   // not saved, so it asks again next time
$('edit').onclick = ask;
$('wipe').onclick = () => { me = null; keep(); ask(); };

function order() {
  const p = plan(me, now.kcal); wake(); gavel();
  $('saza-title').textContent = p.count ? `${n0(now.kcal)} calories` : 'Paanch minute hilo!'; $('ate').textContent = '';
  $('saza').querySelector('.tabs').replaceChildren(...Object.entries(WORKOUTS).map(([k, w]) => { const b = el('button', { type: 'button', textContent: w.title, onclick() { type = k; order(); } }); b.setAttribute('aria-pressed', k === type); return b; }));
  const times = WORKOUTS[type].list.map(([name, met]) => [name, minutesFor(now.kcal, met, p.kg)]);
  $('times').replaceChildren(...(p.count ? times.map(([name, m]) => el('div', {}, el('dt', { textContent: name }), el('dd', { textContent: `${m} min` }))) : []));
  $('times-note').textContent = !p.count ? (p.minor || p.low ? 'Bas masti hai. Packet ko hilao!' : 'Label par calories nahi likhi.')
    : `Koi ek chuno${times.some(t => t[1] > 45) ? ', thoda thoda karke' : ''}.${p.assumed ? ' 65 kg ke hisaab se.' : ''}`;
  $('body').replaceChildren(...(p.bmi === null ? [] : [el('strong', { textContent: `BMI ${p.bmi}` }), el('p', { textContent: bmiNote(p.bmi) })]));
  const charges = now.e.charges.map(c => ADVICE[c.id]);
  $('advice').replaceChildren(...[...charges, ...(p.count ? ['Workout ka time ek andaaza hai.', 'Workout calories kharch karta hai. Cheeni, namak aur fat ka asar isse mit nahi jaata.'] : []), ...(p.bmi === null ? [] : ['BMI sirf ek andaaza hai. Yeh muscle aur fat mein fark nahi karta.']), 'Chot, bimari ya pregnancy ho toh pehle doctor se poochho. Yeh medical salah nahi hai.'].map(t => el('li', { textContent: t })));
  $('wipe').hidden = !me?.kg && !me?.cm && !me?.minor;
  // The packet shows the chosen workout, move after move, getting less and less happy about it.
  clearInterval(parade); let i = 0; const next = () => { const m = i++ % 5; show.play(now.look, type, m, WORKOUTS[type].moves[m][0]); load(now.look, type + ((m + 1) % 5 + 1)); }; next(); parade = setInterval(next, 2600);
  step('order'); $('saza-title').focus({ preventScroll: true });
}

/* ---------- five-minute round ---------- */
$('begin').onclick = async () => {
  stop(); wake(); const mine = ++turn, lines = taunts(now.e.kind), w = WORKOUTS[type], clip = now.clip; lines.forEach((t, i) => clip('packet', t, tauntBeat(i)));
  const shout = async i => {
    if (i < 5) $('taunt').textContent = lines[i]; const b = await clip('packet', lines[i], tauntBeat(i));
    if (b && mine === turn) say(b, () => {});
  };
  step('round'); navigator.wakeLock?.request('screen').then(l => { mine === turn ? lock = l : l.release(); }, () => {});
  let done = 0, last = Date.now(), minute = -1, paused = false;
  const pause = on => { paused = on; last = Date.now(); $('pause').textContent = on ? 'Chalu karo' : 'Ruko'; if (on) { hush(); train.pause(true); } else if (minute >= 0) train.play(now.look, type, minute, w.moves[minute][0]); };
  $('pause').onclick = () => pause(!paused); pause(false);
  const tick = () => {
    if (mine !== turn) return;
    const t = Date.now(); if (document.hidden && !paused) pause(true); if (!paused) done += t - last; last = t;
    if (done >= 5 * MINUTE) return finish(shout, w);
    const m = Math.floor(done / MINUTE), left = Math.ceil((MINUTE - (done % MINUTE)) / 1000);
    if (m !== minute) { minute = m; beep(); [$('move').textContent, $('tip').textContent] = w.moves[m]; train.play(now.look, type, m, w.moves[m][0]); if (m < 4) load(now.look, type + (m + 2)); shout(m); }
    $('clock').textContent = left; [...$('nth').children].forEach((li, k) => li.style.setProperty('--p', Math.min(1, Math.max(0, done / MINUTE - k))));
  };
  timer = setInterval(tick, 200); tick();
};
$('quit').onclick = () => { stop(); order(); };
$('bail-back').onclick = () => { stop(); order(); };
function finish(shout, w) {
  clearInterval(timer); lock?.release().catch(() => {}); lock = null; fanfare();
  const p = plan(me, now.kcal), used = burn(w.met, p.kg, 5);
  $('bail-text').replaceChildren(...(p.count ? [`${n0(used)} calories kharch.`, ' ', used < now.kcal ? `Baaki ${n0(now.kcal - used)} ke liye ${minutesFor(now.kcal - used, 4.8, p.kg)} minute tez walk.` : 'Hisaab barabar!'] : ['Packet haar gaya, aap jeet gaye.']));
  train.stop(); fallen.play(now.look, 'bail', 0, 'Packet thak kar gir gaya', type); $('bail-card').onclick = () => frame(bail({ kind: now.e.kind, type, burnt: p.count ? Math.round(used) : 0 }), 'Zamanat card'); step('bail'); $('bail-title').focus({ preventScroll: true }); shout(5);
}
