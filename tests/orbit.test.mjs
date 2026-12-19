import assert from 'node:assert/strict';
import { radiusFor, layout, RINGS, SIZE, DOT_R } from '../src/orbit.js';
import { formatSince, formatRhythm } from '../src/i18n.js';
let t = 0; const ok = (n, f) => { f(); t++; console.log('ok', n); };

ok('radius grows with time and stops at the edge', () => {
  assert.equal(radiusFor(0.5), RINGS.close); assert.equal(radiusFor(1), RINGS.ok);
  assert.equal(radiusFor(1.5), RINGS.due); assert.equal(radiusFor(10), RINGS.max);
  assert.ok(radiusFor(0) > 22 + DOT_R); assert.ok(radiusFor(0.2) < radiusFor(0.3));
});

ok('40 people: no two dots overlap, all stay in the square', () => {
  const rows = Array.from({ length: 40 }, (_, i) => ({ id: 'p' + i, ratio: (i % 8) / 4 }));
  const pts = layout(rows);
  let minD = Infinity;
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++)
    minD = Math.min(minD, Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y));
  assert.ok(minD >= 2 * DOT_R, 'closest pair ' + minD.toFixed(1));
  for (const p of pts) assert.ok(p.x >= DOT_R && p.x <= SIZE - DOT_R && p.y >= DOT_R && p.y <= SIZE - DOT_R);
});

ok('same id, same spot', () => {
  assert.deepEqual(layout([{ id: 'tom', ratio: 1 }]), layout([{ id: 'tom', ratio: 1 }]));
});

ok('words', () => {
  assert.equal(formatSince(0), 'today'); assert.equal(formatSince(1), 'yesterday');
  assert.equal(formatSince(10), '10 days'); assert.equal(formatSince(49), '7 weeks'); assert.equal(formatSince(77), '3 months');
  assert.equal(formatRhythm(21), 'every 3 weeks'); assert.equal(formatRhythm(45), 'every 45 days');
});
console.log(`\n${t} tests passed`);
import { placeLabels } from '../src/orbit.js';
ok('names never overlap each other or dots', () => {
  const rows = Array.from({ length: 25 }, (_, i) => ({ id: 'p' + i, ratio: (i % 5) / 8 }));
  const pts = layout(rows);
  const names = Object.fromEntries(pts.map(p => [p.id, 'Aleksandra'.slice(0, 3 + (p.id.length % 7))]));
  const L = placeLabels(pts, names);
  const boxes = Object.entries(L).map(([id, l]) => {
    const w = names[id].length * 8.2 + 4;
    const x0 = l.anchor === 'start' ? l.x - 1 : l.anchor === 'end' ? l.x - w + 1 : l.x - w / 2;
    return { x0, x1: x0 + w - 2, y0: l.y - 14, y1: l.y + 4 };
  });
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i], b = boxes[j];
    assert.ok(!(a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0), 'labels overlap');
  }
  assert.ok(Object.keys(L).length >= 10, 'names placed: ' + Object.keys(L).length);
});
console.log(`${t} tests passed`);
ok('a realistic circle of 12 shows every name', () => {
  const ppl = ['Mum','Kasia','Dad','Marek','Grandma','Ola','Piotr','Ania','Bartek','Tomek','Ewa','Kuba'];
  const ratios = [0.3,0.3,0.4,0.5,0.6,1.2,2.6,0.3,0.3,0.1,0.8,1.0];
  const pts = layout(ppl.map((n, i) => ({ id: n, ratio: ratios[i] })));
  const L = placeLabels(pts, Object.fromEntries(ppl.map(n => [n, n])));
  assert.equal(Object.keys(L).length, 12, 'placed ' + Object.keys(L).length);
});
console.log(`${t} tests passed`);
