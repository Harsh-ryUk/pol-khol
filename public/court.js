// Rules of the court, shared by the page and the server. Jokes come from writers; every number comes from here.
import { amounts, spoons, dayShare, level } from './label.js';

const V = (speaker, pace = 1, pitch = 0, loudness = 1.2) => ({ speaker, pace, pitch, loudness });
// Paces are set from measured speech: a quick argument runs near 6 syllables a second, the judge a little slower.
export const CAST = {
  judge: V('mani_hi_devotional', 1.12, -.25, 1.5), lawyer: V('kabir_hi_conversational', 1.16, -.05, 1.5), defence: V('shubh_hi_ads', 1.3, .03, 1.3), stomach: V('ratan_hi_latenight', 1.16, -.15, 1.3),
  biscuit: V('chhavi_hi_kids', 1.56, .06), chips: V('aryaman_hi_ads', 1.32, 0, 1.4), cola: V('sunny_hi_reels', 1.42, .03, 1.3), juice: V('girish_hi_devotional', 1.18),
  noodles: V('vipul_hi_social', 1.3, .03), chocolate: V('sanchita_hi_romantic', 1.2), namkeen: V('roopa_hi_market', 1.3, 0, 1.3), other: V('advait_hi_character', 1.42),
};
export const NAMES = { judge: 'Judge Cooker', lawyer: 'Vakil Karela', defence: 'Vakil Gulab Jamun', stomach: 'Aapka pet' };

// The judge's fixed lines in Hindi script, checked by hand. The screen shows the same words in Roman letters.
export const aloud = text => HINDI[text] || text;

const KINDS = [['noodles', /noodle|pasta|vermicelli/i], ['juice', /juice|nectar|fruit (drink|beverage)|mango drink/i], ['chocolate', /choco|cocoa|candy|toffee/i], ['biscuit', /biscuit|cookie|cracker|rusk|wafer biscuit/i], ['chips', /chip|crisp|puff|nacho|wafer/i], ['namkeen', /namkeen|bhujia|mixture|\bsev\b|chakli|murukku/i], ['cola', /cola|soda|fizz|carbonated|energy drink|cold drink|soft drink/i]];
export const kindOf = label => (KINDS.find(([, re]) => re.test(label.name || '')) || KINDS.find(([k, re]) => k === 'cola' && re.test(label.ingredients || '')) || ['other'])[0];

const spokenSpoons = s => (s === .5 ? 'aadha' : s === 1.5 ? 'dedh' : s === 2.5 ? 'dhai' : s % 1 ? `saadhe ${Math.floor(s)}` : String(s));
// Spoken amounts: 4.9 g is "kareeb 5 gram", which people follow better than "chaar dashamlav nau". The receipt keeps the exact figure.
const grams1 = x => (x >= 1.75 ? (Math.abs(x - Math.round(x)) < .05 ? '' : 'kareeb ') + Math.round(x) + ' gram' : x > 1.05 ? 'ek gram se zyada' : x > .75 ? 'kareeb 1 gram' : x > .35 ? 'kareeb aadha gram' : 'thoda sa');

const grams1en = x => (x >= 1.75 ? (Math.abs(x - Math.round(x)) < .05 ? '' : 'about ') + Math.round(x) + ' grams of' : x > 1.05 ? 'over 1 gram of' : x > .75 ? 'about 1 gram of' : x > .35 ? 'about half a gram of' : 'a little');

// What the label proves about this much of the packet. `charges` is worst first.
export function evidence(label, grams) {
  const a = amounts(label, grams), tokens = {}, en = {}, charges = [];   // en: the same blanks in English, for Mayura
  const add = (key, x, id, phrase, phraseEn) => {
    if (x === null) return;
    const pct = dayShare(key, x), lv = level(pct);
    if (phrase) { tokens[id] = phrase; en[id] = phraseEn; }
    if (lv !== 'ok') charges.push({ id, pct, level: lv });
  };
  const s = spoons(a.sugar_g);
  add('sugar_g', a.sugar_g, 'CHEENI', s ? `${spokenSpoons(s)} chammach cheeni` : null, `${s} teaspoon${s > 1 ? 's' : ''} of sugar`);
  add('sodium_mg', a.sodium_mg, 'NAMAK', a.sodium_mg >= 20 ? `${grams1(a.sodium_mg / 400)} namak` : null, `${grams1en(a.sodium_mg / 400)} salt`);
  add('saturated_fat_g', a.saturated_fat_g, 'FAT', a.saturated_fat_g >= .1 ? `${grams1(a.saturated_fat_g)} saturated fat` : null, `${grams1en(a.saturated_fat_g)} saturated fat`);
  add('trans_fat_g', a.trans_fat_g, 'TRANS', a.trans_fat_g >= .1 ? `${grams1(a.trans_fat_g)} trans fat` : null, `${grams1en(a.trans_fat_g)} trans fat`);
  charges.sort((x, y) => y.pct - x.pct);
  if (charges[0]) { tokens.LIMIT = `din ki limit ka ${charges[0].pct} percent`; en.LIMIT = `${charges[0].pct} percent of the daily limit`; }
  if (a.energy_kcal >= 1) tokens.CALORIES = en.CALORIES = `${Math.round(a.energy_kcal)} calories`;
  const complete = [a.sugar_g, a.sodium_mg, a.saturated_fat_g].every(x => x !== null);
  return { kind: kindOf(label), tokens, en, charges, verdict: charges.length ? 'guilty' : complete ? 'clean' : 'unclear' };
}

// The big line on the result screen: the packet's own worst item, whatever it is.
export function headline(label, grams) {
  const a = amounts(label, grams), e = evidence(label, grams), top = e.charges[0], n = x => x.toLocaleString('en-IN', { maximumFractionDigits: 1 });
  if (!top) return { id: null, text: e.verdict === 'clean' ? 'Sab limit ke andar' : 'Poore number nahi likhe', share: '' };
  const text = { CHEENI: () => (spoons(a.sugar_g) ? `${n(spoons(a.sugar_g))} chammach cheeni` : '1 chammach se kam cheeni'), NAMAK: () => `${n(a.sodium_mg / 400)} g namak`, FAT: () => `${n(a.saturated_fat_g)} g saturated fat`, TRANS: () => `${n(a.trans_fat_g)} g trans fat` }[top.id]();
  return { id: top.id, text, share: `Din ki limit ka ${top.pct}%` };
}

const HINDI = {};
const RULING = {
  CHEENI: 'Mulzim ko cheeni chhupane ka doshi paaya jaata hai! Aaj ke liye aur meetha band.',
  NAMAK: 'Namak ki smuggling saabit hui, mulzim doshi hai! Aaj achaar aur namkeen se door rahiye.',
  FAT: 'Chiknai ka jurm saabit hua, mulzim doshi hai! Agli baar chhota packet lijiye.',
  TRANS: 'Trans fat ka jurm sabse gambhir hai, mulzim doshi hai! Agli baar ise shelf par hi chhod dijiye.',
};
export const OPENING = 'Order, order! Mulzim ko pesh kiya jaaye!';
export const OVERRULED = 'Objection khaarij!';
export const CALL = 'Gawah ko bulaya jaaye!';
export const ruling = e => (e.verdict === 'clean' ? 'Itni matra mein koi bada ilzaam saabit nahi hua. Mulzim ko ba-izzat bari kiya jaata hai!'
  : e.verdict === 'unclear' ? 'Label par poore number hi nahi likhe. Saboot adhoora hai!'
  : RULING[e.charges[0].id]);

export const ORDER = ['defence', 'lawyer', 'packet', 'lawyer', 'defence', 'stomach', 'defence', 'lawyer', 'packet'];
export const LAST = ORDER.length; // the confession
export const fill = (text, tokens) => text.replace(/\{([A-Z]+)\}/g, (_, t) => tokens[t]);

const COUNT = '(ek|do|teen|ch?aar|paa?nch|chh?[ea]h?|saat|aath|nau|das|bees|pach?as|sau|hazaar|aadha|dedh|dhai|zero|one|two|three|four|five|six|ten|hundred)';
const INVENTED = new RegExp(`\\d|[०-९]|\\b${COUNT}\\s+(chammach|spoon|gram|gm|percent|pratishat|calor|kilo|teaspoon)`, 'i');
// The lawyer's figures are for the amount eaten, so he may not pin them on "four biscuits" or "two sips".
const PORTION = /\b(do|teen|ch?aar|paa?nch|chh?[ea]h?|saat|aath|nau|das|aadh[aei]|har)\s+(\w+\s+)?(biscuit|packet|piece|chip|glass|bottle|sip|ghoont|bite|chammach|cup|plate|tukd)/i;
const UNKIND = /\b(mot[aieu]|motapa|fatty|patl[aie]|gand[aie] |saal[aie]|kamin|kutt|haraam|suar|bhagwan|allah|hindu|muslim|dharm|jaat|biwi|patni|gharwali|saas|chudail|divorce|talaaq)\b/i;
const BANNED = /maggi|yippee|parle|britannia|oreo|kurkure|lay'?s|haldiram|bikaji|bingo|pepsi|coca|coke|thums|sprite|fanta|frooti|maaza|slice|\breal juice|tropicana|cadbury|dairy milk|kitkat|nestle|amul|diabet|cancer|heart attack|sugar ki bimari|\bmaut\b|zeh[ae]?r|poison|murder|\bfry\b|\bfried\b/i;
// Claims the label cannot prove: that something is healthy, unfit to eat, or first on the ingredient list.
const CLAIM = /\bhealthy|\bsehat|(peene|khaa?ne) (ke )?la[iy]+a?k|(sabse|mein|list mein) pehle|pehle (naam|number|likha)|\bfirst\b/i;
// Only the opening line may address the judge; after that nobody repeats "my lord".
export const unlorded = t => t.replace(/\s*,?\s*\bmy lord\b\s*([,!?.])?/gi, (_, p, at) => (at === 0 ? '' : p === ',' ? ',' : p || '')).trim().replace(/^[a-z]/, c => c.toUpperCase());
const OWN = { lawyer: /\b(vakil )?karela\b/i, defence: /\bgulab ?jamun\b/i };
// A machine-written script is used only if it follows every rule.
// Returns the reason it cannot be used, or '' when it is fine.
export function fault(lines, e) {
  if (!Array.isArray(lines) || lines.length !== ORDER.length) return 'shape';
  for (const [i, l] of lines.entries()) {
    const t = l?.text;
    if (l?.who !== ORDER[i] || typeof t !== 'string' || t.trim().length <= 8 || t.length > 150 || /[<>\[\]*_#]/.test(t)) return `line ${i + 1} shape`;
    for (const [why, re] of [['invented number', INVENTED], ['unkind', UNKIND], ['banned word', BANNED], ['unproven claim', CLAIM]]) if (re.test(t)) return `line ${i + 1} ${why}: ${t.match(re)[0]}`;
    if (OWN[l.who]?.test(t)) return `line ${i + 1} says own name`;
    if (l.who !== 'stomach' && PORTION.test(t.replace(/\{[^}]*\}/g, ''))) return `line ${i + 1} portion: ${t.match(PORTION)?.[0]}`;
    if ((t.match(/\{[^}]*\}?/g) || []).some(x => e.tokens[x.slice(1, -1)] === undefined)) return `line ${i + 1} unknown blank`;
  }
  return e.verdict === 'guilty' && !lines[1].text.includes(`{${e.charges[0].id}}`) ? 'main charge missing' : '';
}
// The English twin of an accepted line: same blanks, no new numbers or claims.
const blanks = t => (t.match(/\{[A-Z]+\}/g) || []).sort().join();
export const englishFault = (en, text) => (typeof en !== 'string' || en.length < 6 || en.length > 260 || /[<>\[\]*_#]/.test(en) ? 'english shape' : blanks(en) !== blanks(text) ? 'english blanks' : [INVENTED, BANNED, /\bhealthy\b|\b(listed|written|comes?|named?) first\b|\bfirst (on|in) the (label|list)|\bunfit\b/i, /\b(ugly|stupid|idiot|obese|fatso|chubby)\b/i].map(re => en.match(re)?.[0]).filter(Boolean).map(w => 'english: ' + w)[0] || '');
export const acceptable = (lines, e) => !fault(lines, e);

// The label changes the voice: sugar speeds a packet up, salt makes it louder, trans fat turns it into a villain.
export function voice(who, kind, e, beat) {
  const v = { ...(CAST[who === 'packet' ? kind : who] || CAST.other), temperature: .8 };
  if (who === 'packet') {
    const lv = id => ({ high: 1, 'very-high': 2 })[e.charges.find(c => c.id === id)?.level] || 0;
    v.pace += lv('CHEENI') * .025 - (lv('TRANS') ? .08 : 0); v.loudness += lv('NAMAK') * .3; v.pitch -= lv('TRANS') ? .2 : 0;
    if (beat === 3) v.pace += .04;                                 // panicking
    if (beat === 22) { v.pace += .04; v.loudness += .4; }           // workout: angry
    if (beat === 23) { v.pace -= .08; v.pitch -= .04; }              // worn out
    if (beat === 24) { v.pitch += .05; v.temperature = 1; }          // crying
    if (beat === 30) { v.pitch -= .14; v.pace -= .05; }             // the twin, when two packets of one kind fight
    if (beat === LAST) { v.pace -= .05; v.temperature = 1; }       // caught
  }
  const fit = (x, lo, hi) => Math.round(Math.min(hi, Math.max(lo, x)) * 100) / 100;
  return { speaker: v.speaker, pace: fit(v.pace, .7, 1.7), pitch: fit(v.pitch, -.5, .5), loudness: fit(v.loudness, .5, 2.3), temperature: v.temperature };
}
// Same words in the same voice always have the same key, so ready-made clips can be reused.
export const clipKey = (v, text) => { let h = 0xcbf29ce484222325n; for (const c of JSON.stringify(v) + text) h = BigInt.asUintN(64, (h ^ BigInt(c.codePointAt(0))) * 0x100000001b3n); return h.toString(36); };

// ---------- questions from the user ----------
// What people ask, described for Prism, which sorts each question into one of these.
export const TOPICS = {
  kids: 'Any question that mentions a child, kids, a baby, bachche or school tiffin', daily: 'Whether an adult can eat it daily or often, or how much of it is fine', sugar: 'How much sugar it has, or how sweet it is',
  salt: 'How much salt or sodium it has', fat: 'How much fat, oil or trans fat it has', calories: 'How many calories it has', contents: 'What is inside it, what it is made of, its ingredients',
  illness: 'Whether it suits someone with an illness, a health condition, pregnancy, medicine or an allergy', healthy: 'Whether it is healthy, good or bad in general',
  workout: 'How much exercise is needed after eating it', other: 'Anything else: small talk, jokes, prices, other products, or not a question',
};
// Children and illness are too important to leave to a model's confidence: plain words decide those first.
export const certain = said => (/\b(b\.?p\.?|blood (pressure|sugar)|illness|disease|sick|patient|diabet\w*|sugar (ki|ka) (bimari|patient|mareez)|bimar\w*|pregnan\w*|garbhvati|allerg\w*|asthma|thyroid|cholesterol|heart|kidney|dil ki|daw[a]+i?|medicine|doctor)\b/i.test(said) ? 'illness'
  : /\b(bach+\w*|bacch\w*|child\w*|kids?|baby|babies|tiffin|school|son|daughter|toddler|infant|beta|beti|bete|munn[ae])\b/i.test(said) ? 'kids' : null);
export const ASK_OPEN = 'Ab janta sawaal poochhe!';
export const SAZA_OPEN = 'Ab saza aap sunaiye!';
export const SAZA_DONE = 'Saza manzoor!';
Object.assign(HINDI, {
  [OPENING]: 'ऑर्डर, ऑर्डर! मुलज़िम को पेश किया जाए!', [OVERRULED]: 'ऑब्जेक्शन ख़ारिज!', [CALL]: 'गवाह को बुलाया जाए!',
  [ASK_OPEN]: 'अब जनता सवाल पूछे!', [SAZA_OPEN]: 'अब सज़ा आप सुनाइए!', [SAZA_DONE]: 'सज़ा मंज़ूर!',
  [RULING.CHEENI]: 'मुलज़िम को चीनी छुपाने का दोषी पाया जाता है! आज के लिए और मीठा बंद।',
  [RULING.NAMAK]: 'नमक की स्मगलिंग साबित हुई, मुलज़िम दोषी है! आज अचार और नमकीन से दूर रहिए।',
  [RULING.FAT]: 'चिकनाई का जुर्म साबित हुआ, मुलज़िम दोषी है! अगली बार छोटा पैकेट लीजिए।',
  [RULING.TRANS]: 'ट्रांस फ़ैट का जुर्म सबसे गंभीर है, मुलज़िम दोषी है! अगली बार इसे शेल्फ़ पर ही छोड़ दीजिए।',
  [ruling({ verdict: 'clean' })]: 'इतनी मात्रा में कोई बड़ा इल्ज़ाम साबित नहीं हुआ। मुलज़िम को बाइज़्ज़त बरी किया जाता है!',
  [ruling({ verdict: 'unclear' })]: 'लेबल पर पूरे नंबर ही नहीं लिखे। सबूत अधूरा है!',
});

const list = s => (s || '').replace(/[\[(][^\])]*[\])]/g, '').replace(/[\d.%]+/g, '').split(',').map(x => x.trim()).filter(x => x.length > 1).slice(0, 4);
// The lawyer's factual answer, in Hinglish or English. Written here, with numbers from the label, so it is never up to an AI.
const PART = { CHEENI: ['cheeni', 'sugar'], NAMAK: ['namak', 'salt'], FAT: ['saturated fat', 'saturated fat'], TRANS: ['trans fat', 'trans fat'], CALORIES: ['calories', 'calories'] };
export function truth(topic, label, grams, e, english = false) {
  const a = amounts(label, grams), t = english ? e.en : e.tokens, top = e.charges[0], n = english ? 1 : 0, say = (...both) => both[n], clean = e.verdict === 'clean';
  const main = top && say(`${t[top.id] || PART[top.id][0]}, yaani ek adult ki ${t.LIMIT}`, `${t[top.id] || PART[top.id][1]}, which is ${top.pct} percent of an adult's daily limit`);
  const amount = (x, id) => { const what = PART[id][n]; return x === null ? say(`Label par ${what} ka number nahi mila, isliye adalat andaaza nahi lagayegi.`, `The label shows no number for ${what}, so this court will not guess.`) : t[id] ? say(`Saboot saaf hai: aapki matra mein ${t[id]}.`, `The proof is clear: the amount you ate has ${t[id]}.`) : say(`Aapki matra mein ${what} na ke barabar hai.`, `The amount you ate has almost no ${what}.`); };
  const share = id => (top?.id === id ? say(` Yeh ek adult ki ${t.LIMIT} hai.`, ` That is ${top.pct} percent of an adult's daily limit.`) : '');
  switch (topic) {
    case 'kids': return top ? say(`Roz nahi! Isme ${main}. Bachchon ki limit usse bhi kam hoti hai.`, `Not every day! It has ${main}. The limit for children is even lower.`) : clean ? say('Itni matra mein koi bada ilzaam nahi. Par bachchon ke liye roz ghar ka khana hi behtar hai.', 'No serious accusation holds at this amount. But for children, home-cooked food is better every day.') : say('Label adhoora hai, isliye bachchon ke liye haan nahi keh sakte.', 'The label is incomplete, so we cannot say yes for children.');
    case 'daily': return top ? say(`Roz nahi, kabhi kabhi. Isme ${main}.`, `Not every day, only sometimes. It has ${main}.`) : clean ? say('Itni matra mein koi bada ilzaam nahi. Bas matra yahi rakhna.', 'No serious accusation holds at this amount. Just do not eat more than this.') : say('Label adhoora hai, isliye roz ki ijaazat nahi de sakte.', 'The label is incomplete, so we cannot allow it every day.');
    case 'healthy': return top ? say(`Label khud gawah hai: ${main}. Kabhi kabhi theek, aadat nahi.`, `The label itself is the witness: it has ${main}. Fine sometimes, but not as a habit.`) : clean ? say('Itni matra mein cheeni, namak aur saturated fat, teeno limit ke andar hain.', 'At this amount, the sugar, salt and saturated fat are all within the limit.') : say('Label par poore number nahi hain, isliye healthy ka certificate nahi milega.', 'The label does not show all the numbers, so it will not get a healthy certificate.');
    case 'sugar': return amount(a.sugar_g, 'CHEENI') + share('CHEENI');
    case 'salt': return amount(a.sodium_mg, 'NAMAK') + share('NAMAK');
    case 'fat': return amount(a.saturated_fat_g, 'FAT') + (t.TRANS ? say(` Saath mein ${t.TRANS} bhi.`, ` It also has ${t.TRANS}.`) : '');
    case 'calories': return amount(a.energy_kcal, 'CALORIES');
    case 'contents': { const l = list(label.ingredients); return l.length ? say(`Label par sabse pehle likha hai: ${l.join(', ')}. Jo sabse pehle likha ho, wahi sabse zyada hota hai.`, `The label lists these first: ${l.join(', ')}. Whatever is written first is there in the largest amount.`) : say('Is photo mein ingredients nahi dikhe, isliye adalat andaaza nahi lagayegi.', 'The ingredients are not visible in this photo, so this court will not guess.'); }
    case 'illness': return say(`Iska jawab label nahi, aapke doctor denge.${top ? ` Label bas itna batata hai: isme ${main}.` : ''}`, `Your doctor can answer this, not the label.${top ? ` The label only tells us this: it has ${main}.` : ''}`);
    case 'workout': return say('Iska poora hisaab taiyaar hai. Faisle ke baad, Ab aapki baari, dabaiye.', 'The full calculation is ready. After the verdict, press the button that says it is your turn.');
    default: return say('Label par iska jawab nahi likha. Yeh adalat sirf likhe hue saboot par chalti hai!', 'The label does not answer that. This court runs only on written proof!');
  }
}
// One spoken line from an AI: same rules as a script line, and it may not hand out health promises.
const PROMISE = /\b(health[iy]+|healthy|faydemand|fayda|doctor|dawa|ilaaj|safe|nuksaan nahi|roz kha\w*|diet|tension mat|chinta mat|bp|sugar ki bimari)\b/i;
export const quipFault = (t, e) => (typeof t !== 'string' || t.trim().length < 12 || t.length > 200 || /[<>\[\]*_#]/.test(t) ? 'shape' : /\{/.test(t) ? 'blank' : [['invented number', INVENTED], ['unkind', UNKIND], ['banned word', BANNED], ['health promise', PROMISE]].find(([, re]) => re.test(t))?.[0] || '');
