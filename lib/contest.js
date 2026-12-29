import { sarvam } from './sarvam.js';
export const post = (path, body) => sarvam(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
export const GLM = ['glm5.3', { reasoning_effort: 'low' }], S105 = ['sarvam-105b-conversations', {}];

// Writers answer in plain rows, "Hinglish || English". They garble JSON too often, and the turn order already says who speaks.
const SPEAKER = /^[*"\s]*(a|b|[a-z' ]{0,24}\b(defence|lawyer|vakil|karela|gulab|jamun|packet|stomach|pet|gawah|witness|judge|cooker)\b[a-z' ]{0,24})[*\s]*[:–—][*\s]*/i;   // "Vakil Karela: ..." is a label, not something to say
export const rows = text => text.split('\n').map(l => l.replace(/^[\s*"-]*(\d+[.):]\s*)?/, '').replace(SPEAKER, '').trim()).filter(l => /[a-z]{3}/i.test(l)).map(l => l.split('||').map(s => s.trim().replace(/^["“]|["”]$/g, '')));

// Several writers draft at once, code throws out drafts that break a rule, and Prism picks the funniest of the rest.
// `read` turns the writer's rows into a draft or throws. Returns the drafts that passed and pick(), which asks Prism; broke is set when credits ran out or it is too busy.
export async function contest(writers, prompt, read, { tokens, judge, state = {}, show }) {
  const all = await Promise.allSettled(writers.map(async ([model, extra]) => {
    const r = await post('/v2/chat/completions', { model, ...extra, temperature: .9, max_tokens: tokens, messages: [{ role: 'user', content: prompt(model) }] });
    try { return read(rows(r.choices[0].message.content)); } catch (x) { console.warn('draft rejected:', model, x.message); throw x; }
  }));
  const broke = all.map(r => r.reason).find(x => x?.status === 402 || x?.status === 429), from = model => all.filter((r, i) => r.status === 'fulfilled' && writers[i][0] === model).map(r => r.value);
  return { broke, glm: from('glm5.3'), s105: from('sarvam-105b-conversations'), async pick(drafts) {
    if (drafts.length < 2) return drafts[0];
    const ids = ['a', 'b', 'c', 'd', 'e', 'f'].slice(0, drafts.length);
    try {
      const r = await post('/v2/systemone', { model: 'sarvam-prism', state: { ...state, ...Object.fromEntries(ids.map((k, i) => ['draft_' + k, show(drafts[i])])) }, questions: { best: { type: 'choice', instructions: judge, criteria: Object.fromEntries(ids.map(k => [k, `draft_${k} is the funniest and most natural`])) } } });
      return drafts[Math.max(0, ids.indexOf(r.answers.best.choice))];
    } catch (x) { console.warn('prism skipped', x.message); return drafts[0]; }
  } };
}
