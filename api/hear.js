import { json, sarvam, limited, failure } from '../lib/sarvam.js';

// Speech to text for one short question, in whatever Indian language it was asked.
export async function POST(req) {
  if (limited(req, 60, 'hear')) return json({ error: 'busy' }, 429);
  const type = (req.headers.get('content-type') || '').split(';')[0];
  if (!/^audio\/(webm|mp4|ogg|wav|mpeg|aac|x-m4a)$/.test(type) || Number(req.headers.get('content-length')) > 2_000_000) return json({ error: 'bad_audio' }, 400);
  const bytes = await req.arrayBuffer();
  if (bytes.byteLength < 800 || bytes.byteLength > 2_000_000) return json({ text: '' });
  try {
    const form = new FormData();
    form.set('file', new Blob([bytes], { type }), 'question.' + ({ 'audio/mpeg': 'mp3', 'audio/x-m4a': 'm4a' }[type] || type.split('/')[1]));
    form.set('model', 'saaras:v4'); form.set('language_code', 'unknown'); form.set('mode', new URL(req.url).searchParams.has('own') ? 'transcribe' : 'translit'); // own script, or Roman letters for Hinglish
    const r = await sarvam('/speech-to-text', { method: 'POST', body: form });
    return json({ text: String(r.transcript || '').trim().slice(0, 240), language: r.language_code || null });
  } catch (e) { return failure(e); }
}
