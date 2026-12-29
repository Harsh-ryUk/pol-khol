import { json, limited, failure } from '../lib/sarvam.js';
import { into, TONGUES } from '../lib/mayura.js';

// Translates a few courtroom lines at once. A line that could not be translated safely comes back as null.
export async function POST(req) {
  if (limited(req, 60, 'translate')) return json({ error: 'busy' }, 429);
  const body = await req.json().catch(() => null), items = body?.items;
  if (!TONGUES.includes(body?.lang) || !Array.isArray(items) || !items.length || items.length > 12 || items.some(i => typeof i?.en !== 'string' || !i.en.trim() || i.en.length > 360)) return json({ error: 'bad_text' }, 400);
  try { return json({ texts: await into(body.lang, items.map(i => ({ en: i.en.trim(), plain: i.plain === true }))) }); } catch (e) { return failure(e); }
}
