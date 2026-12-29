import { sarvam } from './sarvam.js';
export const TONGUES = ['bn', 'gu', 'kn', 'ml', 'mr', 'od', 'pa', 'ta', 'te'];
const known = new Map(), nums = s => (s.match(/\d(?:[\d,.]*\d)?/g) || []).map(n => n.replace(/,/g, '')).sort().join(' ');
const call = body => sarvam('/translate', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ model: 'mayura:v1', numerals_format: 'international', speaker_gender: 'Male', ...body }) });
const safe = (en, out) => !!out && nums(out) === nums(en) && !/#/.test(out) && out.length < en.length * 3 + 40;
const SEP = ' ### ', ROOM = 900;   // Mayura keeps ### in place, so a whole scene fits in one call (it takes 1,000 characters) and later lines keep the context. Facts go one by one, so two of them can never be mixed up

// English to an Indian language, line by line. Facts are formal, jokes are colloquial. A line whose numbers changed is thrown away and comes back as null.
export async function into(lang, items) {
  const id = i => lang + !!i.plain + i.en, take = (i, out) => { if (safe(i.en, out)) { if (known.size > 800) known.clear(); known.set(id(i), out); return true; } console.warn('translation refused', lang, '|', i.en, '|', out); };
  const send = async (group, plain, other) => {
    const out = (await call({ input: group.map(i => i.en).join(SEP), source_language_code: 'en-IN', target_language_code: lang + '-IN', mode: plain !== !!other ? 'formal' : 'classic-colloquial' })).translated_text?.split('###').map(s => s.trim()) || [];
    return out.length === group.length ? group.filter((i, n) => !take(i, out[n])) : group;
  };
  for (const plain of [true, false]) {
    const groups = []; for (const i of items) if (!!i.plain === plain && !known.has(id(i))) { const g = groups.at(-1); !plain && g && g.map(x => x.en).join(SEP).length + i.en.length + SEP.length < ROOM ? g.push(i) : groups.push([i]); }
    for (const g of groups) {
      let left; try { left = await send(g, plain); } catch (e) { if (!items.some(i => known.has(id(i)))) throw e; console.warn('mayura', e.message); continue; }
      for (const i of left) await send([i], plain, true).catch(() => {});   // what failed gets one more try, alone and in the other style
    }
  }
  return items.map(i => known.get(id(i)) ?? null);
}
// What the user said, in English, whatever language it was in.
export const toEnglish = async text => (await call({ input: text, source_language_code: 'auto', target_language_code: 'en-IN', mode: 'formal' })).translated_text?.trim() || text;
