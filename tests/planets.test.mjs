// What a planet shows: its kind, rings (years known), glow (recent talks).
import assert from 'node:assert/strict';
import * as C from '../src/core.js';
import * as P from '../src/planets.js';

const day = d => Date.parse(d + 'T12:00:00Z');
let t = 0; const ok = (name, fn) => { fn(); t++; console.log('ok', name); };

ok('the same planet kinds in core and in the drawing', () => assert.deepEqual(C.PLANETS, P.TYPES));

ok('planet and known-since are kept, checked and cleared', () => {
  let s = C.addPerson(C.emptyState(), { id: 'a', name: 'Ania', planet: 'saturn', knownSince: 2015 }, day('2026-12-19'));
  assert.equal(s.people[0].planet, 'saturn'); assert.equal(s.people[0].knownSince, 2015);
  s = C.updatePerson(s, 'a', { planet: 'pluto', knownSince: 2031 }, day('2026-12-19'));
  assert.equal(s.people[0].planet, null); assert.equal(s.people[0].knownSince, null);
  s = C.updatePerson(s, 'a', { planet: 'earth', knownSince: '1999' }, day('2026-12-19'));
  assert.equal(s.people[0].planet, 'earth'); assert.equal(s.people[0].knownSince, 1999);
  const back = C.parseBackup(C.exportJson(s));
  assert.equal(back.people[0].planet, 'earth'); assert.equal(back.people[0].knownSince, 1999);
});

ok('a chosen planet wins over the one from the id', () => {
  assert.equal(P.planetOf({ id: 'x', planet: 'mars' }), 'mars');
  assert.equal(P.planetOf({ id: 'x', planet: null }), P.typeFor('x'));
});

ok('years known: from known-since, else from when they were added', () => {
  assert.equal(C.yearsKnown({ knownSince: 2010, createdAt: '2026-01-01T00:00:00Z' }, day('2026-12-19')), 16);
  assert.equal(C.yearsKnown({ knownSince: null, createdAt: '2024-12-01T00:00:00Z' }, day('2026-12-19')), 2);
  assert.equal(C.yearsKnown({ knownSince: null, createdAt: '2026-11-01T00:00:00Z' }, day('2026-12-19')), 0);
});

ok('rings: 1 from a year, 2 from 3, 3 from 7, 4 from 15', () => {
  assert.deepEqual([0, 1, 2, 3, 6, 7, 14, 15, 40].map(P.ringsFor), [0, 1, 1, 2, 2, 3, 3, 4, 4]);
});

ok('glow: talks in the last 90 days', () => {
  let s = C.addPerson(C.emptyState(), { id: 'a', name: 'A' }, day('2026-01-01'));
  for (const d of ['2026-06-01', '2026-10-01', '2026-11-01', '2026-12-01']) s = C.addEntry(s, { personId: 'a', date: d }, day(d));
  s = C.addEntry(s, { personId: 'a', kind: 'note', text: 'x', date: '2026-12-02' }, day('2026-12-02'));
  assert.equal(C.recentTalks(s, 'a', day('2026-12-19')), 3);
  assert.deepEqual([0, 1, 2, 3, 5, 6, 20].map(P.glowFor), [0, 0.35, 0.35, 0.65, 0.65, 1, 1]);
});

ok('planet markup: rings, glow and moons only when there are some', () => {
  const plain = P.planetBody('earth', 13);
  assert.ok(!plain.includes('pn-glow') && !plain.includes('yr-ring'));
  const rich = P.planetBody('earth', 13, { rings: 2, glow: 0.65 });
  assert.equal((rich.match(/class="yr-ring"/g) || []).length, 4);   // each ring: back half + front half
  assert.ok(rich.includes('url(#pn-glow-earth)'));
  assert.equal((P.moons([{ gold: false }, { gold: true }], 13).match(/class="moon[ "]/g) || []).length, 2);
  assert.ok(P.moons([{ gold: true }], 13).includes('moon gold'));
  assert.equal(P.moons([], 13), '');
});

console.log(`\n${t} tests passed`);
