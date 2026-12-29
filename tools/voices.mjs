// Records the clips that never change (sample trials and the judge's lines) into public/voices, so they are instant and free.
import { mkdir, writeFile, readdir, rm } from 'node:fs/promises';
import { evidence, fill, voice, clipKey, ruling, OPENING, OVERRULED, CALL, ASK_OPEN, SAZA_OPEN, SAZA_DONE } from '../public/court.js';
import { hindi } from '../lib/hindi.js';
import { versus, house, DUEL_OPEN, ROUND, DUEL_END } from '../public/versus.js';
import { SAMPLES, STALLS, taunts, tauntBeat } from '../public/scripts.js';
const dir = new URL('../public/voices/', import.meta.url), cap = s => s.replace(/(^|[.!?]\s+)([a-z])/g, (_, a, b) => a + b.toUpperCase()), jobs = new Map();
const add = (v, text) => jobs.set(clipKey(v, text), [v, text]);
const judge = voice('judge', 'other', { charges: [] }, 0);
for (const text of [OPENING, OVERRULED, CALL, ASK_OPEN, SAZA_OPEN, SAZA_DONE, ...['CHEENI', 'NAMAK', 'FAT', 'TRANS'].map(id => ruling({ verdict: 'guilty', charges: [{ id }] })), ruling({ verdict: 'clean' }), ruling({ verdict: 'unclear' }), DUEL_OPEN, ...Object.values(ROUND), ...Object.values(DUEL_END)]) add(judge, text);
for (const s of Object.values(SAMPLES)) { const e = evidence(s.label, s.label.net); s.lines.forEach((l, i) => add(voice(l.who, e.kind, e, i + 1), cap(fill(l.text, e.tokens)))); STALLS.forEach(t => add(voice('packet', e.kind, e, 3), t)); taunts(e.kind).forEach((t, i) => add(voice('packet', e.kind, e, tauntBeat(i)), t)); }
for (const a of Object.values(SAMPLES)) for (const b of Object.values(SAMPLES)) for (const equal of [true, false]) {
  const it = { a, b }, grams = s => (equal ? 100 : it[s].label.net), e = { a: evidence(a.label, grams('a')), b: evidence(b.label, grams('b')) }, kinds = { a: e.a.kind, b: e.b.kind };
  for (const l of house(versus({ label: a.label, grams: grams('a') }, { label: b.label, grams: grams('b') }), kinds)) add(voice('packet', e[l.who].kind, e[l.who], l.who === 'b' && a === b ? 30 : 1), l.text);
}
if (process.env.COUNT) { console.log(jobs.size, 'clips wanted'); process.exit(); }
await mkdir(dir, { recursive: true });
const have = new Set(await readdir(dir));
for (const f of have) if (f.endsWith('.mp3') && !jobs.has(f.slice(0, -4))) await rm(new URL(f, dir));
await Promise.all([...jobs].filter(([k]) => !have.has(k + '.mp3')).map(async ([k, [v, text]]) => {
  const said = await hindi(text); if (process.env.SHOW) console.log(text + '\n   ' + said);
  const r = await fetch('https://api.sarvam.ai/text-to-speech', { method: 'POST', headers: { 'api-subscription-key': process.env.SARVAM_API_KEY, 'content-type': 'application/json' }, body: JSON.stringify({ text: said, language_code: 'hi-IN', model: 'bulbul:v4-flash', output_audio_codec: 'mp3', speech_sample_rate: 24000, ...v }) });
  if (!r.ok) throw new Error(`${r.status} ${text}: ${(await r.text()).slice(0, 200)}`);
  await writeFile(new URL(k + '.mp3', dir), Buffer.from((await r.json()).audios[0], 'base64'));
}));
await writeFile(new URL('list.json', dir), JSON.stringify([...jobs.keys()]));
console.log(jobs.size, 'clips ready');
