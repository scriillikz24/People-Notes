// People Notes — the planet's flight. When a person's page opens, their
// planet lifts off its orbit and grows into the big planet at the top of the
// page; closing the page flies it back. It is driven by the card's position
// (0 = card resting low, 1 = page open), so it follows a drag, a flick or a
// spring exactly, frame by frame.
//
// A copy of the header's planet does the flying, above everything; the
// planet on the orbit and the one in the header hide until it lands.

import * as sky from './sky.js';
import * as sheet from './sheet.js';

let fly = null;      // { id, el, origin, from, to, R, shift }

const lerp = (a, b, t) => a + (b - a) * t;
const HEADER_LIGHT = -135;   // the page lights its planet from the upper left

// Everything is measured once when the flight starts; after that each
// position is only computed (reading layout while the card moves would make
// the browser lay out the page again every frame).
//
// Following a finger: start or end the flight as the card leaves or reaches
// a resting place. (flyer() then says where the planet is.)
export function progress(p, id, cardDy = 0, shift = 0) {
  if (!id || p <= sheet.LIFT || p >= 0.999) { land(p < 0.5); return; }
  takeOff(p, id, cardDy, shift);
}

// The card is about to glide by itself: be in the air from the first frame.
export function takeOff(p, id, cardDy = 0, shift = 0) {
  if (!id || (fly && fly.id === id)) return;
  land();
  const header = document.querySelector('.full .hero-planet');
  const at = sky.planetScreen(id);
  const base = document.querySelector('.base');
  if (!header || header.dataset.id !== id || !at || !base) return;
  // The orbit as it would be with nothing receding.
  const origin = { x: base.offsetLeft + base.offsetWidth / 2, y: base.offsetTop };
  const r = sheet.recede(p);
  const from = { x: origin.x + (at.x - origin.x) / r.scale, y: origin.y + (at.y - r.dy - origin.y) / r.scale, r: at.r / r.scale };
  const b = header.getBoundingClientRect();
  const R = +header.dataset.r;
  const to = { x: b.left + b.width / 2, y: b.top + b.height / 2 - cardDy, r: R * (b.width / 160) };
  const el = header.cloneNode(true);
  el.removeAttribute('data-id');
  el.setAttribute('class', 'hero-fly');
  // On the orbit the light comes from the sun, on the page from the upper
  // left: it turns from one to the other as the planet sets off.
  const shade = el.querySelector('.shade');
  if (shade) {
    const a = p > 0.5 ? HEADER_LIGHT : at.light, z = p > 0.5 ? at.light : HEADER_LIGHT;
    shade.removeAttribute('transform');
    shade.style.transform = `rotate(${a.toFixed(1)}deg)`;
    const turn = ((z - a) % 360 + 540) % 360 - 180;      // the short way round
    requestAnimationFrame(() => requestAnimationFrame(() => { shade.style.transform = `rotate(${(a + turn).toFixed(1)}deg)`; }));
  }
  // The rising card's header passes the planet's height at p = meet. The
  // planet waits on its orbit until about then, and rides along from there
  // (blending evenly all the way would swing it below its orbit and back).
  const meet = Math.min(0.75, Math.max(sheet.LIFT + 0.25, 1 - (from.y - to.y) / sheet.travel()));
  fly = { id, el, origin, from, to, R, shift, meet };
  el.style.transform = where(p, cardDy, shift);
  document.body.appendChild(el);
  if (p < 0.5) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180 });     // (the orbit's own fades out under it)
  header.classList.add('away');
  sky.hide(id, true);
}

function where(p, cardDy, shift) {
  // Where the planet sits on the receding orbit (which also glides down when
  // the drawer tucks away)…
  const r = sheet.recede(p), o = fly.origin;
  const from = { x: o.x + (fly.from.x - o.x) * r.scale, y: o.y + (fly.from.y + shift - fly.shift - o.y) * r.scale + r.dy, r: fly.from.r * r.scale };
  // …and where the header is on the moving card.
  const to = { x: fly.to.x, y: fly.to.y + cardDy, r: fly.to.r };
  const t = Math.min(1, Math.max(0, (p - fly.meet + 0.25) / 0.5)), w = t * t * (3 - 2 * t);
  const x = lerp(from.x, to.x, w), y = lerp(from.y, to.y, w);
  const s = lerp(from.r, to.r, w) / fly.R;       // the copy is 160×108 px at scale 1
  return `translate3d(${(x - 80 * s).toFixed(2)}px, ${(y - 54 * s).toFixed(2)}px, 0px) scale(${s.toFixed(4)})`;
}

// For sheet.js: the flying planet and its place, or null when none flies.
export const flyer = (p, cardDy, shift) => (fly ? [fly.el, { transform: where(p, cardDy, shift) }] : null);

function land(home = false) {
  if (!fly) return;
  // Back on the orbit, where the planet may be dimmer: melt into it.
  const el = fly.el;
  if (home && el.animate) el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' }).onfinish = () => el.remove();
  else el.remove();
  sky.hide(fly.id, false);
  document.querySelectorAll('.hero-planet.away').forEach(h => h.classList.remove('away'));
  fly = null;
}
