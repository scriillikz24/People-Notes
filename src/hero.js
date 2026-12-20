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

let fly = null;      // { id, el, shade }

const lerp = (a, b, t) => a + (b - a) * t;
const lerpAngle = (a, b, t) => a + ((((b - a) % 360) + 540) % 360 - 180) * t;
const HEADER_LIGHT = -135;   // the page lights its planet from the upper left

// Everything is measured once when the flight starts; after that each frame
// only computes (reading layout while the card moves would make the browser
// lay out the page again every frame).
export function progress(p, id, cardDy = 0) {
  if (!id || p <= 0.001 || p >= 0.999) { land(); return; }
  if (!fly || fly.id !== id) {
    land();
    const header = document.querySelector('.full .hero-planet');
    if (!header || header.dataset.id !== id || !takeOff(id, header, p, cardDy)) return;
  }
  // Where the planet sits on the receding orbit…
  const r = sheet.recede(p), o = fly.origin;
  const from = { x: o.x + (fly.from.x - o.x) * r.scale, y: o.y + (fly.from.y - o.y) * r.scale + r.dy, r: fly.from.r * r.scale };
  // …and where the header is on the moving card.
  const to = { x: fly.to.x, y: fly.to.y + cardDy, r: fly.to.r };
  const x = lerp(from.x, to.x, p), y = lerp(from.y, to.y, p);
  const s = lerp(from.r, to.r, p) / fly.R;       // the copy is 160×108 px at scale 1
  fly.el.style.transform = `translate3d(${(x - 80 * s).toFixed(2)}px, ${(y - 54 * s).toFixed(2)}px, 0) scale(${s.toFixed(4)})`;
  const deg = Math.round(lerpAngle(fly.from.light, HEADER_LIGHT, p));
  if (deg !== fly.deg) { fly.deg = deg; fly.shade?.setAttribute('transform', `rotate(${deg})`); }
}

function takeOff(id, header, p, cardDy) {
  const at = sky.planetScreen(id);
  const base = document.querySelector('.base');
  if (!at || !base) return false;
  // The orbit as it would be with nothing receding.
  const origin = { x: base.offsetLeft + base.offsetWidth / 2, y: base.offsetTop };
  const r = sheet.recede(p);
  const from = { x: origin.x + (at.x - origin.x) / r.scale, y: origin.y + (at.y - r.dy - origin.y) / r.scale, r: at.r / r.scale, light: at.light };
  const b = header.getBoundingClientRect();
  const R = +header.dataset.r;
  const to = { x: b.left + b.width / 2, y: b.top + b.height / 2 - cardDy, r: R * (b.width / 160) };
  const el = header.cloneNode(true);
  el.querySelector('.moons')?.remove();
  el.removeAttribute('data-id');
  el.setAttribute('class', 'hero-fly');
  document.body.appendChild(el);
  fly = { id, el, shade: el.querySelector('.shade'), origin, from, to, R, deg: null };
  header.classList.add('away');
  sky.hide(id, true);
  return true;
}

function land() {
  if (!fly) return;
  fly.el.remove();
  sky.hide(fly.id, false);
  document.querySelectorAll('.hero-planet.away').forEach(h => h.classList.remove('away'));
  fly = null;
}
