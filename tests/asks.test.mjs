// Asks, follow-ups and facts (schema 2), and the upgrade from schema 1.
import assert from 'node:assert/strict';
import * as C from '../src/core.js';

const day = d => Date.parse(d + 'T12:00:00Z');
let t = 0; const ok = (name, fn) => { fn(); t++; console.log('ok', name); };

const T0 = day('2026-10-01');
let s = C.emptyState();
s = C.addPerson(s, { id: 'ania', name: 'Ania', cadenceDays: 30 }, T0);
s = C.addPerson(s, { id: 'tom', name: 'Tomek', cadenceDays: 14 }, T0);
s = C.addEntry(s, { personId: 'ania', date: '2026-12-10' }, day('2026-12-10'));
s = C.addEntry(s, { personId: 'tom', date: '2026-11-01' }, day('2026-11-01'));
s = C.addAsk(s, { id: 'job', personId: 'ania', text: ' Job   interview ', on: '2026-12-18' }, day('2026-12-10'));
s = C.addAsk(s, { id: 'trip', personId: 'ania', text: 'Trip to Kraków', on: '2027-01-15' }, day('2026-12-10'));
s = C.addAsk(s, { id: 'dog', personId: 'ania', text: 'New dog?' }, day('2026-12-10'));

ok('asks are cleaned; bad dates become undated; empty asks refused', () => {
  const a = C.addAsk(s, { id: 'x', personId: 'ania', text: 'Exam', on: '2026-02-31' }).asks.at(-1);
  assert.equal(a.on, null); assert.equal(s.asks[0].text, 'Job interview'); assert.equal(s.asks[0].status, 'open');
  assert.throws(() => C.addAsk(s, { personId: 'ania', text: '  ' }), /needs text/);
  assert.throws(() => C.addAsk(s, { personId: 'ghost', text: 'Hi' }), /Unknown person/);
});

ok('phases: upcoming, today, ready', () => {
  const job = s.asks[0];
  assert.equal(C.phaseOf(job, day('2026-12-17')).phase, 'upcoming');
  assert.equal(C.phaseOf(job, day('2026-12-18')).phase, 'today');
  assert.deepEqual(C.phaseOf(job, day('2026-12-19')), { phase: 'ready', daysAfter: 1 });
  assert.equal(C.phaseOf(s.asks[2], day('2026-12-19')).phase, 'anytime');
});

ok('open asks: ready first, then undated, then upcoming', () => {
  assert.deepEqual(C.openAsks(s, 'ania', day('2026-12-19')).map(x => x.ask.id), ['job', 'dog', 'trip']);
  assert.deepEqual(C.openAsks(s, 'ania', day('2026-12-17')).map(x => x.ask.id), ['dog', 'job', 'trip']);
});

ok('a follow-up sparks from the day after, for FRESH_DAYS days', () => {
  assert.equal(C.followUps(s, day('2026-12-18')).length, 0);
  assert.deepEqual(C.followUps(s, day('2026-12-19')).map(f => f.ask.id), ['job']);
  assert.equal(C.followUps(s, day('2027-01-01')).length, 1);   // 14 days after
  assert.equal(C.followUps(s, day('2027-01-02')).length, 0);   // still open, no longer sparks
  assert.equal(C.openAsks(s, 'ania', day('2027-01-02'))[0].phase, 'ready');
});

ok('today pick: a fresh follow-up beats the most overdue; snooze still works', () => {
  // Tomek is far overdue, Ania is not due at all.
  assert.equal(C.statusOf(s, s.people[0], day('2026-12-19')).level, 'warm');
  const pick = C.pickToday(s, day('2026-12-19'));
  assert.equal(pick.person.id, 'ania'); assert.equal(pick.followUp.id, 'job');
  assert.equal(C.pickToday(s, day('2026-12-17')).person.id, 'tom');
  assert.equal(C.pickToday(s, day('2026-12-17')).followUp, null);
  const sn = C.snooze(s, 'ania', '2026-12-22');
  assert.equal(C.pickToday(sn, day('2026-12-19')).person.id, 'tom');
});

ok('archived people never spark', () => {
  const a = C.updatePerson(s, 'ania', { archived: true });
  assert.equal(C.followUps(a, day('2026-12-19')).length, 0);
});

ok('answering an ask closes it and files the answer as a fact', () => {
  const a = C.answerAsk(s, 'job', { answer: 'Got it! Starts in February', day: '2026-12-19' }, day('2026-12-19'));
  const job = a.asks.find(x => x.id === 'job');
  assert.equal(job.status, 'asked'); assert.equal(job.closedOn, '2026-12-19');
  assert.equal(C.followUps(a, day('2026-12-20')).length, 0);
  const [f] = C.factsFor(a, 'ania');
  assert.equal(f.text, 'Got it! Starts in February'); assert.equal(f.question, 'Job interview');
  assert.equal(f.askId, 'job'); assert.equal(f.confirmedOn, '2026-12-19');
  // Answering twice does nothing more.
  assert.equal(C.answerAsk(a, 'job', { answer: 'again' }).facts.length, 1);
});

ok('asked without an answer, or dropped: closed, no fact', () => {
  const a = C.answerAsk(s, 'dog', {}, day('2026-12-19'));
  assert.equal(a.asks.find(x => x.id === 'dog').status, 'asked'); assert.equal(a.facts.length, 0);
  const d = C.dropAsk(s, 'trip', day('2026-12-19'));
  assert.equal(d.asks.find(x => x.id === 'trip').status, 'dropped');
  assert.deepEqual(C.openAsks(d, 'ania', day('2026-12-19')).map(x => x.ask.id), ['job', 'dog']);
});

ok('facts: ink fades with age, a year on it asks "still true?"', () => {
  let f = C.addFact(s, { id: 'f1', personId: 'ania', text: 'Works at Allegro', confirmedOn: '2025-06-01' }, day('2025-06-01'));
  const ink = d => C.inkOf(f.facts[0], day(d));
  assert.deepEqual([ink('2025-07-01').level, ink('2026-01-01').level, ink('2026-07-01').level, ink('2027-06-01').level], [0, 1, 2, 3]);
  assert.equal(ink('2026-05-31').stale, false); assert.equal(ink('2026-06-01').stale, true);
  f = C.confirmFact(f, 'f1', '2026-12-19', day('2026-12-19'));
  assert.equal(C.inkOf(f.facts[0], day('2026-12-19')).level, 0);
  f = C.updateFact(f, 'f1', { text: 'Works at LPP now' }, day('2026-12-20'));
  assert.equal(f.facts[0].text, 'Works at LPP now'); assert.equal(f.facts[0].confirmedOn, '2026-12-20');
  assert.throws(() => C.addFact(s, { personId: 'ania', text: ' ' }), /needs text/);
  assert.equal(C.removeFact(f, 'f1').facts.length, 0);
});

ok('facts newest first', () => {
  let f = C.addFact(s, { id: 'a', personId: 'ania', text: 'Old', confirmedOn: '2024-01-01' });
  f = C.addFact(f, { id: 'b', personId: 'ania', text: 'New', confirmedOn: '2026-12-01' });
  assert.deepEqual(C.factsFor(f, 'ania').map(x => x.id), ['b', 'a']);
});

ok('removing a person removes their asks and facts', () => {
  const f = C.addFact(s, { personId: 'ania', text: 'Likes tea' });
  const r = C.removePerson(f, 'ania');
  assert.equal(r.asks.length, 0); assert.equal(r.facts.length, 0); assert.equal(r.people.length, 1);
});

ok('schema 2 backup round-trips', () => {
  const a = C.answerAsk(s, 'job', { answer: 'Got it', day: '2026-12-19' }, day('2026-12-19'));
  const back = C.parseBackup(C.exportJson(a));
  assert.deepEqual(back.asks, a.asks); assert.deepEqual(back.facts, a.facts); assert.deepEqual(back.people, a.people);
  assert.equal(back.schema, 2);
});

ok('schema 1 data is upgraded: askAbout strings become open asks', () => {
  const v1 = JSON.stringify({ app: 'people-notes', schema: 1,
    people: [{ id: 'tom', name: 'Tomek', cadenceDays: 14, askAbout: ['new job', ' ', 'half-marathon'],
      createdAt: '2026-10-01T12:00:00.000Z', updatedAt: '2026-11-01T12:00:00.000Z' }],
    entries: [{ id: 'e1', personId: 'tom', kind: 'talk', date: '2026-11-01', createdAt: '2026-11-01T12:00:00.000Z' }],
    snoozes: {} });
  const up = C.parseBackup(v1);
  assert.equal(up.schema, 2); assert.equal('askAbout' in up.people[0], false);
  assert.deepEqual(up.asks.map(a => [a.id, a.text, a.status, a.on]), [['v1-tom-0', 'new job', 'open', null], ['v1-tom-1', 'half-marathon', 'open', null]]);
  assert.deepEqual(up.facts, []); assert.equal(up.entries.length, 1);
  // The same old backup restored twice gives the same asks, not duplicates.
  assert.equal(C.mergeBackup(up, C.parseBackup(v1)).asks.length, 2);
});

ok('merge: the newer ask wins, so an old backup cannot reopen an answered ask', () => {
  const old = C.parseBackup(C.exportJson(s));
  const phone = C.answerAsk(s, 'job', { answer: 'Got it' }, day('2026-12-19'));
  const m = C.mergeBackup(phone, old);
  assert.equal(m.asks.find(a => a.id === 'job').status, 'asked'); assert.equal(m.facts.length, 1);
  const m2 = C.mergeBackup(old, C.parseBackup(C.exportJson(phone)));
  assert.equal(m2.asks.find(a => a.id === 'job').status, 'asked'); assert.equal(m2.facts.length, 1);
});

ok('import drops asks and facts of unknown people', () => {
  const raw = JSON.parse(C.exportJson(s));
  raw.asks.push({ id: 'g', personId: 'ghost', text: 'Boo' }); raw.facts.push({ id: 'h', personId: 'ghost', text: 'Boo' });
  const p = C.parseBackup(JSON.stringify(raw));
  assert.equal(p.asks.length, 3); assert.equal(p.facts.length, 0);
});

console.log(`\n${t} tests passed`);
