import assert from 'node:assert/strict';
import * as C from '../src/core.js';
import * as S from '../src/store.js';

const day = d => Date.parse(d + 'T12:00:00Z');
let t = 0; const ok = (name, fn) => { fn(); t++; console.log('ok', name); };

const T0 = day('2026-10-01');
let s = C.emptyState();
s = C.addPerson(s, { id: 'tom', name: '  Tomek ', group: 'friends', cadenceDays: 14, birthday: '03-22', askAbout: ['new job', ''] }, T0);
s = C.addPerson(s, { id: 'gran', name: 'Grandma', group: 'family', cadenceDays: 7, birthday: '02-29' }, T0);
s = C.addPerson(s, { id: 'ola', name: 'Ola', cadenceDays: 999, birthday: '02-31' }, T0);

ok('person cleaned and defaulted', () => {
  const [tom, , ola] = s.people;
  assert.equal(tom.name, 'Tomek'); assert.deepEqual(tom.askAbout, ['new job']);
  assert.equal(ola.cadenceDays, 30); assert.equal(ola.birthday, null);
  assert.throws(() => C.addPerson(s, { name: '  ' }), /Name/);
});

s = C.addEntry(s, { personId: 'tom', kind: 'talk', channel: 'call', date: '2026-11-01', text: 'Starting new job in Toruń' }, day('2026-11-01'));
s = C.addEntry(s, { personId: 'tom', kind: 'note', date: '2026-12-01', text: 'Half-marathon in March' }, day('2026-12-01'));
s = C.addEntry(s, { personId: 'gran', kind: 'talk', date: '2026-12-14' }, day('2026-12-14'));

ok('notes do not reset the clock; talks do', () => {
  const st = C.statusOf(s, s.people[0], day('2026-12-17'));
  assert.equal(st.lastTalk, '2026-11-01'); assert.equal(st.daysSince, 46); assert.equal(st.level, 'drifting');
  assert.equal(C.statusOf(s, s.people[1], day('2026-12-17')).level, 'warm');
});

ok('never-logged person counts from when added', () => {
  const st = C.statusOf(s, s.people[2], day('2026-12-17'));
  assert.equal(st.neverLogged, true); assert.equal(st.daysSince, 77);
});

ok('board sorted most overdue first; today pick skips snoozed', () => {
  const b = C.board(s, day('2026-12-17')).map(r => r.person.id);
  assert.deepEqual(b, ['tom', 'ola', 'gran']);
  assert.equal(C.pickToday(s, day('2026-12-17')).person.id, 'tom');
  const sn = C.snooze(s, 'tom', '2026-12-20');
  assert.equal(C.pickToday(sn, day('2026-12-17')).person.id, 'ola');
  assert.equal(C.pickToday(sn, day('2026-12-20')).person.id, 'tom');
  const talked = C.addEntry(sn, { personId: 'tom', date: '2026-12-17' }, day('2026-12-17'));
  assert.equal(talked.snoozes.tom, undefined);
});

ok('entries newest first', () => {
  assert.deepEqual(C.entriesFor(s, 'tom').map(e => e.kind), ['note', 'talk']);
});

ok('birthdays wrap the year and handle 29 Feb', () => {
  const up = C.upcomingBirthdays(s, day('2026-12-17'), 120);
  assert.deepEqual(up.map(u => [u.person.id, u.date]), [['gran', '2027-02-28'], ['tom', '2027-03-22']]);
  assert.equal(C.upcomingBirthdays(s, day('2026-12-17'), 30).length, 0);
});

ok('backup round-trips and rejects foreign files', () => {
  const back = C.parseBackup(C.exportJson(s));
  assert.deepEqual(back.people, s.people); assert.deepEqual(back.entries, s.entries);
  assert.throws(() => C.parseBackup('{"app":"other"}'), /not a People Notes/);
  assert.throws(() => C.parseBackup('nope'), /not valid JSON/);
  assert.throws(() => C.parseBackup('{"app":"people-notes","schema":99,"people":[],"entries":[]}'), /newer/);
});

ok('import drops orphan entries and bad dates', () => {
  const raw = JSON.parse(C.exportJson(s));
  raw.entries.push({ id: 'x', personId: 'ghost', date: '2026-01-01' }, { id: 'y', personId: 'tom', date: '01/01/2026' });
  assert.equal(C.parseBackup(JSON.stringify(raw)).entries.length, s.entries.length);
});

ok('merge keeps phone data, newer person wins', () => {
  const phone = C.updatePerson(s, 'tom', { cadenceDays: 21 }, day('2026-12-16'));
  const old = C.parseBackup(C.exportJson(s));
  let other = C.addPerson(old, { id: 'kasia', name: 'Kasia' }, day('2026-12-10'));
  other = C.addEntry(other, { personId: 'kasia', date: '2026-12-10' }, day('2026-12-10'));
  const m = C.mergeBackup(phone, other);
  assert.equal(m.people.find(p => p.id === 'tom').cadenceDays, 21);
  assert.equal(m.people.length, 4); assert.equal(m.entries.length, 4);
});

ok('remove person removes their entries', () => {
  const r = C.removePerson(s, 'tom');
  assert.equal(r.entries.some(e => e.personId === 'tom'), false);
});

ok('store: commit re-reads, corrupt data falls back to empty', () => {
  const mem = new Map(); const st = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  S.commit(x => C.addPerson(x, { id: 'a', name: 'A' }), st);
  S.commit(x => C.addPerson(x, { id: 'b', name: 'B' }), st);
  assert.deepEqual(S.load(st).people.map(p => p.id), ['a', 'b']);
  mem.set(S.KEY, '{broken'); assert.deepEqual(S.load(st).people, []);
  assert.equal(S.daysSinceBackup(day('2026-12-17'), st), null);
  S.markBackedUp(day('2026-12-01'), st); assert.equal(S.daysSinceBackup(day('2026-12-17'), st), 16);
});

console.log(`\n${t} tests passed`);
