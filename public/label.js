// All numbers shown to people come from here. No AI does any maths.
export const SPOON_G = 4; // one level teaspoon of sugar

// Daily limits for an average 2,000 kcal adult diet (WHO / ICMR-NIN 2024).
export const LIMITS = { sugar_g: 25, sodium_mg: 2000, saturated_fat_g: 22, trans_fat_g: 2.2 };

export const FIELDS = ['energy_kcal', 'energy_kj', 'total_sugars_g', 'added_sugars_g', 'total_fat_g', 'saturated_fat_g', 'trans_fat_g', 'sodium_mg', 'salt_g'];
const ROWS = {
  energy_kcal: /energy|calorie|kcal/i, energy_kj: /energy|kj/i, total_sugars_g: /sugar/i, added_sugars_g: /added\s*sugar/i,
  total_fat_g: /fat/i, saturated_fat_g: /saturated|sfa/i, trans_fat_g: /trans/i, sodium_mg: /sodium/i, salt_g: /salt/i,
};

const num = v => {
  if (v === null || v === undefined || v === '') return null;
  const n = typeof v === 'number' ? v : parseFloat(String(v).replace(/,/g, '').match(/\d+(\.\d+)?/)?.[0]);
  return Number.isFinite(n) && n >= 0 ? n : null;
};
const text = (v, max) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);

// Turns the reader's raw answer into a safe label object, or null if it is not a nutrition label.
export function cleanLabel(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const basis = ['100g', '100ml', 'serving'].includes(raw.basis) ? raw.basis : null;
  const label = { name: text(raw.name, 80), ingredients: text(raw.ingredients, 1500), basis, net: num(raw.net_quantity), serving: num(raw.serving_size), values: {} };
  for (const f of FIELDS) label.values[f] = num(raw[f]);
  if (!basis || Object.values(label.values).filter(v => v !== null).length < 2) return null;
  return label;
}

// Amounts in `grams` (or ml) of the product. A value missing from the label stays null, never zero.
export function amounts(label, grams) {
  const v = label.values, per = label.basis === 'serving' ? label.serving : 100;
  const scale = x => (x === null || !per || !(grams >= 0) ? null : (x * grams) / per);
  return {
    energy_kcal: scale(v.energy_kcal ?? (v.energy_kj === null ? null : v.energy_kj / 4.184)),
    sugar_g: scale(v.added_sugars_g ?? v.total_sugars_g),
    sugar_is_added: v.added_sugars_g !== null,
    total_fat_g: scale(v.total_fat_g),
    saturated_fat_g: scale(v.saturated_fat_g),
    trans_fat_g: scale(v.trans_fat_g),
    sodium_mg: scale(v.sodium_mg ?? (v.salt_g === null ? null : v.salt_g * 400)),
  };
}
// A small pack is usually finished in one go. A family pack is not, so that starts at one serving.
export function usual(label) {
  const ml = label.basis === '100ml'; if (label.net && label.net <= (ml ? 600 : 150)) return label.net;
  return label.serving || (label.net ? Math.min(label.net, ml ? 200 : 50) : ml ? 200 : 100);
}
export const spoons = g => (g === null ? null : Math.round((g / SPOON_G) * 2) / 2);
export const dayShare = (key, x) => (x === null ? null : Math.round((x / LIMITS[key]) * 100));
// 20% of a day's limit from one snack is the usual line for "high".
export const level = pct => (pct === null ? 'unknown' : pct >= 50 ? 'very-high' : pct >= 20 ? 'high' : 'ok');

// Fields whose value cannot be right, whatever the reader said.
export function impossible(label) {
  const v = label.values, bad = new Set(), over = (a, b) => v[a] !== null && v[b] !== null && v[a] > v[b] + 0.05 && (bad.add(a), bad.add(b));
  over('added_sugars_g', 'total_sugars_g'); over('saturated_fat_g', 'total_fat_g'); over('trans_fat_g', 'total_fat_g');
  if (label.basis !== 'serving') {
    if (v.energy_kcal > 900) bad.add('energy_kcal');
    for (const f of ['total_sugars_g', 'added_sugars_g', 'total_fat_g', 'saturated_fat_g', 'trans_fat_g', 'salt_g']) if (v[f] > 100) bad.add(f);
  }
  if (label.net !== null && label.serving !== null && label.serving > label.net) { bad.add('net'); bad.add('serving'); }
  return [...bad];
}

// Second opinion: does Document AI's own reading show the same number on the same row?
export function disagreements(label, docText) {
  const rows = docText.split(/<\/tr>|\n/i).map(r => r.replace(/<[^>]+>/g, ' ').trim()).filter(Boolean);
  const nums = s => (s.replace(/(\d),(?=\d{3})/g, '$1').match(/\d+(\.\d+)?/g) || []).map(Number);
  const off = FIELDS.filter(f => {
    const v = label.values[f];
    if (v === null) return false;
    const mine = rows.filter(r => ROWS[f].test(r) && nums(r).length);
    return !(mine.length ? mine : rows).some(r => nums(r).includes(v));
  });
  // Pack weight scales every total, so it must be confirmed on its own line and never anywhere else on the packet.
  const seen = (re, v) => rows.some((r, i) => re.test(r) && nums(r + ' ' + (nums(r).length ? '' : rows[i + 1] || '')).includes(v));
  if (label.net !== null && !seen(/\bnet\b|quantity|\bqty|contents|weight/i, label.net)) off.push('net');
  if (label.serving !== null && !seen(/serv|portion/i, label.serving)) off.push('serving');
  return off;
}
