// People Notes — the screens. Orbit is the map, the notebook is the memory.
// Hash routes: #/ (orbit, card low)  #/p/<id> (card open on their page)
// Cards over them: #/add  #/backup  #/p/<id>/talk|note|edit|ask
//   #/p/<id>/fact[/<factId>]  #/p/<id>/entry/<entryId>
import * as core from './core.js';
import * as store from './store.js';
import * as sheet from './sheet.js';
import * as sky from './sky.js';
import { defs as planetDefs, stars, sunLayers, planetBody, moonLayers, planetOf, typeFor, glowFor, SCALE, dimFor, TYPES, skyPhase } from './planets.js';
import * as hero from './hero.js';
import { SIZE, C, YOU_R, DOT_R, RINGS, layout, radiusFor } from './orbit.js';
import { t, setLang, detectLang, getLang, LANGS, formatSince, formatRhythm, longDate, dayMonth, shortDate, monthYear, birthdayText, todayLong, onWeekday, monthNames } from './i18n.js';

// Keep in step with VERSION in sw.js; shown on the backup screen.
const APP_VERSION = '3.4.1';
const app = document.getElementById('app');
const ui = { toast: null, move: null, editEntries: null, lastPerson: null, introSeen: false };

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

// The notebook's paper: the saved choice, else the phone's light/dark mode.
const darkMode = matchMedia('(prefers-color-scheme: dark)');
function applyTheme() {
  const pref = store.meta().theme;
  const dark = pref === 'dark' || (pref !== 'light' && darkMode.matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  // The sky goes black with the phone too, even over light paper.
  document.documentElement.toggleAttribute('data-dark', dark || darkMode.matches);
}
// The sky behind the orbit follows the time of day.
const applySky = () => { document.documentElement.dataset.sky = skyPhase(new Date().getHours()); };
applyTheme();
applySky();
darkMode.addEventListener?.('change', applyTheme);
setInterval(applySky, 5 * 60 * 1000);

const icon = {
  plus: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  back: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>',
  next: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
  more: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>',
  cal: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/></svg>',
  save: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5M5 21h14"/></svg>',
  gear: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  down: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
  // Larger strokes for the round glass buttons.
  close: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>',
  ok: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  check: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg>',
  note: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>',
  minus: '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="currentColor"/><path d="M7.5 12h9" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></svg>',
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

const shortName = n => { const f = n.split(' ')[0]; return f.length > 11 ? f.slice(0, 10) + '…' : f; };

function lastWords(state, id) {
  return core.entriesFor(state, id).find(e => e.text) || null;
}

// ---------- the orbit ----------

// Glow (recent talks) and moons (open questions) for a person.
function planetLook(state, person) {
  const td = today();
  return {
    glow: glowFor(core.recentTalks(state, person.id, td)),
    moons: core.openAsks(state, person.id, td).map(x => ({ gold: x.phase === 'ready' }))
  };
}

function orbitSvg(state, rows, sparks = new Set()) {
  const pts = layout(rows.map(r => ({ id: r.person.id, ratio: r.status.ratio })));
  const byId = Object.fromEntries(pts.map(p => [p.id, p]));
  // Each planet sits at the centre here; sky.js puts it on its orbit before
  // the first paint, so the markup stays the same while planets move.
  const planets = rows.map(({ person, status }) => {
    const p = byId[person.id];
    const type = planetOf(person);
    const R = DOT_R * SCALE[type];
    const look = planetLook(state, person);
    const far = status.level === 'drifting' || status.level === 'due';
    const when = (status.neverLogged ? t('noTalks') : t('sinceTalked', { n: status.daysSince }))
      + (sparks.has(person.id) ? t('followAria') : '');
    const spark = sparks.has(person.id)
      ? `<span class="spark-at" data-x="${(R * 0.8).toFixed(1)}" data-y="${(-R * 0.8 - 2).toFixed(1)}" aria-hidden="true"><span class="spark-tw"><svg class="spark-svg" viewBox="-10 -10 20 20"><path class="spark" d="${sparkPath(0, 0, 7)}"/></svg></span></span>` : '';
    // Room for the glow, moons, rings and spark around the body.
    const B = Math.ceil(Math.max(R * 2.3, R * 1.7 + 4, R * 1.1 + 9, R + 8, 22) + 2);
    const gap = (type === 'saturn' ? 19 : 16) - 15;      // name's top, below the body
    return `<a href="#/p/${esc(person.id)}" class="planet${far ? ' far' : ''}" aria-label="${esc(person.name)}, ${when}"
        data-id="${esc(person.id)}" data-r="${p.r.toFixed(2)}" data-a="${p.a.toFixed(4)}" data-size="${R.toFixed(2)}" data-b="${B}" data-gap="${gap}">
      <svg class="pl" viewBox="${-B} ${-B} ${2 * B} ${2 * B}" aria-hidden="true" focusable="false">
        <circle r="${Math.max(R + 8, 22)}" class="hit"/>
        <g class="body">${planetBody(type, R, { dim: dimFor(status.ratio), glow: look.glow })}</g>
      </svg>${moonLayers(look.moons, R, 1)}${spark}
      <span class="dot-name" aria-hidden="true">${esc(shortName(person.name))}</span>
    </a>`;
  }).join('');
  // The rings are one drawing; the sun and each planet are small drawings of
  // their own, moved by the GPU (sky.js), so orbiting planets redraw nothing.
  return `<svg class="orbit" viewBox="0 0 ${SIZE} ${SIZE}" aria-hidden="true">
    ${planetDefs()}
    <g class="cam">
      <circle cx="${C}" cy="${C}" r="${RINGS.close}" class="ring"/>
      <circle cx="${C}" cy="${C}" r="${RINGS.ok}" class="ring"/>
      <circle cx="${C}" cy="${C}" r="${RINGS.due}" class="ring drift"/>
      <circle cx="${C}" cy="${C}" r="0" class="orbit-hint"/>
    </g>
  </svg>
  <div class="planets" role="group" aria-label="${esc(t('orbitAria'))}">${sunLayers(YOU_R, esc(t('you')))}${planets}</div>`;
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
  // Somebody put off with "Later" isn't named here until their day comes.
  const drifting = rows.filter(r => r.status.level === 'drifting' && !r.status.snoozed);
  const due = rows.filter(r => r.status.level === 'due' && !r.status.snoozed);
  const first = r => r.person.name.split(' ')[0];
  if (drifting.length === 1) return esc(t('driftOne', { name: first(drifting[0]) }));
  if (drifting.length > 1) return esc(t('driftMany', { n: drifting.length }));
  if (due.length === 1) return esc(t('dueOne', { name: first(due[0]) }));
  if (due.length > 1) return esc(t('dueMany', { n: due.length }));
  return esc(t(rows.some(r => r.status.ratio >= 1) ? 'allSet' : 'allClose'));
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
    ? `<a class="nudge glass-chip" href="#/backup">${icon.save}<span>${esc(n === null ? t('backupNudge') : t('lastBackupAgo', { n }))}</span></a>` : '';
  return `<header class="bar">
      <span class="kicker">${esc(t('kicker'))}</span>
      <span class="bar-actions">
        <a class="icon-btn" href="#/backup" aria-label="${esc(t('settings'))}">${icon.gear}</a>
        <a class="icon-btn" href="#/add" aria-label="${esc(t('addAria'))}">${icon.plus}</a>
      </span>
    </header>
    <h1 class="title">${headline(rows, fus)}</h1>
    ${toastHtml()}${nudge}
    <div class="edge-glass" aria-hidden="true"><i></i><i></i></div>
    <div class="orbit-wrap">${stars(SIZE, 70, SIZE * 0.6)}${orbitSvg(state, rows, new Set(fus.map(f => f.person.id)))}</div>`;
}

// The card resting low: today's person (or how to start).
function peekPane(state, rows) {
  if (!rows.length) {
    return { id: null, html: `<p class="text big">${esc(t('emptyBig'))}</p>
      <p class="small">${esc(t('emptySmall'))}</p>
      <a class="btn ink" href="#/add">${esc(t('addPerson'))}</a>` };
  }
  const td = today();
  // The person whose page was open last; otherwise whoever is due.
  const seen = ui.lastPerson && rows.find(r => r.person.id === ui.lastPerson);
  let pick = core.pickToday(state, td);
  let note = '';
  if (seen && pick?.person.id !== seen.person.id) {
    const f = core.followUps(state, td).find(x => x.person.id === seen.person.id);
    pick = { ...seen, followUp: f ? f.ask : null };
  }
  const nextUp = r => `<p class="small">${esc(t('nextUpIn', { n: Math.max(1, r.person.cadenceDays - r.status.daysSince) }))}</p>`;
  if (seen && !pick.followUp && pick.status.ratio < 1 && !pick.status.neverLogged) note = nextUp(pick);
  if (!pick) {
    // Nobody is due: show whoever comes due soonest (those put off come last).
    const soon = [...rows].sort((a, b) => (a.status.snoozed - b.status.snoozed) || (a.person.cadenceDays - a.status.daysSince) - (b.person.cadenceDays - b.status.daysSince))[0];
    pick = soon;
    note = nextUp(soon);
  }
  const { person, status, followUp } = pick;
  const last = lastWords(state, person.id);
  const meta = esc(status.neverLogged ? t('noTalks') : `${formatSince(status.daysSince)}${last ? ' · ' + t('lastPage', { date: dayMonth(last.date) }) : ''}`);
  let ask = '';
  if (followUp) {
    const when = whenText({ ask: followUp, ...core.phaseOf(followUp, td) });
    ask = `<div class="sticky follow"><span class="sticky-label">${icon.spark} ${esc(t('askHowItWent'))} · ${esc(when)}</span><span class="text">${esc(followUp.text)}</span></div>`;
  } else {
    const next = core.openAsks(state, person.id, td).find(x => x.phase !== 'upcoming');
    if (next) ask = `<div class="sticky small-sticky"><span class="sticky-label">${esc(t('ask'))}</span><span class="text">${esc(next.ask.text)}</span></div>`;
  }
  const later = status.ratio >= 1 || followUp ? `<button class="btn ghost" data-action="later" data-id="${esc(person.id)}">${esc(t('later'))}</button>` : '';
  const bdays = core.upcomingBirthdays(state, td, 14);
  const bday = bdays.length ? `<p class="small">${icon.cal} ${esc(t('bday', { name: bdays[0].person.name, n: bdays[0].inDays }))}</p>` : '';
  return { id: person.id, html: `<div class="drawer-head"><span class="hand name">${esc(person.name)}</span><span class="meta">${meta}</span></div>
    ${note}
    ${last ? `<p class="text line">${esc(last.text)}</p>` : ''}
    ${ask}
    ${bday}
    <div class="row">${later}<a class="btn ink grow" href="#/p/${esc(person.id)}">${esc(t('openPage', { name: person.name.split(' ')[0] }))}</a></div>` };
}

// A person's page is mostly handwriting on paper: small quiet titles, no
// boxes, and a section only when there is something in it.
const pageSection = (id, title, items, cls = '') => (items ? `<section class="pg-sec${cls}" aria-labelledby="${id}">
    <h2 id="${id}" class="pg-title">${esc(title)}</h2>
    <ul class="pg-list">${items}</ul>
  </section>` : '');

// "Next time, ask": the open questions.
function asksSection(state, person, editing) {
  return pageSection('asks-h', t('nextTimeAsk'), core.openAsks(state, person.id, today()).map(x => {
    const when = whenText(x);
    const cls = x.phase === 'ready' ? ' ready' : x.phase === 'today' ? ' now' : x.phase === 'upcoming' ? ' later' : '';
    return `<li class="pg-row ask${cls}"><span class="pg-main"><span class="text">${esc(x.ask.text)}</span>
      ${when ? `<span class="when">${x.phase === 'ready' ? icon.spark + ' ' : ''}${esc(when)}</span>` : ''}</span>
      ${editing ? `<button class="del-entry" data-action="drop-ask" data-id="${esc(x.ask.id)}" aria-label="${esc(t('dropAskAria', { text: x.ask.text }))}">${icon.minus}</button>` : ''}
    </li>`;
  }).join(''), ' asks');
}

// "Things I know": answers and facts, the ink fading as they age. Tap to change.
function knownSection(state, person) {
  return pageSection('known-h', t('known'), core.factsFor(state, person.id).map(f => {
    const ink = core.inkOf(f, today());
    const href = `#/p/${esc(person.id)}/fact/${esc(f.id)}`;
    return `<li class="pg-row known-item ink-${ink.level}">
      <a class="pg-main known-text" href="${href}">
        ${f.question ? `<span class="known-q">${esc(f.question)}</span>` : ''}
        <span class="text">${esc(f.text)}</span>
        ${ink.level ? `<span class="known-age">${esc(t('asOf', { date: monthYear(f.confirmedOn) }))}</span>` : ''}
      </a>
      ${ink.stale ? `<div class="still"><span>${esc(t('stillTrue'))}</span>
        <button class="pill" data-action="confirm-fact" data-id="${esc(f.id)}">${esc(t('yes'))}</button>
        <a class="pill" href="${href}">${esc(t('changed'))}</a></div>` : ''}
    </li>`;
  }).join(''));
}

// The card open: a person's page.
function personPane(state, id) {
  const person = state.people.find(p => p.id === id);
  if (!person) return '';
  const status = core.statusOf(state, person, today());
  const entries = core.entriesFor(state, id);
  // Deleting is behind Edit, like in iOS lists: the page stays calm to read.
  const canEdit = entries.length > 0 || core.openAsks(state, id, today()).length > 0;
  const editing = ui.editEntries === id && canEdit;
  const list = entries.map(e => {
    const ch = e.kind === 'note' ? 'note' : (e.channel || 'other');
    return `<li class="pg-row entry"><a class="pg-main entry-link" href="#/p/${esc(id)}/entry/${esc(e.id)}">
        <span class="entry-when">${esc(longDate(e.date))} · ${esc(t('ch_' + ch))}</span>
        ${e.text ? `<span class="text">${esc(e.text)}</span>` : ''}</a>
      ${editing ? `<button class="del-entry" data-action="del-entry" data-id="${esc(e.id)}" aria-label="${esc(t('delEntryAria', { date: longDate(e.date) }))}">${icon.minus}</button>` : ''}
    </li>`;
  }).join('');
  const about = [person.birthday ? birthdayText(person.birthday) : '', t('knownFor', { n: core.yearsKnown(person, today()) })].filter(Boolean).join(' · ');
  const type = planetOf(person), look = planetLook(state, person), R = HERO_R * SCALE[type];
  // Lit from the upper left, like a portrait.
  const body = planetBody(type, R, { glow: look.glow }).replace('<g class="shade">', '<g class="shade" transform="rotate(-135)">');
  const at = `#/p/${esc(id)}`;
  return `<div class="page-top">
      <a class="glass-btn small" href="#/" aria-label="${esc(t('closeAria'))}">${icon.down}</a>
      <span class="top-title" aria-hidden="true">${esc(person.name)}</span>
      <a class="glass-btn small" href="${at}/edit" aria-label="${esc(t('editAria', { name: person.name }))}">${icon.more}</a>
    </div>
    <div class="hero"><div class="hero-box"><svg class="hero-planet" viewBox="-80 -54 160 108" data-id="${esc(id)}" data-r="${R.toFixed(2)}" aria-hidden="true">
      <g class="hero-body">${body}</g></svg>${moonLayers(look.moons, R, 200 / 160)}</div></div>
    <div class="page-head"><h1 class="hand name">${esc(person.name)}</h1></div>
    <p class="page-meta lvl-${status.level}"><span class="lvl-dot" aria-hidden="true"></span>${esc(status.neverLogged ? t('noTalks') : t('sinceTalked', { n: status.daysSince }))}</p>
    ${toastHtml(' light')}
    ${asksSection(state, person, editing)}
    ${knownSection(state, person)}
    <div class="pg-tools">
      <a href="${at}/ask">${icon.plus}${esc(t('addAsk'))}</a><a href="${at}/fact">${icon.plus}${esc(t('addFact'))}</a>
      ${canEdit ? `<button type="button" class="${editing ? 'on' : ''}" data-action="edit-entries" data-id="${esc(id)}">${esc(t(editing ? 'done' : 'editList'))}</button>` : ''}
    </div>
    ${pageSection('pages-h', t('pagesH'), list, ' entries') || `<p class="pg-empty">${esc(t('noPages'))}</p>`}
    <p class="pg-about">${esc(about)}</p>
    <div class="actions">
      <a class="btn ink" href="${at}/talk">${esc(t('weTalked'))}</a>
      <a class="glass-btn note-btn" href="${at}/note" aria-label="${esc(t('justNote'))}">${icon.note}</a>
    </div>`;
}

// ---------- cards over everything (forms and settings) ----------

// The top of a card: grabber, Cancel on the left, the main action on the right.
function cardBar({ parent, title = '', right = '' }) {
  return `<div class="modal-bar">
      <div class="navbar">
        <a class="glass-btn" href="${esc(parent)}" aria-label="${esc(t('cancel'))}">${icon.close}</a>
        <span class="nav-title">${esc(title)}</span>
        ${right || '<span></span>'}
      </div>
    </div>`;
}
const saveBtn = (form, label = t('save')) => `<button class="glass-btn tinted" type="submit" form="${form}" aria-label="${esc(label)}">${icon.ok}</button>`;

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
        <input name="newAsk" class="text" maxlength="120" autocomplete="off" placeholder="${esc(t('askPlaceholder'))}" aria-label="${esc(t('askAria'))}"${autofocus ? ' autofocus' : ''}>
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
          <label for="asked-${k}"><span class="text">${esc(x.ask.text)}</span>${when ? ` <span class="when">${x.phase === 'ready' ? icon.spark + ' ' : ''}${esc(when)}</span>` : ''}</label>
          <input class="answer text" name="answer-${k}" maxlength="200" autocomplete="off" placeholder="${esc(t('answerPlaceholder'))}" aria-label="${esc(t('answerAria', { text: x.ask.text }))}">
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
    <h1 class="title-big">${esc(t(talk ? 'titleTalk' : 'titleNote'))}</h1>
    <p class="card-sub">${esc(todayLong())}</p>
    <form id="write" data-id="${esc(id)}" data-kind="${kind}" novalidate>
      ${chips}
      <label class="field">
        <span class="label">${esc(t(talk ? 'labelTalk' : 'labelNote'))}</span>
        <textarea name="text" class="text writing" rows="4" maxlength="1000" placeholder="${esc(t(talk ? 'phTalk' : 'phNote'))}"></textarea>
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

// Correct a talk or a note.
function entryCard(state, id, entryId) {
  const person = state.people.find(p => p.id === id);
  const e = state.entries.find(x => x.id === entryId && x.personId === id);
  if (!e) return null;
  const parent = '#/p/' + id, talk = e.kind === 'talk';
  return { parent, html: `${cardBar({ parent, title: person.name, right: saveBtn('entry') })}
    <h1 class="title-big">${esc(t('titleEditEntry'))}</h1>
    <form id="entry" data-id="${esc(id)}" data-entry="${esc(e.id)}" novalidate>
      ${talk ? seg('channel', ['call', 'text', 'meet'].map(v => [v, t('chip_' + v)]), e.channel, t('howTalk')) : ''}
      <label class="field">
        <span class="label">${esc(t(talk ? 'labelTalk' : 'labelNote'))}</span>
        <textarea name="text" class="text writing" rows="4" maxlength="1000" placeholder="${esc(t(talk ? 'phTalk' : 'phNote'))}">
${esc(e.text)}</textarea>
      </label>
      <label class="field inline">
        <span class="label">${esc(t('when'))}</span>
        <input type="date" name="date" value="${esc(e.date)}" max="${today()}">
      </label>
      <p class="error" role="alert" hidden></p>
      <button class="btn danger" type="button" data-action="del-entry" data-id="${esc(e.id)}">${esc(t('deleteThis'))}</button>
    </form>` };
}

function askCard(state, id) {
  const person = state.people.find(p => p.id === id);
  const parent = '#/p/' + id;
  return { parent, html: `${cardBar({ parent, title: person.name, right: saveBtn('ask') })}
    <h1 class="title-big">${esc(t('nextTimeAsk'))}</h1>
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
    <h1 class="title-big">${esc(t(fact ? 'factTitleEdit' : 'factTitleNew'))}</h1>
    <form id="fact" data-id="${esc(id)}" data-fact="${esc(factId || '')}" novalidate>
      ${fact?.question ? `<p class="small">${esc(t('answerTo'))} <span class="text q-text">${esc(fact.question)}</span></p>` : ''}
      <label class="field">
        <span class="label">${esc(t('factLabel', { name: person.name.split(' ')[0] }))}</span>
        <textarea name="text" class="text writing short" rows="2" maxlength="200" placeholder="${esc(t('factPlaceholder'))}">
${fact ? esc(fact.text) : ''}</textarea>
      </label>
      ${fact ? `<p class="small">${esc(t('factLastKnown', { date: longDate(fact.confirmedOn) }))}</p>` : ''}
      <p class="error" role="alert" hidden></p>
      ${fact ? `<button class="btn danger" type="button" data-action="del-fact" data-id="${esc(fact.id)}" data-person="${esc(id)}">${esc(t('deleteThis'))}</button>` : ''}
    </form>` };
}

const RHYTHMS = [7, 14, 21, 30, 60, 90];
const HERO_R = 26;     // planet radius in the page header (viewBox units)

// A small planet for the picker, lit from the upper left.
function planetTile(type, size = 11) {
  const R = size * SCALE[type];
  return `<svg viewBox="-26 -17 52 34" aria-hidden="true">${planetBody(type, R).replace('<g class="shade">', '<g class="shade" transform="rotate(-135)">')}</svg>`;
}
const LAST = ['0', '5', '20', '60', ''];

function personCard(state, id) {
  const person = id ? state.people.find(p => p.id === id) : null;
  const p = person || { name: '', group: 'friends', cadenceDays: 30, birthday: null, planet: null, knownSince: null };
  const [bm, bd] = p.birthday ? p.birthday.split('-').map(Number) : [0, 0];
  const chips = (name, opts, cur) => `<div class="chips">${opts.map(([v, l]) => `<label class="chip"><input type="radio" name="${name}" value="${v}"${String(cur) === String(v) ? ' checked' : ''}><span>${esc(l)}</span></label>`).join('')}</div>`;
  const custom = RHYTHMS.includes(p.cadenceDays) ? [] : [[p.cadenceDays, t('customDays', { n: p.cadenceDays })]];
  const months = monthNames();
  const parent = person ? '#/p/' + id : '#/';
  return { parent, html: `${cardBar({ parent, title: person ? person.name : '', right: saveBtn('person', person ? t('save') : t('add')) })}
    <h1 class="title-big">${esc(t(person ? 'titleEditPerson' : 'titleNewPerson'))}</h1>
    <form id="person" data-id="${esc(id || '')}" novalidate>
      <label class="field"><span class="label">${esc(t('name'))}</span>
        <input name="name" class="hand name-input" value="${esc(p.name)}" maxlength="60" autocomplete="off" autocapitalize="words" required></label>
      <div class="field"><span class="label">${esc(t('whoAre'))}</span>${seg('group', ['family', 'friends', 'work', 'other'].map(g => [g, t('group_' + g)]), p.group, t('whoAre'))}</div>
      <fieldset class="field"><legend class="label">${esc(t('howOften'))}</legend>${chips('cadence', [...RHYTHMS.map(v => [v, t('r' + v)]), ...custom], p.cadenceDays)}</fieldset>
      ${person ? '' : `<fieldset class="field"><legend class="label">${esc(t('lastTalk'))}</legend>${chips('last', LAST.map(v => [v, t('last_' + (v || 'none'))]), '')}</fieldset>`}
      <fieldset class="field"><legend class="label">${esc(t('planetLabel'))}</legend>
        <div class="planet-pick">
          <label class="pp"><input type="radio" name="planet" value=""${p.planet ? '' : ' checked'}><span class="pp-tile">${id ? planetTile(typeFor(id)) : '<svg viewBox="-26 -17 52 34" aria-hidden="true"><circle r="10" class="pp-auto"/><text y="4" text-anchor="middle" class="pp-q">?</text></svg>'}<span>${esc(t('planetAuto'))}</span></span></label>
          ${TYPES.map(ty => `<label class="pp"><input type="radio" name="planet" value="${ty}"${p.planet === ty ? ' checked' : ''}><span class="pp-tile">${planetTile(ty)}<span>${esc(t('p_' + ty))}</span></span></label>`).join('')}
        </div>
        <p class="hint-plain">${esc(t('planetHint'))}</p>
      </fieldset>
      <label class="field inline"><span class="label">${esc(t('knownSinceLabel'))}</span>
        <select name="knownSince"><option value="">—</option>${Array.from({ length: new Date().getFullYear() - 1949 }, (_, i) => new Date().getFullYear() - i).map(y => `<option${p.knownSince === y ? ' selected' : ''}>${y}</option>`).join('')}</select></label>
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

// The welcome sheet, shown the first time the app opens (and from Settings),
// the way Apple's own apps introduce themselves.
const INTRO_ICONS = {
  orbit: '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="12.5" fill="none" stroke="currentColor" stroke-width="2" opacity="0.4"/><circle cx="16" cy="16" r="4.6" fill="currentColor"/><circle cx="24.8" cy="7.2" r="3.4" fill="currentColor"/></svg>',
  page: '<svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6H9a3 3 0 0 0-3 3v14a3 3 0 0 0 3 3h14a3 3 0 0 0 3-3v-6"/><path d="M23.5 4.5a2.6 2.6 0 0 1 3.7 3.7L16.5 18.9 11.6 20.2l1.3-4.9z" fill="currentColor" stroke-width="1.6"/></svg>',
  ask: '<svg viewBox="0 0 32 32" aria-hidden="true" fill="currentColor"><path d="M13 4l2.3 7.2L22.5 13.5l-7.2 2.3L13 23l-2.3-7.2L3.5 13.5l7.2-2.3z"/><path d="M24 18.5l1.2 3.6 3.6 1.2-3.6 1.2L24 28.1l-1.2-3.6-3.6-1.2 3.6-1.2z" opacity="0.6"/></svg>',
  know: '<svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 4a8.5 8.5 0 0 0-5 15.4c.8.6 1.3 1.6 1.3 2.6v1h7.4v-1c0-1 .5-2 1.3-2.6A8.5 8.5 0 0 0 16 4z" fill="currentColor" fill-opacity="0.18"/><path d="M12.6 27h6.8"/></svg>',
  lock: '<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="6.5" y="14" width="19" height="14" rx="3.5" fill="currentColor"/><path d="M10.5 14v-3.5a5.5 5.5 0 0 1 11 0V14" fill="none" stroke="currentColor" stroke-width="2.6"/></svg>'
};

function introCard(parent) {
  const items = [['orbit', 1], ['page', 2], ['ask', 3], ['know', 4], ['lock', 5]];
  return { parent, cls: 'intro-modal', fixed: true, html: `<div class="intro">
      <h1 class="intro-title">${esc(t('introTitle'))}</h1>
      <ul class="intro-list">${items.map(([ic, n]) => `<li>
        <span class="intro-ic">${INTRO_ICONS[ic]}</span>
        <div><h2>${esc(t(`intro${n}T`))}</h2><p>${esc(t(`intro${n}B`))}</p></div>
      </li>`).join('')}</ul>
      <div class="intro-foot"><button class="btn intro-go" type="button" data-action="intro-done">${esc(t('continue'))}</button></div>
    </div>` };
}

// Settings: grouped lists, the iPhone Settings way.
function settingsCard(state) {
  const n = store.daysSinceBackup();
  const last = n === null ? t('never') : n === 0 ? t('todayWord') : t('agoWord', { since: formatSince(n) });
  return { parent: '#/', html: `<div class="modal-bar"><div class="navbar">
        <span></span><span class="nav-title">${esc(t('settings'))}</span>
        <a class="glass-btn tinted" href="#/" aria-label="${esc(t('done'))}">${icon.ok}</a>
      </div></div>
    <h1 class="title-big">${esc(t('settings'))}</h1>
    <h2 class="group-h">${esc(t('titleBackup'))}</h2>
    <div class="group">
      <div class="cell"><span>${esc(t('notebookRow'))}</span><span class="cell-value">${esc(t('backupCounts', { p: state.people.length, e: state.entries.length }))}</span></div>
      <div class="cell"><span>${esc(t('lastBackupRow'))}</span><span class="cell-value">${esc(last)}</span></div>
      <button class="cell tint" data-action="export">${esc(t('saveBackup'))}</button>
      <label class="cell tint file-cell">${esc(t('restoreBackup'))}<input type="file" accept="application/json,.json" data-action="import"></label>
    </div>
    <p class="group-foot">${esc(t('backupBody'))} ${esc(t('restoreNote'))}</p>
    <div class="group"><a class="cell tint" href="#/welcome">${esc(t('introRow'))}</a></div>
    <h2 class="group-h">${esc(t('appearance'))}</h2>
    <div class="theme-seg">${seg('theme', [['auto', t('themeAuto')], ['light', t('themeLight')], ['dark', t('themeDark')]], store.meta().theme || 'auto', t('appearance'))}</div>
    <h2 class="group-h">${esc(t('language'))}</h2>
    <div class="lang-seg">${seg('lang', [['auto', t('langAuto')], ['en', 'English'], ['ru', 'Русский']], store.meta().lang || 'auto', t('language'))}</div>
    <p class="group-foot" id="persist"></p>
    <p class="group-foot">${esc(t('appVersion', { v: APP_VERSION }))}</p>` };
}

// Shown instead of any screen when the saved notebook can't be read. Nothing
// is written while this is up, so the data stays as it was.
function rescueView(err) {
  return `<main class="paper write">
    <h1 class="title-big">${esc(t('rescueTitle'))}</h1>
    <p class="body">${t('rescueBody', { msg: esc(t(err.message)) })}</p>
    <p class="body">${esc(t('rescueBody2'))}</p>
    <button class="btn ink big-btn" data-action="export-raw">${icon.save} ${esc(t('rescueSave'))}</button>
  </main>`;
}

// ---------- router ----------

// { person, card, itemId } or null for an unknown address.
function parseRoute() {
  const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  if (!parts.length) return { person: null, card: null };
  if (parts.length === 1 && parts[0] === 'add') return { person: null, card: 'add' };
  if (parts.length === 1 && parts[0] === 'backup') return { person: null, card: 'settings' };
  if (parts.length === 1 && parts[0] === 'welcome') return { person: null, card: 'welcome' };
  if (parts[0] !== 'p' || !parts[1]) return null;
  const person = parts[1];
  if (parts.length === 2) return { person, card: null };
  if (parts.length === 3 && ['talk', 'note', 'edit', 'ask', 'fact'].includes(parts[2])) return { person, card: parts[2] };
  if (parts.length === 4 && ['fact', 'entry'].includes(parts[2])) return { person, card: parts[2], itemId: parts[3] };
  return null;
}

function cardFor(state, r) {
  switch (r.card) {
    case 'add': return personCard(state, null);
    case 'settings': return settingsCard(state);
    case 'welcome': return introCard('#/backup');
    case 'talk': case 'note': return writeCard(state, r.person, r.card);
    case 'edit': return personCard(state, r.person);
    case 'ask': return askCard(state, r.person);
    case 'fact': return factCard(state, r.person, r.itemId);
    case 'entry': return entryCard(state, r.person, r.itemId);
    default: return null;
  }
}

function render({ force = false } = {}) {
  const r = parseRoute();
  if (!r) { setHash('#/'); return; }
  try {
    const state = store.load();
    if (r.person && !state.people.some(p => p.id === r.person)) { setHash('#/'); return; }
    if (ui.editEntries && ui.editEntries !== r.person) ui.editEntries = null;    // Edit ends with the page
    let card = r.card ? cardFor(state, r) : null;
    // First time the app opens: the welcome sheet, over the orbit.
    if (!card && !ui.introSeen && !store.meta().introSeen) card = { ...introCard(location.hash || '#/'), key: 'intro' };
    if (r.card && !card) { setHash(r.person ? '#/p/' + r.person : '#/'); return; }
    if (r.person) ui.lastPerson = r.person;      // the drawer stays with them
    const rows = core.board(state, today());
    const peek = peekPane(state, rows);
    // A page under a card stays open behind it.
    sheet.update(app, {
      base: baseView(state, rows), peek: peek.html, peekId: peek.id,
      full: r.person ? personPane(state, r.person) : null, fullId: r.person,
      mode: r.person ? 'full' : 'low', low: store.meta().sheetLow === 'min' ? 'min' : 'peek',
      labels: { open: t('openAria'), close: t('closeAria'), show: t('showAria') }
    });
    sky.attach(app.querySelector('.base .orbit'), { moved: ui.move });
    sky.attachHero(app.querySelector('.full .hero-planet'));
    watchTitle();
    sheet.setModal(card ? { key: location.hash, ...card } : null, { force });
    if (card) bringBack(document.querySelector('.modal-host .modal:last-child form'));
    // Today's person's page waits, ready, under the drawer.
    if (!r.person && peek.id) prefillSoon(peek.id);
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

// Scrolled past the big name, the page shows it small between the glass
// buttons, over a band of glass (like a large title collapsing in iOS).
// (It switches when the big name is just under where the small one appears.)
let titleObs = null, titleEl = null;
function watchTitle() {
  const h = app.querySelector('.full .page-head .name');
  if (h === titleEl) return;
  titleObs?.disconnect(); titleObs = null; titleEl = h;
  const card = app.querySelector('.card');
  card?.classList.remove('titled');
  if (!h || !card || !('IntersectionObserver' in window)) return;
  titleObs = new IntersectionObserver(([e]) => card.classList.toggle('titled', !e.isIntersecting),
    { root: app.querySelector('.full'), rootMargin: '-92px 0px 0px 0px', threshold: 0 });
  titleObs.observe(h);
}

let prefillTimer = 0;
function prefillSoon(id) {
  clearTimeout(prefillTimer);
  prefillTimer = setTimeout(() => sheet.prefill(id), 400);
}
// A finger on a planet: build that person's page while the tap finishes.
document.addEventListener('pointerdown', e => {
  const a = e.target.closest?.('.planets .planet');
  const id = a?.getAttribute('href')?.slice(4);          // '#/p/<id>'
  if (id) { clearTimeout(prefillTimer); sheet.prefill(id); }
}, { passive: true });

// On the Home Screen the app keeps no browser history. With one, iOS offers
// its own swipe back from the screen's edge, which first shows a saved
// picture of the previous screen: an old frame flashing by. (In a browser
// tab, Back keeps working.)
const alone = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
function setHash(hash) { if (alone) location.replace(hash); else location.hash = hash; }
function go(hash) { if (location.hash === hash) render(); else setHash(hash); }
document.addEventListener('click', e => {
  const a = e.target.closest?.('a[href^="#/"]');
  if (!a || !alone || e.defaultPrevented) return;
  e.preventDefault();
  go(a.getAttribute('href'));
});

// ---------- drafts ----------

// A form closed before saving (pulled down, ✕, the app shut by the phone)
// keeps what was written, and shows it again the next time it is opened.
const fieldsOf = form => [...form.elements].filter(el => el.name)
  .map(el => (el.type === 'checkbox' || el.type === 'radio' ? [el.name, el.value, el.checked] : [el.name, el.value]));
const before = new WeakMap();        // form → its fields as they were when it opened

function bringBack(form) {
  if (!form || before.has(form)) return;       // still the form you are writing in
  before.set(form, JSON.stringify(fieldsOf(form)));
  const saved = store.draft(location.hash);
  if (!saved) return;
  const rows = form.querySelector('.ask-rows');
  for (let n = saved.filter(f => f[0] === 'newAsk').length; rows && rows.children.length < n;) addAskRow(rows);
  // By name, in order: a question answered meanwhile is simply left out.
  const left = [...form.elements].filter(el => el.name);
  for (const [name, value, checked] of saved) {
    const i = left.findIndex(el => el.name === name && (checked === undefined || el.value === value));
    if (i < 0) continue;
    const [el] = left.splice(i, 1);
    if (checked === undefined) el.value = value; else el.checked = checked;
  }
  if (JSON.stringify(fieldsOf(form)) === before.get(form)) return;
  form.insertAdjacentHTML('afterbegin', `<p class="draft-line" role="status"><span>${esc(t('draftBack'))}</span>
    <button type="button" data-action="clear-draft">${esc(t('draftClear'))}</button></p>`);
}
function keepDraft(e) {
  const form = e.target.closest?.('.modal form');
  if (!form || !before.has(form) || form.closest('.modal').dataset.gone) return;
  const now = fieldsOf(form);
  if (JSON.stringify(now) === before.get(form)) store.dropDraft(location.hash);
  else store.saveDraft(location.hash, now);
}
app.addEventListener('input', keepDraft);
app.addEventListener('change', keepDraft);

function addAskRow(rows) {
  const row = rows.lastElementChild.cloneNode(true);
  row.querySelectorAll('input').forEach(i => { i.value = ''; i.removeAttribute('autofocus'); });
  rows.appendChild(row);
  return row;
}

function showError(form, msg) { const e = form.querySelector('.error'); e.textContent = msg; e.hidden = false; e.scrollIntoView({ block: 'center', behavior: 'smooth' }); }

// If the stored notebook turns unreadable mid-action, show the rescue screen
// instead of an error (nothing was written: commit() stops first).
function guarded(fn) {
  return async e => {
    try { await fn(e); } catch (err) {
      if (err instanceof store.StoreError) { sheet.destroy(); app.innerHTML = rescueView(err); return; }
      // The phone refused to save: say so, and leave the form as it is.
      if (err instanceof store.SaveError) {
        if (e.type === 'submit') showError(e.target, t('errSave')); else alert(t('errSave'));
        return;
      }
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
    const old = store.load();
    const rows = core.board(old, today());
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
      if (err.message !== 'A note needs text') throw err;
      showError(form, t('errWrite')); return;
    }
    store.dropDraft(location.hash);
    const name = old.people.find(p => p.id === id).name.split(' ')[0];
    if (kind === 'talk') {
      const after = core.statusOf(store.load(), store.load().people.find(p => p.id === id), today());
      ui.toast = after.level === 'warm' ? t('toastTalkClose', { name }) : t('toastTalk');
      if (learned) ui.toast += ' ' + t('toastLearned', { n: learned });
      if (was && after.level === 'warm') ui.move = { id, r: was.r };
      go('#/');
    } else {
      ui.toast = t(learned ? 'toastNoteKept' : 'toastNote');
      go('#/p/' + id);
    }
    return;
  }

  if (form.id === 'entry') {
    const id = form.dataset.id;
    const date = f.get('date') && f.get('date') <= today() ? f.get('date') : undefined;
    try {
      store.commit(s => core.updateEntry(s, form.dataset.entry, { text: f.get('text'), date, channel: f.get('channel') }));
    } catch (err) {
      if (err.message !== 'A note needs text') throw err;
      showError(form, t('errWrite')); return;
    }
    store.dropDraft(location.hash);
    ui.toast = t('toastTalk');
    go('#/p/' + id);
    return;
  }

  if (form.id === 'ask') {
    const id = form.dataset.id;
    const asks = collectNewAsks(f);
    if (!asks.length) { showError(form, t('errAsk')); return; }
    store.commit(s => asks.reduce((next, a) => core.addAsk(next, { personId: id, ...a }), s));
    store.dropDraft(location.hash);
    ui.toast = t('toastAsks', { n: asks.length });
    go('#/p/' + id);
    return;
  }

  if (form.id === 'fact') {
    const id = form.dataset.id, factId = form.dataset.fact;
    const text = String(f.get('text') || '').trim();
    if (!text) { showError(form, t('errWrite')); return; }
    store.commit(s => factId ? core.updateFact(s, factId, { text }) : core.addFact(s, { personId: id, text }));
    store.dropDraft(location.hash);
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
    const data = { name, group: f.get('group'), cadenceDays: Number(f.get('cadence')), birthday,
      planet: f.get('planet') || null, knownSince: f.get('knownSince') || null };
    if (id) {
      store.commit(s => core.updatePerson(s, id, data));
      store.dropDraft(location.hash);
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
      store.dropDraft(location.hash);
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
    ui.lastPerson = null;                        // on to the next one
    store.commit(s => core.snooze(s, id, until));
    const d = new Date(until + 'T12:00:00');
    ui.toast = t('snoozed', { day: onWeekday(d) });
    render();
  } else if (action === 'edit-entries') {
    ui.editEntries = ui.editEntries === id ? null : id;
    render();
  } else if (action === 'del-entry') {
    if (!confirm(t('confirmDelEntry'))) return;
    store.commit(s => core.removeEntry(s, id));
    if (el.closest('.modal')) store.dropDraft(location.hash);
    render();
  } else if (action === 'intro-done') {
    ui.introSeen = true;                         // (even if the phone can't save it)
    try { store.setMeta({ introSeen: true }); } catch { /* full storage */ }
    if (location.hash === '#/welcome') go('#/backup'); else render();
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
    store.dropDraft(location.hash);
    go('#/p/' + el.dataset.person);
  } else if (action === 'add-ask-row') {
    addAskRow(el.closest('fieldset').querySelector('.ask-rows')).querySelector('input').focus();
  } else if (action === 'clear-draft') {
    store.dropDraft(location.hash);
    render({ force: true });
  } else if (action === 'del-person') {
    const p = store.load().people.find(x => x.id === id);
    if (!p || !confirm(t('confirmDelPerson', { name: p.name }))) return;
    store.commit(s => core.removePerson(s, id));
    store.dropDraft(`#/p/${id}/`, { prefix: true });
    go('#/');
  } else if (action === 'export' || action === 'export-raw') {
    try {
      if (action === 'export') {
        const { name, text } = store.backupFile(store.load());
        await shareFile(name, text);
        try { store.markBackedUp(); } catch { /* full storage: the file itself is saved */ }
        render({ force: true });
      } else {
        const raw = store.rawData() || localStorage.getItem(store.RESCUE_KEY) || '';
        await shareFile(`people-notes-unreadable-${today()}.json`, raw);
      }
    } catch (err) { if (err?.name !== 'AbortError') alert(t('errSaveFile', { msg: err.message })); }
  }
}));

app.addEventListener('change', guarded(async e => {
  if (e.target.name === 'theme' && e.target.closest('.theme-seg')) {
    store.setMeta({ theme: e.target.value === 'auto' ? null : e.target.value });
    applyTheme();
    return;
  }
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
    if (err instanceof store.StoreError || err instanceof store.SaveError) throw err;
    alert(t(err.message));
  } finally { e.target.value = ''; }
}));

window.addEventListener('hashchange', () => render());
sheet.initSheet({
  navigate: go,
  // Filled in as soon as the drawer starts moving up, so the page is there.
  fullFor: id => { try { return personPane(store.load(), id); } catch { return ''; } },
  // The person's planet flies between its orbit and the page with the card.
  onProgress: (p, id, dy, shift) => { hero.progress(p, id, dy, shift); sky.pause(p > sheet.LIFT); },
  onTakeOff: (p, id, dy, shift) => { sky.pause(true); hero.takeOff(p, id, dy, shift); },
  flyer: hero.flyer,
  // The drawer changed height under an open page: the orbit has new room.
  onRoom: () => sky.attach(app.querySelector('.base .orbit')),
  // Tucked away or not: kept for the next time the app opens.
  onLow: mode => { try { store.setMeta({ sheetLow: mode }); } catch { /* full storage */ } }
});
// Another tab or the app coming back from the background: show fresh data.
window.addEventListener('storage', e => { if (e.key === store.KEY) render(); });
// After a while away, the drawer goes back to whoever is due.
let leftAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { leftAt = Date.now(); return; }
  if (Date.now() - leftAt > 30 * 60000) ui.lastPerson = null;
  applySky(); render();
});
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
