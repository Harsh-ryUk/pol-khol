import { voice, clipKey } from '/court.js';
import { tr } from '/lang.js';
import { decode } from '/sound.js';
const ready = fetch('/voices/list.json').then(r => (r.ok ? r.json() : [])).then(l => new Set(l), () => new Set());

// Returns clip(who, text, beat, en, plain): a promise of the audio, or of null when the voice is not available.
export function voicebox(label, grams, e) {
  const clips = new Map();
  return (who, text, beat = 0, en, plain) => {
    const v = voice(who, e.kind, e, beat), key = clipKey(v, text);
    if (!clips.has(key)) clips.set(key, Promise.all([ready, tr(text, en, plain)]).then(([l, said]) => (said.lang === 'hi' && l.has(key) ? fetch(`/voices/${key}.mp3`) : fetch('/api/speak', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ label, grams, who, text: said.text, beat, lang: said.lang }) }))).then(r => { if (!r.ok) throw new Error('voice ' + r.status); return r.arrayBuffer(); }).then(decode).catch(() => null));
    return clips.get(key);
  };
}
