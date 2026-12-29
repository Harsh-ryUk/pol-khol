// Packet vs packet: pick two, watch them argue in the courtyard, see which is less bad.
import { evidence, kindOf } from '/court.js';
import { lookOf } from '/toon.js';
import { versus, house, DUEL_OPEN, ROUND, DUEL_END } from '/versus.js';
import { voicebox } from '/voices.js';
import { chunks } from '/trial.js';
import { tr, english, lang } from '/lang.js';
import { SAMPLES } from '/scripts.js';
import { seat } from '/actors.js';
import { wake, gavel, sting, gasp, murmur, fanfare, say, hush } from '/sound.js';
const $ = id => document.getElementById(id), wait = ms => new Promise(r => setTimeout(r, ms)), num = x => (x === null ? '?' : x.toLocaleString('en-IN', { maximumFractionDigits: 1 }));
const NAMES = { CHEENI: 'Cheeni', NAMAK: 'Namak', FAT: 'Saturated fat', TRANS: 'Trans fat' };
const pair = { a: null, b: null }; let equal = true, session = 0, skip = null;

export function leave() { session++; hush(); skip?.(); }
export const clear = () => { pair.a = pair.b = null; };
// item: { label, sample }. It takes the first free side.
export function add(item) { pair[pair.a ? 'b' : 'a'] = item; setup(); }
const stage = $('ring'), side = s => stage.querySelector('.' + s), mood = (s, cls) => { const n = side(s); n.classList.remove('hit', 'lunge'); void n.offsetWidth; if (cls) n.classList.add(cls); };

export function setup() {
  leave(); seat(side('judge'), 'judge'); stage.className = 'ring';
  for (const s of ['a', 'b']) {
    const box = side(s), p = pair[s]; box.classList.toggle('empty', !p); box.classList.remove('won', 'lost', 'hit', 'lunge');
    if (p) seat(box, lookOf(p.label)); else { box.replaceChildren(); delete box.dataset.cast; box.actor = null; }
    const drop = $('drop-' + s); drop.hidden = !p; drop.onclick = () => { if (s === 'a') pair.a = pair.b; pair[pair.a && s === 'a' ? 'b' : s] = null; setup(); };
  }
  const full = pair.a && pair.b, pack = full && pair.a.label.net && pair.b.label.net; if (!pack) equal = true;
  $('choose').hidden = !!full; $('ready').hidden = !full; $('fight').hidden = true; $('duel-title').hidden = false;
  $('duel-title').textContent = full ? 'Kaun kam bura?' : pair.a ? 'Doosra packet chuno' : 'Pehla packet chuno';
  $('sizes').hidden = !pack; $('size-same').setAttribute('aria-pressed', equal); $('size-pack').setAttribute('aria-pressed', !equal);
}
$('size-same').onclick = () => { equal = true; setup(); }; $('size-pack').onclick = () => { equal = false; setup(); };
$('duel-new').onclick = () => { clear(); setup(); }; $('duel-again').onclick = () => fight();
$('duel-next').onclick = () => skip?.();
for (const b of document.querySelectorAll('[data-pick]')) { seat(b, b.dataset.pick); b.onclick = () => add({ label: structuredClone(SAMPLES[b.dataset.pick].label), sample: b.dataset.pick }); }
$('duel-go').onclick = () => fight();

async function fight() {
  leave(); wake(); const me = ++session, gone = () => me !== session;
  const it = Object.fromEntries(['a', 'b'].map(s => { const { label, sample } = pair[s], grams = equal ? 100 : label.net, e = evidence(label, grams); return [s, { label, grams, sample, e, kind: e.kind, clip: voicebox(label, grams, e) }]; }));
  const v = versus(it.a, it.b), kinds = { a: it.a.kind, b: it.b.kind }, twin = kinds.a === kinds.b;
  const clip = (who, text, en) => (who === 'judge' ? it.a.clip('judge', text) : it[who].clip('packet', text, who === 'b' && twin ? 30 : 1, en));
  const own = () => house(v, kinds).map(l => ({ ...l, en: english(l.text) }));
  // Two samples have a ready script. For scanned packets the writers get to work while the judge talks.
  const send = s => ({ label: it[s].label, grams: it[s].grams });
  const script = it.a.sample && it.b.sample ? Promise.resolve(own()) : fetch('/api/duel', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ a: send('a'), b: send('b'), english: lang !== 'hi' }) }).then(r => (r.ok ? r.json() : Promise.reject())).then(d => d.lines.map(l => ({ ...l, en: l.en ?? english(l.text) }))).catch(own);
  script.then(all => { if (!gone()) all.forEach(l => clip(l.who, l.text, l.en)); }); for (const t of [DUEL_OPEN, ...Object.values(ROUND), DUEL_END[v.winner]]) clip('judge', t);
  $('ready').hidden = $('choose').hidden = $('duel-title').hidden = $('drop-a').hidden = $('drop-b').hidden = $('duel-ends').hidden = $('tally').hidden = true; $('fight').hidden = $('duel-next').hidden = false; $('duel-line').textContent = $('duel-who').textContent = '';
  for (const s of ['a', 'b']) side(s).classList.remove('won', 'lost', 'hit', 'lunge');

  const heard = new Set(), met = new Set();
  const speak = async (who, text, en) => {
    if (gone() || heard.has(text)) return; heard.add(text); let next;   // two tied rounds must not repeat a joke
    const skipped = new Promise(r => { next = r; }); skip = next;
    stage.className = 'ring on-' + who; const shown = (await tr(text, en)).text; if (gone()) return;
    $('duel-who').textContent = met.has(who) ? '' : who === 'judge' ? 'Judge Cooker' : (it[who].label.name || 'Packet').toLowerCase(); met.add(who);
    const parts = chunks(shown); $('duel-line').textContent = parts[0];
    const buffer = await Promise.race([clip(who, text, en), skipped]); if (gone()) return;
    if (who !== 'judge') { mood(who, 'lunge'); setTimeout(() => { if (!gone()) mood(who === 'a' ? 'b' : 'a', 'hit'); }, 260); }
    const long = buffer?.duration ? buffer.duration * 1000 : 1400 + shown.length * 55; let at = 0;
    const timers = parts.map(p => { const t = setTimeout(() => { $('duel-line').textContent = p; }, at); at += long * p.length / shown.length; return t; });
    const box = side(who === 'judge' ? 'judge' : who);
    if (buffer?.duration) await Promise.race([say(buffer, box.actor.level, who === 'judge'), skipped]); else if (buffer === null) await Promise.race([wait(long), skipped]);
    timers.forEach(clearTimeout); hush(); box.actor.level(0); await wait(30);
  };
  const board = (a, name, unit, b, worse) => { $('tally').replaceChildren(...[[a, 'a'], [name, 'mid', unit], [b, 'b']].map(([text, cls, small]) => { const n = Object.assign(document.createElement(cls === 'mid' ? 'p' : 'strong'), { textContent: text, className: cls + (worse === cls ? ' worse' : '') }); if (small) n.append(Object.assign(document.createElement('small'), { textContent: small })); return n; })); $('tally').hidden = false; };

  murmur(); await wait(300); gavel(); await speak('judge', DUEL_OPEN);
  const lines = await script; if (gone()) return;
  await speak(lines[0].who, lines[0].text, lines[0].en); await speak(lines[1].who, lines[1].text, lines[1].en);
  for (const [i, r] of v.rounds.entries()) {
    if (gone()) return; gavel(); board(num(r.a), NAMES[r.id], r.id === 'CHEENI' ? 'chammach' : 'gram', num(r.b), { a: 'b', b: 'a' }[r.result]); sting();
    await speak('judge', ROUND[r.id]); if (gone()) return; if ('ab'.includes(r.result)) gasp();
    for (const l of lines.slice(2 + i * 2, 4 + i * 2)) await speak(l.who, l.text, l.en);
  }
  if (gone()) return; murmur(); $('tally').hidden = true; await wait(350); if (gone()) return; gavel();
  const share = w => (w ? `${NAMES[w.id]}` : '?'), won = 'ab'.includes(v.winner);
  board(v.a ? `${v.a.pct}%` : '?', 'Sabse bada jurm', 'din ki limit ka hissa', v.b ? `${v.b.pct}%` : '?', won ? { a: 'b', b: 'a' }[v.winner] : null);
  for (const s of ['a', 'b']) $('tally').querySelector('.' + s).append(Object.assign(document.createElement('small'), { textContent: share(v[s]) }));
  if (won) { side(v.winner).classList.add('won'); side(v.winner === 'a' ? 'b' : 'a').classList.add('lost'); fanfare(); }
  await speak('judge', DUEL_END[v.winner]); await speak(lines[8].who, lines[8].text, lines[8].en); if (gone()) return;
  stage.className = 'ring'; $('duel-next').hidden = true; $('duel-who').textContent = ''; $('duel-line').textContent = won && v[v.winner].pct < 20 ? 'Jeeta!' : won || v.winner === 'draw' ? 'Kam bura matlab achha nahi.' : ''; $('duel-ends').hidden = false; $('duel-again').focus({ preventScroll: true });
}
