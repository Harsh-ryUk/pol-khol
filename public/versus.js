// Packet vs packet: who wins each round and who wins overall. Plain maths on the two labels, no AI.
import { amounts, spoons, dayShare } from './label.js';
import { quipFault } from './court.js';
const ROUNDS = [['CHEENI', 'sugar_g'], ['NAMAK', 'sodium_mg'], ['FAT', 'saturated_fat_g']];
const NEAR = 5, SMALL = 10; // percent of a day's limit

export function versus(a, b) {
  const read = ({ label, grams }) => { const x = amounts(label, grams); return { ...x, saturated_fat_g: x.saturated_fat_g ?? (x.total_fat_g === 0 ? 0 : null) }; }; // no fat at all means no saturated fat
  const A = read(a), B = read(b);
  const shown = (id, x) => (x === null ? null : id === 'CHEENI' ? spoons(x) : Math.round((id === 'NAMAK' ? x / 400 : x) * 10) / 10);
  const rounds = ROUNDS.map(([id, key]) => {
    const p = dayShare(key, A[key]), q = dayShare(key, B[key]);
    const result = p === null || q === null ? 'unknown' : Math.max(p, q) < SMALL ? 'small' : Math.abs(p - q) <= 2 ? 'same' : p < q ? 'a' : 'b';
    return { id, a: shown(id, A[key]), b: shown(id, B[key]), result };
  });
  // The overall winner is the one whose worst item is less bad, so three small wins cannot hide a mountain of sugar.
  const worst = X => [...ROUNDS, ['TRANS', 'trans_fat_g']].map(([id, key]) => ({ id, pct: dayShare(key, X[key]) })).filter(c => c.pct !== null).sort((x, y) => y.pct - x.pct)[0] || null;
  const full = X => ROUNDS.every(([, key]) => X[key] !== null), wa = worst(A), wb = worst(B), fa = full(A), fb = full(B);
  let winner = 'unclear';
  if (wa && wb) {
    if (fa && fb) winner = Math.abs(wa.pct - wb.pct) <= NEAR ? 'draw' : wa.pct < wb.pct ? 'a' : 'b';
    // A half-empty label can still lose on what it does show, but it can never win.
    else if (fa && wb.pct > wa.pct + NEAR) winner = 'a';
    else if (fb && wa.pct > wb.pct + NEAR) winner = 'b';
  }
  return { rounds, winner, a: wa, b: wb };
}

const other = s => (s === 'a' ? 'b' : 'a');
// Both boast, then each round its winner teases and the loser answers, then the overall loser has the last word.
export const turns = v => ['a', 'b', ...v.rounds.flatMap(r => { const w = r.result === 'b' ? 'b' : 'a'; return [w, other(w)]; }), v.winner === 'b' ? 'a' : 'b'];

export const DUEL_OPEN = 'Aaj ka dangal shuru! Dono packet saamne aao!';
export const ROUND = { CHEENI: 'Pehla round, cheeni!', NAMAK: 'Doosra round, namak!', FAT: 'Teesra round, saturated fat!' };
export const DUEL_END = { a: 'Jeet baayein wale ki! Dono mein yeh kam bura nikla.', b: 'Jeet daayein wale ki! Dono mein yeh kam bura nikla.', draw: 'Muqabla barabar! Dono ka sabse bada jurm ek jaisa nikla.', unclear: 'Label par number adhoore hain. Aaj jeet kisi ki nahi!' };

export const BOAST = {
  biscuit: 'Chai ka saathi hoon main. Aaj tujhe bhi dubo dunga!', chips: 'Mera naam sunte hi party shuru ho jaati hai. Tera naam kaun jaanta hai?', cola: 'Mera dhakkan khula, toh tu yahin beh jayega!',
  juice: 'Beta, meri photo mein poora baag hai. Teri photo mein kya hai?', noodles: 'Hostel ke saare bachche meri taraf hain. Himmat hai toh aa!', chocolate: 'Mujhe log gift mein dete hain. Tujhe toh chhutte ke badle dete hain!',
  namkeen: 'Har mehmaan pehle mujhe dhoondhta hai. Tu toh plate tak bhi nahi pahunchta!', other: 'Shelf par main tere upar rehta tha. Aaj bhi upar hi rahunga!',
};
const TEASE = {
  CHEENI: ['Itni cheeni? Cheentiyan tujhe line mein khadi hokar salaam karti hongi!', 'Tu packet hai ya mithai ki dukaan ka godown?'],
  NAMAK: ['Itna namak? Samundar apna hissa wapas maang raha hai!', 'Tujhe dekh kar paani ki bottle khud chal kar aa gayi!'],
  FAT: ['Itni chiknai? Tujh par toh makkhi bhi phisal jaaye!', 'Tujhe pakadne wale ko tissue ka poora dabba chahiye!'],
};
const DENY = {
  CHEENI: ['Woh cheeni nahi hai, meri personality hai!', 'Cheeni toh mehmaan thi! Ek din ke liye aayi, phir gayi hi nahi!'],
  NAMAK: ['Woh namak nahi, meri mehnat ka paseena hai!', 'Namak toh wafadaari ki nishani hai, samjha?'],
  FAT: ['Ise chiknai nahi, glow kehte hain!', 'Main toh bas raaste mein tel ke tanker se gale mila tha!'],
};
const EVEN = {
  small: ['Is round mein toh hum dono shareef nikle!', 'Pehli baar kisi ne mujhe shareef bola. Main ro dunga!'],
  same: ['Is round mein hum dono barabar ke mujrim hain!', 'Chalo, ek hi cell mein rahenge. Upar wala bed mera!'],
  unknown: ['Is round ka number toh label par hai hi nahi!', 'Chhote akshar bhi aaj chhutti par gaye hain!'],
};
export const LAST_WORD = { lost: 'Theek hai, main haar gaya! Par packing toh meri hi zyada chamakti hai!', even: 'Itni ladai ke baad bhi faisla nahi? Chalo, saath mein chai peete hain!' };
export const BANTER = [...Object.values(BOAST), ...[TEASE, DENY, EVEN].flatMap(g => Object.values(g).flat()), ...Object.values(LAST_WORD)];

// Hand-written match for any two packets. Same kinds always get the same lines, so sample matches are instant.
export function house(v, kinds) {
  const said = [BOAST[kinds.a], kinds.a !== kinds.b ? BOAST[kinds.b] : kinds.a === 'other' ? BOAST.chips : BOAST.other];
  v.rounds.forEach((r, i) => { const k = (kinds.a.length + i) % 2; said.push(...('ab'.includes(r.result) ? [TEASE[r.id][k], DENY[r.id][k]] : EVEN[r.result])); });
  said.push('ab'.includes(v.winner) ? LAST_WORD.lost : LAST_WORD.even);
  return turns(v).map((who, i) => ({ who, text: said[i] }));
}
// Banter carries no amounts at all: the screen shows those.
// "There is no sugar on my list" may be plain false, so a packet may only joke about a missing number when one really is missing.
const DENIES = /\b(list|label|ingredients?)\b.*\b(nahi|nahin|no|not|never|gayab|missing)\b|\b(nahi|nahin|no|not|never)\b.*\b(list|label|ingredients?)\b/i;
export function duelFault(lines, v) {
  const gap = v.rounds.some(r => r.result === 'unknown');
  const order = turns(v); if (!Array.isArray(lines) || lines.length !== order.length) return 'shape';
  for (const [i, l] of lines.entries()) { const why = l.who !== order[i] ? 'order' : l.text?.length > 130 ? 'long' : !gap && DENIES.test(l.text + ' . ' + (l.en || '')) ? 'label claim' : quipFault(l.text); if (why) return `line ${i + 1} ${why}: ${String(l.text).slice(0, 80)}`; }
  return '';
}
