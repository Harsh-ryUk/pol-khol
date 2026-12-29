import { json, limited, readCase, failure } from '../lib/sarvam.js';
import { kindOf, englishFault } from '../public/court.js';
import { versus, turns, house, duelFault } from '../public/versus.js';
import { duelBrief, copiedJoke } from '../lib/writer.js';
import { contest, GLM } from '../lib/contest.js';

// Two packets trade insults, round by round. Code decides who wins; the writers only make it funny.
export async function POST(req) {
  if (limited(req, 30, 'duel')) return json({ error: 'busy' }, 429);
  const body = await req.json().catch(() => null), a = readCase(body?.a), b = readCase(body?.b), english = body?.english === true;
  if (!a || !b) return json({ error: 'bad_label' }, 400);
  const v = versus(a, b), order = turns(v);
  const read = d => {
    const lines = d.map(([text, en = ''], i) => ({ who: order[i], text, ...(english && { en }) }));
    const why = duelFault(lines, v) || (lines.some(l => copiedJoke(l.text)) && 'old joke') || (english && lines.map(l => englishFault(l.en, l.text)).find(Boolean));
    if (why) throw new Error(why); return lines;
  };
  const { broke, glm, pick } = await contest([GLM, GLM, GLM], () => duelBrief(a.label, b.label, v, order, english), read,
    { tokens: english ? 4500 : 3000, judge: 'Which Hinglish roast battle between two food packets is the funniest, with every reply answering the line before it?', show: d => d.map(l => `${l.who}: ${l.text}`) });
  if (!glm.length) return broke ? failure(broke) : json({ lines: house(v, { a: kindOf(a.label), b: kindOf(b.label) }), source: 'house' });
  return json({ lines: await pick(glm), source: 'ai', drafts: glm.length });
}
