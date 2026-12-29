import assert from 'node:assert/strict';
import { cleanLabel, amounts, spoons, dayShare, level, impossible, disagreements } from './public/label.js';
const biscuit = cleanLabel({ basis: '100g', name: 'Golu', net_quantity: '60 g', serving_size: 20, energy_kcal: 482, total_sugars_g: 35, added_sugars_g: 32.5, total_fat_g: 17.8, saturated_fat_g: 8.2, trans_fat_g: '<0.1', sodium_mg: '1,310' });
const a = amounts(biscuit, 60);
assert.equal(biscuit.net, 60); assert.equal(biscuit.values.sodium_mg, 1310); assert.equal(biscuit.values.trans_fat_g, 0.1);
assert.equal(a.sugar_g, 19.5); assert.equal(spoons(a.sugar_g), 5); assert.equal(dayShare('sugar_g', a.sugar_g), 78); assert.equal(level(78), 'very-high');
assert.equal(Math.round(a.energy_kcal), 289);
// missing is unknown, not zero
const partial = amounts(cleanLabel({ basis: '100g', energy_kj: 418.4, salt_g: 1 }), 50);
assert.equal(partial.sugar_g, null); assert.equal(spoons(null), null); assert.equal(level(null), 'unknown');
assert.equal(Math.round(partial.energy_kcal), 50); assert.equal(partial.sodium_mg, 200);
// per-serving labels scale by serving size, and are unknown without one
assert.equal(amounts(cleanLabel({ basis: 'serving', serving_size: 25, energy_kcal: 100, total_sugars_g: 5 }), 50).sugar_g, 10);
assert.equal(amounts(cleanLabel({ basis: 'serving', energy_kcal: 100, total_sugars_g: 5 }), 50).sugar_g, null);
assert.equal(cleanLabel({ basis: null }), null); assert.equal(cleanLabel(null), null); assert.equal(cleanLabel({ basis: '100g', energy_kcal: 5 }), null);
assert.deepEqual(impossible(cleanLabel({ basis: '100g', total_sugars_g: 3, added_sugars_g: 30 })).sort(), ['added_sugars_g', 'total_sugars_g']);
// second reader: same row must hold the same number
const doc = 'Net Qty: 60 g\nServing size: 20 g (3 biscuits)\n<table><tr><td>Energy (kcal)</td><td>482</td></tr><tr><td>Total Sugars</td><td>35.0</td></tr><tr><td>Added Sugars</td><td>32.5</td></tr><tr><td>Total Fat</td><td>17.8</td></tr><tr><td>Saturated Fat</td><td>8.2</td></tr><tr><td>Trans Fat</td><td>0.1</td></tr><tr><td>Sodium (mg)</td><td>1,310</td></tr></table>';
assert.deepEqual(disagreements(biscuit, doc), []);
assert.deepEqual(disagreements(biscuit, doc.replace('32.5', '3.25')), ['added_sugars_g']);
assert.deepEqual(disagreements({ ...biscuit, net: 50 }, doc), ['net']);
assert.deepEqual(disagreements(biscuit, doc.replace('Net Qty: 60 g', 'MRP Rs 60')), ['net']);
assert.deepEqual(disagreements(biscuit, doc.replace('Net Qty: 60 g', 'NET QUANTITY\n60 g')), []);
assert.deepEqual(impossible({ ...biscuit, serving: 80 }).sort(), ['net', 'serving']);
console.log('label maths ok');

import { CAST, evidence, acceptable, fill, ruling, voice, clipKey, kindOf, ORDER } from './public/court.js';
import { SAMPLES, fallback } from './public/scripts.js';
const E = Object.fromEntries(Object.entries(SAMPLES).map(([k, s]) => [k, evidence(s.label, s.label.net)]));
assert.deepEqual(E.biscuit.charges.map(c => [c.id, c.pct]), [['CHEENI', 78], ['FAT', 22]]); assert.equal(E.biscuit.tokens.CHEENI, '5 chammach cheeni');
assert.deepEqual(E.chips.charges.map(c => c.id), ['FAT', 'NAMAK']); assert.deepEqual(E.cola.charges.map(c => c.id), ['CHEENI']);
for (const [k, s] of Object.entries(SAMPLES)) { assert.equal(E[k].kind, k); s.lines.forEach((l, i) => { assert.equal(l.who, ORDER[i]); assert.doesNotMatch(fill(l.text, E[k].tokens), /undefined|[{}]/); }); }
const clean = evidence(cleanLabel({ basis: '100g', name: 'Makhana', energy_kcal: 350, total_sugars_g: 1, saturated_fat_g: 1, sodium_mg: 100 }), 30);
const vague = evidence(cleanLabel({ basis: '100g', name: 'X', energy_kcal: 350, total_fat_g: 1 }), 30);
assert.equal(clean.verdict, 'clean'); assert.equal(vague.verdict, 'unclear');
for (const e of [...Object.values(E), clean, vague]) { assert.ok(acceptable(fallback(e), e)); assert.ok(ruling(e)); fallback(e).forEach(l => assert.doesNotMatch(fill(l.text, e.tokens), /undefined|[{}]/)); }
// machine scripts may not invent numbers, tokens, order or insults
const ok = fallback(E.biscuit), swap = (i, text) => ok.map((l, n) => (n === i ? { ...l, text } : l));
for (const bad of [swap(0, 'Mujhme sirf 2 gram cheeni hai my lord!'), swap(0, 'Mujhme bas paanch chammach cheeni hai!'), swap(3, 'Aur yeh {ZEHER} kya hai my lord?'), swap(3, 'Aur yeh {TRANSFAT kya hai my lord?'), swap(1, 'Objection my lord, yeh jhooth hai!'), swap(8, 'Khane wala hi mota hai my lord!'), swap(8, 'Main toh Maggi ka bhai hoon my lord!'), swap(3, 'Chaar biscuit khaaye aur {FAT} andar my lord!'), swap(8, 'Main diabetes ka agent hoon my lord!'), swap(7, 'Yeh toh peene layak bhi nahi, {FAT} hai!'), swap(8, 'Main boring hoon par healthy hoon!'), swap(3, 'Label par cheeni ka sabse pehle naam hai!'), ok.slice(1), [...ok].reverse(), null]) assert.equal(acceptable(bad, E.biscuit), false);
const sweet = voice('packet', 'biscuit', E.biscuit, 1), plain = voice('packet', 'biscuit', clean, 1), villain = voice('packet', 'biscuit', { charges: [{ id: 'TRANS', level: 'high' }] }, 1);
assert.ok(sweet.pace > plain.pace && villain.pitch < plain.pitch && villain.pace < plain.pace);
for (const k of Object.keys(CAST)) if (!['judge', 'lawyer', 'defence', 'stomach'].includes(k)) for (const beat of [1, 3, 9]) { const v = voice('packet', k, { charges: [{ id: 'CHEENI', level: 'very-high' }, { id: 'NAMAK', level: 'very-high' }] }, beat); assert.ok(v.pace <= 1.7 && v.pace >= 1, k); }
for (const s of Object.values(SAMPLES)) for (const l of s.lines) assert.ok(l.text.split(' ').length <= 17, l.text); assert.notEqual(clipKey(sweet, 'a'), clipKey(plain, 'a'));
assert.equal(kindOf({ name: 'Mango Fruit Drink' }), 'juice'); assert.equal(kindOf({ name: null }), 'other');
const { copied } = await import('./lib/writer.js');
assert.equal(copied(SAMPLES.biscuit.lines), true); assert.equal(copied(ok), false);
console.log('court rules ok');

import { WORKOUTS, minutesFor, burn, bmi, plan, readMe, bmiNote, ADVICE } from './public/saza.js';
import { taunts } from './public/scripts.js';
assert.equal(minutesFor(289, 4.8, 65), 56); assert.equal(minutesFor(289, 8.5, 65), 31); assert.equal(minutesFor(289, 4.5, 65), 59); assert.equal(Math.round(burn(6, 65, 5)), 33);
assert.ok(minutesFor(289, 4.8, 90) < minutesFor(289, 4.8, 50)); assert.equal(bmi(65, 170), 22.5);
assert.deepEqual(readMe({ kg: '65', cm: '5.6', minor: 'yes' }), { kg: 65, cm: null, minor: false }); assert.equal(readMe('x'), null); assert.equal(readMe({ kg: 6500 }).kg, null);
assert.equal(plan({ kg: 45, cm: 170 }, 289).count, false); // underweight: never told to burn it off
const kid = plan({ kg: 50, cm: 150, minor: true }, 289); assert.equal(kid.count, false); assert.equal(kid.bmi, null);
assert.deepEqual([plan(readMe({}), 289).kg, plan(readMe({}), 289).assumed, plan(readMe({}), 289).count, plan(readMe({}), null).count], [65, true, true, false]);
for (const [v, re] of [[18.4, /kam maana/], [22.9, /aam range/], [23, /thoda zyada/], [25, /25 se upar/]]) assert.match(bmiNote(v), re);
for (const w of Object.values(WORKOUTS)) { assert.equal(w.moves.length, 5); assert.equal(w.list.length, 3); }
for (const k of ['biscuit', 'chips', 'cola', 'juice', 'noodles', 'chocolate', 'namkeen', 'other']) assert.equal(taunts(k).length, 6);
for (const id of ['CHEENI', 'NAMAK', 'FAT', 'TRANS']) assert.ok(ADVICE[id]);
console.log('saza maths ok');

import { truth, TOPICS, quipFault, certain } from './public/court.js';
import { QUIPS, PLEAS, STALLS, JOKES } from './public/scripts.js';
const { biscuit: B, cola: C } = SAMPLES;
for (const [lab, e, g] of [[B.label, E.biscuit, 60], [C.label, E.cola, 600], [cleanLabel({ basis: '100g', name: 'Makhana', energy_kcal: 350, total_sugars_g: 1, saturated_fat_g: 1, sodium_mg: 100 }), clean, 30], [cleanLabel({ basis: '100g', name: 'X', energy_kcal: 350, total_fat_g: 1 }), vague, 30]])
  for (const t of Object.keys(TOPICS)) { const s = truth(t, lab, g, e); assert.doesNotMatch(s, /undefined|null|NaN|[{}]/, t); assert.ok(s.length <= 320, t); }
assert.match(truth('sugar', B.label, 60, E.biscuit), /5 chammach cheeni.*78 percent/); assert.match(truth('kids', B.label, 60, E.biscuit), /^Roz nahi/); assert.match(truth('fat', C.label, 600, E.cola), /number nahi mila/);
assert.match(truth('contents', B.label, 60, E.biscuit), /Refined wheat flour, Sugar, Edible vegetable oil, Invert sugar syrup/); assert.match(truth('illness', B.label, 60, E.biscuit), /doctor/);
for (const q of [...Object.values(QUIPS), ...PLEAS, ...STALLS]) assert.equal(quipFault(q, E.biscuit), '', q);
for (const q of ['Main bilkul healthy hoon ji, tension mat lo!', 'Mujhme bas 2 gram cheeni hai my lord!', 'Roz khao mujhe, koi baat nahi ji!', 'BP ka tension mat lo, main hoon na!', 'ok', null]) assert.notEqual(quipFault(q, E.biscuit), '');
for (const [q, t] of [['Kya bachchon ko roz de sakte hain?', 'kids'], ['bacche kha sakte hai kya', 'kids'], ['Papa ko diabetes hai', 'illness'], ['Mujhe BP hai', 'illness'], ['Meri beti ko allergy hai', 'illness'], ['Isme cheeni kitni hai', null], ['Kya tum healthy ho', null]]) assert.equal(certain(q), t, q);
const { aloud } = await import('./public/court.js'), C2 = await import('./public/court.js');
for (const t of [C2.OPENING, C2.OVERRULED, C2.CALL, C2.ASK_OPEN, C2.SAZA_OPEN, C2.SAZA_DONE, ...Object.values(E).map(ruling), ruling(clean), ruling(vague), ruling({ verdict: 'guilty', charges: [{ id: 'TRANS' }] }), ruling({ verdict: 'guilty', charges: [{ id: 'NAMAK' }] })]) assert.match(aloud(t), /[\u0900-\u097f]/, t); // the judge always reads Hindi script
const { proper } = await import('./lib/hindi.js');
assert.ok(proper('Jhooth! Woh cheeni meri nahi hai.', 'झूठ! वो चीनी मेरी नहीं है।')); for (const bad of ['Jhooth! Woh', 'ज़रूर, यह रही आपकी पंक्ति जो आपने माँगी थी और इसमें बहुत सारे नए शब्द हैं', 'झूठ', '']) assert.equal(proper('Jhooth! Woh cheeni meri nahi hai.', bad), false);
const { SPOKEN } = await import('./lib/spoken.js'), up = t => t.replace(/(^|[.!?]\s+)([a-z])/g, (_, a, b) => a + b.toUpperCase());
// every fixed line has its hand-checked Hindi
for (const t of [...Object.entries(SAMPLES).flatMap(([k, s]) => s.lines.map(l => up(fill(l.text, E[k].tokens)))), ...Object.keys(JOKES).flatMap(taunts), ...STALLS, ...Object.values(QUIPS), ...PLEAS]) assert.match(SPOKEN[t] || '', /^[^A-Za-z]+$/, t);
console.log('questions ok');

import { versus, turns, house, duelFault, BANTER, DUEL_OPEN, DUEL_END, ROUND } from './public/versus.js';
const V = (a, b, pack) => versus({ label: SAMPLES[a].label, grams: pack ? SAMPLES[a].label.net : 100 }, { label: SAMPLES[b].label, grams: pack ? SAMPLES[b].label.net : 100 });
assert.equal(V('cola', 'biscuit').winner, 'a'); assert.equal(V('cola', 'biscuit', true).winner, 'b');   // a sip against a whole bottle
assert.deepEqual([V('cola', 'biscuit', true).a, V('cola', 'biscuit', true).b], [{ id: 'CHEENI', pct: 254 }, { id: 'CHEENI', pct: 78 }]);
assert.equal(V('chips', 'chips').winner, 'draw'); assert.equal(V('biscuit', 'chips').winner, 'b'); assert.equal(V('chips', 'biscuit').winner, 'a');
const half = l => ({ label: cleanLabel({ basis: '100g', name: 'X', energy_kcal: 300, ...l }), grams: 100 }), ok1 = half({ total_sugars_g: 5, sodium_mg: 100, saturated_fat_g: 1 });
assert.equal(versus(half({ total_sugars_g: 1 }), ok1).winner, 'unclear'); assert.equal(versus(half({ total_sugars_g: 40 }), ok1).winner, 'b');   // a half-empty label never wins, but can lose
for (const a of Object.keys(SAMPLES)) for (const b of Object.keys(SAMPLES)) for (const pack of [true, false]) { const v = V(a, b, pack), h = house(v, { a, b }); assert.equal(duelFault(h, v), ''); assert.equal(h.length, 9); assert.deepEqual(h.map(l => l.who), turns(v)); }
for (const t of [...BANTER, DUEL_OPEN, ...Object.values(DUEL_END), ...Object.values(ROUND)]) { assert.match(SPOKEN[t] || '', /^[^A-Za-z]+$/, t); assert.ok(t.length < 90, t); }
const lie = house(V('chips', 'biscuit'), { a: 'chips', b: 'biscuit' }); lie[3] = { ...lie[3], text: 'Meri list mein toh cheeni ka naam hi nahi hai!' }; assert.match(duelFault(lie, V('chips', 'biscuit')), /label claim/);
console.log('match rules ok');

import { shape, refill } from './public/lang.js';
import { ENGLISH } from './public/english.js';
import { englishFault } from './public/court.js';
import { readdir, readFile } from 'node:fs/promises';
assert.equal(refill('#2 mein #1', '5 chammach, 1,310 mg'), '1,310 mein 5'); assert.equal(shape('5 chammach cheeni'), '# chammach cheeni');
assert.equal(truth('kids', B.label, 60, E.biscuit, true), "Not every day! It has 5 teaspoons of sugar, which is 78 percent of an adult's daily limit. The limit for children is even lower.");
for (const [lab, e, g] of [[B.label, E.biscuit, 60], [C.label, E.cola, 600], [B.label, vague, 30]]) for (const t of Object.keys(TOPICS)) assert.doesNotMatch(truth(t, lab, g, e, true), /undefined|null|NaN|[{}]|cheeni|namak|limit ka/, t);
assert.equal(certain('Can my daughter have it daily?'), 'kids'); assert.equal(certain('I have high blood pressure'), 'illness');
assert.equal(englishFault('We found {CHEENI} here!', '{CHEENI} nikli hai!'), ''); for (const bad of ['We found sugar here!', 'We found {CHEENI} and {FAT} here!', 'We found 5 {CHEENI} here!']) assert.notEqual(englishFault(bad, '{CHEENI} nikli hai!'), '');
// every fixed line has English, and every language file has every text with its numbers in place
for (const t of [...Object.values(SAMPLES).flatMap(s => s.lines.map(l => l.text)), ...[...Object.values(E), clean, vague].flatMap(e => fallback(e).map(l => l.text)), ...Object.keys(JOKES).flatMap(taunts), ...STALLS, ...Object.values(QUIPS), ...PLEAS, ...BANTER, ...Object.values(DUEL_END), ...Object.values(ROUND), DUEL_OPEN]) assert.ok(ENGLISH[t], t);
const base = JSON.parse(await readFile('public/lang/en.json', 'utf8')), slots = t => (t.match(/#\d/g) || []).sort().join();
for (const f of await readdir('public/lang')) { const d = JSON.parse(await readFile('public/lang/' + f, 'utf8')); for (const [k, v] of Object.entries(base)) { assert.ok(d[k], f + ' has no: ' + k); assert.equal(slots(d[k]), slots(v), f + ' ' + k); } }
const { LANGS } = await import('./public/lang.js'); assert.deepEqual(Object.keys(LANGS).filter(k => k !== 'hi').sort(), (await readdir('public/lang')).map(f => f.slice(0, -5)).sort());   // the menu offers exactly the languages that exist
console.log('languages ok');

const { rows } = await import('./lib/contest.js');
assert.deepEqual(rows('1. defence: "Kya baat hai!" || What a thing!\n\nb: Accha? || Really?\n---'), [['Kya baat hai!', 'What a thing!'], ['Accha?', 'Really?']]);
assert.deepEqual(rows('Vakil Karela: Pakda gaya!\n**Vakil Gulab Jamun** — Mera client masoom hai!\nLabel bolta hai: sab saaf!').map(x => x[0]), ['Pakda gaya!', 'Mera client masoom hai!', 'Label bolta hai: sab saaf!']);
assert.equal(C2.unlorded('Chamak ke peeche {FAT} hai, my lord!'), 'Chamak ke peeche {FAT} hai!'); assert.equal(C2.unlorded('My lord, yeh jhooth hai!'), 'Yeh jhooth hai!');
assert.match(C2.fault(swap(3, 'Main Vakil Karela hoon, sach bolta hoon!'), E.biscuit), /own name/);
console.log('writer rows ok');

import { outline } from './public/toon.js';
// a red tub on a striped table, a blank wall, and a tub with a bite-coloured patch at its foot
const W = 120, H = 150, shot = f => { const d = new Uint8ClampedArray(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) d.set([...f(x, y), 255], (y * W + x) * 4); return d; };
const table = (x, y) => (x % 9 < 4 ? [150, 120, 90] : [170, 140, 105]), tub = (x, y) => x > 25 && x < 95 && y > 30 && y < 125;
const seen = m => { let hit = 0, all = 0, stray = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const t = tub(x, y), on = m[y * W + x]; if (t) { all++; hit += on; } else stray += on; } return [hit / all, stray / all]; };
let [got, stray] = seen(outline(shot((x, y) => (tub(x, y) ? (y % 20 < 6 ? [240, 240, 235] : [200, 30, 25]) : table(x, y))), W, H)); assert.ok(got > .93 && stray < .08, 'tub ' + got + ' ' + stray);
[got] = seen(outline(shot((x, y) => (tub(x, y) && !(y > 98 && x > 40 && x < 80) ? [30, 120, 60] : table(x, y))), W, H)); assert.ok(got > .93, 'bite ' + got);
assert.equal(outline(shot(() => [128, 128, 128]), W, H)?.length ?? null, outline(shot(() => [128, 128, 128]), W, H) ? W * H : null);   // a blank photo never crashes
console.log('photo toon ok');

import { headline } from './public/court.js';
import { usual } from './public/label.js';
// the headline is the packet's worst item, not always sugar
assert.deepEqual(headline(SAMPLES.chips.label, 52), { id: 'FAT', text: '7.6 g saturated fat', share: 'Din ki limit ka 35%' }); assert.equal(headline(SAMPLES.biscuit.label, 60).text, '5 chammach cheeni'); assert.equal(headline(SAMPLES.cola.label, 600).id, 'CHEENI');
assert.equal(headline(cleanLabel({ basis: '100g', energy_kcal: 300, total_sugars_g: 1, sodium_mg: 2000, saturated_fat_g: 1 }), 50).text, '2.5 g namak'); assert.equal(headline(cleanLabel({ basis: '100g', energy_kcal: 350, total_sugars_g: 1, saturated_fat_g: 1, sodium_mg: 100 }), 30).text, 'Sab limit ke andar'); assert.equal(headline(cleanLabel({ basis: '100g', energy_kcal: 350, total_fat_g: 1 }), 30).text, 'Poore number nahi likhe');
for (const k of ['7.6 g saturated fat', '2.5 g namak', '0.5 g trans fat', 'Sab limit ke andar', 'Din ki limit ka 35%']) assert.ok(base[shape(k)], k);
assert.deepEqual([usual({ net: 60, serving: 20 }), usual({ net: 400, serving: 30 }), usual({ net: 200, serving: null }), usual({ net: 600, serving: 200, basis: '100ml' }), usual({ net: 1000, serving: null, basis: '100ml' }), usual({ net: null, serving: null })], [60, 30, 50, 600, 200, 100]);
console.log('headline ok');
