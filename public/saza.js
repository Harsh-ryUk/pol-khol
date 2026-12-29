// Workout and body maths. MET values: 2024 Adult Compendium of Physical Activities (pacompendium.com).
export const WORKOUTS = {
  cardio: { title: 'Cardio', met: 6, list: [['Tez walk', 4.8], ['Running', 8.5], ['Rassi kood', 11.8]],
    moves: [['Jagah par tez walk', 'Haath bhi chalao'], ['Jumping jacks', 'Dheere utro, ghutne dheele'], ['High knees', 'Mushkil lage toh tez walk'], ['Khayali rassi kood', 'Rassi ki zaroorat nahi'], ['Halki jogging', 'Saans normal karte jao']] },
  heavy: { title: 'Heavy', met: 6, list: [['Heavy weights', 6], ['Bina weights ke', 6.5], ['Seedhiyan chadhna', 6.8]],
    moves: [['Squats', 'Kursi par baithne jaisa'], ['Push-ups', 'Mushkil lage toh deewar par karo'], ['Lunges', 'Deewar ka sahara le lo'], ['Plank', 'Ghutne tikana allowed hai'], ['Squats phir se', 'Peeth seedhi rakho']] },
  desi: { title: 'Desi', met: 4.5, list: [['Naach gaana', 4.5], ['Tez jhadu lagana', 3.8], ['Seedhiyan chadhna', 6.8]],
    moves: [['Bhangra', 'Kandhe pehle, sharam baad mein'], ['Uthak baithak', 'Kaan pakadna zaroori nahi'], ['Khayali jhadu', 'Kone bhi saaf karo'], ['Garba steps', 'Jagah dekh kar ghoomo'], ['Bhangra finale', 'Poora mohalla dekh raha hai']] },
};
export const DEFAULT_KG = 65;
export const burn = (met, kg, minutes) => (met * kg * minutes) / 60;
export const minutesFor = (kcal, met, kg) => Math.max(1, Math.round(kcal / ((met * kg) / 60)));
export const bmi = (kg, cm) => Math.round((kg / (cm / 100) ** 2) * 10) / 10;

const within = (v, lo, hi) => { const n = parseFloat(v); return n >= lo && n <= hi ? Math.round(n * 10) / 10 : null; };
export function readMe(raw) {
  if (!raw || typeof raw !== 'object') return null;
  return { kg: within(raw.kg, 25, 300), cm: within(raw.cm, 100, 230), minor: raw.minor === true };
}
// Calories and BMI are not shown to under-18s, and nobody already underweight is told to burn food off.
export function plan(me, kcal) {
  const value = me?.kg && me?.cm && !me.minor ? bmi(me.kg, me.cm) : null, low = value !== null && value < 18.5;
  return { kg: me?.kg || DEFAULT_KG, assumed: !me?.kg, bmi: value, low, minor: !!me?.minor, count: !me?.minor && !low && kcal >= 1 };
}
// Bands used for Indian adults (2009 consensus): 23 and above is overweight, 25 and above obesity.
export const bmiNote = v => (v < 18.5 ? 'Yeh kam maana jaata hai. Aapko calories jalane ki nahi, achhe khaane ki zaroorat ho sakti hai. Doctor se baat karna achha rahega.'
  : v < 23 ? 'Indian adults ke liye yeh aam range hai.'
  : v < 25 ? 'Indian adults ke liye 23 se upar thoda zyada maana jaata hai.'
  : 'Indian adults ke liye 25 se upar zyada maana jaata hai. Doctor se baat karna achha rahega.');

export const ADVICE = {
  CHEENI: 'Cheeni zyada thi. Aaj ke liye aur meetha band.',
  NAMAK: 'Namak paseene se barabar nahi hota. Aaj achaar, papad aur namkeen se door raho.',
  FAT: 'Saturated fat zyada tha. Aaj tala hua khana kam rakho.',
  TRANS: 'Trans fat ka koi workout nahi hota. Agli baar ise shelf par hi chhod do.',
};
