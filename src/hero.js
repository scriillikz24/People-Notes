// People Notes — the planet's flight. When a person's page opens, their
// planet lifts off its orbit and grows into the big planet at the top of the
// page; closing the page flies it back. It is driven by the card's position
// (0 = card resting low, 1 = page open), so it follows a drag, a flick or a
// spring exactly, frame by frame.
//
// A copy of the header's planet does the flying, above everything; the
// planet on the orbit and the one in the header hide until it lands.

import * as sky from './sky.js';

let fly = null;      // { id, el, shade }

const lerp = (a, b, t) => a + (b - a) * t;
const lerpAngle = (a, b, t) => a + ((((b - a) % 360) + 540) % 360 - 180) * t;
const HEADER_LIGHT = -135;   // the page lights its planet from the upper left

export function progress(p, id) {
  if (!id || p <= 0.001 || p >= 0.999) { land(); return; }
  const header = document.querySelector('.full .hero-planet');
  const from = sky.planetScreen(id);
  if (!header || header.dataset.id !== id || !from) { land(); return; }
  if (!fly || fly.id !== id) { land(); takeOff(id, header); }
  // The header moves with the card, so read where it is in this frame.
  const b = header.getBoundingClientRect();
  const R = +header.dataset.r;
  const to = { x: b.left + b.width / 2, y: b.top + b.height / 2, r: R * (b.width / 160) };
  const x = lerp(from.x, to.x, p), y = lerp(from.y, to.y, p);
  const s = lerp(from.r, to.r, p) / R;       // the copy is 160×108 px at scale 1
  fly.el.style.transform = `translate3d(${(x - 80 * s).toFixed(2)}px, ${(y - 54 * s).toFixed(2)}px, 0) scale(${s.toFixed(4)})`;
  fly.shade?.setAttribute('transform', `rotate(${lerpAngle(from.light, HEADER_LIGHT, p).toFixed(1)})`);
}

function takeOff(id, header) {
  const el = header.cloneNode(true);
  el.querySelector('.moons')?.remove();
  el.removeAttribute('data-id');
  el.setAttribute('class', 'hero-fly');
  document.body.appendChild(el);
  fly = { id, el, shade: el.querySelector('.shade') };
  header.classList.add('away');
  sky.hide(id, true);
}

function land() {
  if (!fly) return;
  fly.el.remove();
  sky.hide(fly.id, false);
  document.querySelectorAll('.hero-planet.away').forEach(h => h.classList.remove('away'));
  fly = null;
}
