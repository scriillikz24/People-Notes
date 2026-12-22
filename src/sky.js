// People Notes — the planets in motion. Each planet circles the sun at its
// distance, faster the closer it is (Kepler: period grows with r^1.5), so
// close people are lively and drifting ones crawl. Planets at about the same
// distance move together, so they never pass through each other. The lit
// side of each planet always faces the sun.
//
// A planet can be grabbed and dragged around its own orbit (its distance
// means something, so it stays on it). Let go mid-swipe and it keeps the
// spin, slowing back to its own pace; planets sharing an orbit push each
// other along like beads on a ring. A tap still opens the person's page.
//
// The orbit's markup only places planets at the centre; this module puts
// them on their orbits before the first paint and keeps them moving. It
// pauses when the orbit is hidden (page open, a form up, app in background)
// and with Reduce Motion it draws them once and stays still.

import { C, SIZE } from './orbit.js';
import { moonPos, moonStart } from './planets.js';
import * as camera from './camera.js';

const PERIOD = 46;    // seconds per orbit at r = 60; Kepler scales the rest
const R0 = 60;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

const SPIN_FADE = 1.4;      // seconds for a flung planet's extra spin to fade
const MAX_SPIN = 7;        // rad/s

const phase = new Map();   // id → angle (radians), kept while the app is open
let svg = null, items = [], groups = [], raf = 0, last = 0, checkIn = 0, visible = true;
let drag = null, swallowClickUntil = 0, listening = false, wrap = null;
let heroSvg = null, heroMoons = [], heroR = 0, heroVisible = false;
let moonClock = 0, heroClock = 0;
const MOON_PERIOD = 7;     // seconds per moon orbit (the inner moon; others a bit slower)

// Moons circle their planet on a tilted orbit; on the far side they hide
// behind it.
// Each moon is a small layer of its own: the GPU moves it and the planet is
// not drawn again. px: screen px per unit of the planet's drawing.
function placeMoons(list, R, clock) {
  for (const m of list) {
    const p = moonPos(R, moonStart(m.k, m.n) + clock * 2 * Math.PI / (MOON_PERIOD * (1 + 0.35 * m.k)));
    const half = m.half * m.px / m.drawn;
    m.el.style.transform = `translate3d(${(p.x * m.px - half).toFixed(2)}px, ${(p.y * m.px - half).toFixed(2)}px, 0)${m.px === m.drawn ? '' : ` scale(${(m.px / m.drawn).toFixed(4)})`}`;
    if (p.behind !== m.behind) { m.behind = p.behind; m.el.style.visibility = p.behind ? 'hidden' : ''; }
  }
}
const moonsOf = root => [...(root?.querySelectorAll('.hmoon') || [])].map(m => ({ el: m, k: +m.dataset.k, n: +m.dataset.n,
  px: +m.dataset.px, drawn: +m.dataset.px, half: +m.dataset.half, unit: +m.dataset.half / +m.dataset.px, behind: null }));
// Zooming only scales a moon; at rest it is drawn again at its new size.
function sizeMoons(it, u) {
  for (const m of it.moons) {
    m.px = u;
    if (camera.busy() && it.moonU) continue;
    m.drawn = u; m.half = m.unit * u;
    m.el.setAttribute('width', (2 * m.half).toFixed(1)); m.el.setAttribute('height', (2 * m.half).toFixed(1));
  }
  it.moonU = u;
}

const omega = r => (2 * Math.PI) / (PERIOD * Math.pow(Math.max(r, 30) / R0, 1.5));

// Each planet is its own layer, moved with a CSS transform: the GPU slides
// it, nothing is redrawn. Positions are px from the orbit's centre, through
// the camera (zoom and pan). A move under a third of a device pixel is
// skipped.
function place(it) {
  const a = phase.get(it.id);
  const x = C + it.r * Math.cos(a), y = C + it.r * Math.sin(a);
  const v = camera.toView({ x, y }), k = camera.basePx();
  const X = (v.x - C) * k, Y = (v.y - C) * k;
  const q = 1 / (3 * (window.devicePixelRatio || 1));
  if (it.X == null || Math.abs(X - it.X) >= q || Math.abs(Y - it.Y) >= q) {
    it.X = X; it.Y = Y;
    it.el.style.transform = `translate3d(${X.toFixed(2)}px, ${Y.toFixed(2)}px, 0)`;
  }
  // Light comes from the centre.
  // (Turning it draws this planet again, so it turns in steps too small to see.)
  const deg = Math.round(Math.atan2(C - y, C - x) * 60 / Math.PI) * 3;
  if (it.shade && deg !== it.deg) { it.deg = deg; it.shade.setAttribute('transform', `rotate(${deg})`); }
}

// A drawing grows with the zoom. At rest it is resized, so it is drawn
// again sharp; while a pinch or a zoom animation is going, its drawn layer is
// just scaled by the GPU (no drawing every frame), and resized when it ends.
function sizePart(el, E, u, st) {
  if ((camera.busy() || st.soft) && st.u) {
    const k = u / st.u;
    if (k !== st.k) { st.k = k; el.style.transform = Math.abs(k - 1) < 1e-4 ? '' : `scale(${k.toFixed(4)})`; }
    return;
  }
  if (u === st.u && st.k === 1) return;
  st.u = u; st.k = 1;
  const half = E * u;
  Object.assign(el.style, { width: `${(2 * half).toFixed(2)}px`, height: `${(2 * half).toFixed(2)}px`, left: `${(-half).toFixed(2)}px`, top: `${(-half).toFixed(2)}px`, transform: '' });
}
// A name stays the same size, just under the body.
function size(it) {
  const u = camera.unitPx();
  sizePart(it.pl, it.B, u, it.st || (it.st = {}));
  const top = (it.above ? -it.size * u - it.gap - NAME_H : it.size * u + it.gap).toFixed(1);
  if (it.label && top !== it.top) { it.top = top; it.label.style.transform = `translate(-50%, ${top}px)`; }
  if (it.moons.length && (it.moonU !== u || it.moons[0].drawn !== u)) { sizeMoons(it, u); placeMoons(it.moons, it.size, moonClock); }
  if (it.spark) {
    it.spark.at.style.transform = `translate(${(it.spark.x * u).toFixed(2)}px, ${(it.spark.y * u).toFixed(2)}px)`;
    sizePart(it.spark.svg, 10, u, it.spark);
  }
}

// The sun: at the orbit's centre, through the camera.
let sunEl = null, sunParts = [];
function placeSun() {
  if (!sunEl) return;
  const v = camera.toView({ x: C, y: C }), k = camera.basePx(), u = camera.unitPx();
  sunEl.style.transform = `translate3d(${((v.x - C) * k).toFixed(2)}px, ${((v.y - C) * k).toFixed(2)}px, 0)`;
  for (const p of sunParts) sizePart(p.el, p.E, u, p);
}

function follow() {
  placeSun();
  for (const it of items) { size(it); place(it); }
}

// Names sit under their planets. As planets go round, one can come to lie on
// the sun or on another planet; then it moves above its planet, if there is
// more room there. (Looked at a few times a second.)
const NAME_H = 18;
// Widths measured before the handwriting font arrived are wrong.
document.fonts?.ready.then(() => { for (const it of items) it.nameW = 0; });
function freeNames() {
  const u = camera.unitPx();
  const at = items.map(it => { const a = phase.get(it.id); return { x: it.r * Math.cos(a) * u, y: it.r * Math.sin(a) * u, r: it.size * u }; });
  const sun = { x: 0, y: 0, r: 22 * u };
  items.forEach((it, i) => {
    if (!it.label) return;
    it.nameW ||= it.label.offsetWidth / 2;
    const p = at[i], d = p.r + it.gap;
    // How deep the name would cover the discs around it (0: free).
    const cover = y0 => {
      let sum = 0;
      for (const o of [sun, ...at]) {
        if (o === p) continue;
        const dx = Math.max(0, Math.abs(o.x - p.x) - it.nameW), dy = Math.max(0, y0 - o.y, o.y - y0 - NAME_H);
        sum += Math.max(0, o.r + 3 - Math.hypot(dx, dy));      // (with a little air)
      }
      return sum;
    };
    const below = cover(p.y + d), above = cover(p.y - d - NAME_H);
    // Stay put unless the other side is clearly better; prefer below.
    const flip = it.above ? below === 0 || below < above - 4 : below > 1 && above < below - 1;
    if (flip) {                       // it fades in there, not sliding across the planet
      it.above = !it.above; size(it);
      if (!reduced()) it.label.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, easing: 'ease-out' });
    }
  });
}

// Planets whose bodies could touch when passing share one speed.
function groupSpeeds() {
  const sorted = [...items].sort((a, b) => a.target - b.target);
  let group = [];
  groups = [];
  const flush = () => {
    if (!group.length) return;
    const w = omega(group.reduce((s, it) => s + it.target, 0) / group.length);
    for (const it of group) { it.w = w; it.group = group; }
    spread(group);
    groups.push(group);
    group = [];
  };
  for (const it of sorted) {
    const prev = group[group.length - 1];
    if (prev && it.target - prev.target >= prev.size + it.size + 6) flush();
    group.push(it);
  }
  flush();
}

// Inside a group, make sure neighbours keep a gap (eased, not jumped).
function spread(group) {
  if (group.length < 2) return;
  const byA = [...group].sort((a, b) => norm(phase.get(a.id)) - norm(phase.get(b.id)));
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < byA.length; i++) {
      const a = byA[i], b = byA[(i + 1) % byA.length];
      const r = (a.target + b.target) / 2;
      const need = (a.size + b.size + 14) / r;
      let gap = norm(phase.get(b.id) + (b.nudge || 0)) - norm(phase.get(a.id) + (a.nudge || 0));
      if (gap < 0) gap += 2 * Math.PI;
      if (byA.length === 2 && i === 1) break;
      if (gap < need) b.nudge = (b.nudge || 0) + (need - gap);
    }
  }
}
const norm = a => ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);

// Planets on one orbit can't overlap: when two touch, they push apart and
// share their extra spin (like beads on a ring). A held planet doesn't move.
function collide(group) {
  if (group.length < 2) return;
  const byA = [...group].sort((a, b) => norm(phase.get(a.id)) - norm(phase.get(b.id)));
  const n = byA.length;
  for (let i = 0; i < (n === 2 ? 2 : n); i++) {
    const a = byA[i], b = byA[(i + 1) % n];
    let gap = norm(phase.get(b.id)) - norm(phase.get(a.id));
    if (gap < 0) gap += 2 * Math.PI;
    const need = (a.size + b.size + 10) / ((a.r + b.r) / 2);
    if (gap >= need) continue;
    const over = need - gap;
    if (a.held && b.held) continue;
    if (a.held) phase.set(b.id, phase.get(b.id) + over);
    else if (b.held) phase.set(a.id, phase.get(a.id) - over);
    else { phase.set(a.id, phase.get(a.id) - over / 2); phase.set(b.id, phase.get(b.id) + over / 2); }
    // Coming together: share the spin.
    if (a.boost > b.boost || a.held || b.held) {
      const shared = a.held ? Math.max(0, b.boost) : b.held ? Math.min(0, a.boost) : (a.boost + b.boost) / 2;
      if (!a.held) a.boost = shared;
      if (!b.held) b.boost = shared;
    }
  }
}

// The planets drift slowly, so on their own they are drawn 30 times a
// second (half the work); while a finger is on them or the view moves, 60.
const IDLE_STEP = 1000 / 30 - 2;
const lively = () => drag?.active || camera.busy() || items.some(it => it.boost || it.nudge || it.r !== it.target);

// While a page opens over the orbit, the planets wait (they are behind the
// dimmed, receding orbit, and the card's motion gets the whole frame).
let paused = false;
export function pause(on) {
  if (paused === on) return;
  paused = on;
  svg?.closest('.base')?.classList.toggle('receding', on);
  if (!on && svg && !raf && !reduced()) { last = performance.now(); raf = requestAnimationFrame(frame); }
}

function frame(now) {
  raf = 0;
  if (!svg || !svg.isConnected) { svg = null; items = []; return; }
  if (now - last < IDLE_STEP && !lively()) { raf = requestAnimationFrame(frame); return; }
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if ((checkIn -= dt) <= 0) {
    checkIn = 0.4;
    if (visible && !paused) freeNames();
    const covered = document.hidden || !!document.querySelector('.stage.covered');
    const open = !!document.querySelector('.card.open');
    visible = !covered && !open;
    heroVisible = !covered && open && !!heroSvg?.isConnected;
  }
  if (heroVisible) { heroClock += dt; placeMoons(heroMoons, heroR, heroClock); }
  // (Paused while a page opens over the orbit; the page's moons still turn.)
  if (visible && !paused) {
    moonClock += dt;
    const fade = Math.exp(-dt / SPIN_FADE);
    for (const it of items) {
      if (!it.held) {
        let a = phase.get(it.id) + (it.w + it.boost) * dt;
        if (it.nudge) { const step = it.nudge * Math.min(1, dt * 2.5); a += step; it.nudge -= step; if (Math.abs(it.nudge) < 1e-4) it.nudge = 0; }
        phase.set(it.id, a);
        it.boost *= fade;
        if (Math.abs(it.boost) < 0.005) it.boost = 0;
      }
      // Moving to a new orbit (after a talk): ease in, spiralling as it goes.
      if (it.r !== it.target) { it.r += (it.target - it.r) * Math.min(1, dt * 2.2); if (Math.abs(it.r - it.target) < 0.05) it.r = it.target; }
    }
    for (const g of groups) collide(g);
    for (const it of items) { place(it); if (it.moons.length) placeMoons(it.moons, it.size, moonClock); }
  }
  raf = requestAnimationFrame(frame);
}

// A follow-up's spark: a layer on its planet; it twinkles by CSS.
function sparkOf(a) {
  const at = a.querySelector('.spark-at');
  return at ? { at, svg: at.querySelector('.spark-svg'), x: +at.dataset.x, y: +at.dataset.y } : null;
}

// Called after every render of the orbit. moved: { id, r } of a planet that
// just moved inward (it starts from its old distance).
export function attach(el, { moved } = {}) {
  if (!el) return;
  if (el !== svg) {
    svg = el;
    wrap = el.closest('.orbit-wrap');
    items = [...wrap.querySelectorAll('.planets .planet')].map(a => {
      const id = a.dataset.id;
      const old = items.find(it => it.id === id);
      const target = +a.dataset.r;
      if (!phase.has(id)) phase.set(id, +a.dataset.a);
      const pl = a.querySelector('.pl');
      return { id, el: a, link: a, pl, label: a.querySelector('.dot-name'), shade: pl.querySelector('.shade'), moons: moonsOf(a), spark: sparkOf(a),
        target, size: +a.dataset.size, B: +a.dataset.b, gap: +a.dataset.gap, r: old ? old.r : target, w: 0, nudge: 0, boost: old ? old.boost : 0, held: false, above: !!old?.above };
    });
    groupSpeeds();
    sunEl = wrap.querySelector('.sun');
    sunParts = sunEl ? [...sunEl.querySelectorAll('.sun-part')].map(el => ({ el, E: +el.dataset.e, soft: !!el.dataset.soft })) : [];
    // The twinkling stars' places (set here: the page allows no inline styles).
    for (const d of wrap.querySelectorAll('.tw')) { d.style.left = d.dataset.x; d.style.top = d.dataset.y; }
  }
  if (moved) {
    const it = items.find(x => x.id === moved.id);
    if (it && moved.r > it.target) it.r = moved.r;
  }
  listen();
  camera.attach(el);
  follow();
  freeNames();
  for (const it of items) if (it.moons.length) placeMoons(it.moons, it.size, moonClock);
  if (reduced()) {
    for (const it of items) { it.r = it.target; place(it); }
    return;
  }
  if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
}

// ---------- dragging a planet around its orbit ----------

// Finger → orbit coordinates. From the drawn box, which includes every CSS
// transform on the way (Safari's getScreenCTM can leave those out).
// The camera (zoom and pan) is undone too.
function svgPoint(e) {
  const q = camera.viewPoint(e.clientX, e.clientY);
  return q && camera.toWorld(q);
}

// A second finger turns a planet drag into a pinch of the whole orbit.
function letGo() {
  const s = drag; drag = null;
  if (!s?.active) return;
  swallowClickUntil = Date.now() + 400;
  s.it.held = false;
  s.it.link.classList.remove('grabbed');
  hint(null);
}

function hint(it) {
  const ring = svg?.querySelector('.orbit-hint');
  if (!ring) return;
  if (it) ring.setAttribute('r', it.r.toFixed(1));
  ring.classList.toggle('on', !!it);
}

function listen() {
  if (listening) return;
  listening = true;
  camera.setOnPinch(letGo);
  camera.setOnMove(() => { if (svg) follow(); });

  document.addEventListener('pointerdown', e => {
    drag = null;
    if (!svg || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const link = e.target.closest?.('.planet');
    if (!link || !wrap?.contains(link)) return;
    const it = items.find(x => x.link === link);
    const p = svgPoint(e);
    if (!it || !p) return;
    drag = { it, id: e.pointerId, x: e.clientX, y: e.clientY, active: false,
      last: Math.atan2(p.y - C, p.x - C), turned: 0, samples: [] };
  });

  document.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const { it } = drag;
    if (!drag.active) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 7) return;
      drag.active = true;
      it.held = true; it.boost = 0; it.nudge = 0;
      it.link.classList.add('grabbed');
      hint(it);
    }
    e.preventDefault();
    const p = svgPoint(e);
    if (!p) return;
    // Follow the finger's angle around the sun, from where it grabbed.
    const a = Math.atan2(p.y - C, p.x - C);
    let d = a - drag.last;
    if (d > Math.PI) d -= 2 * Math.PI;
    if (d < -Math.PI) d += 2 * Math.PI;
    drag.last = a;
    drag.turned += d;
    phase.set(it.id, phase.get(it.id) + d);
    const now = performance.now();
    drag.samples.push({ t: now, a: drag.turned });
    while (drag.samples.length > 2 && now - drag.samples[0].t > 100) drag.samples.shift();
    if (!raf) { if (it.group) collide(it.group); for (const x of items) place(x); }
  }, { passive: false });

  const up = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const s = drag; drag = null;
    if (!s.active) return;            // a tap: the link opens the page
    swallowClickUntil = Date.now() + 400;
    s.it.held = false;
    s.it.link.classList.remove('grabbed');
    hint(null);
    // Keep the spin of the swipe; it fades back to the planet's own pace.
    const a = s.samples[0], b = s.samples[s.samples.length - 1];
    const v = a && b && b.t > a.t ? (b.a - a.a) / ((b.t - a.t) / 1000) : 0;
    if (!reduced() && e.type === 'pointerup') s.it.boost = Math.max(-MAX_SPIN, Math.min(MAX_SPIN, v - s.it.w));
  };
  document.addEventListener('pointerup', up);
  document.addEventListener('pointercancel', up);

  // A drag must not also open the page.
  document.addEventListener('click', e => {
    if (Date.now() < swallowClickUntil && e.target.closest?.('.planet')) { e.preventDefault(); e.stopPropagation(); }
  }, true);
}

// ---------- the page header's planet ----------

// The big planet at the top of a person's page: its moons keep circling
// while the page is open.
export function attachHero(el) {
  heroSvg = el || null;
  heroMoons = el ? moonsOf(el.parentNode) : [];
  heroR = el ? +el.dataset.r : 0;
  if (heroMoons.length) placeMoons(heroMoons, heroR, heroClock);
  if (el && !raf && !reduced()) { last = performance.now(); raf = requestAnimationFrame(frame); }
}

// ---------- for the flight between orbit and page ----------

// Where a person's planet is on screen now: centre, radius in px, and the
// angle the sunlight comes from.
export function planetScreen(id) {
  const it = items.find(x => x.id === id);
  if (!it || !svg) return null;
  const a = phase.get(id);
  const px = C + it.r * Math.cos(a), py = C + it.r * Math.sin(a);
  const at = camera.screenOf(camera.toView({ x: px, y: py }));
  if (!at) return null;
  return { x: at.x, y: at.y, r: it.size * at.k * camera.scale(),
    light: Math.atan2(C - py, C - px) * 180 / Math.PI };
}

// Hide a planet on its orbit while its copy is flying.
export function hide(id, on) {
  items.find(x => x.id === id)?.el.classList.toggle('flying', on);
}
