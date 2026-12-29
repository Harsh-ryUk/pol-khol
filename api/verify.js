import { json, sarvam, limited, readImage, failure } from '../lib/sarvam.js';

const DONE = ['completed', 'partially_completed', 'failed', 'rejected'];

// Second opinion from Document AI: returns the text it read, so the page can compare numbers.
export async function POST(req) {
  if (limited(req)) return json({ error: 'busy' }, 429);
  const image = await readImage(req);
  if (!image) return json({ error: 'bad_image' }, 400);
  try {
    const type = image.slice(5, image.indexOf(';')), form = new FormData();
    form.set('file', new Blob([Buffer.from(image.split(',')[1], 'base64')], { type }), 'label.' + type.split('/')[1]);
    form.set('language', 'en-IN'); form.set('output_format', 'json');
    const { job_id } = await sarvam('/doc-ai/v1/job/parse', { method: 'POST', body: form });
    for (const end = Date.now() + 25000; Date.now() < end; await new Promise(r => setTimeout(r, 700))) {
      const { status } = await sarvam(`/doc-ai/v1/job/${job_id}/status`);
      if (!DONE.includes(status)) continue;
      if (!status.includes('completed')) break;
      const d = await sarvam(`/doc-ai/v1/job/${job_id}/results`);
      return json({ text: d.documents.flatMap(x => x.pages || []).flatMap(p => p.blocks || []).map(b => b.text || '').join('\n').slice(0, 20000) });
    }
    return json({ error: 'reader' }, 502);
  } catch (e) { return failure(e); }
}
