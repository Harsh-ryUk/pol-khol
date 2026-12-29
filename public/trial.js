import { voicebox } from '/voices.js';
import { canRecord, record } from '/mic.js';
import { evidence, fill, ruling, OPENING, OVERRULED, CALL, ASK_OPEN, SAZA_OPEN, SAZA_DONE, NAMES, LAST } from '/court.js';
import { SAMPLES, PLEAS, STALLS, fallback } from '/scripts.js';
import { amounts, spoons } from '/label.js';
import { tr, t, english, lang } from '/lang.js';
import { wanted, show as frame } from '/poster.js';
import { enter } from '/room.js';
import { lookOf } from '/toon.js';
import { wake, gavel, sting, stamp, fanfare, gasp, murmur, say, hush } from '/sound.js';
const $ = id => document.getElementById(id), wait = ms => new Promise(r => setTimeout(r, ms));
const post = (path, body) => fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
let session = 0, skip = null, close = null, mic = null;

export function leave() { session++; hush(); skip?.(); mic?.drop(); close?.(null); }

const caption = t => { $('line').textContent = t; };
const QUESTIONS = ['Kya bachchon ko roz de sakte hain?', 'Isme cheeni kitni hai?', 'Tum kis cheez se bane ho?', 'Kya tum healthy ho?'];
const SENTENCES = ['Ek mahine tak almari ke upar band!', 'Sabke saamne apna label zor se padho!', 'Chai ke paas jaana mana hai!'];

// Asked for as soon as the numbers are confirmed, so the script is ready when the court opens. Used once, so a replay gets new jokes.
let draft = null;
export function prepare(label, grams, ahead) {
  const key = JSON.stringify([label, grams, lang]), mine = draft?.key === key ? draft.lines : post('/api/trial', { label, grams, english: lang !== 'hi' }).then(r => (r.ok ? r.json() : Promise.reject())).then(d => d.lines);
  draft = ahead ? { key, lines: mine } : null; mine.catch(() => {}); return mine;
}

export async function trial(label, grams, sample) {
  mic?.drop(); close?.(null);
  const me = ++session, e = evidence(label, grams), brief = { label, grams }, gone = () => me !== session;
  wake(); hush();
  const clip = voicebox(label, grams, e);
  const court = $('court'); court.className = ''; $('verdict').hidden = $('ends').hidden = $('floor').hidden = $('exhibit').hidden = true; $('next').hidden = false;
  $('shout').hidden = true; caption(''); $('who').textContent = '';
  const { cast, look, shock, ready } = await enter(court.querySelector('.stage'), lookOf(label));
  if (gone()) return;

  // Gives the user the floor and waits for words, spoken, tapped or typed. Resolves to null when they pass.
  const floor = (picks, pass, prompt) => new Promise(done => {
    const form = $('floor'), button = $('talk'), idle = () => { button.className = ''; button.disabled = false; };
    const over = said => { if (close !== over) return; close = null; mic?.drop(); mic = null; form.hidden = true; court.classList.remove('asking'); if (!gone()) $('next').hidden = false; done(said); };
    close?.(null); close = over; look('packet', 'defence'); $('who').textContent = ''; $('exhibit').hidden = $('next').hidden = true; form.hidden = false; court.classList.add('asking'); $('typed').value = ''; form.querySelector('.write').hidden = true; $('write').hidden = false; caption(prompt); idle(); button.hidden = !canRecord();
    $('write').onclick = () => { form.querySelector('.write').hidden = false; $('write').hidden = true; $('typed').focus(); };
    $('picks').replaceChildren(...picks.slice(0, 2).map(t => Object.assign(document.createElement('button'), { type: 'button', textContent: t, onclick: () => over(t) })));
    $('pass').textContent = pass; $('pass').onclick = () => over(null);
    form.onsubmit = ev => { ev.preventDefault(); const t = $('typed').value.trim(); if (t) over(t); };
    button.onclick = async () => {
      if (mic) return mic.stop();
      wake(); button.disabled = true;
      let mine; try { mine = mic = await record(v => button.style.setProperty('--v', v)); } catch { idle(); button.hidden = true; caption('Mic nahi khula. Likh do.'); $('write').click(); return; }
      if (close !== over) { mine.drop(); mic = null; return; }
      button.disabled = false; button.className = 'on'; caption('Sun raha hoon…');
      const blob = await mine.done; if (close !== over) return; mic = null;
      button.className = ''; button.disabled = true; caption('Samajh raha hoon…');
      const heard = blob ? await fetch('/api/hear' + (lang === 'hi' ? '' : '?own'), { method: 'POST', headers: { 'content-type': blob.type }, body: blob }).then(r => (r.ok ? r.json() : Promise.reject())).catch(() => null) : { text: '' };
      if (close !== over) return;
      if (heard?.text) return over(heard.text);
      idle(); caption(heard ? 'Kuch sunai nahi diya. Zor se bolo.' : 'Samajh nahi aaya. Phir se bolo.');
    };
  });
  const reply = (said, saza) => post('/api/ask', { ...brief, said, saza, english: lang !== 'hi' }).then(r => (r.ok ? r.json() : Promise.reject())).catch(() => null);
  const mine = said => { look('packet', 'defence'); $('who').textContent = 'Aap'; caption(`"${t(said)}"`); };

  const questions = async () => {
    murmur(); await speak('judge', ASK_OPEN);
    for (let i = 0; i < 3 && !gone(); i++) {
      const said = await floor(QUESTIONS.filter(q => !asked.has(q)), 'Faisla sunao', i ? 'Aur koi sawaal?' : 'Packet se poochho');
      if (!said || gone()) return;
      asked.add(said); mine(said); const answer = reply(said, false); await wait(700); $('line').className = '';
      await speak('packet', STALLS[i], 3);
      const a = await answer;
      if (!a) { await speak('lawyer', 'My lord, adalat ka phone kat gaya! Yeh sawaal phir se poochhiye.'); continue; }
      clip('lawyer', a.fact, 0, a.fact_en, true); await speak('packet', a.reply, 1, '', a.reply_en); await speak('lawyer', a.fact, 0, '', a.fact_en, true);
    }
  };
  const punishment = async () => {
    await speak('judge', SAZA_OPEN);
    const said = await floor(SENTENCES, 'Maaf kiya', 'Kya saza doge?');
    if (!said || gone()) return;
    mine(said); const plea = reply(said, true); await wait(700); $('line').className = '';
    const p = await Promise.race([plea, wait(9000)]); await speak('packet', p?.reply || PLEAS[said.length % PLEAS.length], LAST, '', p?.reply_en);
    if (gone()) return;
    gavel(); await speak('judge', SAZA_DONE);
    punished = said;
  };
  // The big figures on screen and on the poster. In Hinglish they read exactly as spoken.
  const a = amounts(label, grams), n1 = x => x.toLocaleString('en-IN', { maximumFractionDigits: 1 }), figures = lang === 'hi' ? e.tokens : {
    CHEENI: t(`${n1(spoons(a.sugar_g) ?? 0)} chammach cheeni`), NAMAK: t(`${n1((a.sodium_mg ?? 0) / 400)} g namak`), FAT: t(`${n1(a.saturated_fat_g ?? 0)} g saturated fat`), TRANS: t(`${n1(a.trans_fat_g ?? 0)} g trans fat`), LIMIT: t(`Din ki limit ka ${e.charges[0]?.pct}%`), CALORIES: t(`${Math.round(a.energy_kcal ?? 0)} calories`) };
  const asked = new Set(), met = new Set(), cuts = [], name = (label.name || 'Packet').toLowerCase().replace(/\b[a-z]/g, c => c.toUpperCase()); let punished = '';

  const speak = async (who, text, beat, exhibit, en, plain) => {
    if (gone()) return; const shown = (await tr(text, en, plain)).text; if (gone()) return;
    $('who').textContent = met.has(who) ? '' : NAMES[who] || name; met.add(who);   // introduced once, then only the dialogue $('shout').hidden = true; look(who);
    $('exhibit').hidden = !exhibit; if (exhibit) { $('exhibit').textContent = exhibit; sting(); }
    const parts = chunks(shown); caption(parts[0]);
    let next; const skipped = new Promise(r => { next = r; }); skip = next;
    const buffer = await Promise.race([clip(who, text, beat, en, plain), skipped]);
    if (gone()) return;
    if (text.startsWith('Objection!') && who !== 'judge') { $('shout').textContent = 'OBJECTION!'; $('shout').hidden = false; sting(); setTimeout(() => { $('shout').hidden = true; }, 900); }
    // On a big reveal, cut to the accused and the shocked gallery while the lawyer is still talking.
    if (exhibit) cuts.push(setTimeout(() => { if (gone()) return; gasp(); shock(1700); look(); }, 1500), setTimeout(() => { if (!gone()) look('packet', 'defence'); }, 2600));
    const long = buffer?.duration ? buffer.duration * 1000 : 1400 + shown.length * 55; let at = 0; // no voice: leave time to read
    const timers = parts.map(p => { const t = setTimeout(() => caption(p), at); at += long * p.length / shown.length; return t; });
    if (buffer?.duration) { if (await Promise.race([say(buffer, cast[who].level, who === 'judge'), skipped]) === false) $('mute').hidden = false; }
    else if (buffer === null) { $('mute').hidden = false; await Promise.race([wait(long), skipped]); }
    timers.concat(cuts.splice(0)).forEach(clearTimeout); hush(); cast[who].level(0); await wait(30);
  };

  const bang = () => { gavel(); court.classList.remove('bang'); void court.offsetWidth; court.classList.add('bang'); };
  // The judge talks while the writers work, so nobody watches a spinner.
  const script = sample && grams === label.net ? Promise.resolve(SAMPLES[sample].lines)
    : prepare(label, grams).catch(() => fallback(e));
  const lines = script.then(all => all.map((l, i) => ({ ...l, beat: i + 1, spoken: cap(fill(l.text, e.tokens)), en: cap(fill(l.en ?? english(l.text) ?? '', e.en)), exhibit: l.who === 'lawyer' ? cap((l.text.match(/\{([A-Z]+)\}/g) || []).map(b => figures[b.slice(1, -1)] || '').join(', ')) : '' })));
  lines.then(all => { if (!gone()) all.forEach(l => clip(l.who, l.spoken, l.beat, l.en)); });
  const end = ruling(e); clip('judge', end); STALLS.forEach(t => clip('packet', t, 3));
  for (const t of [OVERRULED, CALL]) clip('judge', t);
  $('mute').hidden = true; look(); murmur(); await Promise.race([ready, wait(2500)]); await wait(250);
  if (gone()) return; bang(); await speak('judge', OPENING);
  for (const l of await lines) {
    if (gone()) return;
    if (l.beat === 6) { bang(); await speak('judge', OVERRULED); await speak('judge', CALL); }   // rules on the objection, then calls the witness
    await speak(l.who, l.spoken, l.beat, l.exhibit, l.en);
  }
  if (gone()) return;
  await questions();
  if (gone()) return;
  $('exhibit').hidden = true; look(); murmur(); await wait(450); if (gone()) return; bang();
  await speak('judge', end);
  if (gone()) return;
  const v = $('verdict'); v.className = e.verdict; v.textContent = t({ guilty: 'DOSHI', clean: 'BARI', unclear: 'SABOOT ADHOORA' }[e.verdict]); v.style.fontSize = ''; v.hidden = false; for (let s = parseFloat(getComputedStyle(v).fontSize); v.scrollWidth > v.clientWidth && s > 26; ) v.style.fontSize = (s -= 4) + 'px'; look('packet', 'defence'); shock(2200);
  e.verdict === 'clean' ? fanfare() : stamp();
  await wait(1000); if (gone()) return;
  if (e.verdict === 'guilty') await punishment();
  if (gone()) return;
  look('packet', 'defence'); $('who').textContent = punished ? 'Saza' : ''; caption(punished ? t(punished) : '');
  const facts = e.verdict === 'guilty' ? [cap(figures[e.charges[0].id] || figures.LIMIT), t(`Din ki limit ka ${e.charges[0].pct}%`)] : [t(e.verdict === 'clean' ? 'Koi bada ilzaam saabit nahi hua' : 'Poore number nahi likhe')];
  $('wanted').onclick = () => frame(wanted({ kind: e.kind, verdict: e.verdict, facts, saza: punished && t(punished) }), 'WANTED poster');
  $('next').hidden = true; $('ends').hidden = false; $('yours').focus({ preventScroll: true });
}
const cap = s => s.replace(/(^|[.!?]\s+)([a-z])/g, (_, a, b) => a + b.toUpperCase());
// Splits a line into captions of about two short rows, at natural pauses.
export function chunks(text, max = 58) {
  return text.split(/(?<=[.!?।])\s+/).flatMap(s => { const out = []; while (s.length > max) { const m = s.length < max * 1.6 ? Math.ceil(s.length / 2) + 6 : max, c = s.lastIndexOf(', ', max), k = c > 18 ? c + 1 : s.lastIndexOf(' ', m); /* near the middle, so no word is left alone */ out.push(s.slice(0, k).trim()); s = s.slice(k).trim(); } return [...out, s]; })
    .reduce((a, p) => { if (a.length && a.at(-1).length + p.length < max - 14) a[a.length - 1] += ' ' + p; else a.push(p); return a; }, []);
}
$('next').onclick = () => skip?.();
