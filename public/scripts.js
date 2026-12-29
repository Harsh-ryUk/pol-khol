import { ORDER } from './court.js';
// Hand-written comedy: full trials for the sample packets, a safe fallback, and a joke bank that teaches the AI the house style.
const T = (...t) => t.map((text, i) => ({ who: ORDER[i], text }));
const L = (name, basis, net, serving, v, ingredients) => ({ name, basis, net, serving, ingredients, values: { energy_kcal: v[0], energy_kj: null, total_sugars_g: v[1], added_sugars_g: v[2], total_fat_g: v[3], saturated_fat_g: v[4], trans_fat_g: v[5], sodium_mg: v[6], salt_g: null } });

export const SAMPLES = {
  biscuit: { label: L('GOLU GLUCO BISCUITS', '100g', 60, 20, [482, 35, 32.5, 17.8, 8.2, .1, 310], 'Refined wheat flour (Maida) 61%, Sugar, Edible vegetable oil (Palm), Invert sugar syrup, Milk solids'),
    lines: T(
      'My lord, mere client ko dekhiye. Kitna masoom, kitna khasta!',
      'Masoom? Is masoom ke andar {CHEENI} nikli hai!',
      'Jhooth! Woh cheeni meri nahi hai. Main toh use jaanta tak nahi!',
      'Jaante nahi? Label par tumhare theek baad usi ka naam likha hai!',
      'Objection! Padosi hona koi jurm nahi hai!',
      'Padosi? Raat ko dono saath mein mere ghar ghus aaye!',
      'Toh aapne darwaza khola hi kyun?',
      'Darwaza chhodiye! {FAT} bhi peeche peeche andar aa gaya!',
      'Bas, main toot gaya! Cheeni meri hi hai. Par mujhe chai ne bigaada!') },
  chips: { label: L('CHATPATA CHIPS MASALA', '100g', 52, 26, [545, 3.1, 1.8, 34.2, 14.6, .1, 892], 'Potato, Edible vegetable oil (Palmolein), Spices & condiments, Iodised salt, Sugar'),
    lines: T(
      'My lord, mera client har party ki jaan hai!',
      'Party khatam! Is jaan ke andar {FAT} chhupa hai!',
      'Arre boss, woh fat nahi hai, meri chamak hai!',
      'Chamak itni ki phone bhi fingerprint nahi pehchaanta!',
      'Objection! Phone ki galti mere client par mat daaliye!',
      'Phone chhodo, mujhe dekho! Sab bolte hain, bas ek aur. Woh ek kabhi aakhri nahi hota!',
      'Matlab log pyaar karte hain! Yeh toh tareef hui!',
      'Pyaar? {NAMAK} khila kar poore ghar se paani dhundhwaya hai!',
      'Maan gaya! Par packet ki aadhi hawa bilkul imaandaar thi!') },
  cola: { label: L('THANDA FIZZ COLA', '100ml', 600, 200, [44, 10.6, 10.6, 0, null, null, 8.5], 'Carbonated water, Sugar, Acidity regulator (338), Caffeine, Colour (150d), Natural flavours'),
    lines: T(
      'My lord, garmi mein thandak dena kab se jurm ho gaya?',
      'Jab thandak ke saath {CHEENI} muft mile, tab se!',
      'Muft mein diya, phir bhi gussa? Main toh daanveer hoon!',
      'Daanveer? {LIMIT}, ek hi baar mein baant di!',
      'Objection! Mere client ka dil bada hai!',
      'Dil ka pata nahi, gas bahut badi hai! Dakaar mein gawahi doon?',
      'Gawah tameez se baat kare!',
      'Tameez? Label par paani ke theek baad cheeni khadi hai, VIP line mein!',
      'Bas, dhakkan khul gaya! Main thanda kam, meetha zyada hoon!') },
};

export function fallback(e) {
  const c = e.charges[0]?.id, second = e.charges[1]?.id;
  if (!c) return T('My lord, mera client bilkul shareef gharane ka hai!', 'Itna shareef? Zaroor kuch chhupa raha hai. Label dikhao!', 'Lijiye, dekh lijiye! Seedha chipka hua hai!', 'Hmm. Ulta padha, seedha padha. Kuch mila hi nahi!', 'Objection! Vakil sahab ka chashma check karaya jaaye!',
    'Main pet hoon. Yeh neeche aaya, namaste kiya, aur chup chaap baith gaya!', 'Dekha? Aise mehmaan aajkal milte kahan hain!', 'Main haar gaya! Mera hi case expire ho gaya!', 'Shukriya, my lord! Ab vakil sahab mujhe apna guru maan lein!');
  return T('My lord, mere client ki packing dekhiye. Kitni imaandaar chamak hai!', `Chamak ke peeche {${c}} chhupa hai!`, 'Woh mera nahi hai! Kisi ne raat ko mere andar rakh diya!', 'Raat ko? Label par toh din dahaade chhapa hua hai!', 'Objection! Itne chhote akshar kaun padhta hai?',
    'Main padh nahi sakta, par jhelta main hi hoon! Aur chhutti bhi nahi milti!', 'Gawah ko aaram ki zaroorat hai!', second ? `Aaram? {${second}} bhi abhi line mein khada hai!` : 'Aaram? {LIMIT} jhel kar kaun aaram karega!', 'Bas, ab aur jhooth nahi! Meri packing achhi thi, niyat nahi!');
}

export const JOKES = {
  biscuit: ['Main toh chai ka saathi hoon, sugar ka supplier nahi!', 'Doob ke marna meri kismat hai, chai mein!', 'Bachche mujhe cream ke liye pyaar karte hain, mere liye kabhi nahi!', "Mere packet par 'light' likha hai, matlab packet halka hai!"],
  chips: ['Aadha packet hawa hai? Boss, usse attitude kehte hain!', 'Main aloo tha, society ne mujhe crispy bana diya!', 'Mujhe koi akela nahi kha sakta, main group project hoon!', 'Ungliyan chaatna jurm hai toh poora desh andar hoga!'],
  cola: ['Dhakkan khulte hi main gussa ho jaata hoon, woh meri bachpan ki problem hai!', 'Main thanda hoon, par mera record garam hai!', 'Pyaas main bujhata nahi, main uski EMI bana deta hoon!', 'Mere bubbles bhi mujhse bhaag rahe hain!'],
  juice: ['Photo mein poora aam hai, andar bas uski yaadein!', 'Beta, main phal hoon. Matlab, phal ke mohalle se hoon!', 'Aam ne mujhe sirf reference letter diya tha!', 'Main itna pure hoon ki khud ko bhi shak hota hai!'],
  noodles: ['Do minute mein bail do, paani ubal raha hai!', 'Main uljha hua hoon, mera case bhi!', 'Masala packet alag hai, uske jurm ka main zimmedar nahi!', 'Hostel ne mujhe god liya tha, warna main bhi salad hota!'],
  chocolate: ['Breakup tumhara tha, saza mujhe kyun?', 'Main pighal raha hoon, yeh garmi hai ya guilt?', 'Main gift tha, evidence kab ban gaya?', 'Dark hoon, par dil ka saaf hoon!'],
  namkeen: ['Main toh mehmaan ke liye tha, ghar walon ne hi loot liya!', 'Mere andar itni partiyan hain, main sarkar bana sakta hoon!', 'Chai aayi thi, main toh bas saath dene aaya!', 'Mutthi bhar bola tha, dabba khaali kar diya!'],
  other: ['Meri packing dekho, meri niyat mat dekho!', 'Expiry se pehle insaaf chahiye!', 'Mujhe shelf se utha ke laaye, ab mujh par hi case?', 'Chhote akshar maine nahi, designer ne likhe the!'],
};

// What the packet says while it does the workout too, one mood a minute: smug, annoyed, angry, worn out, crying. Then defeat. It mocks itself, never the person.
const SHAKEN = {
  biscuit: 'Itna uchhaloge toh main choor choor ho jaunga! Mujhe toh sirf chai mein doobna aata hai!', chips: 'Oye, dheere! Main crispy hoon, shock absorber nahi!',
  cola: 'Mat hilao! Bottle hilane ka nateeja pata hai na? Main phat jaunga!', juice: 'Beta, itni uchhal kood? Main phal hoon, football nahi!',
  noodles: 'Main pehle se hi uljha hua hoon, tum aur ghuma rahe ho!', chocolate: 'Itni garmi? Main pighal raha hoon, aur yeh romance bilkul nahi hai!',
  namkeen: 'Andar bhujia aur moongphali ka jhagda ho gaya! Sab mix ho gaya!', other: 'Mere upar likha tha, handle with care! Kisi ne padha hi nahi!',
};
export const taunts = kind => ['Haha! Yeh toh mere baayein haath ka khel hai. Mere saath karo!', 'Yeh kya hai? Shelf par toh mujhe koi nahi hilata tha!', SHAKEN[kind] || SHAKEN.other,
  'Ruko, ruko! Mujhe stretcher chahiye, ya kam se kam ek shelf!', 'Bas karo! Koi mujhe factory wapas bhej do!', 'Main haar gaya! Zamanat manzoor! Agli baar mujhe kisi dost ke saath baant lena.'];
export const tauntBeat = i => (i === 5 ? ORDER.length : 20 + i);

// Used when no AI line passes the rules.
export const QUIPS = {
  kids: 'Bachche toh mujhse pyaar karte hain! Unki mummy mujhe almari ke upar kyun chhupati hain, yeh unse poochho!', daily: 'Roz? Itna pyaar mat do ji, main emotional ho jaunga!', sugar: 'Cheeni? Kaun cheeni? Main toh kisi cheeni ko jaanta hi nahi!',
  salt: 'Namak toh bas mere aansuon ka hai, my lord!', fat: 'Main chikna nahi hoon, bas glow kar raha hoon!', calories: 'Calories? Woh toh sirf meri fan following hai!', contents: 'Andar jhaankna buri baat hai ji, privacy bhi koi cheez hoti hai!',
  illness: 'Yeh sawaal mere syllabus ke bahar hai ji!', healthy: 'Dekho, meri packing kitni chamak rahi hai! Aur kya chahiye?', workout: 'Workout? Main toh shelf par baith kar hi thak jaata hoon!', other: 'Yeh sawaal toh mere vakil ne bhi nahi padhaya tha!',
};
// Buys time while the answer is being written.
export const STALLS = ['Ummm, yeh sawaal zaroori tha kya?', 'Ek minute, gala sookh gaya mera!', 'Achha sawaal hai ji, bahut achha!'];
export const PLEAS = ['Nahi my lord! Itni kadi saza? Main toh expiry se pehle hi sudhar jaunga!', 'Arre reham karo! Mere peeche dukaan mein poora parivaar shelf par baitha hai!', 'Meri baat toh suno! Main achhe vyavhaar par jaldi chhoot jaunga na?'];
