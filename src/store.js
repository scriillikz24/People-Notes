// People Notes — storage. One localStorage key; every write re-reads first so
// two open tabs never overwrite each other's changes with stale data.
import { emptyState, parseBackup, exportJson } from './core.js';

export const KEY = 'peopleNotes.v1';
const META = 'peopleNotes.meta.v1';

export function load(storage = globalThis.localStorage) {
  try {
    const raw = storage.getItem(KEY);
    if (!raw) return emptyState();
    // Stored data goes through the same validator as an imported backup.
    return parseBackup(JSON.stringify({ app: 'people-notes', ...JSON.parse(raw) }));
  } catch {
    return emptyState();
  }
}

// change: (freshState) => newState
export function commit(change, storage = globalThis.localStorage) {
  const next = change(load(storage));
  storage.setItem(KEY, JSON.stringify(next));
  return next;
}

export function meta(storage = globalThis.localStorage) {
  try { return JSON.parse(storage.getItem(META)) || {}; } catch { return {}; }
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
