// People Notes — the planets in motion. Each planet circles the sun at its
// distance, faster the closer it is (Kepler: period grows with r^1.5), so
// close people are lively and drifting ones crawl. Planets at about the same
// distance move together, so they never pass through each other. The lit
// side of each planet always faces the sun.
//
// The orbit's markup only places planets at the centre; this module puts
// them on their orbits before the first paint and keeps them moving. It
// pauses when the orbit is hidden (page open, a form up, app in background)
// and with Reduce Motion it draws them once and stays still.

import { C } from './orbit.js';

const PERIOD = 46;    // seconds per orbit at r = 60; Kepler scales the rest
const R0 = 60;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

const phase = new Map();   // id → angle (radians), kept while the app is open
let svg = null, items = [], raf = 0, last = 0, checkIn = 0, visible = true;

const omega = r => (2 * Math.PI) / (PERIOD * Math.pow(Math.max(r, 30) / R0, 1.5));

function place(it) {
  const a = phase.get(it.id);
  const x = C + it.r * Math.cos(a), y = C + it.r * Math.sin(a);
  it.el.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)})`);
  // Light comes from the centre.
  const deg = Math.atan2(C - y, C - x) * 180 / Math.PI;
  it.shade?.setAttribute('transform', `rotate(${deg.toFixed(1)})`);
}

// Planets whose bodies could touch when passing share one speed.
function groupSpeeds() {
  const sorted = [...items].sort((a, b) => a.target - b.target);
  let group = [];
  const flush = () => {
    if (!group.length) return;
    const w = omega(group.reduce((s, it) => s + it.target, 0) / group.length);
    for (const it of group) it.w = w;
    spread(group);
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

function frame(now) {
  raf = 0;
  if (!svg || !svg.isConnected) { svg = null; items = []; return; }
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if ((checkIn -= dt) <= 0) {
    checkIn = 0.4;
    visible = !document.hidden && !document.querySelector('.card.open, .stage.covered');
  }
  if (visible) {
    for (const it of items) {
      let a = phase.get(it.id) + it.w * dt;
      if (it.nudge) { const step = it.nudge * Math.min(1, dt * 2.5); a += step; it.nudge -= step; if (Math.abs(it.nudge) < 1e-4) it.nudge = 0; }
      phase.set(it.id, a);
      // Moving to a new orbit (after a talk): ease in, spiralling as it goes.
      if (it.r !== it.target) { it.r += (it.target - it.r) * Math.min(1, dt * 2.2); if (Math.abs(it.r - it.target) < 0.05) it.r = it.target; }
      place(it);
    }
  }
  raf = requestAnimationFrame(frame);
}

// Called after every render of the orbit. moved: { id, r } of a planet that
// just moved inward (it starts from its old distance).
export function attach(el, { moved } = {}) {
  if (!el) return;
  if (el !== svg) {
    svg = el;
    items = [...el.querySelectorAll('.pl')].map(g => {
      const id = g.dataset.id;
      const old = items.find(it => it.id === id);
      const target = +g.dataset.r;
      if (!phase.has(id)) phase.set(id, +g.dataset.a);
      return { id, el: g, shade: g.querySelector('.shade'), target, size: +g.dataset.size, r: old ? old.r : target, w: 0, nudge: 0 };
    });
    groupSpeeds();
  }
  if (moved) {
    const it = items.find(x => x.id === moved.id);
    if (it && moved.r > it.target) it.r = moved.r;
  }
  for (const it of items) place(it);
  if (reduced()) {
    for (const it of items) { it.r = it.target; place(it); }
    return;
  }
  if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
}
