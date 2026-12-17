// People Notes — pure data core. No DOM, no storage: every function takes
// plain data and returns new data, so it can be tested in Node and reused by
// any of the five UI designs.

export const SCHEMA = 1;
export const GROUPS = ['family', 'friends', 'work', 'other'];
export const CHANNELS = ['call', 'text', 'meet', 'other'];
const DAY = 86400000;

export function emptyState() {
  return { schema: SCHEMA, people: [], entries: [], snoozes: {} };
}

export function newId(now = Date.now()) {
  return now.toString(36) + Math.random().toString(36).slice(2, 8);
}

function clean(s, max = 500) {
  return String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
}

function isoDay(d) {
  const x = d instanceof Date ? d : new Date(d);
  return x.toISOString().slice(0, 10);
}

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
    askAbout: (input.askAbout || []).map(a => clean(a, 80)).filter(Boolean).slice(0, 10),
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
      if ('askAbout' in patch) next.askAbout = patch.askAbout.map(a => clean(a, 80)).filter(Boolean).slice(0, 10);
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
    snoozes
  };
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
  const text = clean(input.text, 1000);
  if (kind === 'note' && !text) throw new Error('A note needs text');
  const entry = {
    id: input.id || newId(now),
    personId: input.personId,
    kind,
    channel: kind === 'talk' && CHANNELS.includes(input.channel) ? input.channel : null,
    date: isoDay(input.date || now),
    text,
    createdAt: new Date(now).toISOString()
  };
  const snoozes = { ...state.snoozes };
  if (kind === 'talk') delete snoozes[input.personId];
  return { ...state, entries: [...state.entries, entry], snoozes };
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

// ---------- the one number every design draws ----------

// Warmth ratio = days since last talk / cadence. 0 = just talked, 1 = due,
// 1.5+ = drifting. Orbit uses it as distance, Garden as wilt, Warmth map as
// colour, the daily card picks the highest.
export function statusOf(state, person, today = Date.now()) {
  const talks = state.entries.filter(e => e.personId === person.id && e.kind === 'talk');
  const last = talks.reduce((m, e) => (e.date > m ? e.date : m), '');
  const start = last || person.createdAt.slice(0, 10);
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

// Today's one person: the most overdue who is due and not snoozed.
export function pickToday(state, today = Date.now()) {
  return board(state, today).find(r => !r.status.snoozed && r.status.ratio >= 1) || null;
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
    if (inDays <= withinDays) out.push({ person: p, inDays, date: isoDay(next) });
  }
  return out.sort((a, b) => a.inDays - b.inDays);
}

// ---------- backup ----------

export function exportJson(state, now = Date.now()) {
  return JSON.stringify({ app: 'people-notes', schema: SCHEMA, exportedAt: new Date(now).toISOString(),
    people: state.people, entries: state.entries, snoozes: state.snoozes }, null, 2);
}

// Throws with a readable message on anything that is not our backup.
export function parseBackup(text) {
  let data;
  try { data = JSON.parse(text); } catch { throw new Error('This file is not valid JSON'); }
  if (!data || data.app !== 'people-notes') throw new Error('This is not a People Notes backup');
  if (data.schema > SCHEMA) throw new Error('This backup is from a newer version of the app');
  if (!Array.isArray(data.people) || !Array.isArray(data.entries)) throw new Error('The backup is missing people or entries');
  const people = data.people.filter(p => p && typeof p.id === 'string' && clean(p.name)).map(p => ({
    id: p.id, name: clean(p.name, 60), group: GROUPS.includes(p.group) ? p.group : 'friends',
    cadenceDays: clampCadence(p.cadenceDays), birthday: validBirthday(p.birthday),
    askAbout: Array.isArray(p.askAbout) ? p.askAbout.map(a => clean(a, 80)).filter(Boolean).slice(0, 10) : [],
    archived: !!p.archived, createdAt: String(p.createdAt || new Date(0).toISOString()),
    updatedAt: String(p.updatedAt || p.createdAt || new Date(0).toISOString())
  }));
  const ids = new Set(people.map(p => p.id));
  const entries = data.entries.filter(e => e && typeof e.id === 'string' && ids.has(e.personId)
    && /^\d{4}-\d{2}-\d{2}$/.test(e.date)).map(e => ({
    id: e.id, personId: e.personId, kind: e.kind === 'note' ? 'note' : 'talk',
    channel: CHANNELS.includes(e.channel) ? e.channel : null, date: e.date,
    text: clean(e.text, 1000), createdAt: String(e.createdAt || e.date)
  }));
  const snoozes = {};
  for (const [k, v] of Object.entries(data.snoozes || {})) if (ids.has(k) && /^\d{4}-\d{2}-\d{2}$/.test(v)) snoozes[k] = v;
  return { schema: SCHEMA, people, entries, snoozes };
}

// Merge a backup into what is on this phone: same id → the newer person wins,
// entries are a union by id. Nothing on the phone is deleted.
export function mergeBackup(state, incoming) {
  const people = new Map(state.people.map(p => [p.id, p]));
  for (const p of incoming.people) {
    const cur = people.get(p.id);
    if (!cur || p.updatedAt > cur.updatedAt) people.set(p.id, p);
  }
  const entries = new Map(state.entries.map(e => [e.id, e]));
  for (const e of incoming.entries) if (!entries.has(e.id)) entries.set(e.id, e);
  return { schema: SCHEMA, people: [...people.values()], entries: [...entries.values()],
    snoozes: { ...incoming.snoozes, ...state.snoozes } };
}
