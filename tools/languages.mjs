// Makes public/lang/xx.json: every fixed text in one language. English is ours, the rest is Mayura, and every number is checked.
// node --env-file=$HOME/.sarvam.env tools/languages.mjs ta te   (keeps what is already there; delete an entry to redo it)
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { shape } from '../public/lang.js';
import { ENGLISH } from '../public/english.js';
import { evidence, fill } from '../public/court.js';
import { SAMPLES, JOKES, QUIPS, STALLS, PLEAS, taunts, fallback } from '../public/scripts.js';
import { BANTER } from '../public/versus.js';
import { into } from '../lib/mayura.js';
import { FIXES } from './fixes.mjs';

const cap = s => s.replace(/(^|[.!?]\s+)([a-z])/g, (_, a, b) => a + b.toUpperCase()), NUM = /\d(?:[\d,.]*\d)?/g, bare = n => n.replace(/,/g, '');
const jokes = new Set([...Object.values(SAMPLES).flatMap(s => s.lines.map(l => l.text)), ...['guilty', 'clean'].flatMap(verdict => fallback({ verdict, charges: verdict === 'clean' ? [] : [{ id: 'CHEENI' }] }).map(l => l.text)), ...Object.values(QUIPS), ...STALLS, ...PLEAS, ...Object.keys(JOKES).flatMap(taunts), ...BANTER]);
const jobs = Object.entries(ENGLISH).filter(([k]) => !k.includes('{')).map(([k, en]) => [k, en, jokes.has(k)]);
for (const s of Object.values(SAMPLES)) { const e = evidence(s.label, s.label.net); for (const l of s.lines) if (l.text.includes('{')) jobs.push([cap(fill(l.text, e.tokens)), cap(fill(ENGLISH[l.text], e.en)), true]); }

// Numbers become #1, #2 in the order of the Hinglish text. Returns null when the two texts do not hold the same numbers.
export function lift(source, made) {
  if (/\bek gram\b/i.test(source)) return made;   // says "one gram" in words, so there is nothing to lift
  const from = (source.match(NUM) || []).map(bare); let left = [...from];
  const out = made.replace(NUM, n => { const i = from.indexOf(bare(n)); left = left.filter(x => x !== bare(n)); return i < 0 ? '#?' : '#' + (i + 1); });
  return left.length || out.includes('#?') ? null : out;
}
const dir = new URL('../public/lang/', import.meta.url); await mkdir(dir, { recursive: true });
for (const lang of process.argv.slice(2)) {
  const file = new URL(lang + '.json', dir), old = lang === 'en' ? {} : JSON.parse(await readFile(file, 'utf8').catch(() => '{}')), dict = {}, todo = [];
  for (const [k, en, joke] of jobs) {
    const key = k.startsWith('1 ') ? k : shape(k), fix = FIXES[lang]?.[k] ?? (lang === 'en' ? en : undefined);
    if (fix !== undefined) { dict[key] = lift(k, fix); if (dict[key] === null) throw new Error(`numbers differ: ${lang} ${k} = ${fix}`); }
    else if (old[key] !== undefined) dict[key] = old[key]; else todo.push({ k, key, en, plain: !joke });
  }
  // Mayura allows 60 calls a minute, so go in small groups, one after another.
  const missing = [];
  for (const plain of [true, false]) { const same = todo.filter(j => j.plain === plain); for (let i = 0; i < same.length; i += 8) {
    const group = same.slice(i, i + 8), made = await into(lang, group).catch(() => []); await new Promise(r => setTimeout(r, 1300));
    group.forEach((j, n) => { const done = made[n] && lift(j.k, made[n]); if (done) dict[j.key] = done; else missing.push(j.k); });
  } }
  if (missing.length) console.log('MISSING', lang, missing.length, '|', missing.slice(0, 12).join(' | '), '- run again');
  await writeFile(file, JSON.stringify(Object.fromEntries(Object.entries(dict).sort()), null, 1)); console.log(lang, Object.keys(dict).length, 'texts,', todo.length, 'new');
}
