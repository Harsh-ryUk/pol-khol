import { cleanLabel } from '../public/label.js';

const BASE = 'https://api.sarvam.ai';

export const json = (body, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } });

export async function sarvam(path, init = {}) {
  const r = await fetch(BASE + path, { ...init, headers: { 'api-subscription-key': process.env.SARVAM_API_KEY, ...init.headers }, signal: AbortSignal.timeout(25000) });
  if (!r.ok) {
    console.error('sarvam', path, r.status, (await r.text()).slice(0, 300));
    throw Object.assign(new Error('sarvam ' + r.status), { status: r.status });
  }
  return r.json();
}

// ponytail: counts live in one server instance's memory, so the cap is loose across instances. Use a shared store if credits get abused.
const hits = new Map();
export function limited(req, max = 40, what = 'read', windowMs = 600000) {
  const ip = what + (req.headers.get('x-forwarded-for') || 'local').split(',')[0].trim(), now = Date.now();
  if (hits.size > 5000) hits.clear();
  const recent = (hits.get(ip) || []).filter(t => now - t < windowMs);
  recent.push(now); hits.set(ip, recent);
  return recent.length > max;
}

// Reads { image: "data:image/jpeg;base64,..." } and returns the data URL, or null.
export async function readImage(req) {
  if (Number(req.headers.get('content-length')) > 4_000_000) return null;
  const body = await req.json().catch(() => null), img = body?.image;
  return typeof img === 'string' && img.length < 4_000_000 && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(img) ? img : null;
}

// Checks a label sent back by the page as strictly as one from the reader.
export function readCase(body) {
  const l = body?.label, grams = Number(body?.grams);
  const label = l && cleanLabel({ ...l.values, basis: l.basis, name: l.name, ingredients: l.ingredients, net_quantity: l.net, serving_size: l.serving });
  return label && grams > 0 && grams <= 5000 ? { label, grams } : null;
}

export function failure(e) {
  if (e.status === 402) return json({ error: 'credits' }, 503);
  if (e.status === 429) return json({ error: 'busy' }, 429);
  return json({ error: 'reader' }, 502);
}
