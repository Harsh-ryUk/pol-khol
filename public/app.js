import { SAMPLES } from '/scripts.js';
import { trial, leave, prepare } from '/trial.js';
import { sentence, stop } from '/workout.js';
import * as arena from '/duel.js';
import { start } from '/lang.js';
import { setup as posters } from '/poster.js';
import { seat } from '/actors.js';
import { lookOf, wear } from '/toon.js';
import { headline } from '/court.js';
import { wake as wakeAudio, beep, fanfare } from '/sound.js';
import { FIELDS, amounts, spoons, dayShare, level, impossible, disagreements, usual } from '/label.js';
const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const show = id => { for (const s of ['home', 'scan', 'result', 'court', 'saza', 'duel']) $(s).hidden = s !== id; scrollTo(0, 0); };
const NAMES = { net: 'Poora packet (g ya ml)', serving: '1 serving (g ya ml)', energy_kcal: 'Energy (kcal)', energy_kj: 'Energy (kJ)', total_sugars_g: 'Total sugar (g)', added_sugars_g: 'Added sugar (g)', total_fat_g: 'Total fat (g)', saturated_fat_g: 'Saturated fat (g)', trans_fat_g: 'Trans fat (g)', sodium_mg: 'Sodium (mg)', salt_g: 'Salt (g)' };
const ERRORS = { busy: 'Bahut bheed hai. Ek minute baad try karo.', credits: 'Aaj ki dukaan band hai. Sample try karo.', bad_image: 'Yeh photo nahi chali. Doosri photo lo.', reader: 'Label padhne mein dikkat hui. Phir se try karo.', offline: 'Internet nahi mil raha. Connection check karo.' };

/* ---------- camera ---------- */
let posing = false;  // true while photographing the front of the packet for its toon
let rivals = false;   // true while picking packets for a match
let stream, timer, busy = false, misses = 0, run = 0;
const probe = el('canvas', { width: 320, height: 320 }), pctx = probe.getContext('2d', { willReadFrequently: true });
let said = ''; const hint = t => { if (said !== t || !$('hint').textContent) $('hint').textContent = said = t; };

async function openCamera(pose) {
  posing = pose === true; $('pose-pick').hidden = !posing; $('scan').classList.toggle('pose', posing);
  wakeAudio(); show('scan'); $('still').hidden = true; $('scan').classList.remove('busy', 'got'); hint('Camera khul raha hai…'); misses = 0;
  const mine = ++run;
  try {
    const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } });
    if (mine !== run) return s.getTracks().forEach(t => t.stop());
    stream = s; $('cam').srcObject = s; await $('cam').play(); if (posing) { $('snap').hidden = false; hint('Packet ka chehra box mein laao'); } else watch();
  } catch { if (mine === run) { stopCamera(); hint('Camera nahi khula. Photo chuno.'); $('snap').hidden = true; } }
}
function stopCamera() { clearInterval(timer); stream?.getTracks().forEach(t => t.stop()); stream = null; $('cam').srcObject = null; }

// The phone decides when the picture is sharp and still, so the beep needs no network.
function watch() {
  let last = null, good = 0; const from = Date.now(); clearInterval(timer); $('snap').hidden = false;
  hint('Label box mein laao');
  timer = setInterval(() => {
    const v = $('cam'); if (busy || !v.videoWidth) return;
    const N = 320, side = Math.min(v.videoWidth, v.videoHeight) * .6;
    pctx.drawImage(v, (v.videoWidth - side) / 2, (v.videoHeight - side) / 2, side, side, 0, 0, N, N);
    const d = pctx.getImageData(0, 0, N, N).data, g = new Float32Array(N * N);
    for (let i = 0; i < g.length; i++) g[i] = d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11;
    let sum = 0, sq = 0, n = 0, move = 0;
    for (let y = 1; y < N - 1; y += 2) for (let x = 1; x < N - 1; x += 2) { const i = y * N + x, l = 4 * g[i] - g[i - 1] - g[i + 1] - g[i - N] - g[i + N]; sum += l; sq += l * l; n++; if (last) move += Math.abs(g[i] - last[i]); }
    const sharp = sq / n - (sum / n) ** 2; move = last ? move / n : 99; last = g;
    good = sharp > SHARP && move < STILL ? good + 1 : 0;
    // After three misses stop scanning by itself, so a camera left on does not spend credits.
    if (misses >= 3) return hint('Label nahi mila. Button dabao');
    if (good >= 3 && Date.now() - from > 700) return capture();
    hint(move >= STILL ? 'Haath sthir rakho' : sharp <= SHARP ? 'Thoda paas laao' : 'Bas, ruko…');
  }, 160);
}
const SHARP = 90, STILL = 9;

function shrink(src, w, h) {
  const k = Math.min(1, 1500 / Math.max(w, h)), c = el('canvas', { width: Math.round(w * k), height: Math.round(h * k) });
  c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', .85);
}
function capture() { const v = $('cam'); if (!busy && v.videoWidth) { clearInterval(timer); read(shrink(v, v.videoWidth, v.videoHeight), true); } }

/* ---------- reading ---------- */
async function ask(path, image) {
  let r; try { r = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ image }) }); } catch { throw 'offline'; }
  const d = await r.json().catch(() => ({ error: 'reader' }));
  if (!r.ok) throw d.error || 'reader';
  return d;
}
async function read(image, live) {
  const mine = ++run; busy = true; beep();
  show('scan'); $('scan').classList.add('busy', 'got'); setTimeout(() => $('scan').classList.remove('got'), 180);
  $('still').src = image; $('still').hidden = false; hint('Padh raha hoon…');
  let label, error;
  try { ({ label } = await ask('/api/scan', image)); } catch (e) { error = e; }
  busy = false; if (mine !== run) return;
  if (label) { stopCamera(); return open(label, ask('/api/verify', image).then(d => d.text, () => null)); }
  misses++; $('scan').classList.remove('busy');
  const msg = error ? ERRORS[error] || ERRORS.reader : 'Packet ka pichla hissa dikhao';
  hint(msg);
  if (live && stream) setTimeout(() => { if (mine === run && !busy) { $('still').hidden = true; watch(); } }, 2200);
  else $('snap').hidden = true;
}
async function readFile(blob) {
  wakeAudio();
  try { const b = await createImageBitmap(blob, { imageOrientation: 'from-image' }); read(shrink(b, b.width, b.height), false); }
  catch { show('scan'); $('snap').hidden = true; $('still').hidden = true; hint(ERRORS.bad_image); }
}

/* ---------- receipt ---------- */
let sample = null, label, unsure = new Set(), doubts = [], grams = 0; // unsure: the two readers differ. doubts: those plus impossible values.
const recheck = () => { doubts = [...new Set([...unsure, ...impossible(label)])]; };
const fmt = (x, d = 1) => x.toLocaleString('en-IN', { maximumFractionDigits: d });
const TIDY = n => (n || 'Yeh packet').toLowerCase();

function open(l, second, which = null) {
  label = l; sample = which; $('trial').disabled = $('mine').disabled = $('rival').disabled = true; $('more').hidden = rivals; $('trial').textContent = 'Check ho raha hai…'; dress(); unsure = new Set(); doubts = [];
  $('name').textContent = TIDY(l.name);
  grams = usual(l); $('grams').value = grams; $('unit').textContent = l.basis === '100ml' ? 'ml' : 'g';
  $('fix').open = false; drawAmount(); drawFields(); draw(); show('result'); $('big').focus({ preventScroll: true });
  status('', '');
  second.then(t => {
    if (label !== l) return;   // a newer packet is open; taking a toon photo meanwhile is fine
    if (sample) return settle();
    if (t === null) { ready(); return status('warn', 'Number packet se mila lo.'); }
    unsure = new Set(disagreements(label, t)); recheck(); 
    // Never total up a pack weight the second reader could not confirm.
    if (doubts.includes('net')) { grams = (!doubts.includes('serving') && label.serving) || 100; $('grams').value = grams; }
    settle(); drawFields(); drawAmount(); draw(); if (!doubts.length && !rivals) prepare(label, grams, true);
  });
}
const get = f => (f === 'net' || f === 'serving' ? label[f] : label.values[f]);
const set = (f, v) => { if (f === 'net' || f === 'serving') label[f] = v; else label.values[f] = v; };
const status = (c, t) => { $('check').className = c; $('check').textContent = t; };
// No one goes to trial on numbers the two readers disagree about.
const ready = () => { $('trial').disabled = !(grams > 0); $('mine').disabled = $('trial').disabled || !!doubts.length; $('rival').disabled = $('mine').disabled; $('more').hidden = rivals; $('trial').textContent = doubts.length ? 'Number theek karo' : rivals ? 'Muqable mein bhejo' : 'Adalat le chalo'; };
function settle() {
  ready();
  if (!doubts.length) return status('good', '✓ Number do baar check hue');
  status('warn', 'Neeche laal number packet se mila lo.'); $('fix').open = true;
}
function drawAmount() {
  const u = $('unit').textContent, opts = [];
  if (label.serving && label.serving !== label.net && !doubts.includes('serving')) opts.push(['1 serving', label.serving]);
  if (label.net && !doubts.includes('net')) opts.push(...(label.serving === label.net / 2 && opts.length ? [] : [['Aadha', label.net / 2]]), ['Poora', label.net]);   // one serving can already be half the pack
  if (!opts.some(o => o[1] === grams) && grams > 0) opts.unshift([`${fmt(grams)} ${u}`, grams]);   // the amount in use is always one of the buttons
  $('chips').replaceChildren(...opts.map(([t, g]) => { const b = el('button', { type: 'button', textContent: t, title: `${fmt(g)} ${u}`, onclick() { grams = g; $('grams').value = g; drawAmount(); draw(); } }); b.setAttribute('aria-pressed', g === grams); return b; }));
}
function drawFields() {
  $('basis').textContent = { '100g': 'Packet par har 100 g mein', '100ml': 'Packet par har 100 ml mein', serving: 'Packet par har serving mein' }[label.basis];
  $('fields').replaceChildren(...['net', 'serving', ...FIELDS].filter(f => get(f) !== null || !['energy_kj', 'salt_g'].includes(f)).map(f => {
    const i = el('input', { type: 'number', min: 0, step: 'any', inputMode: 'decimal', value: get(f) ?? '', placeholder: '–' });
    i.onchange = () => { set(f, i.value === '' || !(+i.value >= 0) ? null : +i.value); if (f === 'net' && label.net) { grams = usual(label); $('grams').value = grams; } unsure.delete(f); recheck(); settle(); drawFields(); drawAmount(); draw(); };
    const row = el('label', { className: 'field' + (doubts.includes(f) ? ' bad' : '') }, NAMES[f], i);
    if (doubts.includes(f)) {
      row.append(el('em', { textContent: 'Pakka yahi likha hai?' }));
      if (unsure.has(f) && !impossible(label).includes(f)) row.append(el('button', { type: 'button', textContent: 'Haan, yahi likha hai', onclick(ev) { ev.preventDefault(); unsure.delete(f); recheck(); if (f === 'net') { grams = usual(label); $('grams').value = grams; } settle(); drawFields(); drawAmount(); draw(); } }));
    }
    return row;
  }));
}
function draw() {
  const a = amounts(label, grams), top = headline(label, grams), s = top.id === 'CHEENI' ? spoons(a.sugar_g) : 0, n = Math.min(30, Math.floor(s));
  $('big').textContent = top.text; $('share').textContent = top.share; $('share').hidden = !top.share;
  // ponytail: draws at most 30 spoons, the number above stays exact.
  $('spoons').hidden = !s; $('spoons').replaceChildren(...Array.from({ length: n + (s % 1 ? 1 : 0) }, (_, i) => { const p = el('img', { src: '/cast/spoon.webp', alt: '', className: i === n ? 'half' : '' }); p.style.setProperty('--i', i); return p; }));
  $('spoons').style.setProperty('--w', n > 12 ? '52px' : n > 6 ? '66px' : n > 3 ? '84px' : '104px');
  const stat = (name, value, key, x) => { const lv = key ? level(dayShare(key, x)) : 'info'; return el('div', { className: 'stat ' + lv }, el('dt', { textContent: name }), el('dd', { textContent: value }), el('small', { textContent: { ok: 'Theek', high: 'Zyada', 'very-high': 'Bahut zyada', unknown: 'Nahi likha' }[lv] || 'kcal' })); };
  const say = (x, d) => (x === null ? '?' : `${fmt(x, d)} g`), salt = a.sodium_mg === null ? null : a.sodium_mg / 400, trans = ['high', 'very-high'].includes(level(dayShare('trans_fat_g', a.trans_fat_g)));
  // The headline has the worst item, so the cards show the others.
  const cards = [['CHEENI', 'Cheeni', say(a.sugar_g), 'sugar_g', a.sugar_g], ['NAMAK', 'Namak', say(salt), 'sodium_mg', a.sodium_mg], ['FAT', 'Sat. fat', say(a.saturated_fat_g), 'saturated_fat_g', a.saturated_fat_g], ...(trans ? [['TRANS', 'Trans fat', say(a.trans_fat_g), 'trans_fat_g', a.trans_fat_g]] : [])].filter(c => c[0] !== top.id);
  $('rows').replaceChildren(stat('Calories', a.energy_kcal === null ? '?' : fmt(a.energy_kcal, 0)), ...cards.map(c => stat(...c.slice(1)))); $('rows').classList.toggle('four', cards.length > 2);
}

/* ---------- buttons ---------- */
$('start').onclick = $('bail-again').onclick = $('duel-scan').onclick = () => openCamera();
$('snap').onclick = () => (posing ? pose($('cam')) : capture());
for (const b of document.querySelectorAll('[data-sample]')) seat(b, b.dataset.sample);
const back = () => (rivals ? (show('duel'), arena.setup()) : show('home'));
$('home-again').onclick = () => { run++; back(); };
$('close').onclick = () => { run++; busy = false; stopCamera(); posing ? show('result') : back(); };
$('file').onchange = $('duel-file').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) readFile(f); };
// Samples were read and checked ahead of time, so trying them is instant and costs nothing.
for (const b of document.querySelectorAll('[data-sample]')) b.onclick = () => {
  const mine = ++run, k = b.dataset.sample; wakeAudio(); beep(); show('scan'); $('scan').classList.add('busy'); $('still').src = `/samples/${k}_photo.jpg`; $('still').hidden = false; hint('Padh raha hoon…');
  setTimeout(() => { if (mine === run) open(structuredClone(SAMPLES[k].label), Promise.resolve(''), k); }, 1100);
};
$('grams').oninput = () => { const g = parseFloat($('grams').value); grams = g >= 0 && g <= 5000 ? g : 0; if (!$('trial').disabled || g > 0) ready(); drawAmount(); draw(); };
$('trial').onclick = () => { if (doubts.length) { $('fix').open = true; return $('fix').scrollIntoView({ block: 'center' }); } if (rivals) return toRing({ label, sample }); show('court'); trial(label, grams, sample); };
$('replay').onclick = () => trial(label, grams, sample);
$('mine').onclick = $('yours').onclick = () => { leave(); show('saza'); sentence(label, grams); };
$('exit').onclick = $('back').onclick = $('saza-back').onclick = () => { leave(); stop(); show('result'); };

/* ---------- a toon of the real packet ---------- */
function dress() { seat($('hero'), lookOf(label)); $('pose').hidden = !!sample; $('pose').textContent = lookOf(label).startsWith('toon') ? 'Toon badlo' : 'Isi packet ka toon banao'; }
$('pose').onclick = () => { run++; openCamera(true); };
// The frame on screen shows only part of the camera picture, so work out which part, with a little background around it.
function framed(v) {
  const f = document.querySelector('.frame').getBoundingClientRect(), b = v.getBoundingClientRect(), k = Math.max(b.width / v.videoWidth, b.height / v.videoHeight), pad = .09;
  const X = (f.left - b.left - b.width / 2) / k + v.videoWidth / 2, Y = (f.top - b.top - b.height / 2) / k + v.videoHeight / 2, W = f.width / k, H = f.height / k;
  const x = Math.max(0, X - W * pad), y = Math.max(0, Y - H * pad); return [x, y, Math.min(v.videoWidth, X + W * (1 + pad)) - x, Math.min(v.videoHeight, Y + H * (1 + pad)) - y];
}
async function pose(from) {
  if (busy) return; const live = from === $('cam'), w = live ? from.videoWidth : from.width, h = live ? from.videoHeight : from.height; if (!w) return;
  const [x, y, W, H] = live ? framed(from) : [0, 0, w, h], k = Math.min(1, 1000 / Math.max(W, H)), c = el('canvas', { width: Math.round(W * k), height: Math.round(H * k) }); c.getContext('2d').drawImage(from, x, y, W, H, 0, 0, c.width, c.height);
  const mine = ++run; busy = true; beep(); $('still').src = c.toDataURL('image/jpeg', .8); $('still').hidden = false; $('scan').classList.add('busy', 'got'); setTimeout(() => $('scan').classList.remove('got'), 180); hint('Toon ban raha hai…'); stopCamera();
  await new Promise(r => setTimeout(r, 60));   // let the message appear before the phone gets busy
  try { await wear(label, c); } catch { busy = false; if (mine === run) hint(ERRORS.bad_image); return; }
  busy = false; if (mine !== run) return; dress(); show('result'); fanfare();
}
$('pose-file').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (f) try { pose(await createImageBitmap(f, { imageOrientation: 'from-image' })); } catch { hint(ERRORS.bad_image); } };

/* ---------- packet vs packet ---------- */
function toRing(item) { rivals = true; wakeAudio(); show('duel'); item ? arena.add(item) : arena.setup(); $('duel-title').focus({ preventScroll: true }); }
$('versus').onclick = () => { arena.clear(); toRing(); };
$('rival').onclick = () => { arena.clear(); toRing({ label, sample }); };
$('duel-exit').onclick = () => { arena.leave(); rivals = false; show('home'); };

posters(); start($('lang'));
