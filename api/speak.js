import { json, sarvam, limited, readCase, failure } from '../lib/sarvam.js';
import { hindi } from '../lib/hindi.js';
import { TONGUES } from '../lib/mayura.js';
import { evidence, voice } from '../public/court.js';

// Speaks one line in the voice this character has for this label. The same cast speaks every language.
export async function POST(req) {
  if (limited(req, 200, 'speak')) return json({ error: 'busy' }, 429);
  const body = await req.json().catch(() => null), c = readCase(body), text = body?.text, who = body?.who, beat = Number(body?.beat), lang = [...TONGUES, 'en'].includes(body?.lang) ? body.lang : 'hi';
  if (!c || typeof text !== 'string' || !text.trim() || text.length > 480 || !['judge', 'lawyer', 'defence', 'stomach', 'packet'].includes(who)) return json({ error: 'bad_line' }, 400);
  try {
    const e = evidence(c.label, c.grams);
    const { audios } = await sarvam('/text-to-speech', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: lang === 'hi' ? await hindi(text) : text, language_code: lang + '-IN', model: 'bulbul:v4-flash', output_audio_codec: 'mp3', speech_sample_rate: 24000, ...voice(who, e.kind, e, beat) }) });
    return new Response(Buffer.from(audios[0], 'base64'), { headers: { 'content-type': 'audio/mpeg', 'cache-control': 'no-store' } });
  } catch (x) { return failure(x); }
}
