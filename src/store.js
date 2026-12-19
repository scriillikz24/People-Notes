// People Notes — storage. One localStorage key; every write re-reads first so
// two open tabs never overwrite each other's changes with stale data.
import { emptyState, parseBackup, exportJson } from './core.js';

// Schema 2 lives under its own key. The old key is left as it was: it is a
// safety copy, and an old cached copy of the app that runs once more only
// ever touches its own key, so it can never damage the new data.
export const KEY = 'peopleNotes.v2';
export const LEGACY_KEY = 'peopleNotes.v1';
export const RESCUE_KEY = 'peopleNotes.rescue';
const META = 'peopleNotes.meta.v1';

export class StoreError extends Error {}

// Raw text of the notebook as stored (new key first, else the old one).
export function rawData(storage = globalThis.localStorage) {
  return storage.getItem(KEY) ?? storage.getItem(LEGACY_KEY);
}

export function load(storage = globalThis.localStorage) {
  const raw = rawData(storage);
  if (!raw) return emptyState();
  try {
    // Stored data goes through the same validator as an imported backup;
    // schema-1 data is upgraded here and written under KEY on the next save.
    return parseBackup(JSON.stringify({ app: 'people-notes', ...JSON.parse(raw) }));
  } catch (err) {
    // Never fall back to an empty notebook: the next save would write it
    // over the real data. Keep a copy and stop instead.
    try { if (!storage.getItem(RESCUE_KEY)) storage.setItem(RESCUE_KEY, raw); } catch { /* full storage */ }
    throw new StoreError(err.message);
  }
}

// change: (freshState) => newState. If the stored data can't be read,
// load() throws and nothing is written.
export function commit(change, storage = globalThis.localStorage) {
  const next = change(load(storage));
  storage.setItem(KEY, JSON.stringify(next));
  return next;
}

export function meta(storage = globalThis.localStorage) {
  try { return JSON.parse(storage.getItem(META)) || {}; } catch { return {}; }
}

// Merge small settings (like the language) into the meta record.
export function setMeta(patch, storage = globalThis.localStorage) {
  storage.setItem(META, JSON.stringify({ ...meta(storage), ...patch }));
}

export function markBackedUp(now = Date.now(), storage = globalThis.localStorage) {
  storage.setItem(META, JSON.stringify({ ...meta(storage), lastBackupAt: new Date(now).toISOString() }));
}

// Days since the last export, or null if never. The UI nudges after 14.
export function daysSinceBackup(now = Date.now(), storage = globalThis.localStorage) {
  const at = meta(storage).lastBackupAt;
  return at ? Math.floor((now - Date.parse(at)) / 86400000) : null;
}

export function backupFile(state, now = Date.now()) {
  const name = `people-notes-${new Date(now).toISOString().slice(0, 10)}.json`;
  return { name, text: exportJson(state, now) };
}

// Ask the browser not to evict our data (Safari grants this to Home Screen apps).
export async function askPersistent() {
  try { return await navigator.storage?.persist?.() ?? false; } catch { return false; }
}
