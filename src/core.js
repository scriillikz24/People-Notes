// People Notes — pure data core. No DOM, no storage: every function takes
// plain data and returns new data, so it can be tested in Node and reused by
// any of the five UI designs.

// Schema 2: questions moved off the person into `asks` (with an optional
// date, so they can become follow-ups), and answers collect in `facts`.
export const SCHEMA = 2;
export const GROUPS = ['family', 'friends', 'work', 'other'];
export const CHANNELS = ['call', 'text', 'meet', 'other'];
// Planet kinds a person can be drawn as (null = picked from their id).
export const PLANETS = ['earth', 'mars', 'jupiter', 'saturn', 'neptune', 'uranus', 'venus', 'mercury'];
const DAY = 86400000;

// A follow-up sparks on the orbit for this many days after its date.
export const FRESH_DAYS = 14;

export function emptyState() {
  return { schema: SCHEMA, people: [], entries: [], snoozes: {}, asks: [], facts: [] };
}

export function newId(now = Date.now()) {
  return now.toString(36) + Math.random().toString(36).slice(2, 8);
}

function clean(s, max = 500) {
  return String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
}

// Longer writing keeps its line breaks (at most one empty line in a row).
function cleanLines(s, max) {
  return String(s ?? '').replace(/\r\n?/g, '\n').replace(/[^\S\n]+/g, ' ').replace(/ ?\n ?/g, '\n')
    .replace(/\n{3,}/g, '\n\n').trim().slice(0, max);
}

// The calendar day of a moment, on the phone's own clock: 00:30 in Poland is
// already the new day, though in UTC it is still yesterday. A plain
// 'YYYY-MM-DD' is a day already and stays as it is.
export function isoDay(d) {
  if (typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)) return d;
  const x = new Date(d);
  if (Number.isNaN(x.getTime())) return '1970-01-01';
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
}
// For day arithmetic, which counts in UTC midnights.
const utcDay = ms => new Date(ms).toISOString().slice(0, 10);

// 'YYYY-MM-DD' that is a real date, or null.
function validDay(s) {
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(String(s))) return null;
  const t = Date.parse(s + 'T00:00:00Z');
  return Number.isFinite(t) && utcDay(t) === s ? s : null;
}

const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / DAY);

// ---------- people ----------

export function addPerson(state, input, now = Date.now()) {
  const name = clean(input.name, 60);
  if (!name) throw new Error('Name is required');
  const person = {
    id: input.id || newId(now),
    name,
    group: GROUPS.includes(input.group) ? input.group : 'friends',
    cadenceDays: clampCadence(input.cadenceDays),
    birthday: validBirthday(input.birthday),
    planet: validPlanet(input.planet),
    knownSince: validYear(input.knownSince, now),
    archived: false,
    createdAt: new Date(now).toISOString(),
    updatedAt: new Date(now).toISOString()
  };
  return { ...state, people: [...state.people, person] };
}

export function updatePerson(state, id, patch, now = Date.now()) {
  return {
    ...state,
    people: state.people.map(p => {
      if (p.id !== id) return p;
      const next = { ...p, updatedAt: new Date(now).toISOString() };
      if ('name' in patch) { const n = clean(patch.name, 60); if (n) next.name = n; }
      if ('group' in patch && GROUPS.includes(patch.group)) next.group = patch.group;
      if ('cadenceDays' in patch) next.cadenceDays = clampCadence(patch.cadenceDays);
      if ('birthday' in patch) next.birthday = validBirthday(patch.birthday);
      if ('planet' in patch) next.planet = validPlanet(patch.planet);
      if ('knownSince' in patch) next.knownSince = validYear(patch.knownSince, now);
      if ('archived' in patch) next.archived = !!patch.archived;
      return next;
    })
  };
}

export function removePerson(state, id) {
  const snoozes = { ...state.snoozes };
  delete snoozes[id];
  return {
    ...state,
    people: state.people.filter(p => p.id !== id),
    entries: state.entries.filter(e => e.personId !== id),
    asks: state.asks.filter(a => a.personId !== id),
    facts: state.facts.filter(f => f.personId !== id),
    snoozes
  };
}

const validPlanet = p => (PLANETS.includes(p) ? p : null);
// A year you have known them since: 1900 … this year.
function validYear(y, now = Date.now()) {
  const v = Number(y);
  return Number.isInteger(v) && v >= 1900 && v <= new Date(now).getFullYear() ? v : null;
}

function clampCadence(n) {
  const v = Math.round(Number(n));
  return Number.isFinite(v) && v >= 3 && v <= 365 ? v : 30;
}

// "MM-DD"; year left out on purpose, so the app never needs anyone's age.
function validBirthday(b) {
  if (!b) return null;
  const m = /^(\d{2})-(\d{2})$/.exec(String(b));
  if (!m) return null;
  const mo = +m[1], d = +m[2];
  const days = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return mo >= 1 && mo <= 12 && d >= 1 && d <= days[mo - 1] ? b : null;
}

// ---------- entries (talks and notes) ----------

// kind 'talk' = you were in touch (resets the clock); 'note' = just something
// to remember (does not reset it).
export function addEntry(state, input, now = Date.now()) {
  if (!state.people.some(p => p.id === input.personId)) throw new Error('Unknown person');
  const kind = input.kind === 'note' ? 'note' : 'talk';
  const text = cleanLines(input.text, 1000);
  if (kind === 'note' && !text) throw new Error('A note needs text');
  const entry = {
    id: input.id || newId(now),
    personId: input.personId,
    kind,
    channel: kind === 'talk' && CHANNELS.includes(input.channel) ? input.channel : null,
    date: isoDay(input.date || now),
    text,
    createdAt: new Date(now).toISOString(),
    updatedAt: new Date(now).toISOString()
  };
  const snoozes = { ...state.snoozes };
  if (kind === 'talk') delete snoozes[input.personId];
  return { ...state, entries: [...state.entries, entry], snoozes };
}

// Correct a talk or note: its words, day, or how you talked. What isn't in
// the patch stays; a talk stays a talk and a note a note.
export function updateEntry(state, id, patch, now = Date.now()) {
  return {
    ...state,
    entries: state.entries.map(e => {
      if (e.id !== id) return e;
      const next = { ...e, updatedAt: new Date(now).toISOString() };
      if ('text' in patch) next.text = cleanLines(patch.text, 1000);
      if (next.kind === 'note' && !next.text) throw new Error('A note needs text');
      if (validDay(patch.date)) next.date = patch.date;
      if (e.kind === 'talk' && CHANNELS.includes(patch.channel)) next.channel = patch.channel;
      return next;
    })
  };
}

export function removeEntry(state, id) {
  return { ...state, entries: state.entries.filter(e => e.id !== id) };
}

export function snooze(state, personId, untilDay) {
  return { ...state, snoozes: { ...state.snoozes, [personId]: isoDay(untilDay) } };
}

export function entriesFor(state, personId) {
  return state.entries
    .filter(e => e.personId === personId)
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
}

// ---------- asks: what to ask next time ----------

// An ask is a question for next time. Give it `on` (the day of their
// interview, exam, trip) and it becomes a follow-up: from the day after,
// it is a reason to reach out even if they are not due.
// status: 'open' → 'asked' (you asked; the answer may become a fact) or
// 'dropped' (no longer relevant). Closed asks stay as records, so restoring
// an old backup can't bring them back as open.
export function addAsk(state, input, now = Date.now()) {
  if (!state.people.some(p => p.id === input.personId)) throw new Error('Unknown person');
  const text = clean(input.text, 120);
  if (!text) throw new Error('An ask needs text');
  const at = new Date(now).toISOString();
  const ask = { id: input.id || newId(now), personId: input.personId, text, on: validDay(input.on),
    status: 'open', closedOn: null, createdAt: at, updatedAt: at };
  return { ...state, asks: [...state.asks, ask] };
}

function closeAsk(state, id, status, day, now) {
  return {
    ...state,
    asks: state.asks.map(a => a.id === id && a.status === 'open'
      ? { ...a, status, closedOn: validDay(day) || isoDay(now), updatedAt: new Date(now).toISOString() } : a)
  };
}

// You asked it. A non-empty answer goes to the person's facts, linked back
// to the question it answers.
export function answerAsk(state, id, { answer = '', day } = {}, now = Date.now()) {
  const ask = state.asks.find(a => a.id === id);
  if (!ask) throw new Error('Unknown ask');
  if (ask.status !== 'open') return state;
  let next = closeAsk(state, id, 'asked', day, now);
  if (clean(answer)) {
    next = addFact(next, { personId: ask.personId, text: answer, question: ask.text, askId: ask.id,
      confirmedOn: validDay(day) || isoDay(now) }, now);
  }
  return next;
}

export function dropAsk(state, id, now = Date.now()) {
  return closeAsk(state, id, 'dropped', null, now);
}

// 'anytime' (no date), 'upcoming' (date still ahead), 'today', 'ready' (date passed).
export function phaseOf(ask, today = Date.now()) {
  if (!ask.on) return { phase: 'anytime', daysAfter: null };
  const d = daysBetween(ask.on, isoDay(today));
  return { phase: d < 0 ? 'upcoming' : d === 0 ? 'today' : 'ready', daysAfter: d };
}

const PHASE_ORDER = { ready: 0, today: 1, anytime: 2, upcoming: 3 };

// Open asks for one person, the ones worth asking now first.
export function openAsks(state, personId, today = Date.now()) {
  return state.asks
    .filter(a => a.personId === personId && a.status === 'open')
    .map(a => ({ ask: a, ...phaseOf(a, today) }))
    .sort((x, y) => PHASE_ORDER[x.phase] - PHASE_ORDER[y.phase]
      || (x.ask.on || '').localeCompare(y.ask.on || '')
      || x.ask.createdAt.localeCompare(y.ask.createdAt));
}

// Follow-ups that make a dot spark: dated, open, the date just passed
// (1..FRESH_DAYS days ago), person not archived. Oldest first: those are the
// ones about to go stale.
export function followUps(state, today = Date.now()) {
  const live = new Map(state.people.filter(p => !p.archived).map(p => [p.id, p]));
  return state.asks
    .filter(a => a.status === 'open' && live.has(a.personId))
    .map(a => ({ ask: a, person: live.get(a.personId), ...phaseOf(a, today) }))
    .filter(f => f.phase === 'ready' && f.daysAfter <= FRESH_DAYS)
    .sort((x, y) => x.ask.on.localeCompare(y.ask.on) || x.person.name.localeCompare(y.person.name));
}

// ---------- facts: things I know ----------

// Something true about a person ("moved to Gdańsk"). `confirmedOn` is the
// last day you knew it was true; the older it gets, the more the ink fades.
export function addFact(state, input, now = Date.now()) {
  if (!state.people.some(p => p.id === input.personId)) throw new Error('Unknown person');
  const text = cleanLines(input.text, 200);
  if (!text) throw new Error('A fact needs text');
  const at = new Date(now).toISOString();
  const fact = { id: input.id || newId(now), personId: input.personId, text,
    question: clean(input.question, 120) || null, askId: input.askId || null,
    confirmedOn: validDay(input.confirmedOn) || isoDay(now), createdAt: at, updatedAt: at };
  return { ...state, facts: [...state.facts, fact] };
}

// New text means you just learned it, so it is confirmed today too.
export function updateFact(state, id, { text, confirmedOn } = {}, now = Date.now()) {
  return {
    ...state,
    facts: state.facts.map(f => {
      if (f.id !== id) return f;
      const next = { ...f, updatedAt: new Date(now).toISOString() };
      const t = cleanLines(text, 200);
      if (t) next.text = t;
      next.confirmedOn = validDay(confirmedOn) || (t ? isoDay(now) : f.confirmedOn);
      return next;
    })
  };
}

export function confirmFact(state, id, day, now = Date.now()) {
  return updateFact(state, id, { confirmedOn: validDay(day) || isoDay(now) }, now);
}

export function removeFact(state, id) {
  return { ...state, facts: state.facts.filter(f => f.id !== id) };
}

export function factsFor(state, personId) {
  return state.facts
    .filter(f => f.personId === personId)
    .sort((a, b) => b.confirmedOn.localeCompare(a.confirmedOn) || b.createdAt.localeCompare(a.createdAt));
}

// Ink age: 0 = fresh (under 6 months), 1 = under a year, 2 = under 18 months,
// 3 = older. From a year on, the app asks "still true?".
export function inkOf(fact, today = Date.now()) {
  const days = Math.max(0, daysBetween(fact.confirmedOn, isoDay(today)));
  const level = days < 182 ? 0 : days < 365 ? 1 : days < 547 ? 2 : 3;
  return { days, level, stale: days >= 365 };
}

// ---------- the one number every design draws ----------

// Warmth ratio = days since last talk / cadence. 0 = just talked, 1 = due,
// 1.5+ = drifting. Orbit uses it as distance, Garden as wilt, Warmth map as
// colour, the daily card picks the highest.
export function statusOf(state, person, today = Date.now()) {
  const talks = state.entries.filter(e => e.personId === person.id && e.kind === 'talk');
  const last = talks.reduce((m, e) => (e.date > m ? e.date : m), '');
  const start = last || isoDay(person.createdAt);
  const days = Math.max(0, Math.floor((Date.parse(isoDay(today)) - Date.parse(start)) / DAY));
  const ratio = days / person.cadenceDays;
  const level = ratio < 0.5 ? 'warm' : ratio < 1 ? 'ok' : ratio < 1.5 ? 'due' : 'drifting';
  const snoozedUntil = state.snoozes[person.id] || null;
  const snoozed = !!snoozedUntil && snoozedUntil > isoDay(today);
  return { personId: person.id, lastTalk: last || null, daysSince: days, ratio, level, snoozed, neverLogged: !last };
}

export function board(state, today = Date.now()) {
  return state.people
    .filter(p => !p.archived)
    .map(p => ({ person: p, status: statusOf(state, p, today) }))
    .sort((a, b) => b.status.ratio - a.status.ratio || a.person.name.localeCompare(b.person.name));
}

// Today's one person. A fresh follow-up comes first (their news is the best
// reason to call); otherwise the most overdue who is due. Snoozed people wait.
export function pickToday(state, today = Date.now()) {
  for (const f of followUps(state, today)) {
    const status = statusOf(state, f.person, today);
    if (!status.snoozed) return { person: f.person, status, followUp: f.ask };
  }
  const r = board(state, today).find(r => !r.status.snoozed && r.status.ratio >= 1);
  return r ? { ...r, followUp: null } : null;
}

export function upcomingBirthdays(state, today = Date.now(), withinDays = 30) {
  const t = new Date(isoDay(today) + 'T00:00:00Z');
  const out = [];
  for (const p of state.people) {
    if (p.archived || !p.birthday) continue;
    const [mo, d] = p.birthday.split('-').map(Number);
    // 29 Feb falls on 28 Feb in non-leap years.
    const on = y => (mo === 2 && d === 29 && new Date(Date.UTC(y, 1, 29)).getUTCMonth() !== 1)
      ? Date.UTC(y, 1, 28) : Date.UTC(y, mo - 1, d);
    let next = on(t.getUTCFullYear());
    if (next < t.getTime()) next = on(t.getUTCFullYear() + 1);
    const inDays = Math.round((next - t.getTime()) / DAY);
    if (inDays <= withinDays) out.push({ person: p, inDays, date: utcDay(next) });
  }
  return out.sort((a, b) => a.inDays - b.inDays);
}

// ---------- what a planet shows ----------

// Whole years you have known them: from "known since" if set, else from when
// they were added to the app.
export function yearsKnown(person, today = Date.now()) {
  if (person.knownSince) return Math.max(0, Number(isoDay(today).slice(0, 4)) - person.knownSince);
  return Math.max(0, Math.floor((Date.parse(isoDay(today)) - Date.parse(isoDay(person.createdAt))) / (365.25 * DAY)));
}

// Talks in the last 90 days.
export function recentTalks(state, personId, today = Date.now(), days = 90) {
  const from = utcDay(Date.parse(isoDay(today)) - days * DAY);
  return state.entries.filter(e => e.personId === personId && e.kind === 'talk' && e.date > from).length;
}

// ---------- backup ----------

export function exportJson(state, now = Date.now()) {
  return JSON.stringify({ app: 'people-notes', schema: SCHEMA, exportedAt: new Date(now).toISOString(),
    people: state.people, entries: state.entries, snoozes: state.snoozes,
    asks: state.asks, facts: state.facts }, null, 2);
}

const isoTime = (v, fallback) => (typeof v === 'string' && v ? v : fallback);

// Reads schema 1 and 2 (1 is upgraded on the way in). Every load from the
// phone's storage goes through here too, so a field not copied here is lost
// on the next save. Throws with a readable message on anything that is not
// our backup.
export function parseBackup(text) {
  let data;
  try { data = JSON.parse(text); } catch { throw new Error('This file is not valid JSON'); }
  if (!data || data.app !== 'people-notes') throw new Error('This is not a People Notes backup');
  if (data.schema > SCHEMA) throw new Error('This backup is from a newer version of the app');
  if (!Array.isArray(data.people) || !Array.isArray(data.entries)) throw new Error('The backup is missing people or entries');
  const rawPeople = data.people.filter(p => p && typeof p.id === 'string' && clean(p.name));
  const people = rawPeople.map(p => ({
    id: p.id, name: clean(p.name, 60), group: GROUPS.includes(p.group) ? p.group : 'friends',
    cadenceDays: clampCadence(p.cadenceDays), birthday: validBirthday(p.birthday),
    planet: validPlanet(p.planet), knownSince: validYear(p.knownSince),
    archived: !!p.archived, createdAt: isoTime(p.createdAt, new Date(0).toISOString()),
    updatedAt: isoTime(p.updatedAt, isoTime(p.createdAt, new Date(0).toISOString()))
  }));
  const ids = new Set(people.map(p => p.id));
  const entries = data.entries.filter(e => e && typeof e.id === 'string' && ids.has(e.personId)
    && validDay(e.date)).map(e => ({
    id: e.id, personId: e.personId, kind: e.kind === 'note' ? 'note' : 'talk',
    channel: CHANNELS.includes(e.channel) ? e.channel : null, date: e.date,
    text: cleanLines(e.text, 1000), createdAt: isoTime(e.createdAt, e.date),
    updatedAt: isoTime(e.updatedAt, isoTime(e.createdAt, e.date))
  }));
  const snoozes = {};
  for (const [k, v] of Object.entries(data.snoozes || {})) if (ids.has(k) && validDay(v)) snoozes[k] = v;

  let asks = [];
  if (Array.isArray(data.asks)) {
    asks = data.asks.filter(a => a && typeof a.id === 'string' && ids.has(a.personId) && clean(a.text)).map(a => {
      const status = ['open', 'asked', 'dropped'].includes(a.status) ? a.status : 'open';
      const createdAt = isoTime(a.createdAt, new Date(0).toISOString());
      return { id: a.id, personId: a.personId, text: clean(a.text, 120), on: validDay(a.on), status,
        closedOn: status === 'open' ? null : validDay(a.closedOn), createdAt, updatedAt: isoTime(a.updatedAt, createdAt) };
    });
  }
  // Schema 1 kept questions on the person as plain strings. The ids are
  // fixed, so the same old backup restored twice gives the same asks.
  for (const p of rawPeople) {
    if (!ids.has(p.id) || !Array.isArray(p.askAbout)) continue;
    const at = isoTime(p.updatedAt, isoTime(p.createdAt, new Date(0).toISOString()));
    p.askAbout.map(a => clean(a, 120)).filter(Boolean).slice(0, 10).forEach((text, i) => {
      const id = `v1-${p.id}-${i}`;
      if (!asks.some(a => a.id === id)) asks.push({ id, personId: p.id, text, on: null, status: 'open', closedOn: null, createdAt: at, updatedAt: at });
    });
  }

  const facts = (Array.isArray(data.facts) ? data.facts : [])
    .filter(f => f && typeof f.id === 'string' && ids.has(f.personId) && clean(f.text)).map(f => {
      const createdAt = isoTime(f.createdAt, new Date(0).toISOString());
      return { id: f.id, personId: f.personId, text: cleanLines(f.text, 200), question: clean(f.question, 120) || null,
        askId: typeof f.askId === 'string' ? f.askId : null,
        confirmedOn: validDay(f.confirmedOn) || isoDay(createdAt), createdAt, updatedAt: isoTime(f.updatedAt, createdAt) };
    });

  return { schema: SCHEMA, people, entries, snoozes, asks, facts };
}

// Merge a backup into what is on this phone: same id → the newer one wins
// (an entry saved before entries had an edit time counts from when it was
// written). Nothing on the phone is deleted.
export function mergeBackup(state, incoming) {
  const newer = (mine, theirs) => {
    const m = new Map(mine.map(x => [x.id, x]));
    for (const x of theirs) { const cur = m.get(x.id); if (!cur || x.updatedAt > cur.updatedAt) m.set(x.id, x); }
    return [...m.values()];
  };
  return { schema: SCHEMA, people: newer(state.people, incoming.people), entries: newer(state.entries, incoming.entries),
    snoozes: { ...incoming.snoozes, ...state.snoozes },
    asks: newer(state.asks || [], incoming.asks || []), facts: newer(state.facts || [], incoming.facts || []) };
}
