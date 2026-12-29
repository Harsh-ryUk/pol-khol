// The app is written in Hinglish. In any other language, ready-made text comes from /lang/xx.json and new lines go through Mayura.
export const LANGS = { hi: 'Hinglish', en: 'English', bn: 'বাংলা', gu: 'ગુજરાતી', kn: 'ಕನ್ನಡ', ml: 'മലയാളം', mr: 'मराठी', od: 'ଓଡ଼ିଆ', pa: 'ਪੰਜਾਬੀ', ta: 'தமிழ்', te: 'తెలుగు' };
const FACE = { bn: 'Baloo Da 2', gu: 'Baloo Bhai 2', kn: 'Baloo Tamma 2', ml: 'Baloo Chettan 2', od: 'Baloo Bhaina 2', pa: 'Baloo Paaji 2', ta: 'Baloo Thambi 2', te: 'Baloo Tammudu 2' };
const NUM = /\d(?:[\d,.]*\d)?/g, KEY = 'polkhol.lang';
// "7 chammach cheeni" and "3 chammach cheeni" share one entry: numbers are lifted out and put back untouched.
export const shape = text => text.replace(NUM, '#');
export const refill = (made, text) => { const n = text.match(NUM) || []; return made.replace(/#(\d)/g, (_, i) => n[i - 1]); };

export let lang = 'hi';
let dict = {}, ENGLISH = {};
const find = text => { const hit = dict[text] ?? dict[shape(text)]; return hit === undefined ? undefined : refill(hit, text); };
export const t = text => (lang === 'hi' ? text : find(text) ?? text);
export const english = text => ENGLISH[text];

// New lines: collected for a moment, then translated together. A line that fails stays in Hinglish.
const told = new Map(); let queue = [];
async function flush() {
  const batch = queue, to = lang; queue = [];
  const texts = await fetch('/api/translate', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ lang: to, items: batch.map(({ en, plain }) => ({ en, plain })) }) }).then(r => (r.ok ? r.json() : Promise.reject())).then(d => d.texts).catch(() => []);
  batch.forEach((b, i) => b.done(texts[i] ? { text: texts[i], lang: to } : { text: b.text, lang: 'hi' }));
}
// Resolves to { text, lang }. `plain` keeps facts formal, so nothing gets lost in slang.
export function tr(text, en, plain = false) {
  if (lang === 'hi') return Promise.resolve({ text, lang });
  const ready = find(text) ?? (lang === 'en' ? en : undefined); if (ready !== undefined) return Promise.resolve({ text: ready, lang });
  if (!en) return Promise.resolve({ text, lang: 'hi' });
  const key = lang + text;
  if (!told.has(key)) told.set(key, new Promise(done => { if (!queue.length) setTimeout(flush, 15); queue.push({ text, en, plain, done }); if (queue.length === 12) flush(); }));
  return told.get(key);
}

/* ---------- the page itself ---------- */
// Every Hinglish text that appears on screen is swapped before it is painted, so the other files need not know about languages.
const src = new WeakMap(), ATTRS = ['aria-label', 'alt'];
function swap(node) {
  if (node.nodeType === 3) {
    const seen = src.get(node), raw = seen && node.data === seen.out ? seen.raw : node.data, word = raw.trim(); if (!word) return;
    const out = raw.replace(word, () => t(word)); src.set(node, { raw, out }); if (node.data !== out) node.data = out;
  } else if (node.nodeType === 1) {
    for (const a of ATTRS) if (node.hasAttribute(a)) { const all = src.get(node) || {}, now = node.getAttribute(a), raw = all[a]?.out === now ? all[a].raw : now, out = t(raw); src.set(node, { ...all, [a]: { raw, out } }); if (now !== out) node.setAttribute(a, out); }
    if (!/^(SCRIPT|STYLE)$/.test(node.tagName) && node.id !== 'lang') node.childNodes.forEach(swap);
  }
}
export async function speakIn(to) {
  if (!LANGS[to]) to = 'hi';
  if (to !== 'hi') try { [dict, { ENGLISH }] = await Promise.all([fetch(`/lang/${to}.json`).then(r => (r.ok ? r.json() : Promise.reject())), import('/english.js')]); } catch { to = 'hi'; }
  lang = to; try { localStorage.setItem(KEY, to); } catch {}
  document.documentElement.lang = to === 'hi' ? 'hi-Latn' : to === 'od' ? 'or' : to;
  const face = FACE[to]; if (face) document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: `https://fonts.googleapis.com/css2?family=${face.replaceAll(' ', '+')}:wght@500;700;800&display=swap` }));
  document.body.style.fontFamily = face ? `"${face}","Baloo 2",system-ui,sans-serif` : '';
  swap(document.body);
}
export function start(menu) {
  menu.append(...Object.entries(LANGS).map(([value, textContent]) => Object.assign(document.createElement('option'), { value, textContent })));
  let first = 'hi'; try { first = localStorage.getItem(KEY); } catch {}
  first ||= Object.keys(LANGS).find(k => k !== 'hi' && k !== 'en' && navigator.language.startsWith(k)) || 'hi';
  new MutationObserver(all => { if (lang !== 'hi') for (const m of all) m.type === 'childList' ? m.addedNodes.forEach(swap) : swap(m.target); }).observe(document.body, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ATTRS });
  menu.onchange = () => speakIn(menu.value);
  return speakIn(first).then(() => { menu.value = lang; });
}
