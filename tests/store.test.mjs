// Storage: re-read before write, upgrade from the old key, never wipe data
// that can't be read.
import assert from 'node:assert/strict';
import * as C from '../src/core.js';
import * as S from '../src/store.js';

const day = d => Date.parse(d + 'T12:00:00Z');
let t = 0; const ok = (name, fn) => { fn(); t++; console.log('ok', name); };
const memory = () => { const mem = new Map(); return { mem, getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) }; };

ok('commit re-reads; backup date kept', () => {
  const st = memory();
  S.commit(x => C.addPerson(x, { id: 'a', name: 'A' }), st);
  S.commit(x => C.addPerson(x, { id: 'b', name: 'B' }), st);
  assert.deepEqual(S.load(st).people.map(p => p.id), ['a', 'b']);
  assert.equal(S.daysSinceBackup(day('2026-12-17'), st), null);
  S.markBackedUp(day('2026-12-01'), st); assert.equal(S.daysSinceBackup(day('2026-12-17'), st), 16);
});

ok('old data under the v1 key is upgraded; the v1 copy is left alone', () => {
  const st = memory();
  const v1 = JSON.stringify({ schema: 1, people: [{ id: 'tom', name: 'Tomek', askAbout: ['new job'], createdAt: '2026-10-01T00:00:00.000Z' }], entries: [], snoozes: {} });
  st.mem.set(S.LEGACY_KEY, v1);
  assert.deepEqual(S.load(st).asks.map(a => a.text), ['new job']);
  S.commit(x => C.addAsk(x, { personId: 'tom', text: 'Exam', on: '2027-01-10' }), st);
  assert.equal(JSON.parse(st.mem.get(S.KEY)).schema, 2);
  assert.equal(S.load(st).asks.length, 2);
  assert.equal(st.mem.get(S.LEGACY_KEY), v1);
});

ok('unreadable data: load throws, nothing is written, a rescue copy is kept', () => {
  const st = memory();
  st.mem.set(S.KEY, '{broken');
  assert.throws(() => S.load(st), S.StoreError);
  assert.throws(() => S.commit(x => C.addPerson(x, { name: 'New' }), st), S.StoreError);
  assert.equal(st.mem.get(S.KEY), '{broken');
  assert.equal(st.mem.get(S.RESCUE_KEY), '{broken');
});

ok('data from a newer version is not wiped either', () => {
  const st = memory();
  const future = JSON.stringify({ schema: 99, people: [], entries: [] });
  st.mem.set(S.KEY, future);
  assert.throws(() => S.commit(x => x, st), /newer version/);
  assert.equal(st.mem.get(S.KEY), future);
});

ok('nothing stored yet: an empty notebook', () => {
  assert.deepEqual(S.load(memory()), C.emptyState());
});

ok('drafts: kept per form, dropped on their own or with a person, forgotten after 30 days', () => {
  const st = memory(), now = day('2026-12-01');
  for (const k of ['#/p/a/talk', '#/p/a/ask', '#/p/ab/talk']) S.saveDraft(k, [['text', k]], now, st);
  assert.deepEqual(S.draft('#/p/a/talk', now, st), [['text', '#/p/a/talk']]);
  S.dropDraft('#/p/a/talk', {}, now, st);
  assert.equal(S.draft('#/p/a/talk', now, st), null);
  S.dropDraft('#/p/a/', { prefix: true }, now, st);
  assert.equal(S.draft('#/p/a/ask', now, st), null);
  assert.ok(S.draft('#/p/ab/talk', now, st));
  assert.equal(S.draft('#/p/ab/talk', day('2027-01-15'), st), null);
});

ok('a refused write throws SaveError; drafts stay silent', () => {
  const st = memory(); st.setItem = () => { throw new Error('QuotaExceededError'); };
  assert.throws(() => S.commit(x => C.addPerson(x, { name: 'A' }), st), S.SaveError);
  S.saveDraft('#/add', [['name', 'A']], day('2026-12-01'), st);
});

console.log(`\n${t} tests passed`);
