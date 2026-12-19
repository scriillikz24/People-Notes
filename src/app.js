// People Notes — the screens. Orbit is the map, the notebook is the memory.
// Hash routes: #/  #/add  #/p/<id>  #/p/<id>/talk  #/p/<id>/note  #/p/<id>/edit
//   #/p/<id>/ask  #/p/<id>/fact  #/p/<id>/fact/<factId>  #/backup
import * as core from './core.js';
import * as store from './store.js';
import { SIZE, C, YOU_R, DOT_R, RINGS, layout, placeLabels, radiusFor, formatSince, formatRhythm } from './orbit.js';

// Keep in step with VERSION in sw.js; shown on the backup screen.
const APP_VERSION = '1.1.1';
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
const shortDate = iso => { const [, m, d] = iso.split('-').map(Number); return `${d} ${MONTHS[m - 1].slice(0, 3)}`; };
const monthYear = iso => { const [y, m] = iso.split('-').map(Number); return `${MONTHS[m - 1].slice(0, 3)} ${y}`; };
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
  x: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  spark: '<svg class="spark-ico" width="13" height="13" viewBox="-6 -6 12 12" aria-hidden="true"><path d="M0 -6 L1.6 -1.6 L6 0 L1.6 1.6 L0 6 L-1.6 1.6 L-6 0 L-1.6 -1.6 Z" fill="currentColor"/></svg>'
};

// A four-pointed star: the mark of a follow-up whose day has passed.
function sparkPath(x, y, r) {
  const i = r * 0.3;
  return `M${x} ${y - r}L${x + i} ${y - i}L${x + r} ${y}L${x + i} ${y + i}L${x} ${y + r}L${x - i} ${y + i}L${x - r} ${y}L${x - i} ${y - i}Z`;
}

// When an ask is, in words: 'on 12 Jan', 'today', 'yesterday', '3 days ago',
// 'was 3 Nov', or '' when it has no date.
function whenText({ ask, phase, daysAfter }) {
  if (phase === 'anytime') return '';
  if (phase === 'upcoming') return 'on ' + shortDate(ask.on);
  if (phase === 'today') return 'today';
  if (daysAfter === 1) return 'yesterday';
  return daysAfter <= core.FRESH_DAYS ? `${daysAfter} days ago` : 'was ' + shortDate(ask.on);
}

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

function orbitSvg(state, rows, sparks = new Set()) {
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
    const when = (status.neverLogged ? 'no talks logged yet' : `${formatSince(status.daysSince)} since you talked`)
      + (sparks.has(person.id) ? ', something to follow up' : '');
    const spark = sparks.has(person.id)
      ? `<path class="spark" d="${sparkPath(+(p.x + DOT_R * 0.8).toFixed(1), +(p.y - DOT_R * 0.8).toFixed(1), 7)}"/>` : '';
    return `<a href="#/p/${esc(person.id)}" class="dot${far ? ' far' : ''}" aria-label="${esc(person.name)}, ${when}">
      <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${DOT_R + 9}" fill="transparent"/>
      <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${far ? DOT_R + 2 : DOT_R}" class="dot-fill"/>
      <text x="${p.x.toFixed(1)}" y="${(p.y + 4).toFixed(1)}" text-anchor="middle" class="dot-ini">${esc(init[person.id])}</text>
      ${spark}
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

function headline(rows, fus) {
  if (!rows.length) return 'Your orbit is empty';
  const followers = [...new Map(fus.map(f => [f.person.id, f.person])).values()];
  if (followers.length === 1) return `Follow up with ${esc(followers[0].name.split(' ')[0])}`;
  if (followers.length > 1) return `${followers.length} people to follow up with`;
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
  const { person, status, followUp } = pick;
  const last = lastWords(state, person.id);
  const meta = status.neverLogged ? 'no talks logged yet' : `${formatSince(status.daysSince)}${last ? ' · last page ' + esc(longDate(last.date).split(' ').slice(0, 2).join(' ')) : ''}`;
  let ask = '';
  if (followUp) {
    const when = whenText({ ask: followUp, ...core.phaseOf(followUp, t) });
    ask = `<div class="sticky follow"><span class="sticky-label">${icon.spark} Ask how it went · ${esc(when)}</span><span class="hand">${esc(followUp.text)}</span></div>`;
  } else {
    const next = core.openAsks(state, person.id, t).find(x => x.phase !== 'upcoming');
    if (next) ask = `<div class="sticky small-sticky"><span class="sticky-label">Ask</span><span class="hand">${esc(next.ask.text)}</span></div>`;
  }
  const later = status.ratio >= 1 || followUp ? `<button class="btn ghost" data-action="later" data-id="${esc(person.id)}">Later</button>` : '';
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
  const snoozed = new Set(rows.filter(r => r.status.snoozed).map(r => r.person.id));
  const fus = core.followUps(state, today()).filter(f => !snoozed.has(f.person.id));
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
    <h1 class="title">${headline(rows, fus)}</h1>
    ${toast}${nudge}
    ${orbitSvg(state, rows, new Set(fus.map(f => f.person.id)))}
    ${drawer(state, rows)}
  </main>`;
  ui.toast = null; ui.move = null;
  return html;
}

function toastHtml() {
  return ui.toast ? `<p class="toast" role="status">${icon.check}<span>${esc(ui.toast)}</span></p>` : '';
}

// The "Next time, ask" sticky on a person's page.
function asksSticky(state, person) {
  const id = esc(person.id);
  const asks = core.openAsks(state, person.id, today());
  const items = asks.map(x => {
    const when = whenText(x);
    const cls = x.phase === 'ready' ? ' ready' : x.phase === 'today' ? ' now' : x.phase === 'upcoming' ? ' later' : '';
    return `<li class="ask${cls}">
      <span class="ask-body"><span class="hand">${esc(x.ask.text)}</span>
      ${when ? `<span class="when">${x.phase === 'ready' ? icon.spark + ' ' : ''}${esc(when)}</span>` : ''}</span>
      <button class="del" data-action="drop-ask" data-id="${esc(x.ask.id)}" aria-label="Remove the question: ${esc(x.ask.text)}">${icon.x}</button>
    </li>`;
  }).join('');
  return `<div class="sticky asks">
    <div class="sticky-top"><p class="sticky-label">Next time, ask</p><a class="add-link" href="#/p/${id}/ask">${icon.plus}<span>Add</span></a></div>
    ${asks.length ? `<ul class="ask-list">${items}</ul>` : '<p class="hand faint-hand">Nothing yet. Their plans, news, worries…</p>'}
  </div>`;
}

// "Things I know": answers and facts, the ink fading as they age.
function knownCard(state, person) {
  const id = esc(person.id);
  const facts = core.factsFor(state, person.id);
  const items = facts.map(f => {
    const ink = core.inkOf(f, today());
    const href = `#/p/${id}/fact/${esc(f.id)}`;
    return `<li class="known-item ink-${ink.level}">
      <a class="known-text" href="${href}">
        ${f.question ? `<span class="known-q">${esc(f.question)}</span>` : ''}
        <span class="hand">${esc(f.text)}</span>
        ${ink.level ? `<span class="known-age">as of ${esc(monthYear(f.confirmedOn))}</span>` : ''}
      </a>
      ${ink.stale ? `<div class="still"><span>Still true?</span>
        <button class="pill" data-action="confirm-fact" data-id="${esc(f.id)}">Yes</button>
        <a class="pill" href="${href}">Changed</a></div>` : ''}
    </li>`;
  }).join('');
  return `<section class="known" aria-labelledby="known-h">
    <div class="known-top"><h2 id="known-h" class="label">Things I know</h2><a class="add-link dark" href="#/p/${id}/fact">${icon.plus}<span>Add</span></a></div>
    ${facts.length ? `<ul class="known-list">${items}</ul>` : '<p class="small">When you tick a question as asked, the answer lands here.</p>'}
  </section>`;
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
  const facts = person.birthday ? `<p class="fact">${icon.cal} Birthday ${esc(birthdayText(person.birthday))}</p>` : '';
  const toast = toastHtml();
  ui.toast = null;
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
      ${toast ? toast.replace('class="toast"', 'class="toast light"') : ''}
      ${asksSticky(state, person)}
      ${knownCard(state, person)}
      <h2 class="label pages-h">Pages</h2>
      <ol class="entries">${list}</ol>
      ${facts}
      <div class="actions">
        <a class="btn outline" href="#/p/${esc(id)}/note">Just a note</a>
        <a class="btn ink" href="#/p/${esc(id)}/talk">We talked</a>
      </div>
    </section>
  </main>`;
}

// Rows for new questions, each with an optional date. "+ another" adds a row.
function newAskFields({ label = 'Next time, ask', autofocus = false } = {}) {
  return `<fieldset class="field sticky new-asks">
    <legend class="sticky-label">${label}</legend>
    <div class="ask-rows">
      <div class="ask-row">
        <input name="newAsk" class="hand" maxlength="120" autocomplete="off" placeholder="Their interview, exam, trip…" aria-label="Question or topic"${autofocus ? ' autofocus' : ''}>
        <label class="ask-on"><span>When is it?</span><input type="date" name="newAskOn" aria-label="When is it? (optional)"></label>
      </div>
    </div>
    <button type="button" class="link-btn" data-action="add-ask-row">${icon.plus}<span>Another</span></button>
    <p class="hint">With a date, they light up in your orbit the day after, so you remember to ask how it went.</p>
  </fieldset>`;
}

function collectNewAsks(f) {
  const texts = f.getAll('newAsk'), ons = f.getAll('newAskOn');
  return texts.map((text, i) => ({ text: String(text).trim(), on: ons[i] || null })).filter(a => a.text);
}

function writeView(id, kind) {
  const state = store.load();
  const person = personOr404(state, id);
  if (!person) return '';
  const t = today();
  const status = core.statusOf(state, person, t);
  const talk = kind === 'talk';
  const first = esc(person.name.split(' ')[0]);
  const chips = talk ? `<fieldset class="chips"><legend class="sr">How did you talk?</legend>
      ${[['call', 'Call'], ['text', 'Text'], ['meet', 'Met']].map(([v, l], i) => `<label class="chip"><input type="radio" name="channel" value="${v}"${i === 0 ? ' checked' : ''}><span>${l}</span></label>`).join('')}
    </fieldset>` : '';
  const open = talk ? core.openAsks(state, id, t) : [];
  const asked = open.length ? `<fieldset class="field did-ask">
      <legend class="label">Did you ask?</legend>
      ${open.map(x => {
        const k = esc(x.ask.id), when = whenText(x);
        return `<div class="ask-item">
          <input type="checkbox" id="asked-${k}" name="asked" value="${k}">
          <label for="asked-${k}"><span class="hand">${esc(x.ask.text)}</span>${when ? ` <span class="when">${x.phase === 'ready' ? icon.spark + ' ' : ''}${esc(when)}</span>` : ''}</label>
          <input class="answer hand" name="answer-${k}" maxlength="200" autocomplete="off" placeholder="What did they say?" aria-label="What did they say about ${esc(x.ask.text)}? Saved to Things I know">
        </div>`;
      }).join('')}
      <p class="hint">Ticked questions are closed. An answer goes to Things I know.</p>
    </fieldset>` : '';
  const keep = talk ? '' : `<label class="check-line"><input type="checkbox" name="keep"><span>Also add it to Things I know</span></label>`;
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
      ${keep}
      ${asked}
      ${newAskFields()}
      <label class="field inline">
        <span class="label">When</span>
        <input type="date" name="date" value="${t}" max="${t}">
      </label>
      <p class="error" role="alert" hidden></p>
      ${preview}
      <button class="btn ink big-btn" type="submit">Save the page</button>
    </form>
  </main>`;
}

function askView(id) {
  const state = store.load();
  const person = personOr404(state, id);
  if (!person) return '';
  const first = esc(person.name.split(' ')[0]);
  return `<main class="paper write">
    <header class="bar"><a class="back" href="#/p/${esc(id)}">${icon.back}${first}</a></header>
    <h1 class="hand title-hand">Next time, ask</h1>
    <form id="ask" data-id="${esc(id)}" novalidate>
      ${newAskFields({ label: `Something to ask ${first} about`, autofocus: true })}
      <p class="error" role="alert" hidden></p>
      <button class="btn ink big-btn" type="submit">Save</button>
    </form>
  </main>`;
}

function factView(id, factId) {
  const state = store.load();
  const person = personOr404(state, id);
  if (!person) return '';
  const fact = factId ? state.facts.find(f => f.id === factId && f.personId === id) : null;
  if (factId && !fact) { location.hash = '#/p/' + id; return ''; }
  const first = esc(person.name.split(' ')[0]);
  return `<main class="paper write">
    <header class="bar"><a class="back" href="#/p/${esc(id)}">${icon.back}${first}</a></header>
    <h1 class="hand title-hand">${fact ? 'Something I know' : 'Add what you know'}</h1>
    <form id="fact" data-id="${esc(id)}" data-fact="${esc(factId || '')}" novalidate>
      ${fact?.question ? `<p class="small">Answer to: <span class="hand q-hand">${esc(fact.question)}</span></p>` : ''}
      <label class="field">
        <span class="label">What do you know about ${first}?</span>
        <textarea name="text" class="hand writing short" rows="2" maxlength="200" placeholder="Moved to Gdańsk, drinks tea not coffee…">${fact ? esc(fact.text) : ''}</textarea>
      </label>
      ${fact ? `<p class="small">Last known true: ${esc(longDate(fact.confirmedOn))}. Saving a change marks it as true today.</p>` : ''}
      <p class="error" role="alert" hidden></p>
      <button class="btn ink big-btn" type="submit">Save</button>
      ${fact ? `<button class="btn danger" type="button" data-action="del-fact" data-id="${esc(fact.id)}" data-person="${esc(id)}">Delete this</button>` : ''}
    </form>
  </main>`;
}

const RHYTHMS = [[7, 'Weekly'], [14, '2 weeks'], [21, '3 weeks'], [30, 'Monthly'], [60, '2 months'], [90, '3 months']];
const LAST = [['0', 'Today'], ['5', 'This week'], ['20', 'This month'], ['60', 'Longer ago'], ['', 'Not sure']];

function formView(id) {
  const state = store.load();
  const person = id ? personOr404(state, id) : null;
  if (id && !person) return '';
  const p = person || { name: '', group: 'friends', cadenceDays: 30, birthday: null };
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
      ${person ? '' : newAskFields()}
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
    <p class="small">App version ${APP_VERSION}</p>
  </main>`;
}

// Shown instead of any screen when the saved notebook can't be read. Nothing
// is written while this is up, so the data stays as it was.
function rescueView(err) {
  return `<main class="paper write">
    <h1 class="hand title-hand">Can’t open your notebook</h1>
    <p class="body">The notebook saved on this phone could not be read: <i>${esc(err.message)}</i>. Nothing has been changed or deleted.</p>
    <p class="body">If you recently used a newer version of the app, close it completely and open it again so it can update. If that does not help, save the data as a file and keep it safe.</p>
    <button class="btn ink big-btn" data-action="export-raw">${icon.save} Save the data as a file</button>
  </main>`;
}

// ---------- router ----------

function render() {
  const h = location.hash.replace(/^#\/?/, '');
  const parts = h.split('/').filter(Boolean);
  let html;
  try {
    if (!parts.length) html = homeView();
    else if (parts[0] === 'add') html = formView(null);
    else if (parts[0] === 'backup') html = backupView();
    else if (parts[0] === 'p' && parts[1] && !parts[2]) html = personView(parts[1]);
    else if (parts[0] === 'p' && parts[1] && (parts[2] === 'talk' || parts[2] === 'note') && !parts[3]) html = writeView(parts[1], parts[2]);
    else if (parts[0] === 'p' && parts[1] && parts[2] === 'edit') html = formView(parts[1]);
    else if (parts[0] === 'p' && parts[1] && parts[2] === 'ask') html = askView(parts[1]);
    else if (parts[0] === 'p' && parts[1] && parts[2] === 'fact') html = factView(parts[1], parts[3] || null);
    else { location.hash = '#/'; return; }
  } catch (err) {
    if (!(err instanceof store.StoreError)) throw err;
    html = rescueView(err);
  }
  app.innerHTML = html;
  window.scrollTo(0, 0);
  app.querySelector('[autofocus]')?.focus();
  const persist = document.getElementById('persist');
  if (persist && navigator.storage?.persisted) {
    navigator.storage.persisted().then(ok => { persist.textContent = ok ? 'This phone keeps the notebook safe from automatic clean-up.' : 'Tip: add the app to your Home Screen so Safari never clears it.'; }).catch(() => {});
  }
}

function go(hash) { if (location.hash === hash) render(); else location.hash = hash; }

function showError(form, msg) { const e = form.querySelector('.error'); e.textContent = msg; e.hidden = false; }

// If the stored notebook turns unreadable mid-action, show the rescue screen
// instead of an error (nothing was written: commit() stops first).
function guarded(fn) {
  return async e => {
    try { await fn(e); } catch (err) {
      if (err instanceof store.StoreError) { app.innerHTML = rescueView(err); return; }
      throw err;
    }
  };
}

async function shareFile(name, text) {
  const file = new File([text], name, { type: 'application/json' });
  if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: 'People Notes backup' }); return; }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

// ---------- actions ----------

app.addEventListener('submit', guarded(e => {
  const form = e.target;
  e.preventDefault();
  const f = new FormData(form);

  if (form.id === 'write') {
    const id = form.dataset.id, kind = form.dataset.kind;
    const date = f.get('date') && f.get('date') <= today() ? f.get('date') : today();
    // Where the dot was, so the orbit can draw the way back.
    const before = store.load();
    const rows = core.board(before, today());
    const was = layout(rows.map(r => ({ id: r.person.id, ratio: r.status.ratio }))).find(p => p.id === id);
    const newAsks = collectNewAsks(f);
    let learned = 0;
    try {
      store.commit(s => {
        let next = core.addEntry(s, { personId: id, kind, channel: f.get('channel'), date, text: f.get('text') });
        for (const askId of f.getAll('asked')) {
          if (!next.asks.some(a => a.id === askId)) continue;   // removed in another tab
          const had = next.facts.length;
          next = core.answerAsk(next, askId, { answer: f.get('answer-' + askId), day: date });
          learned += next.facts.length - had;
        }
        for (const a of newAsks) next = core.addAsk(next, { personId: id, ...a });
        if (kind === 'note' && f.get('keep')) { next = core.addFact(next, { personId: id, text: f.get('text'), confirmedOn: date }); learned++; }
        return next;
      });
    } catch (err) {
      if (err instanceof store.StoreError) throw err;
      showError(form, err.message === 'A note needs text' ? 'Write a few words first.' : err.message); return;
    }
    const name = before.people.find(p => p.id === id).name.split(' ')[0];
    if (kind === 'talk') {
      const after = core.statusOf(store.load(), store.load().people.find(p => p.id === id), today());
      ui.toast = after.level === 'warm' ? `Page saved. ${name} is back in the close ring.` : 'Page saved.';
      if (learned) ui.toast += ` ${learned === 1 ? 'One answer' : learned + ' answers'} added to what you know.`;
      if (was && after.level === 'warm') ui.move = { id, x: was.x, y: was.y };
      go('#/');
    } else {
      ui.toast = learned ? 'Note saved, and added to Things I know.' : 'Note saved.';
      go('#/p/' + id);
    }
    return;
  }

  if (form.id === 'ask') {
    const id = form.dataset.id;
    const asks = collectNewAsks(f);
    if (!asks.length) { showError(form, 'Write what you want to ask about.'); return; }
    store.commit(s => asks.reduce((next, a) => core.addAsk(next, { personId: id, ...a }), s));
    ui.toast = asks.length === 1 ? 'Added to Next time, ask.' : `${asks.length} questions added.`;
    go('#/p/' + id);
    return;
  }

  if (form.id === 'fact') {
    const id = form.dataset.id, factId = form.dataset.fact;
    const text = String(f.get('text') || '').trim();
    if (!text) { showError(form, 'Write a few words first.'); return; }
    store.commit(s => factId ? core.updateFact(s, factId, { text }) : core.addFact(s, { personId: id, text }));
    ui.toast = 'Saved to Things I know.';
    go('#/p/' + id);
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
    const data = { name, group: f.get('group'), cadenceDays: Number(f.get('cadence')), birthday };
    if (id) {
      store.commit(s => core.updatePerson(s, id, data));
      go('#/p/' + id);
    } else {
      const newId = core.newId();
      const last = f.get('last');
      const asks = collectNewAsks(f);
      store.commit(s => {
        let next = core.addPerson(s, { ...data, id: newId });
        if (last !== null && last !== '') next = core.addEntry(next, { personId: newId, kind: 'talk', channel: 'other', date: today(-Number(last)) });
        for (const a of asks) next = core.addAsk(next, { personId: newId, ...a });
        return next;
      });
      store.askPersistent();
      ui.toast = `${name.split(' ')[0]} is in your orbit.`;
      go('#/');
    }
  }
}));

app.addEventListener('click', guarded(async e => {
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
  } else if (action === 'drop-ask') {
    store.commit(s => core.dropAsk(s, id));
    ui.toast = 'Question removed.';
    render();
  } else if (action === 'confirm-fact') {
    store.commit(s => core.confirmFact(s, id, today()));
    ui.toast = 'Marked as still true.';
    render();
  } else if (action === 'del-fact') {
    if (!confirm('Delete this from Things I know?')) return;
    store.commit(s => core.removeFact(s, id));
    go('#/p/' + el.dataset.person);
  } else if (action === 'add-ask-row') {
    const rows = el.closest('fieldset').querySelector('.ask-rows');
    const row = rows.lastElementChild.cloneNode(true);
    row.querySelectorAll('input').forEach(i => { i.value = ''; i.removeAttribute('autofocus'); });
    rows.appendChild(row);
    row.querySelector('input').focus();
  } else if (action === 'del-person') {
    const p = store.load().people.find(x => x.id === id);
    if (!p || !confirm(`Delete ${p.name} and all their pages? This can’t be undone.`)) return;
    store.commit(s => core.removePerson(s, id));
    go('#/');
  } else if (action === 'export' || action === 'export-raw') {
    try {
      if (action === 'export') {
        const { name, text } = store.backupFile(store.load());
        await shareFile(name, text);
        store.markBackedUp();
        render();
      } else {
        const raw = store.rawData() || localStorage.getItem(store.RESCUE_KEY) || '';
        await shareFile(`people-notes-unreadable-${today()}.json`, raw);
      }
    } catch (err) { if (err?.name !== 'AbortError') alert('Could not save the file: ' + err.message); }
  }
}));

app.addEventListener('change', guarded(async e => {
  if (e.target.dataset?.action !== 'import' || !e.target.files?.[0]) return;
  try {
    const incoming = core.parseBackup(await e.target.files[0].text());
    if (!confirm(`Add ${incoming.people.length} people and ${incoming.entries.length} pages from this backup? Nothing on this phone will be deleted.`)) return;
    store.commit(s => core.mergeBackup(s, incoming));
    ui.toast = 'Backup restored.';
    go('#/');
  } catch (err) {
    if (err instanceof store.StoreError) throw err;
    alert(err.message);
  } finally { e.target.value = ''; }
}));

window.addEventListener('hashchange', render);
// Another tab or the app coming back from the background: show fresh data.
window.addEventListener('storage', e => { if (e.key === store.KEY) render(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && !document.querySelector('form')) render(); });
render();

// Offline cache only for the real install (https, not shown inside another page).
if ('serviceWorker' in navigator && location.protocol === 'https:' && window.self === window.top) {
  // When an update takes over, reload once so it shows now instead of on the
  // next start. Not on the first install, and not while you are writing.
  const hadController = !!navigator.serviceWorker.controller;
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloaded || document.querySelector('form')) return;
    reloaded = true;
    location.reload();
  });
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
