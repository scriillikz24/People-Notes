// People Notes — the screens. Orbit is the map, the notebook is the memory.
// Hash routes: #/  #/add  #/p/<id>  #/p/<id>/talk  #/p/<id>/note  #/p/<id>/edit  #/backup
import * as core from './core.js';
import * as store from './store.js';
import { SIZE, C, YOU_R, DOT_R, RINGS, layout, placeLabels, radiusFor, formatSince, formatRhythm } from './orbit.js';

const app = document.getElementById('app');
const ui = { toast: null, move: null };

// ---------- helpers ----------

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Today as the phone's local date, so a note written at 00:30 lands on the right day.
function today(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
function longDate(iso) { const [y, m, d] = iso.split('-').map(Number); return `${d} ${MONTHS[m - 1]}${y !== new Date().getFullYear() ? ' ' + y : ''}`; }
function birthdayText(mmdd) { const [m, d] = mmdd.split('-').map(Number); return `${d} ${MONTHS[m - 1]}`; }
function todayLong() { const d = new Date(); return `${WEEKDAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]}`; }

const CHANNEL_WORD = { call: 'call', text: 'text', meet: 'met', other: 'talked' };
const GROUP_WORD = { family: 'Family', friends: 'Friend', work: 'Work', other: 'Other' };

const icon = {
  plus: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  back: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>',
  next: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
  pen: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>',
  cal: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/></svg>',
  save: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5M5 21h14"/></svg>',
  check: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg>',
  x: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'
};

// One letter, or two when two people start with the same letter (Mum, Marek).
function initialsMap(people) {
  const count = {};
  for (const p of people) { const f = p.name[0].toUpperCase(); count[f] = (count[f] || 0) + 1; }
  const out = {};
  for (const p of people) {
    const f = p.name[0].toUpperCase();
    out[p.id] = count[f] > 1 ? f + (p.name[1] || '').toLowerCase() : f;
  }
  return out;
}

const shortName = n => { const f = n.split(' ')[0]; return f.length > 11 ? f.slice(0, 10) + '…' : f; };

function personOr404(state, id) {
  const p = state.people.find(x => x.id === id);
  if (!p) { location.hash = '#/'; return null; }
  return p;
}

function lastWords(state, id) {
  return core.entriesFor(state, id).find(e => e.text) || null;
}

// ---------- the orbit ----------

function orbitSvg(state, rows) {
  const init = initialsMap(rows.map(r => r.person));
  const pts = layout(rows.map(r => ({ id: r.person.id, ratio: r.status.ratio })));
  const byId = Object.fromEntries(pts.map(p => [p.id, p]));
  const ratio = Object.fromEntries(rows.map(r => [r.person.id, r.status.ratio]));
  const names = Object.fromEntries(rows.map(r => [r.person.id, shortName(r.person.name)]));
  const labels = placeLabels(pts, names, id => ratio[id]);
  let trail = '';
  if (ui.move && byId[ui.move.id]) {
    const to = byId[ui.move.id], from = ui.move;
    const mx = (from.x + to.x) / 2 + (C - (from.x + to.x) / 2) * -0.25;
    const my = (from.y + to.y) / 2 + (C - (from.y + to.y) / 2) * -0.25;
    trail = `<circle cx="${from.x.toFixed(1)}" cy="${from.y.toFixed(1)}" r="${DOT_R}" fill="none" stroke="#F59E5B" stroke-width="1.5" stroke-dasharray="2 3" opacity="0.6"/>
      <path class="trail" d="M${from.x.toFixed(1)} ${from.y.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${to.x.toFixed(1)} ${to.y.toFixed(1)}" fill="none" stroke="#F59E5B" stroke-width="2" stroke-dasharray="2 6" stroke-linecap="round"/>`;
  }
  const dots = rows.map(({ person, status }) => {
    const p = byId[person.id];
    const far = status.level === 'drifting' || status.level === 'due';
    const l = labels[person.id];
    const when = status.neverLogged ? 'no talks logged yet' : `${formatSince(status.daysSince)} since you talked`;
    return `<a href="#/p/${esc(person.id)}" class="dot${far ? ' far' : ''}" aria-label="${esc(person.name)}, ${when}">
      <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${DOT_R + 9}" fill="transparent"/>
      <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${far ? DOT_R + 2 : DOT_R}" class="dot-fill"/>
      <text x="${p.x.toFixed(1)}" y="${(p.y + 4).toFixed(1)}" text-anchor="middle" class="dot-ini">${esc(init[person.id])}</text>
      ${l ? `<text x="${l.x.toFixed(1)}" y="${l.y.toFixed(1)}" text-anchor="${l.anchor}" class="dot-name">${esc(names[person.id])}</text>` : ''}
    </a>`;
  }).join('');
  return `<svg class="orbit" viewBox="0 0 ${SIZE} ${SIZE}" role="group" aria-label="Your people. The further out, the longer since you talked.">
    <circle cx="${C}" cy="${C}" r="${RINGS.close}" class="ring"/>
    <circle cx="${C}" cy="${C}" r="${RINGS.ok}" class="ring"/>
    <circle cx="${C}" cy="${C}" r="${RINGS.due}" class="ring drift"/>
    ${trail}
    <circle cx="${C}" cy="${C}" r="${YOU_R}" fill="#E8ECF7"/>
    <text x="${C}" y="${C + 4}" text-anchor="middle" class="you">You</text>
    ${dots}
  </svg>`;
}

// The line version of the orbit, for the top of a person's page.
function stripSvg(status, { width = 342, after = false } = {}) {
  const x0 = 14, x1 = width - 20;
  const xr = r => x0 + (r - (YOU_R + DOT_R + 4)) / (RINGS.max - (YOU_R + DOT_R + 4)) * (x1 - x0 - 24) + 24;
  const ticks = [['close', RINGS.close], ['ok', RINGS.ok], ['due', RINGS.due]];
  const nowX = xr(radiusFor(status.ratio));
  const newX = xr(radiusFor(0));
  const far = status.ratio >= 1;
  const label = status.neverLogged ? 'not yet' : formatSince(status.daysSince);
  const labelX = Math.min(nowX, width - 26);
  // A ring's word is left out where the person's own label would cover it.
  const tickSvg = ticks.map(([t, r]) => `<line x1="${xr(r).toFixed(1)}" y1="10" x2="${xr(r).toFixed(1)}" y2="30" class="tick"/>${!after && Math.abs(xr(r) - labelX) < 46 ? '' : `<text x="${xr(r).toFixed(1)}" y="50" text-anchor="middle" class="strip-label">${t}</text>`}`).join('');
  const dueX = xr(RINGS.due);
  const end = Math.max(nowX, dueX + 20);
  let person;
  if (after) {
    person = `<circle cx="${nowX.toFixed(1)}" cy="20" r="10" fill="none" stroke="#F59E5B" stroke-width="1.5" stroke-dasharray="2 3"/>
      <path d="M${(nowX - 12).toFixed(1)} 12 Q ${((nowX + newX) / 2).toFixed(1)} -6 ${(newX + 12).toFixed(1)} 13" fill="none" stroke="#F59E5B" stroke-width="1.5" stroke-dasharray="2 5" stroke-linecap="round"/>
      <circle cx="${newX.toFixed(1)}" cy="20" r="10" fill="#F59E5B"/>`;
  } else {
    person = `<circle cx="${nowX.toFixed(1)}" cy="20" r="11" fill="${far ? '#F59E5B' : '#C9D6F2'}"/>
      <text x="${labelX.toFixed(1)}" y="50" text-anchor="middle" class="strip-label${far ? ' hot' : ''}">${esc(label)}</text>`;
  }
  return `<svg class="strip" viewBox="0 0 ${width} 58" role="img" aria-label="${after ? 'After saving, this person moves to the close ring' : 'Distance from you: ' + esc(label)}">
    <line x1="${x0}" y1="20" x2="${dueX.toFixed(1)}" y2="20" class="track"/>
    <line x1="${dueX.toFixed(1)}" y1="20" x2="${end.toFixed(1)}" y2="20" class="track drift"/>
    ${tickSvg}
    <circle cx="${x0}" cy="20" r="9" fill="#E8ECF7"/>
    ${after || labelX < 64 ? '' : `<text x="${x0}" y="50" text-anchor="middle" class="strip-label">You</text>`}
    ${person}
  </svg>`;
}

// ---------- screens ----------

function headline(rows) {
  if (!rows.length) return 'Your orbit is empty';
  const drifting = rows.filter(r => r.status.level === 'drifting');
  const due = rows.filter(r => r.status.level === 'due');
  const first = r => esc(r.person.name.split(' ')[0]);
  if (drifting.length === 1) return `${first(drifting[0])} is drifting out of reach`;
  if (drifting.length > 1) return `${drifting.length} people are drifting out of reach`;
  if (due.length === 1) return `${first(due[0])} is due for a chat`;
  if (due.length > 1) return `${due.length} people are due for a chat`;
  return 'Everyone is close';
}

function drawer(state, rows) {
  if (!rows.length) {
    return `<section class="drawer paper" aria-label="Notebook">
      <div class="handle"></div>
      <p class="hand big">Add the people you want to stay close to.</p>
      <p class="small">Each one gets a page in this notebook and a place in your orbit.</p>
      <a class="btn ink" href="#/add">Add a person</a>
    </section>`;
  }
  const t = today();
  let pick = core.pickToday(state, t);
  let note = '';
  if (!pick) {
    // Nobody is due: show whoever comes due soonest.
    const soon = [...rows].sort((a, b) => (a.person.cadenceDays - a.status.daysSince) - (b.person.cadenceDays - b.status.daysSince))[0];
    pick = soon;
    const left = Math.max(1, soon.person.cadenceDays - soon.status.daysSince);
    note = `<p class="small">Next up in ${formatSince(left).replace('yesterday', '1 day')}</p>`;
  }
  const { person, status } = pick;
  const last = lastWords(state, person.id);
  const meta = status.neverLogged ? 'no talks logged yet' : `${formatSince(status.daysSince)}${last ? ' · last page ' + esc(longDate(last.date).split(' ').slice(0, 2).join(' ')) : ''}`;
  const ask = person.askAbout.length ? `<div class="sticky small-sticky"><span class="sticky-label">Ask</span><span class="hand">${esc(person.askAbout[0])}</span></div>` : '';
  const later = status.ratio >= 1 ? `<button class="btn ghost" data-action="later" data-id="${esc(person.id)}">Later</button>` : '';
  const bdays = core.upcomingBirthdays(state, t, 14);
  const bday = bdays.length ? `<p class="small">${icon.cal} ${esc(bdays[0].person.name)}’s birthday ${bdays[0].inDays === 0 ? 'is today' : bdays[0].inDays === 1 ? 'is tomorrow' : 'in ' + bdays[0].inDays + ' days'}</p>` : '';
  return `<section class="drawer paper" aria-label="Notebook">
    <div class="handle"></div>
    <div class="drawer-head"><span class="hand name">${esc(person.name)}</span><span class="meta">${meta}</span></div>
    ${note}
    ${last ? `<p class="hand line">${esc(last.text)}</p>` : ''}
    ${ask}
    ${bday}
    <div class="row">${later}<a class="btn ink grow" href="#/p/${esc(person.id)}">Open ${esc(person.name.split(' ')[0])}’s page ${icon.next}</a></div>
  </section>`;
}

function homeView() {
  const state = store.load();
  const rows = core.board(state, today());
  const n = store.daysSinceBackup();
  const nudge = rows.length >= 3 && (n === null || n >= 14)
    ? `<a class="nudge" href="#/backup">${icon.save}<span>${n === null ? 'Back up your notebook' : `Last backup ${n} days ago`}</span></a>` : '';
  const toast = ui.toast ? `<p class="toast" role="status">${icon.check}<span>${esc(ui.toast)}</span></p>` : '';
  const html = `<main class="sky home">
    <header class="bar">
      <span class="kicker">Orbit notebook</span>
      <span class="bar-actions">
        <a class="icon-btn" href="#/backup" aria-label="Backup">${icon.save}</a>
        <a class="icon-btn" href="#/add" aria-label="Add a person">${icon.plus}</a>
      </span>
    </header>
    <h1 class="title">${headline(rows)}</h1>
    ${toast}${nudge}
    ${orbitSvg(state, rows)}
    ${drawer(state, rows)}
  </main>`;
  ui.toast = null; ui.move = null;
  return html;
}

function personView(id) {
  const state = store.load();
  const person = personOr404(state, id);
  if (!person) return '';
  const status = core.statusOf(state, person, today());
  const entries = core.entriesFor(state, id);
  const list = entries.length ? entries.map(e => `<li class="entry">
      <div class="entry-head"><span>${esc(longDate(e.date))} · ${e.kind === 'note' ? 'note' : CHANNEL_WORD[e.channel] || 'talked'}</span>
        <button class="del" data-action="del-entry" data-id="${esc(e.id)}" aria-label="Delete the ${e.kind} from ${esc(longDate(e.date))}">${icon.x}</button></div>
      <p class="hand">${e.text ? esc(e.text) : '<span class="faint">(nothing written)</span>'}</p>
    </li>`).join('') : '<li class="hand faint">No pages yet. After your next chat, write down what you talked about.</li>';
  const ask = person.askAbout.length ? `<div class="sticky"><p class="sticky-label">Next time, ask</p><p class="hand">${person.askAbout.map(esc).join('<br>')}</p></div>` : '';
  const facts = person.birthday ? `<p class="fact">${icon.cal} Birthday ${esc(birthdayText(person.birthday))}</p>` : '';
  return `<main class="person">
    <div class="sky strip-wrap">
      <a class="back light" href="#/">${icon.back}Orbit</a>
      ${stripSvg(status)}
    </div>
    <section class="paper sheet">
      <div class="sheet-head">
        <h1 class="hand name">${esc(person.name)}</h1>
        <div class="meta right">${esc(GROUP_WORD[person.group])}<br>talk ${esc(formatRhythm(person.cadenceDays))}</div>
        <a class="icon-btn dark" href="#/p/${esc(id)}/edit" aria-label="Edit ${esc(person.name)}">${icon.pen}</a>
      </div>
      ${ask}
      <ol class="entries">${list}</ol>
      ${facts}
      <div class="actions">
        <a class="btn outline" href="#/p/${esc(id)}/note">Just a note</a>
        <a class="btn ink" href="#/p/${esc(id)}/talk">We talked</a>
      </div>
    </section>
  </main>`;
}

function writeView(id, kind) {
  const state = store.load();
  const person = personOr404(state, id);
  if (!person) return '';
  const status = core.statusOf(state, person, today());
  const talk = kind === 'talk';
  const first = esc(person.name.split(' ')[0]);
  const chips = talk ? `<fieldset class="chips"><legend class="sr">How did you talk?</legend>
      ${[['call', 'Call'], ['text', 'Text'], ['meet', 'Met']].map(([v, l], i) => `<label class="chip"><input type="radio" name="channel" value="${v}"${i === 0 ? ' checked' : ''}><span>${l}</span></label>`).join('')}
    </fieldset>` : '';
  const preview = talk ? `<div class="sky preview">
      <p>When you save, ${first} moves back to the close ring</p>
      ${stripSvg(status, { width: 306, after: true })}
    </div>` : '';
  return `<main class="paper write">
    <header class="bar">
      <a class="back" href="#/p/${esc(id)}">${icon.back}${first}</a>
      <span class="meta">${esc(todayLong())}</span>
    </header>
    <h1 class="hand title-hand">${talk ? 'We talked' : 'A note'}</h1>
    <form id="write" data-id="${esc(id)}" data-kind="${kind}" novalidate>
      ${chips}
      <label class="field">
        <span class="label">${talk ? 'What did you talk about?' : 'What do you want to remember?'}</span>
        <textarea name="text" class="hand writing" rows="4" maxlength="1000" placeholder="${talk ? 'A few words are enough…' : 'Something they mentioned…'}"></textarea>
      </label>
      <label class="field sticky">
        <span class="sticky-label">Next time, ask</span>
        <textarea name="ask" class="hand" rows="2" maxlength="400" placeholder="One question per line">${esc(person.askAbout.join('\n'))}</textarea>
      </label>
      <label class="field inline">
        <span class="label">When</span>
        <input type="date" name="date" value="${today()}" max="${today()}">
      </label>
      <p class="error" role="alert" hidden></p>
      ${preview}
      <button class="btn ink big-btn" type="submit">Save the page</button>
    </form>
  </main>`;
}

const RHYTHMS = [[7, 'Weekly'], [14, '2 weeks'], [21, '3 weeks'], [30, 'Monthly'], [60, '2 months'], [90, '3 months']];
const LAST = [['0', 'Today'], ['5', 'This week'], ['20', 'This month'], ['60', 'Longer ago'], ['', 'Not sure']];

function formView(id) {
  const state = store.load();
  const person = id ? personOr404(state, id) : null;
  if (id && !person) return '';
  const p = person || { name: '', group: 'friends', cadenceDays: 30, birthday: null, askAbout: [] };
  const [bm, bd] = p.birthday ? p.birthday.split('-').map(Number) : [0, 0];
  const radios = (name, opts, cur) => opts.map(([v, l]) => `<label class="chip"><input type="radio" name="${name}" value="${v}"${String(cur) === String(v) ? ' checked' : ''}><span>${l}</span></label>`).join('');
  const custom = RHYTHMS.some(([v]) => v === p.cadenceDays) ? '' : `<label class="chip"><input type="radio" name="cadence" value="${p.cadenceDays}" checked><span>${p.cadenceDays} days</span></label>`;
  return `<main class="paper write">
    <header class="bar">
      <a class="back" href="${person ? '#/p/' + esc(id) : '#/'}">${icon.back}${person ? esc(person.name.split(' ')[0]) : 'Orbit'}</a>
    </header>
    <h1 class="hand title-hand">${person ? 'Edit page' : 'New person'}</h1>
    <form id="person" data-id="${esc(id || '')}" novalidate>
      <label class="field"><span class="label">Name</span>
        <input name="name" class="hand name-input" value="${esc(p.name)}" maxlength="60" autocomplete="off" autocapitalize="words" required></label>
      <fieldset class="field"><legend class="label">Who are they?</legend><div class="chips">${radios('group', [['family', 'Family'], ['friends', 'Friend'], ['work', 'Work'], ['other', 'Other']], p.group)}</div></fieldset>
      <fieldset class="field"><legend class="label">How often do you want to talk?</legend><div class="chips">${radios('cadence', RHYTHMS, p.cadenceDays)}${custom}</div></fieldset>
      ${person ? '' : `<fieldset class="field"><legend class="label">When did you last talk?</legend><div class="chips">${radios('last', LAST, '')}</div></fieldset>`}
      <fieldset class="field"><legend class="label">Birthday (optional, no year needed)</legend>
        <div class="row">
          <select name="bday" aria-label="Day"><option value="">Day</option>${Array.from({ length: 31 }, (_, i) => `<option${bd === i + 1 ? ' selected' : ''}>${i + 1}</option>`).join('')}</select>
          <select name="bmonth" aria-label="Month"><option value="">Month</option>${MONTHS.map((m, i) => `<option value="${i + 1}"${bm === i + 1 ? ' selected' : ''}>${m}</option>`).join('')}</select>
        </div></fieldset>
      <label class="field sticky"><span class="sticky-label">Next time, ask</span>
        <textarea name="ask" class="hand" rows="2" maxlength="400" placeholder="One question per line">${esc(p.askAbout.join('\n'))}</textarea></label>
      <p class="error" role="alert" hidden></p>
      <button class="btn ink big-btn" type="submit">${person ? 'Save changes' : 'Add to my orbit'}</button>
      ${person ? `<button class="btn danger" type="button" data-action="del-person" data-id="${esc(id)}">Delete ${esc(person.name.split(' ')[0])} and all their pages</button>` : ''}
    </form>
  </main>`;
}

function backupView() {
  const state = store.load();
  const n = store.daysSinceBackup();
  const pages = state.entries.length;
  return `<main class="paper write">
    <header class="bar"><a class="back" href="#/">${icon.back}Orbit</a></header>
    <h1 class="hand title-hand">Backup</h1>
    <p class="body">Your notebook lives only on this phone: no account, no server. Save a backup file to Files or iCloud Drive now and then, so you never lose it.</p>
    <p class="body"><b>${state.people.length}</b> ${state.people.length === 1 ? 'person' : 'people'} · <b>${pages}</b> ${pages === 1 ? 'page' : 'pages'} · last backup: <b>${n === null ? 'never' : n === 0 ? 'today' : formatSince(n) + ' ago'}</b></p>
    <button class="btn ink big-btn" data-action="export">${icon.save} Save a backup file</button>
    <label class="btn outline big-btn file-btn">Restore from a backup file<input type="file" accept="application/json,.json" data-action="import"></label>
    <p class="small">Restoring adds what is in the file. Nothing already on this phone is deleted.</p>
    <p class="small" id="persist"></p>
  </main>`;
}

// ---------- router ----------

function render() {
  const h = location.hash.replace(/^#\/?/, '');
  const parts = h.split('/').filter(Boolean);
  let html;
  if (!parts.length) html = homeView();
  else if (parts[0] === 'add') html = formView(null);
  else if (parts[0] === 'backup') html = backupView();
  else if (parts[0] === 'p' && parts[1] && !parts[2]) html = personView(parts[1]);
  else if (parts[0] === 'p' && parts[1] && (parts[2] === 'talk' || parts[2] === 'note')) html = writeView(parts[1], parts[2]);
  else if (parts[0] === 'p' && parts[1] && parts[2] === 'edit') html = formView(parts[1]);
  else { location.hash = '#/'; return; }
  app.innerHTML = html;
  window.scrollTo(0, 0);
  const persist = document.getElementById('persist');
  if (persist && navigator.storage?.persisted) {
    navigator.storage.persisted().then(ok => { persist.textContent = ok ? 'This phone keeps the notebook safe from automatic clean-up.' : 'Tip: add the app to your Home Screen so Safari never clears it.'; }).catch(() => {});
  }
}

function go(hash) { if (location.hash === hash) render(); else location.hash = hash; }

function showError(form, msg) { const e = form.querySelector('.error'); e.textContent = msg; e.hidden = false; }

// ---------- actions ----------

app.addEventListener('submit', e => {
  const form = e.target;
  e.preventDefault();
  const f = new FormData(form);
  const askLines = String(f.get('ask') || '').split('\n').map(s => s.trim()).filter(Boolean);

  if (form.id === 'write') {
    const id = form.dataset.id, kind = form.dataset.kind;
    const date = f.get('date') && f.get('date') <= today() ? f.get('date') : today();
    // Where the dot was, so the orbit can draw the way back.
    const before = store.load();
    const rows = core.board(before, today());
    const was = layout(rows.map(r => ({ id: r.person.id, ratio: r.status.ratio }))).find(p => p.id === id);
    try {
      store.commit(s => {
        let next = core.addEntry(s, { personId: id, kind, channel: f.get('channel'), date, text: f.get('text') });
        return core.updatePerson(next, id, { askAbout: askLines });
      });
    } catch (err) { showError(form, err.message === 'A note needs text' ? 'Write a few words first.' : err.message); return; }
    const name = before.people.find(p => p.id === id).name.split(' ')[0];
    if (kind === 'talk') {
      const after = core.statusOf(store.load(), store.load().people.find(p => p.id === id), today());
      ui.toast = after.level === 'warm' ? `Page saved. ${name} is back in the close ring.` : 'Page saved.';
      if (was && after.level === 'warm') ui.move = { id, x: was.x, y: was.y };
      go('#/');
    } else {
      go('#/p/' + id);
    }
    return;
  }

  if (form.id === 'person') {
    const id = form.dataset.id;
    const name = String(f.get('name') || '').trim();
    if (!name) { showError(form, 'Give them a name.'); return; }
    const m = f.get('bmonth'), d = f.get('bday');
    if (!!m !== !!d) { showError(form, 'Pick both the day and the month, or neither.'); return; }
    const birthday = m && d ? `${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}` : null;
    if (birthday && !core.addPerson(core.emptyState(), { name: 'x', birthday }).people[0].birthday) { showError(form, 'That date does not exist.'); return; }
    const data = { name, group: f.get('group'), cadenceDays: Number(f.get('cadence')), birthday, askAbout: askLines };
    if (id) {
      store.commit(s => core.updatePerson(s, id, data));
      go('#/p/' + id);
    } else {
      const newId = core.newId();
      const last = f.get('last');
      store.commit(s => {
        let next = core.addPerson(s, { ...data, id: newId });
        if (last !== null && last !== '') next = core.addEntry(next, { personId: newId, kind: 'talk', channel: 'other', date: today(-Number(last)) });
        return next;
      });
      store.askPersistent();
      ui.toast = `${name.split(' ')[0]} is in your orbit.`;
      go('#/');
    }
  }
});

app.addEventListener('click', async e => {
  const el = e.target.closest('[data-action]');
  if (!el || el.tagName === 'INPUT') return;
  const { action, id } = el.dataset;
  if (action === 'later') {
    const until = today(3);
    store.commit(s => core.snooze(s, id, until));
    const d = new Date(until + 'T12:00:00');
    ui.toast = `OK, back on ${WEEKDAYS[d.getDay()]}.`;
    render();
  } else if (action === 'del-entry') {
    if (!confirm('Delete this page? This can’t be undone.')) return;
    store.commit(s => core.removeEntry(s, id));
    render();
  } else if (action === 'del-person') {
    const p = store.load().people.find(x => x.id === id);
    if (!p || !confirm(`Delete ${p.name} and all their pages? This can’t be undone.`)) return;
    store.commit(s => core.removePerson(s, id));
    go('#/');
  } else if (action === 'export') {
    const { name, text } = store.backupFile(store.load());
    const file = new File([text], name, { type: 'application/json' });
    try {
      if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: 'People Notes backup' }); }
      else {
        const url = URL.createObjectURL(file);
        const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
      }
      store.markBackedUp();
      render();
    } catch (err) { if (err?.name !== 'AbortError') alert('Could not save the file: ' + err.message); }
  }
});

app.addEventListener('change', async e => {
  if (e.target.dataset?.action !== 'import' || !e.target.files?.[0]) return;
  try {
    const incoming = core.parseBackup(await e.target.files[0].text());
    if (!confirm(`Add ${incoming.people.length} people and ${incoming.entries.length} pages from this backup? Nothing on this phone will be deleted.`)) return;
    store.commit(s => core.mergeBackup(s, incoming));
    ui.toast = 'Backup restored.';
    go('#/');
  } catch (err) { alert(err.message); }
  finally { e.target.value = ''; }
});

window.addEventListener('hashchange', render);
// Another tab or the app coming back from the background: show fresh data.
window.addEventListener('storage', e => { if (e.key === store.KEY) render(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && !document.querySelector('form')) render(); });
render();

// Offline cache only for the real install (https, not shown inside another page).
if ('serviceWorker' in navigator && location.protocol === 'https:' && window.self === window.top) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
