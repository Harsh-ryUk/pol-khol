// A photo toon doing the workout: the cut-out packet with simple bouncing arms and legs. No drawn frames, only CSS.
import { skin } from '/toon.js';
const MOVES = { cardio: ['march', 'jack', 'knees', 'rope', 'march'], heavy: ['squat', 'push', 'lunge', 'plank', 'squat'], desi: ['bhangra', 'squat', 'sweep', 'garba', 'bhangra'], bail: ['flat'] };
const MOOD = ['smug', 'frus', 'ang', 'tired', 'cry'];

export function puppet(id, type, minute) {
  const t = skin(id), foot = 88, w = t.w * 100, h = t.h * 100, reach = Math.min(17, Math.max(12, h * .24)), sx = w / 2 * .94, sy = foot - h * .46, hx = Math.min(w * .27, 13), box = document.createElement('div');
  // Joints: each limb hangs from its own point, and the lower half hangs from the end of the upper half.
  const arm = (side, x) => `<g class="arm ${side}" style="transform-origin:${x}px ${sy}px"><path d="M${x} ${sy}v${reach}"/><g class="fore" style="transform-origin:${x}px ${sy + reach}px"><path d="M${x} ${sy + reach}v${reach * .8}"/><circle class="glove" cx="${x}" cy="${sy + reach * 1.8 + 2}" r="4.6"/></g></g>`;
  const leg = (side, x, s) => `<g class="leg ${side}" style="transform-origin:${x}px ${foot - 2}px"><path d="M${x} ${foot - 2}v15"/><g class="shin" style="transform-origin:${x}px ${foot + 13}px"><path d="M${x} ${foot + 13}v13"/><path class="sock" d="M${x} ${foot + 21}v5"/><ellipse class="shoe" cx="${x + s * 2.4}" cy="${foot + 28}" rx="7" ry="4.2"/></g></g>`;
  box.className = 'puppet ' + MOVES[type][minute]; box.style.setProperty('--limb', t.limb); box.style.setProperty('--w', t.w);
  box.innerHTML = `<i class="ground"></i><div class="whole"><svg viewBox="0 0 100 124" aria-hidden="true">${leg('l', 50 - hx, -1)}${leg('r', 50 + hx, 1)}${arm('l', 50 - sx)}${arm('r', 50 + sx)}</svg><img alt="" src="${t.frames[type === 'bail' ? 'cry' : MOOD[minute]]}"></div>`;
  return box;
}
