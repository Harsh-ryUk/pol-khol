import { json, limited, readCase, failure } from '../lib/sarvam.js';
import { evidence, truth, quipFault, englishFault, certain, TOPICS } from '../public/court.js';
import { QUIPS, PLEAS } from '../public/scripts.js';
import { ENGLISH } from '../public/english.js';
import { quipBrief, copiedJoke } from '../lib/writer.js';
import { contest, post, GLM, S105 } from '../lib/contest.js';
import { toEnglish } from '../lib/mayura.js';

// The packet answers with a joke; Prism picks the best of four. The facts come from truth(), never from the AI.
export async function POST(req) {
  if (limited(req, 60, 'ask')) return json({ error: 'busy' }, 429);
  const body = await req.json().catch(() => null), c = readCase(body), said = typeof body?.said === 'string' ? body.said.trim().slice(0, 240) : '', saza = body?.saza === true, english = body?.english === true;
  if (!c || !said) return json({ error: 'bad_question' }, 400);
  const e = evidence(c.label, c.grams), words = english ? await toEnglish(said).catch(() => said) : said, known = saza ? null : certain(said) || certain(words);
  const facts = topic => ({ topic, fact: truth(topic, c.label, c.grams, e), ...(english && { fact_en: truth(topic, c.label, c.grams, e, true) }) }), say = (text, en) => ({ reply: text, ...(english && { reply_en: en || ENGLISH[text] }) });
  // Nobody jokes about someone's illness.
  if (known === 'illness') return json({ ...say(QUIPS.illness), ...facts(known) });
  const read = d => {
    const [text, en = ''] = d[0] || [], why = quipFault(text) || (copiedJoke(text) && 'old joke') || (english && englishFault(en, text));
    if (why) throw new Error(`${why} | ${text.slice(0, 120)}`); return { text, en };
  };
  const sort = saza || known ? known : post('/v2/systemone', { model: 'sarvam-prism', state: { product: c.label.name, question: words }, questions: { topic: { type: 'choice', instructions: 'What is the user asking about this packaged food? The question may be in Hinglish or English.', criteria: TOPICS } } })
    .then(r => (r.answers.topic.confidence >= .3 ? r.answers.topic.choice : 'other'));
  const [topic, race] = await Promise.allSettled([sort, contest([GLM, GLM, S105, S105], model => quipBrief(c.label, e, words, saza, model === GLM[0], english), read,
    { tokens: 1500, state: { user_said: words }, judge: 'Which reply is the funniest, makes sense, and clearly responds to what the user said?', show: d => d.text })]);
  const broke = race.value?.broke || ([402, 429].includes(topic.reason?.status) && topic.reason);
  if (broke) return failure(broke);
  const t = topic.value || 'other';
  if (t === 'illness') return json({ ...say(QUIPS.illness), ...facts(t) });
  const good = race.value ? [...race.value.glm, ...race.value.s105] : [], best = good.length ? await race.value.pick(good) : { text: saza ? PLEAS[said.length % PLEAS.length] : QUIPS[t] };
  return json({ ...say(best.text, best.en), ...(!saza && facts(t)) });
}
