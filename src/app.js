// People Notes — the screens. Orbit is the map, the notebook is the memory.
// Hash routes: #/ (orbit, card low)  #/p/<id> (card open on their page)
// Cards over them: #/add  #/backup  #/p/<id>/talk|note|edit|ask
//   #/p/<id>/fact[/<factId>]
import * as core from './core.js';
import * as store from './store.js';
import * as sheet from './sheet.js';
import { SIZE, C, YOU_R, DOT_R, RINGS, layout, placeLabels, radiusFor } from './orbit.js';
import { t, setLang, detectLang, getLang, LANGS, formatSince, formatRhythm, longDate, dayMonth, shortDate, monthYear, birthdayText, todayLong, onWeekday, monthNames } from './i18n.js';

// Keep in step with VERSION in sw.js; shown on the backup screen.
const APP_VERSION = '1.4.0';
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

// Language: the choice saved on the backup screen, else the phone's.
function applyLang() {
  const l = setLang(detectLang(store.meta().lang, navigator.languages || [navigator.language]));
  document.documentElement.lang = l;
}
applyLang();

const icon = {
  plus: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  back: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>',
  next: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
  pen: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>',
  cal: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/></svg>',
  save: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5M5 21h14"/></svg>',
  gear: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  down: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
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
  if (phase === 'upcoming') return t('whenOn', { date: shortDate(ask.on) });
  if (phase === 'today') return t('whenToday');
  if (daysAfter === 1) return t('whenYesterday');
  return daysAfter <= core.FRESH_DAYS ? t('whenAgo', { n: daysAfter }) : t('whenWas', { date: shortDate(ask.on) });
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
    const when = (status.neverLogged ? t('noTalks') : t('sinceTalked', { n: status.daysSince }))
      + (sparks.has(person.id) ? t('followAria') : '');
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
  return `<svg class="orbit" viewBox="0 0 ${SIZE} ${SIZE}" role="group" aria-label="${esc(t('orbitAria'))}">
    <circle cx="${C}" cy="${C}" r="${RINGS.close}" class="ring"/>
    <circle cx="${C}" cy="${C}" r="${RINGS.ok}" class="ring"/>
    <circle cx="${C}" cy="${C}" r="${RINGS.due}" class="ring drift"/>
    ${trail}
    <circle cx="${C}" cy="${C}" r="${YOU_R}" class="you-sun"/>
    <text x="${C}" y="${C + 4}" text-anchor="middle" class="you">${esc(t('you'))}</text>
    ${dots}
  </svg>`;
}

// The line version of the orbit, for the top of a person's page.
function stripSvg(status, { width = 342, after = false, paper = false } = {}) {
  const x0 = 14, x1 = width - 20;
  const xr = r => x0 + (r - (YOU_R + DOT_R + 4)) / (RINGS.max - (YOU_R + DOT_R + 4)) * (x1 - x0 - 24) + 24;
  const ticks = [[t('ringClose'), RINGS.close], [t('ringOk'), RINGS.ok], [t('ringDue'), RINGS.due]];
  const nowX = xr(radiusFor(status.ratio));
  const newX = xr(radiusFor(0));
  const far = status.ratio >= 1;
  const label = status.neverLogged ? t('notYet') : formatSince(status.daysSince);
  const labelX = Math.min(nowX, width - 26);
  // A ring's word is left out where the person's own label would cover it.
  const tickSvg = ticks.map(([word, r]) => `<line x1="${xr(r).toFixed(1)}" y1="10" x2="${xr(r).toFixed(1)}" y2="30" class="tick"/>${!after && Math.abs(xr(r) - labelX) < 46 ? '' : `<text x="${xr(r).toFixed(1)}" y="50" text-anchor="middle" class="strip-label">${esc(word)}</text>`}`).join('');
  const dueX = xr(RINGS.due);
  const end = Math.max(nowX, dueX + 20);
  let person;
  if (after) {
    person = `<circle cx="${nowX.toFixed(1)}" cy="20" r="10" fill="none" stroke="#F59E5B" stroke-width="1.5" stroke-dasharray="2 3"/>
      <path d="M${(nowX - 12).toFixed(1)} 12 Q ${((nowX + newX) / 2).toFixed(1)} -6 ${(newX + 12).toFixed(1)} 13" fill="none" stroke="#F59E5B" stroke-width="1.5" stroke-dasharray="2 5" stroke-linecap="round"/>
      <circle cx="${newX.toFixed(1)}" cy="20" r="10" class="me-dot far"/>`;
  } else {
    person = `<circle cx="${nowX.toFixed(1)}" cy="20" r="11" class="me-dot${far ? ' far' : ''}"/>
      <text x="${labelX.toFixed(1)}" y="50" text-anchor="middle" class="strip-label${far ? ' hot' : ''}">${esc(label)}</text>`;
  }
  return `<svg class="strip${paper ? ' on-paper' : ''}" viewBox="0 0 ${width} 58" role="img" aria-label="${esc(after ? t('stripAfterAria') : t('stripAria', { label }))}">
    <line x1="${x0}" y1="20" x2="${dueX.toFixed(1)}" y2="20" class="track"/>
    <line x1="${dueX.toFixed(1)}" y1="20" x2="${end.toFixed(1)}" y2="20" class="track drift"/>
    ${tickSvg}
    <circle cx="${x0}" cy="20" r="9" class="you-dot"/>
    ${after || labelX < 64 ? '' : `<text x="${x0}" y="50" text-anchor="middle" class="strip-label">${esc(t('you'))}</text>`}
    ${person}
  </svg>`;
}

// ---------- screens ----------

function headline(rows, fus) {
  if (!rows.length) return esc(t('orbitEmpty'));
  const followers = [...new Map(fus.map(f => [f.person.id, f.person])).values()];
  if (followers.length === 1) return esc(t('followOne', { name: followers[0].name.split(' ')[0] }));
  if (followers.length > 1) return esc(t('followMany', { n: followers.length }));
  const drifting = rows.filter(r => r.status.level === 'drifting');
  const due = rows.filter(r => r.status.level === 'due');
  const first = r => r.person.name.split(' ')[0];
  if (drifting.length === 1) return esc(t('driftOne', { name: first(drifting[0]) }));
  if (drifting.length > 1) return esc(t('driftMany', { n: drifting.length }));
  if (due.length === 1) return esc(t('dueOne', { name: first(due[0]) }));
  if (due.length > 1) return esc(t('dueMany', { n: due.length }));
  return esc(t('allClose'));
}

function toastHtml(cls = '') {
  return ui.toast ? `<p class="toast${cls}" role="status">${icon.check}<span>${esc(ui.toast)}</span></p>` : '';
}

// The orbit: what sits behind the card.
function baseView(state, rows) {
  const snoozed = new Set(rows.filter(r => r.status.snoozed).map(r => r.person.id));
  const fus = core.followUps(state, today()).filter(f => !snoozed.has(f.person.id));
  const n = store.daysSinceBackup();
  const nudge = rows.length >= 3 && (n === null || n >= 14)
    ? `<a class="nudge" href="#/backup">${icon.save}<span>${esc(n === null ? t('backupNudge') : t('lastBackupAgo', { n }))}</span></a>` : '';
  return `<header class="bar">
      <span class="kicker">${esc(t('kicker'))}</span>
      <span class="bar-actions">
        <a class="icon-btn" href="#/backup" aria-label="${esc(t('settings'))}">${icon.gear}</a>
        <a class="icon-btn" href="#/add" aria-label="${esc(t('addAria'))}">${icon.plus}</a>
      </span>
    </header>
    <h1 class="title">${headline(rows, fus)}</h1>
    ${toastHtml()}${nudge}
    <div class="orbit-wrap">${orbitSvg(state, rows, new Set(fus.map(f => f.person.id)))}</div>`;
}

// The card resting low: today's person (or how to start).
function peekPane(state, rows) {
  if (!rows.length) {
    return { id: null, html: `<p class="hand big">${esc(t('emptyBig'))}</p>
      <p class="small">${esc(t('emptySmall'))}</p>
      <a class="btn ink" href="#/add">${esc(t('addPerson'))}</a>` };
  }
  const td = today();
  let pick = core.pickToday(state, td);
  let note = '';
  if (!pick) {
    // Nobody is due: show whoever comes due soonest.
    const soon = [...rows].sort((a, b) => (a.person.cadenceDays - a.status.daysSince) - (b.person.cadenceDays - b.status.daysSince))[0];
    pick = soon;
    const left = Math.max(1, soon.person.cadenceDays - soon.status.daysSince);
    note = `<p class="small">${esc(t('nextUpIn', { n: left }))}</p>`;
  }
  const { person, status, followUp } = pick;
  const last = lastWords(state, person.id);
  const meta = esc(status.neverLogged ? t('noTalks') : `${formatSince(status.daysSince)}${last ? ' · ' + t('lastPage', { date: dayMonth(last.date) }) : ''}`);
  let ask = '';
  if (followUp) {
    const when = whenText({ ask: followUp, ...core.phaseOf(followUp, td) });
    ask = `<div class="sticky follow"><span class="sticky-label">${icon.spark} ${esc(t('askHowItWent'))} · ${esc(when)}</span><span class="hand">${esc(followUp.text)}</span></div>`;
  } else {
    const next = core.openAsks(state, person.id, td).find(x => x.phase !== 'upcoming');
    if (next) ask = `<div class="sticky small-sticky"><span class="sticky-label">${esc(t('ask'))}</span><span class="hand">${esc(next.ask.text)}</span></div>`;
  }
  const later = status.ratio >= 1 || followUp ? `<button class="btn ghost" data-action="later" data-id="${esc(person.id)}">${esc(t('later'))}</button>` : '';
  const bdays = core.upcomingBirthdays(state, td, 14);
  const bday = bdays.length ? `<p class="small">${icon.cal} ${esc(t('bday', { name: bdays[0].person.name, n: bdays[0].inDays }))}</p>` : '';
  return { id: person.id, html: `<div class="drawer-head"><span class="hand name">${esc(person.name)}</span><span class="meta">${meta}</span></div>
    ${note}
    ${last ? `<p class="hand line">${esc(last.text)}</p>` : ''}
    ${ask}
    ${bday}
    <div class="row">${later}<a class="btn ink grow" href="#/p/${esc(person.id)}">${esc(t('openPage', { name: person.name.split(' ')[0] }))}</a></div>` };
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
      <button class="del" data-action="drop-ask" data-id="${esc(x.ask.id)}" aria-label="${esc(t('dropAskAria', { text: x.ask.text }))}">${icon.x}</button>
    </li>`;
  }).join('');
  return `<div class="sticky asks">
    <div class="sticky-top"><p class="sticky-label">${esc(t('nextTimeAsk'))}</p><a class="add-link" href="#/p/${id}/ask">${icon.plus}<span>${esc(t('add'))}</span></a></div>
    ${asks.length ? `<ul class="ask-list">${items}</ul>` : `<p class="hand faint-hand">${esc(t('asksEmpty'))}</p>`}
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
        ${ink.level ? `<span class="known-age">${esc(t('asOf', { date: monthYear(f.confirmedOn) }))}</span>` : ''}
      </a>
      ${ink.stale ? `<div class="still"><span>${esc(t('stillTrue'))}</span>
        <button class="pill" data-action="confirm-fact" data-id="${esc(f.id)}">${esc(t('yes'))}</button>
        <a class="pill" href="${href}">${esc(t('changed'))}</a></div>` : ''}
    </li>`;
  }).join('');
  return `<section class="known" aria-labelledby="known-h">
    <div class="known-top"><h2 id="known-h" class="label">${esc(t('known'))}</h2><a class="add-link dark" href="#/p/${id}/fact">${icon.plus}<span>${esc(t('add'))}</span></a></div>
    ${facts.length ? `<ul class="known-list">${items}</ul>` : `<p class="small">${esc(t('knownEmpty'))}</p>`}
  </section>`;
}

// The card open: a person's page.
function personPane(state, id) {
  const person = state.people.find(p => p.id === id);
  if (!person) return '';
  const status = core.statusOf(state, person, today());
  const entries = core.entriesFor(state, id);
  const list = entries.length ? entries.map(e => `<li class="entry">
      <div class="entry-head"><span>${esc(longDate(e.date))} · ${esc(t(e.kind === 'note' ? 'ch_note' : 'ch_' + (e.channel || 'other')))}</span>
        <button class="del" data-action="del-entry" data-id="${esc(e.id)}" aria-label="${esc(t('delEntryAria', { date: longDate(e.date) }))}">${icon.x}</button></div>
      <p class="hand">${e.text ? esc(e.text) : `<span class="faint">${esc(t('nothingWritten'))}</span>`}</p>
    </li>`).join('') : `<li class="hand faint">${esc(t('noPages'))}</li>`;
  const facts = person.birthday ? `<p class="fact">${icon.cal} ${esc(t('birthday', { date: birthdayText(person.birthday) }))}</p>` : '';
  return `<div class="page-head">
      <h1 class="hand name">${esc(person.name)}</h1>
      <a class="circle-btn" href="#/p/${esc(id)}/edit" aria-label="${esc(t('editAria', { name: person.name }))}">${icon.pen}</a>
      <a class="circle-btn" href="#/" aria-label="${esc(t('closeAria'))}">${icon.down}</a>
    </div>
    <p class="page-meta">${esc(t('group_' + person.group))} · ${esc(t('talkRhythm', { rhythm: formatRhythm(person.cadenceDays) }))}</p>
    ${stripSvg(status, { paper: true })}
    ${toastHtml(' light')}
    ${asksSticky(state, person)}
    ${knownCard(state, person)}
    <h2 class="label pages-h">${esc(t('pagesH'))}</h2>
    <ol class="entries">${list}</ol>
    ${facts}
    <div class="actions">
      <a class="btn outline" href="#/p/${esc(id)}/note">${esc(t('justNote'))}</a>
      <a class="btn ink" href="#/p/${esc(id)}/talk">${esc(t('weTalked'))}</a>
    </div>`;
}

// ---------- cards over everything (forms and settings) ----------

// The top of a card: grabber, Cancel on the left, the main action on the right.
function cardBar({ parent, title = '', right = '' }) {
  return `<div class="modal-bar">
      <div class="navbar">
        <a class="nav-btn" href="${esc(parent)}">${esc(t('cancel'))}</a>
        <span class="nav-title">${esc(title)}</span>
        ${right || '<span></span>'}
      </div>
    </div>`;
}
const saveBtn = (form, label = t('save')) => `<button class="nav-btn strong" type="submit" form="${form}">${esc(label)}</button>`;

// Segmented control, iOS-style; the radios stay real radios.
function seg(name, opts, cur, legend) {
  return `<fieldset class="seg">${legend ? `<legend class="sr">${esc(legend)}</legend>` : ''}
    ${opts.map(([v, l]) => `<label><input type="radio" name="${name}" value="${esc(v)}"${String(cur) === String(v) ? ' checked' : ''}><span>${esc(l)}</span></label>`).join('')}
  </fieldset>`;
}

// Rows for new questions, each with an optional date. "+ another" adds a row.
function newAskFields({ label = t('nextTimeAsk'), autofocus = false } = {}) {
  return `<fieldset class="field sticky new-asks">
    <legend class="sticky-label">${esc(label)}</legend>
    <div class="ask-rows">
      <div class="ask-row">
        <input name="newAsk" class="hand" maxlength="120" autocomplete="off" placeholder="${esc(t('askPlaceholder'))}" aria-label="${esc(t('askAria'))}"${autofocus ? ' autofocus' : ''}>
        <label class="ask-on"><span>${esc(t('whenIsIt'))}</span><input type="date" name="newAskOn" aria-label="${esc(t('whenIsItAria'))}"></label>
      </div>
    </div>
    <button type="button" class="link-btn" data-action="add-ask-row">${icon.plus}<span>${esc(t('another'))}</span></button>
    <p class="hint">${esc(t('askHint'))}</p>
  </fieldset>`;
}

function collectNewAsks(f) {
  const texts = f.getAll('newAsk'), ons = f.getAll('newAskOn');
  return texts.map((text, i) => ({ text: String(text).trim(), on: ons[i] || null })).filter(a => a.text);
}

function writeCard(state, id, kind) {
  const person = state.people.find(p => p.id === id);
  const td = today();
  const status = core.statusOf(state, person, td);
  const talk = kind === 'talk';
  const firstRaw = person.name.split(' ')[0];
  const parent = '#/p/' + id;
  const chips = talk ? seg('channel', ['call', 'text', 'meet'].map(v => [v, t('chip_' + v)]), 'call', t('howTalk')) : '';
  const open = talk ? core.openAsks(state, id, td) : [];
  const asked = open.length ? `<fieldset class="field did-ask">
      <legend class="label">${esc(t('didAsk'))}</legend>
      ${open.map(x => {
        const k = esc(x.ask.id), when = whenText(x);
        return `<div class="ask-item">
          <input type="checkbox" id="asked-${k}" name="asked" value="${k}">
          <label for="asked-${k}"><span class="hand">${esc(x.ask.text)}</span>${when ? ` <span class="when">${x.phase === 'ready' ? icon.spark + ' ' : ''}${esc(when)}</span>` : ''}</label>
          <input class="answer hand" name="answer-${k}" maxlength="200" autocomplete="off" placeholder="${esc(t('answerPlaceholder'))}" aria-label="${esc(t('answerAria', { text: x.ask.text }))}">
        </div>`;
      }).join('')}
      <p class="hint">${esc(t('didAskHint'))}</p>
    </fieldset>` : '';
  const keep = talk ? '' : `<label class="check-line"><input type="checkbox" name="keep"><span>${esc(t('keepFact'))}</span></label>`;
  const preview = talk ? `<div class="sky preview">
      <p>${esc(t('preview', { name: firstRaw }))}</p>
      ${stripSvg(status, { width: 306, after: true })}
    </div>` : '';
  return { parent, html: `${cardBar({ parent, title: person.name, right: saveBtn('write') })}
    <h1 class="hand title-hand">${esc(t(talk ? 'titleTalk' : 'titleNote'))}</h1>
    <p class="card-sub">${esc(todayLong())}</p>
    <form id="write" data-id="${esc(id)}" data-kind="${kind}" novalidate>
      ${chips}
      <label class="field">
        <span class="label">${esc(t(talk ? 'labelTalk' : 'labelNote'))}</span>
        <textarea name="text" class="hand writing" rows="4" maxlength="1000" placeholder="${esc(t(talk ? 'phTalk' : 'phNote'))}"></textarea>
      </label>
      ${keep}
      ${asked}
      ${newAskFields()}
      <label class="field inline">
        <span class="label">${esc(t('when'))}</span>
        <input type="date" name="date" value="${td}" max="${td}">
      </label>
      <p class="error" role="alert" hidden></p>
      ${preview}
    </form>` };
}

function askCard(state, id) {
  const person = state.people.find(p => p.id === id);
  const parent = '#/p/' + id;
  return { parent, html: `${cardBar({ parent, title: person.name, right: saveBtn('ask') })}
    <h1 class="hand title-hand">${esc(t('nextTimeAsk'))}</h1>
    <form id="ask" data-id="${esc(id)}" novalidate>
      ${newAskFields({ label: t('askLabel', { name: person.name.split(' ')[0] }), autofocus: true })}
      <p class="error" role="alert" hidden></p>
    </form>` };
}

function factCard(state, id, factId) {
  const person = state.people.find(p => p.id === id);
  const fact = factId ? state.facts.find(f => f.id === factId && f.personId === id) : null;
  if (factId && !fact) return null;
  const parent = '#/p/' + id;
  return { parent, html: `${cardBar({ parent, title: person.name, right: saveBtn('fact') })}
    <h1 class="hand title-hand">${esc(t(fact ? 'factTitleEdit' : 'factTitleNew'))}</h1>
    <form id="fact" data-id="${esc(id)}" data-fact="${esc(factId || '')}" novalidate>
      ${fact?.question ? `<p class="small">${esc(t('answerTo'))} <span class="hand q-hand">${esc(fact.question)}</span></p>` : ''}
      <label class="field">
        <span class="label">${esc(t('factLabel', { name: person.name.split(' ')[0] }))}</span>
        <textarea name="text" class="hand writing short" rows="2" maxlength="200" placeholder="${esc(t('factPlaceholder'))}">${fact ? esc(fact.text) : ''}</textarea>
      </label>
      ${fact ? `<p class="small">${esc(t('factLastKnown', { date: longDate(fact.confirmedOn) }))}</p>` : ''}
      <p class="error" role="alert" hidden></p>
      ${fact ? `<button class="btn danger" type="button" data-action="del-fact" data-id="${esc(fact.id)}" data-person="${esc(id)}">${esc(t('deleteThis'))}</button>` : ''}
    </form>` };
}

const RHYTHMS = [7, 14, 21, 30, 60, 90];
const LAST = ['0', '5', '20', '60', ''];

function personCard(state, id) {
  const person = id ? state.people.find(p => p.id === id) : null;
  const p = person || { name: '', group: 'friends', cadenceDays: 30, birthday: null };
  const [bm, bd] = p.birthday ? p.birthday.split('-').map(Number) : [0, 0];
  const chips = (name, opts, cur) => `<div class="chips">${opts.map(([v, l]) => `<label class="chip"><input type="radio" name="${name}" value="${v}"${String(cur) === String(v) ? ' checked' : ''}><span>${esc(l)}</span></label>`).join('')}</div>`;
  const custom = RHYTHMS.includes(p.cadenceDays) ? [] : [[p.cadenceDays, t('customDays', { n: p.cadenceDays })]];
  const months = monthNames();
  const parent = person ? '#/p/' + id : '#/';
  return { parent, html: `${cardBar({ parent, title: person ? person.name : '', right: saveBtn('person', person ? t('save') : t('add')) })}
    <h1 class="hand title-hand">${esc(t(person ? 'titleEditPerson' : 'titleNewPerson'))}</h1>
    <form id="person" data-id="${esc(id || '')}" novalidate>
      <label class="field"><span class="label">${esc(t('name'))}</span>
        <input name="name" class="hand name-input" value="${esc(p.name)}" maxlength="60" autocomplete="off" autocapitalize="words" required></label>
      <div class="field"><span class="label">${esc(t('whoAre'))}</span>${seg('group', ['family', 'friends', 'work', 'other'].map(g => [g, t('group_' + g)]), p.group, t('whoAre'))}</div>
      <fieldset class="field"><legend class="label">${esc(t('howOften'))}</legend>${chips('cadence', [...RHYTHMS.map(v => [v, t('r' + v)]), ...custom], p.cadenceDays)}</fieldset>
      ${person ? '' : `<fieldset class="field"><legend class="label">${esc(t('lastTalk'))}</legend>${chips('last', LAST.map(v => [v, t('last_' + (v || 'none'))]), '')}</fieldset>`}
      <fieldset class="field"><legend class="label">${esc(t('birthdayLabel'))}</legend>
        <div class="row">
          <select name="bday" aria-label="${esc(t('day'))}"><option value="">${esc(t('day'))}</option>${Array.from({ length: 31 }, (_, i) => `<option${bd === i + 1 ? ' selected' : ''}>${i + 1}</option>`).join('')}</select>
          <select name="bmonth" aria-label="${esc(t('month'))}"><option value="">${esc(t('month'))}</option>${months.map((m, i) => `<option value="${i + 1}"${bm === i + 1 ? ' selected' : ''}>${esc(m)}</option>`).join('')}</select>
        </div></fieldset>
      ${person ? '' : newAskFields()}
      <p class="error" role="alert" hidden></p>
      ${person ? `<button class="btn danger" type="button" data-action="del-person" data-id="${esc(id)}">${esc(t('deletePerson', { name: person.name.split(' ')[0] }))}</button>` : ''}
    </form>` };
}

// Settings: grouped lists, the iPhone Settings way.
function settingsCard(state) {
  const n = store.daysSinceBackup();
  const last = n === null ? t('never') : n === 0 ? t('todayWord') : t('agoWord', { since: formatSince(n) });
  return { parent: '#/', html: `<div class="modal-bar"><div class="navbar">
        <span></span><span class="nav-title">${esc(t('settings'))}</span>
        <a class="nav-btn strong" href="#/">${esc(t('done'))}</a>
      </div></div>
    <h1 class="hand title-hand">${esc(t('settings'))}</h1>
    <h2 class="group-h">${esc(t('titleBackup'))}</h2>
    <div class="group">
      <div class="cell"><span>${esc(t('notebookRow'))}</span><span class="cell-value">${esc(t('backupCounts', { p: state.people.length, e: state.entries.length }))}</span></div>
      <div class="cell"><span>${esc(t('lastBackupRow'))}</span><span class="cell-value">${esc(last)}</span></div>
      <button class="cell tint" data-action="export">${esc(t('saveBackup'))}</button>
      <label class="cell tint file-cell">${esc(t('restoreBackup'))}<input type="file" accept="application/json,.json" data-action="import"></label>
    </div>
    <p class="group-foot">${esc(t('backupBody'))} ${esc(t('restoreNote'))}</p>
    <h2 class="group-h">${esc(t('language'))}</h2>
    <div class="lang-seg">${seg('lang', [['auto', t('langAuto')], ['en', 'English'], ['ru', 'Русский']], store.meta().lang || 'auto', t('language'))}</div>
    <p class="group-foot" id="persist"></p>
    <p class="group-foot">${esc(t('appVersion', { v: APP_VERSION }))}</p>` };
}

// Shown instead of any screen when the saved notebook can't be read. Nothing
// is written while this is up, so the data stays as it was.
function rescueView(err) {
  return `<main class="paper write">
    <h1 class="hand title-hand">${esc(t('rescueTitle'))}</h1>
    <p class="body">${t('rescueBody', { msg: esc(t(err.message)) })}</p>
    <p class="body">${esc(t('rescueBody2'))}</p>
    <button class="btn ink big-btn" data-action="export-raw">${icon.save} ${esc(t('rescueSave'))}</button>
  </main>`;
}

// ---------- router ----------

// { person, card, factId } or null for an unknown address.
function parseRoute() {
  const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  if (!parts.length) return { person: null, card: null };
  if (parts.length === 1 && parts[0] === 'add') return { person: null, card: 'add' };
  if (parts.length === 1 && parts[0] === 'backup') return { person: null, card: 'settings' };
  if (parts[0] !== 'p' || !parts[1]) return null;
  const person = parts[1];
  if (parts.length === 2) return { person, card: null };
  if (parts.length === 3 && ['talk', 'note', 'edit', 'ask', 'fact'].includes(parts[2])) return { person, card: parts[2] };
  if (parts.length === 4 && parts[2] === 'fact') return { person, card: 'fact', factId: parts[3] };
  return null;
}

function cardFor(state, r) {
  switch (r.card) {
    case 'add': return personCard(state, null);
    case 'settings': return settingsCard(state);
    case 'talk': case 'note': return writeCard(state, r.person, r.card);
    case 'edit': return personCard(state, r.person);
    case 'ask': return askCard(state, r.person);
    case 'fact': return factCard(state, r.person, r.factId);
    default: return null;
  }
}

function render({ force = false } = {}) {
  const r = parseRoute();
  if (!r) { location.hash = '#/'; return; }
  try {
    const state = store.load();
    if (r.person && !state.people.some(p => p.id === r.person)) { location.hash = '#/'; return; }
    const card = r.card ? cardFor(state, r) : null;
    if (r.card && !card) { location.hash = r.person ? '#/p/' + r.person : '#/'; return; }
    const rows = core.board(state, today());
    const peek = peekPane(state, rows);
    // A page under a card stays open behind it.
    sheet.update(app, {
      base: baseView(state, rows), peek: peek.html, peekId: peek.id,
      full: r.person ? personPane(state, r.person) : null, fullId: r.person,
      mode: r.person ? 'full' : 'peek',
      labels: { open: t('openAria'), close: t('closeAria') }
    });
    sheet.setModal(card ? { key: location.hash, ...card } : null, { force });
  } catch (err) {
    if (!(err instanceof store.StoreError)) throw err;
    sheet.destroy();
    app.innerHTML = rescueView(err);
    return;
  }
  ui.toast = null; ui.move = null;
  const persist = document.getElementById('persist');
  if (persist && navigator.storage?.persisted) {
    navigator.storage.persisted().then(ok => { persist.textContent = ok ? t('persistOk') : t('persistTip'); }).catch(() => {});
  }
}

function go(hash) { if (location.hash === hash) render(); else location.hash = hash; }

function showError(form, msg) { const e = form.querySelector('.error'); e.textContent = msg; e.hidden = false; e.scrollIntoView({ block: 'center', behavior: 'smooth' }); }

// If the stored notebook turns unreadable mid-action, show the rescue screen
// instead of an error (nothing was written: commit() stops first).
function guarded(fn) {
  return async e => {
    try { await fn(e); } catch (err) {
      if (err instanceof store.StoreError) { sheet.destroy(); app.innerHTML = rescueView(err); return; }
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
      showError(form, err.message === 'A note needs text' ? t('errWrite') : t(err.message)); return;
    }
    const name = before.people.find(p => p.id === id).name.split(' ')[0];
    if (kind === 'talk') {
      const after = core.statusOf(store.load(), store.load().people.find(p => p.id === id), today());
      ui.toast = after.level === 'warm' ? t('toastTalkClose', { name }) : t('toastTalk');
      if (learned) ui.toast += ' ' + t('toastLearned', { n: learned });
      if (was && after.level === 'warm') ui.move = { id, x: was.x, y: was.y };
      go('#/');
    } else {
      ui.toast = t(learned ? 'toastNoteKept' : 'toastNote');
      go('#/p/' + id);
    }
    return;
  }

  if (form.id === 'ask') {
    const id = form.dataset.id;
    const asks = collectNewAsks(f);
    if (!asks.length) { showError(form, t('errAsk')); return; }
    store.commit(s => asks.reduce((next, a) => core.addAsk(next, { personId: id, ...a }), s));
    ui.toast = t('toastAsks', { n: asks.length });
    go('#/p/' + id);
    return;
  }

  if (form.id === 'fact') {
    const id = form.dataset.id, factId = form.dataset.fact;
    const text = String(f.get('text') || '').trim();
    if (!text) { showError(form, t('errWrite')); return; }
    store.commit(s => factId ? core.updateFact(s, factId, { text }) : core.addFact(s, { personId: id, text }));
    ui.toast = t('toastFact');
    go('#/p/' + id);
    return;
  }

  if (form.id === 'person') {
    const id = form.dataset.id;
    const name = String(f.get('name') || '').trim();
    if (!name) { showError(form, t('errName')); return; }
    const m = f.get('bmonth'), d = f.get('bday');
    if (!!m !== !!d) { showError(form, t('errBirthdayBoth')); return; }
    const birthday = m && d ? `${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}` : null;
    if (birthday && !core.addPerson(core.emptyState(), { name: 'x', birthday }).people[0].birthday) { showError(form, t('errBirthdayDate')); return; }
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
      ui.toast = t('toastAdded', { name: name.split(' ')[0] });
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
    ui.toast = t('snoozed', { day: onWeekday(d) });
    render();
  } else if (action === 'del-entry') {
    if (!confirm(t('confirmDelEntry'))) return;
    store.commit(s => core.removeEntry(s, id));
    render();
  } else if (action === 'drop-ask') {
    store.commit(s => core.dropAsk(s, id));
    ui.toast = t('toastDropped');
    render();
  } else if (action === 'confirm-fact') {
    store.commit(s => core.confirmFact(s, id, today()));
    ui.toast = t('toastConfirmed');
    render();
  } else if (action === 'del-fact') {
    if (!confirm(t('confirmDelFact'))) return;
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
    if (!p || !confirm(t('confirmDelPerson', { name: p.name }))) return;
    store.commit(s => core.removePerson(s, id));
    go('#/');
  } else if (action === 'export' || action === 'export-raw') {
    try {
      if (action === 'export') {
        const { name, text } = store.backupFile(store.load());
        await shareFile(name, text);
        store.markBackedUp();
        render({ force: true });
      } else {
        const raw = store.rawData() || localStorage.getItem(store.RESCUE_KEY) || '';
        await shareFile(`people-notes-unreadable-${today()}.json`, raw);
      }
    } catch (err) { if (err?.name !== 'AbortError') alert(t('errSaveFile', { msg: err.message })); }
  }
}));

app.addEventListener('change', guarded(async e => {
  if (e.target.name === 'lang' && e.target.closest('.lang-seg')) {
    store.setMeta({ lang: e.target.value === 'auto' ? null : e.target.value });
    applyLang();
    render({ force: true });
    return;
  }
  if (e.target.dataset?.action !== 'import' || !e.target.files?.[0]) return;
  try {
    const incoming = core.parseBackup(await e.target.files[0].text());
    if (!confirm(t('confirmImport', { p: incoming.people.length, e: incoming.entries.length }))) return;
    store.commit(s => core.mergeBackup(s, incoming));
    ui.toast = t('toastRestored');
    go('#/');
  } catch (err) {
    if (err instanceof store.StoreError) throw err;
    alert(t(err.message));
  } finally { e.target.value = ''; }
}));

window.addEventListener('hashchange', () => render());
sheet.initSheet({
  navigate: go,
  // Filled in as soon as the drawer starts moving up, so the page is there.
  fullFor: id => { try { return personPane(store.load(), id); } catch { return ''; } }
});
// Another tab or the app coming back from the background: show fresh data.
window.addEventListener('storage', e => { if (e.key === store.KEY) render(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) render(); });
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
