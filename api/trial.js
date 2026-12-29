import { json, limited, readCase, failure } from '../lib/sarvam.js';
import { evidence, fault, englishFault, unlorded, ORDER } from '../public/court.js';
import { fallback } from '../public/scripts.js';
import { brief, copied } from '../lib/writer.js';
import { contest, GLM, S105 } from '../lib/contest.js';

// 105B copies an example when shown one, so it writes without. `english` also asks for each line in English, which Mayura translates.
export async function POST(req) {
  if (limited(req, 30, 'trial')) return json({ error: 'busy' }, 429);
  const body = await req.json().catch(() => null), c = readCase(body), english = body?.english === true;
  if (!c) return json({ error: 'bad_label' }, 400);
  const e = evidence(c.label, c.grams);
  // Speakers always take turns in the same order, so go by position: writers sometimes mislabel one.
  const read = d => {
    const lines = d.map(([text, en = ''], i) => ({ who: ORDER[i], text: i ? unlorded(text) : text, ...(english && { en: i ? unlorded(en) : en }) }));
    const why = fault(lines, e) || (copied(lines) && 'copied our samples') || (english && lines.map(l => englishFault(l.en, l.text)).find(Boolean));
    if (why) throw new Error(why); return lines;
  };
  const { broke, glm, s105, pick } = await contest([GLM, GLM, GLM, GLM, S105, S105], model => brief(c.label, e, model === GLM[0], english), read,
    { tokens: english ? 4500 : 3000, judge: 'Which Hinglish courtroom comedy script is the funniest, with clear punchlines and correct, natural Hindi?', show: d => d.map(l => `${l.who}: ${l.text}`) });
  // GLM is the better comic, so 105B's scripts are used only when none of GLM's pass.
  const drafts = glm.length ? glm : s105;
  if (!drafts.length) return broke ? failure(broke) : json({ lines: fallback(e), source: 'house' });
  return json({ lines: await pick(drafts), source: 'ai', drafts: drafts.length });
}
