// People Notes — moving around the orbit like a map. Pinch to zoom (about
// the point between the fingers), drag empty sky to pan, double-tap to zoom
// in on a spot or back out. Past the limits it stretches like rubber and
// springs back; a pan let go mid-swipe glides to a stop.
//
// The camera is s (zoom, 1…MAX) and t (offset, in orbit units). A point p of
// the orbit shows at C + (p − C)·s + t. Planets grow as you zoom, but names
// stay the size they are and orbit lines stay hairlines. The stars move less
// than the planets, so the sky has depth.

import { C, SIZE } from './orbit.js';

const MAX = 3;
const DOUBLE = 2;                 // zoom of a double-tap
const STAR_DEPTH = 0.3;           // how much the stars follow (0 = fixed)
const GLIDE = 1 / 0.33;           // pan glide: velocity fades with τ = 0.33 s
const SNAP = 2 * Math.PI / 0.45;  // springs for zoom and returning in bounds
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

const cam = { s: 1, tx: 0, ty: 0 };
let svg = null, world = null, sky = null, wrap = null, base = null, labels = [], px = 1;
let anim = null, raf = 0, labelS = 0;
const ptrs = new Map();           // pointerId → { x, y, onPlanet }
let pan = null, pinch = null, lastTap = null, swallowUntil = 0, listening = false;
let onPinch = () => {};

// ---------- geometry ----------

// How far the view may move at zoom s: the centre of the screen can reach
// any point of the orbit, but no further.
const bound = s => Math.max(0, s - 1) * C;

// Stretch past [lo, hi] like rubber: the further, the stiffer.
function rubber(x, lo, hi, d) {
  if (x < lo) return lo - (1 - 1 / ((lo - x) * 0.55 / d + 1)) * d;
  if (x > hi) return hi + (1 - 1 / ((x - hi) * 0.55 / d + 1)) * d;
  return x;
}
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const rubberS = s => Math.exp(rubber(Math.log(s), 0, Math.log(MAX), 0.3));

// Screen → orbit units of the svg (viewBox is square, centred).
export function viewPoint(x, y) {
  const b = wrap?.getBoundingClientRect();
  if (!b || !b.width) return null;
  const k = SIZE / Math.min(b.width, b.height);
  return { x: C + (x - (b.left + b.width / 2)) * k, y: C + (y - (b.top + b.height / 2)) * k };
}

export function screenOf(v) {
  const b = wrap?.getBoundingClientRect();
  if (!b || !b.width) return null;
  const k = Math.min(b.width, b.height) / SIZE;
  return { x: b.left + b.width / 2 + (v.x - C) * k, y: b.top + b.height / 2 + (v.y - C) * k, k };
}

// Where a view point is in the orbit, and back.
export const toWorld = q => ({ x: C + (q.x - C - cam.tx) / cam.s, y: C + (q.y - C - cam.ty) / cam.s });
export const toView = p => ({ x: C + (p.x - C) * cam.s + cam.tx, y: C + (p.y - C) * cam.s + cam.ty });
export const scale = () => cam.s;
// Screen px per orbit unit at the current zoom (for skipping invisible moves).
export const unitPx = () => px * cam.s;
export const basePx = () => px;
let onMove = () => {};
export function setOnMove(fn) { onMove = fn; }
export const busy = () => !!(pinch || pan?.active || anim);

// ---------- drawing ----------

let baked = {};                    // the view the rings are drawn at
function apply() {
  if (!svg) return;
  const { s, tx, ty } = cam;
  // Panning only slides the drawn rings (no redraw); zooming, and coming to
  // rest, draws them again so their lines stay hairlines.
  if (busy() && baked.s === s) {
    svg.style.transform = `translate3d(${((tx - baked.tx) * px).toFixed(2)}px, ${((ty - baked.ty) * px).toFixed(2)}px, 0)`;
  } else if (baked.s !== s || baked.tx !== tx || baked.ty !== ty || svg.style.transform) {
    baked = { s, tx, ty };
    world?.setAttribute('transform', `translate(${(C + tx).toFixed(2)} ${(C + ty).toFixed(2)}) scale(${s.toFixed(4)}) translate(${-C} ${-C})`);
    svg.style.transform = '';
  }
  // The stars are a separate layer: moved by the compositor, never redrawn.
  if (sky) sky.style.transform = `translate3d(${(tx * STAR_DEPTH * px).toFixed(1)}px, ${(ty * STAR_DEPTH * px).toFixed(1)}px, 0) scale(${Math.pow(s, STAR_DEPTH).toFixed(4)})`;
  // Names keep their size: undo the zoom on them, and keep the gap under
  // the planet the same on screen.
  if (s !== labelS) {
    labelS = s;
    const inv = (1 / s).toFixed(4);
    for (const l of labels) {
      l.el.setAttribute('transform', `scale(${inv})`);
      l.el.setAttribute('y', (l.R * s + l.gap).toFixed(1));
    }
  }
  const zoomed = s > 1.02 || Math.hypot(tx, ty) > 2;
  wrap?.classList.toggle('zoomed', zoomed);
  onMove();                                          // the planets follow (sky.js)
  base?.classList.toggle('cam-zoomed', zoomed);      // the glass edge is only needed then
}

// After every render of the orbit (the markup is new each time).
export function attach(el) {
  if (!el) return;
  if (el !== svg) {
    svg = el;
    world = el.querySelector('.cam');
    wrap = el.closest('.orbit-wrap');
    sky = wrap?.querySelector('.stars');
    base = wrap?.closest('.base');
    labels = [...el.querySelectorAll('.you')].map(t => {
      const R = 0;
      if (!t.dataset.y) t.dataset.y = t.getAttribute('y');
      return { el: t, R, gap: +t.dataset.y - R };
    });
    labelS = 0;
    baked = {};
  }
  // The glass under the headline reaches down to where the orbit starts.
  if (base) base.style.setProperty('--edge-h', `${wrap.offsetTop + parseFloat(getComputedStyle(wrap).paddingTop)}px`);
  px = Math.min(el.clientWidth, el.clientHeight) / SIZE || 1;     // screen px per orbit unit
  listen();
  apply();
}

// ---------- motion ----------

// Critically damped springs, one per value, each with its own stiffness.
// Zoom and offset share one when the point under a finger must stay put.
function animate(to, { v = {}, w = {} } = {}) {
  if (reduced()) { Object.assign(cam, to); anim = null; apply(); return; }
  const from = { ...cam };
  anim = { t0: performance.now(), keys: Object.keys(to).map(k => ({ k, to: to[k], d0: from[k] - to[k], v0: v[k] || 0, w: w[k] || SNAP })) };
  if (!raf) raf = requestAnimationFrame(tick);
}

function tick(now) {
  raf = 0;
  if (!anim) return;
  const t = (now - anim.t0) / 1000;
  let done = true;
  for (const a of anim.keys) {
    const e = Math.exp(-a.w * t);
    const x = a.to + (a.d0 + (a.v0 + a.w * a.d0) * t) * e;
    cam[a.k] = x;
    if (Math.abs(x - a.to) > (a.k === 's' ? 1e-4 : 0.05) || t < 0.05) done = false;
  }
  if (done) { for (const a of anim.keys) cam[a.k] = a.to; anim = null; }
  apply();
  if (anim) raf = requestAnimationFrame(tick);
}

function stop() { const was = anim; anim = null; if (raf) { cancelAnimationFrame(raf); raf = 0; } if (was) apply(); }

// Back inside the limits, keeping the point q (view units) where it is.
function settle(q) {
  const s = clamp(cam.s, 1, MAX);
  let tx = cam.tx, ty = cam.ty;
  if (q && s !== cam.s) {
    const p = toWorld(q);
    tx = q.x - C - (p.x - C) * s; ty = q.y - C - (p.y - C) * s;
  }
  const L = bound(s);
  tx = clamp(tx, -L, L); ty = clamp(ty, -L, L);
  if (s !== cam.s || tx !== cam.tx || ty !== cam.ty) animate({ s, tx, ty });
}

// Zoom to s with the orbit point under view point q staying there.
function zoomAt(q, s) {
  const p = toWorld(q);
  const L = bound(s);
  animate({ s, tx: clamp(q.x - C - (p.x - C) * s, -L, L), ty: clamp(q.y - C - (p.y - C) * s, -L, L) });
}

export function reset() { animate({ s: 1, tx: 0, ty: 0 }); }

// ---------- gestures ----------

// On the orbit: its drawing, or a planet on it.
const inSvg = e => !!svg && (e.target.closest?.('.orbit') === svg || (!!e.target.closest?.('.planets') && !!wrap?.contains(e.target)));
const mid = () => { const [a, b] = [...ptrs.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) }; };

function startPinch() {
  onPinch();                                  // a planet being dragged lets go
  pan = null;
  stop();
  const m = mid(), q = viewPoint(m.x, m.y);
  if (!q || m.d < 10) return;
  pinch = { d0: m.d, s0: cam.s, p: toWorld(q), q };
}

function listen() {
  if (listening) return;
  listening = true;

  document.addEventListener('pointerdown', e => {
    if (!inSvg(e) || (e.pointerType === 'mouse' && e.button !== 0)) return;
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, onPlanet: !!e.target.closest('.planet') });
    if (ptrs.size === 2) startPinch();
    else if (ptrs.size === 1) {
      stop();
      if (!e.target.closest('.planet')) pan = { id: e.pointerId, x: e.clientX, y: e.clientY, tx: cam.tx, ty: cam.ty, active: false, samples: [] };
    }
  });

  document.addEventListener('pointermove', e => {
    const p = ptrs.get(e.pointerId);
    if (!p) return;
    p.x = e.clientX; p.y = e.clientY;
    if (pinch && ptrs.size >= 2) {
      e.preventDefault();
      const m = mid(), q = viewPoint(m.x, m.y);
      if (!q) return;
      const s = rubberS(pinch.s0 * m.d / pinch.d0);
      // The orbit point that was under the fingers stays under them.
      let tx = q.x - C - (pinch.p.x - C) * s, ty = q.y - C - (pinch.p.y - C) * s;
      const L = bound(clamp(s, 1, MAX));
      cam.s = s; cam.tx = rubber(tx, -L, L, 90); cam.ty = rubber(ty, -L, L, 90);
      pinch.q = q;
      apply();
      return;
    }
    if (!pan || e.pointerId !== pan.id) return;
    if (!pan.active) {
      if (Math.hypot(e.clientX - pan.x, e.clientY - pan.y) < 6) return;
      pan.active = true;
      pan.x = e.clientX; pan.y = e.clientY;
    }
    e.preventDefault();
    const a = viewPoint(pan.x, pan.y), b = viewPoint(e.clientX, e.clientY);
    if (!a || !b) return;
    const L = bound(cam.s);
    cam.tx = rubber(pan.tx + b.x - a.x, -L, L, 90);
    cam.ty = rubber(pan.ty + b.y - a.y, -L, L, 90);
    const now = performance.now();
    pan.samples.push({ t: now, x: b.x - a.x, y: b.y - a.y });
    while (pan.samples.length > 2 && now - pan.samples[0].t > 100) pan.samples.shift();
    apply();
  }, { passive: false });

  const up = e => {
    const p = ptrs.get(e.pointerId);
    if (!p) return;
    ptrs.delete(e.pointerId);
    if (pinch) {
      swallowUntil = Date.now() + 400;
      if (ptrs.size < 2) {
        const q = pinch.q;
        pinch = null;
        settle(q);                    // a finger still down just rests
        if (!anim) apply();           // at rest: drawings are made sharp
      }
      return;
    }
    if (!pan || e.pointerId !== pan.id) return;
    const s = pan; pan = null;
    if (!s.active) {
      // A tap on empty sky: two quick ones zoom.
      const now = Date.now(), q = viewPoint(e.clientX, e.clientY);
      if (lastTap && now - lastTap.t < 320 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 40 && q) {
        lastTap = null;
        if (cam.s > 1.05) reset(); else zoomAt(q, DOUBLE);
      } else lastTap = { t: now, x: e.clientX, y: e.clientY };
      return;
    }
    swallowUntil = Date.now() + 400;
    // Glide on with the swipe's speed; past the edge, spring back.
    const a = s.samples[0], b = s.samples[s.samples.length - 1];
    const dt = a && b && b.t > a.t ? (b.t - a.t) / 1000 : 0;
    const vx = dt && e.type === 'pointerup' ? (b.x - a.x) / dt : 0, vy = dt && e.type === 'pointerup' ? (b.y - a.y) / dt : 0;
    const L = bound(cam.s);
    const to = {}, v = {}, w = {};
    for (const [k, vel] of [['tx', vx], ['ty', vy]]) {
      const end = cam[k] + vel / GLIDE;
      if (cam[k] < -L || cam[k] > L) { to[k] = clamp(cam[k], -L, L); v[k] = vel; w[k] = SNAP; }
      else if (end < -L || end > L) { to[k] = clamp(end, -L, L); v[k] = vel; w[k] = SNAP * 0.6; }
      else { to[k] = end; v[k] = vel; w[k] = GLIDE; }
    }
    if (Math.abs(to.tx - cam.tx) + Math.abs(to.ty - cam.ty) > 0.05) animate(to, { v, w });
    else apply();
  };
  document.addEventListener('pointerup', up);
  document.addEventListener('pointercancel', up);

  // Trackpad and mouse: pinch (ctrl + wheel) zooms, scrolling pans.
  document.addEventListener('wheel', e => {
    if (!inSvg(e)) return;
    e.preventDefault();
    stop();
    const q = viewPoint(e.clientX, e.clientY);
    if (!q) return;
    if (e.ctrlKey) {
      const s = clamp(cam.s * Math.exp(-e.deltaY * 0.01), 1, MAX), p = toWorld(q);
      cam.s = s; cam.tx = q.x - C - (p.x - C) * s; cam.ty = q.y - C - (p.y - C) * s;
    } else {
      const k = viewPoint(1, 0).x - viewPoint(0, 0).x;
      cam.tx -= e.deltaX * k; cam.ty -= e.deltaY * k;
    }
    const L = bound(cam.s);
    cam.tx = clamp(cam.tx, -L, L); cam.ty = clamp(cam.ty, -L, L);
    apply();
  }, { passive: false });

  // A pan or pinch that ends on a planet must not open its page.
  document.addEventListener('click', e => {
    if (Date.now() < swallowUntil && e.target.closest?.('.planet')) { e.preventDefault(); e.stopPropagation(); }
  }, true);
}

// sky.js: let go of a dragged planet when a second finger starts a pinch.
export function setOnPinch(fn) { onPinch = fn; }
