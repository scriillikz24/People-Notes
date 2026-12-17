// Orbit layout — pure math, no DOM. Turns each person's warmth ratio
// (days since last talk ÷ their rhythm) into a spot on the orbit.

export const SIZE = 342;            // the orbit's square, in px
export const C = SIZE / 2;          // centre
export const YOU_R = 22;            // radius of the "You" circle
export const DOT_R = 13;            // radius of a person's dot
// Ring borders: close | ok | due | drifting (dashed). Same order as core's levels.
export const RINGS = { close: 80, ok: 114, due: 144, max: 157 };

// ratio 0 → just outside "You"; 0.5 → close ring; 1 → ok ring; 1.5 → dashed
// ring; 3 or more → the outer edge.
export function radiusFor(ratio) {
  const r = Math.max(0, ratio);
  const seg = (a, b, ra, rb) => ra + (rb - ra) * ((Math.min(r, b) - a) / (b - a));
  if (r <= 0.5) return seg(0, 0.5, YOU_R + DOT_R + 4, RINGS.close);
  if (r <= 1) return seg(0.5, 1, RINGS.close, RINGS.ok);
  if (r <= 1.5) return seg(1, 1.5, RINGS.ok, RINGS.due);
  return seg(1.5, 3, RINGS.due, RINGS.max);
}

// Stable angle from the person's id, so dots don't jump around between visits.
export function angleFor(id) {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) { h ^= id.charCodeAt(i); h = Math.imul(h, 16777619); }
  return ((h >>> 0) % 3600) / 3600 * Math.PI * 2;
}

const pos = (r, a) => ({ x: C + r * Math.cos(a), y: C + r * Math.sin(a) });

// rows: [{ id, ratio }] → [{ id, r, a, x, y }]. Nudges angles apart so dots
// at similar distances never sit on top of each other.
export function layout(rows, minGap = 2 * DOT_R + 12) {
  const MIN_R = YOU_R + DOT_R + 4, SLACK = 12;
  const pts = rows.map(row => {
    const r = radiusFor(row.ratio), a = angleFor(row.id);
    return { id: row.id, r0: r, ...pos(r, a) };
  });
  // Push overlapping dots apart, then pull each back within a few px of the
  // distance its time-since-talk gives it, so the orbit still reads true.
  for (let pass = 0; pass < 200; pass++) {
    let moved = false;
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        const p = pts[i], q = pts[j];
        let dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy);
        if (d >= minGap) continue;
        if (d < 0.01) { dx = Math.cos(i + j); dy = Math.sin(i + j); d = 1; }
        const push = (minGap - d) / 2 + 0.25;
        p.x -= dx / d * push; p.y -= dy / d * push;
        q.x += dx / d * push; q.y += dy / d * push;
        moved = true;
      }
    }
    for (const p of pts) {
      const a = Math.atan2(p.y - C, p.x - C);
      const r = Math.min(Math.max(Math.hypot(p.x - C, p.y - C), p.r0 - SLACK, MIN_R), p.r0 + SLACK, RINGS.max);
      Object.assign(p, pos(r, a));
    }
    if (!moved) break;
  }
  return pts.map(p => ({ id: p.id, r: Math.hypot(p.x - C, p.y - C), a: Math.atan2(p.y - C, p.x - C), x: p.x, y: p.y }));
}

export function formatSince(days) {
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 14) return `${days} days`;
  if (days < 61) return `${Math.round(days / 7)} weeks`;
  return `${Math.round(days / 30)} months`;
}

export function formatRhythm(n) {
  const named = { 7: 'every week', 14: 'every 2 weeks', 21: 'every 3 weeks', 30: 'every month', 60: 'every 2 months', 90: 'every 3 months' };
  return named[n] || `every ${n} days`;
}

// Names for many dots at once: try right, left, below, above; take the first
// spot that hits no dot, no other name and stays on screen. Names of people
// who are due go first. A name with no free spot is left out (the dot keeps
// its initials and its full name for screen readers).
export function placeLabels(pts, names, priority = () => 0) {
  const charW = 8.2, h = 18, pad = 2;
  const boxes = [{ x0: C - YOU_R, x1: C + YOU_R, y0: C - YOU_R, y1: C + YOU_R }];
  for (const p of pts) boxes.push({ x0: p.x - DOT_R - pad, x1: p.x + DOT_R + pad, y0: p.y - DOT_R - pad, y1: p.y + DOT_R + pad });
  const hit = b => boxes.some(o => b.x0 < o.x1 && b.x1 > o.x0 && b.y0 < o.y1 && b.y1 > o.y0);
  const inside = b => b.x0 >= -16 && b.x1 <= SIZE + 16 && b.y0 >= -6 && b.y1 <= SIZE + 6;
  const out = {};
  const order = [...pts].sort((a, b) => priority(b.id) - priority(a.id));
  for (const p of order) {
    const w = names[p.id].length * charW + 4;
    const cands = [
      { x: p.x + DOT_R + 5, y: p.y + 6, anchor: 'start', b: { x0: p.x + DOT_R + 4, x1: p.x + DOT_R + 4 + w } },
      { x: p.x - DOT_R - 5, y: p.y + 6, anchor: 'end', b: { x0: p.x - DOT_R - 4 - w, x1: p.x - DOT_R - 4 } },
      { x: p.x, y: p.y + DOT_R + 17, anchor: 'middle', b: { x0: p.x - w / 2, x1: p.x + w / 2 } },
      { x: p.x, y: p.y - DOT_R - 7, anchor: 'middle', b: { x0: p.x - w / 2, x1: p.x + w / 2 } },
      { x: p.x + DOT_R - 2, y: p.y + DOT_R + 15, anchor: 'start', b: { x0: p.x + DOT_R - 3, x1: p.x + DOT_R - 3 + w } },
      { x: p.x - DOT_R + 2, y: p.y + DOT_R + 15, anchor: 'end', b: { x0: p.x - DOT_R + 3 - w, x1: p.x - DOT_R + 3 } },
      { x: p.x + DOT_R - 2, y: p.y - DOT_R - 5, anchor: 'start', b: { x0: p.x + DOT_R - 3, x1: p.x + DOT_R - 3 + w } },
      { x: p.x - DOT_R + 2, y: p.y - DOT_R - 5, anchor: 'end', b: { x0: p.x - DOT_R + 3 - w, x1: p.x - DOT_R + 3 } }
    ];
    for (const c of cands) {
      const box = { ...c.b, y0: c.y - h + 4, y1: c.y + 4 };
      if (inside(box) && !hit(box)) { out[p.id] = { x: c.x, y: c.y, anchor: c.anchor }; boxes.push(box); break; }
    }
  }
  return out;
}
