// Draws the WANTED poster and the bail card on a canvas, then shares them as a picture.
import { t, lang } from '/lang.js';
const W = 1080, H = 1350, INK = '#3a0a12', FIELD = '#ffd34d', TOMATO = '#f2542d', GOLD = '#f5b700', MINT = '#9be3c3', CREAM = '#fff4e0', RED = '#b3130c', $ = id => document.getElementById(id);
// Posters travel, so they show a stage name and never the brand on the packet.
const ALIAS = { biscuit: 'Biscuit urf Khasta', chips: 'Chips urf Hawabaaz', cola: 'Cola urf Bulbula', juice: 'Juice urf Photo Wala Phal', noodles: 'Noodles urf Uljhan', chocolate: 'Chocolate urf Pighla', namkeen: 'Namkeen urf Mutthi Bhar', other: 'Packet urf Anjaan' };
export const aliases = Object.values(ALIAS);
const pic = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

async function sheet(ground) {
  const c = Object.assign(document.createElement('canvas'), { width: W, height: H }), x = c.getContext('2d'), face = getComputedStyle(document.body).fontFamily, SHOW = 'Shrikhand,"Baloo 2"', fancy = lang === 'hi' || lang === 'en';
  await Promise.all([document.fonts.load(`800 90px ${face}`, 'WANTED ' + t('Doshi')), document.fonts.load('90px Shrikhand', 'WANTED')]).catch(() => {});
  x.fillStyle = ground; x.fillRect(0, 0, W, H); x.textBaseline = 'alphabetic'; x.textAlign = 'center';
  // Writes text as large as fits, on up to `rows` rows. Returns the baseline of the last row.
  const write = (text, y, { max = 90, min = 30, width = W - 120, rows = 1, color = INK, at = W / 2, weight = 800, show = false, shade = 0 } = {}) => {
    let size = max, lines; const font = show && (fancy || show === 'latin') ? `400 ${'SIZE'}px ${SHOW}` : `${weight} ${'SIZE'}px ${face}`;
    const wrap = () => { const out = ['']; for (const w of text.split(/\s+/)) { const next = (out.at(-1) + ' ' + w).trim(); if (out.at(-1) && x.measureText(next).width > width) out.push(w); else out[out.length - 1] = next; } return out; };
    for (; ; size -= 3) { x.font = font.replace('SIZE', size); lines = wrap(); if (size <= min || (lines.length <= rows && lines.every(l => x.measureText(l).width <= width))) break; }
    lines.slice(0, rows).forEach((l, i) => { const h = y + i * size * 1.06; if (shade) { x.fillStyle = INK; x.fillText(l, at + shade, h + shade); } x.fillStyle = color; x.fillText(l, at, h); }); return y + (Math.min(rows, lines.length) - 1) * size * 1.06;
  };
  const foot = color => { x.textAlign = 'left'; write('Pol Khol', H - 46, { max: 56, at: 60, width: 320, color, show: 'latin' }); x.textAlign = 'right'; write(/^(localhost|127\.)/.test(location.host) ? '#PolKhol' : location.host, H - 50, { max: 36, at: W - 60, width: 600, color }); x.textAlign = 'center'; };
  return { c, x, write, foot };
}

export async function wanted({ kind, verdict, facts, saza }) {
  const [{ c, x, write, foot }, face, print] = [await sheet(TOMATO), await pic(`/cast/${kind}_1.webp`), await pic('/halftone.svg')], cx = W / 2, cy = 640;
  x.fillStyle = GOLD; for (let i = 0; i < 16; i += 2) { x.beginPath(); x.moveTo(cx, cy); x.arc(cx, cy, 1300, i * Math.PI / 8, (i + 1) * Math.PI / 8); x.fill(); }   // sun rays
  x.save(); x.translate(cx, 250); x.rotate(-.05); write('WANTED', 0, { at: 0, max: 270, width: 960, color: CREAM, show: 'latin', shade: 14 }); x.restore();
  x.save(); x.beginPath(); x.arc(cx, cy, 306, 0, 7); x.fillStyle = MINT; x.fill(); x.clip(); x.drawImage(print, cx - 480, cy - 306, 960, 617); x.restore();
  x.drawImage(face, cx - 330, cy - 350, 660, 660);
  x.fillStyle = CREAM; x.beginPath(); x.moveTo(0, 940); x.quadraticCurveTo(cx, 870, W, 940); x.lineTo(W, H); x.lineTo(0, H); x.fill();
  x.save(); x.translate(cx, 884); x.rotate(-.04); x.fillStyle = INK; x.fillRect(-370, -52, 740, 92); write(t(ALIAS[kind]), 14, { at: 0, max: 54, min: 26, width: 690, color: FIELD, show: true }); x.restore();
  const mark = t({ guilty: 'Doshi', clean: 'Bari', unclear: 'Saboot adhoora' }[verdict]).toUpperCase(), tone = verdict === 'clean' ? '#0c5a30' : RED;
  x.save(); x.translate(846, 420); x.rotate(.2); let s = 92; x.font = `800 ${s}px ${getComputedStyle(document.body).fontFamily}`; while (x.measureText(mark).width > 300) x.font = x.font.replace(/[\d.]+px/, --s + 'px');
  const w = x.measureText(mark).width + 48; x.fillStyle = CREAM; x.strokeStyle = tone; x.lineWidth = 11; x.beginPath(); x.roundRect(-w / 2, -64, w, 120, 16); x.fill(); x.stroke(); x.fillStyle = tone; x.fillText(mark, 0, s * .33); x.restore();
  let y = write(facts[0], 1044, { max: 104, min: 44, color: verdict === 'guilty' ? RED : INK, show: true });
  if (facts[1]) y = write(facts[1], y + 68, { max: 50, min: 28 });
  if (saza) write(`${t('Saza')}: ${saza}`, y + 68, { max: 46, min: 28, rows: 2, weight: 700 });
  foot(INK); return c;
}

export async function bail({ kind, type, burnt }) {
  const [{ c, x, write, foot }, place, body] = [await sheet(INK), await pic(`/gym/${type === 'desi' ? 'aangan' : 'gym'}.webp`), await pic(`/gym/${kind}_bail.webp`)];
  x.save(); x.beginPath(); x.moveTo(0, 0); x.lineTo(W, 0); x.lineTo(W, 660); x.quadraticCurveTo(W / 2, 770, 0, 660); x.clip(); x.drawImage(place, 0, place.height * .28, place.width, place.height * .55, 0, 0, W, 740); x.restore();
  x.drawImage(body, 0, 0, 440, 440, 60, -50, 960, 960);
  let y = write(t('Zamanat mil gayi!'), 884, { max: 128, min: 50, color: FIELD, show: true });
  y = write(t(ALIAS[kind]), y + 86, { max: 56, color: MINT, show: true });
  y = write(t({ cardio: '5 minute cardio poora', heavy: '5 minute heavy workout poora', desi: '5 minute desi workout poora' }[type]), y + 88, { max: 60, color: CREAM, weight: 700 });
  if (burnt) write(t(`${burnt} calories kharch`), y + 74, { max: 60, color: CREAM });
  foot(FIELD); return c;
}

let file = null, link = '';
export async function show(drawing, alt) {
  const c = await drawing, blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .9));
  file = new File([blob], 'pol-khol.jpg', { type: 'image/jpeg' }); URL.revokeObjectURL(link); link = URL.createObjectURL(blob);
  Object.assign($('card-pic'), { src: link, alt }); $('card').showModal();
}
export function setup() {
  $('card-share').onclick = async () => {
    const pack = { files: [file], text: '#PolKhol' + (/^(localhost|127\.)/.test(location.host) ? '' : ' ' + location.origin) };
    if (navigator.canShare?.(pack)) try { return await navigator.share(pack); } catch (e) { if (e.name === 'AbortError') return; }
    Object.assign(document.createElement('a'), { href: link, download: file.name }).click();
  };
  $('card-close').onclick = () => $('card').close();
}
