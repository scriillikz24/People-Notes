// People Notes — the sheet. The drawer on the orbit and a person's page are
// one card, like the sheet in Apple Maps, with three resting places: tucked
// away (only its grabber shows, the orbit has the screen), low (the drawer)
// or high (the page). Its position drives everything else at once: the orbit behind
// it shrinks back and dims, and the drawer's words fade into the page's.
// Moves follow the finger, then a spring takes over with the finger's speed.
//
// Forms (a talk, a note, settings…) open as modal cards over everything.
// They stay in the normal page flow, so the iPhone keyboard behaves.

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const FLICK = 450;   // px/s: faster than this, the direction decides
const PULL = 90;     // px: dragged further than this, it goes on to the next place
// A small pull changes nothing yet: until the page is this far open, the
// drawer's text stays as it is and the planet stays on its orbit.
export const LIFT = 0.12;

const S = {
  stage: null, base: null, scrim: null, card: null, peek: null, full: null, host: null,
  y: 0, yFull: 0, yPeek: 0, yMin: 0, peekH: 0, minH: 0,
  mode: 'peek',          // 'full' | 'peek' | 'min'
  low: 'peek',           // where the card rests when no page is open
  mounted: false,
  stop: null,            // stops the running spring
  peekId: null, fullId: null, fullHtml: '', baseHtml: '', peekHtml: '',
  modal: null, modalKey: null
};
let hooks = { navigate: () => {}, fullFor: () => '', onLow: () => {}, onProgress: () => {}, onTakeOff: () => {}, onRoom: () => {}, flyer: () => null };

// ---------- spring ----------

// A critically-damped-ish spring, like iOS sheets: no bounce, carries the
// finger's speed (v0 in px/s). The whole motion is worked out up front and
// handed to the browser as keyframes (transforms and opacities only), so the
// graphics system plays it by itself: nothing the app does meanwhile, such as
// rendering a page, can make it stutter.
//
// pose(y) → [[element, { transform?, opacity? }], …] for the position y.
// Returns stop(), which freezes the motion where it is and returns that y.
const STEP = 1 / 60;
const HOLD = 50;          // ms
function path(from, to, v0) {
  const response = 0.36, damping = 0.94;
  const k = (2 * Math.PI / response) ** 2, c = 4 * Math.PI * damping / response;
  const ys = [from], n = 5, h = STEP / n;
  let x = from - to, v = v0;
  while (ys.length < 90 && (Math.abs(x) > 0.2 || Math.abs(v) > 12)) {
    for (let i = 0; i < n; i++) { v += (-k * x - c * v) * h; x += v * h; }
    ys.push(to + x);
  }
  ys.push(to);
  return ys;
}
const put = list => { for (const [el, style] of list) Object.assign(el.style, style); };

// hold: something new was just put on the page. Drawing it takes the phone a
// few frames, and the motion's clock must not run meanwhile, or its beginning
// is never seen; so it stands at its first frame until that has been drawn.
function glide(from, to, v0, pose, onDone, hold = false) {
  if (reduced() || (Math.abs(from - to) < 0.5 && Math.abs(v0) < 20)) { put(pose(to)); onDone(); return () => to; }
  const ys = path(from, to, v0), poses = ys.map(pose);
  const duration = (ys.length - 1) * STEP * 1000;
  put(poses[0]);
  const anims = [];
  let live = true, lead = null;
  const start = () => {
    poses[0].forEach(([el, first], i) => {
      const keys = Object.keys(first).filter(key => poses.some(p => p[i][1][key] !== first[key]));
      if (!keys.length) return;
      const frames = poses.map(p => Object.fromEntries(keys.map(key => [key, p[i][1][key]])));
      anims.push(el.animate(frames, { duration, easing: 'linear', fill: 'both', delay: hold ? HOLD : 0 }));
    });
    lead = anims[0];
    if (lead) lead.onfinish = () => { if (!live) return; finish(to); onDone(); };
    else { finish(to); onDone(); }
  };
  const finish = y => { live = false; put(pose(y)); for (const a of anims) a.cancel(); };
  // The new content is drawn first, then the motion is set up, resting on its
  // first frame for a moment (a delay, not a pause: a paused motion could make
  // the phone show a layer as it was before).
  if (hold) requestAnimationFrame(() => { if (live) start(); });
  else start();
  return () => {
    if (!live) return to;
    const f = Math.min(ys.length - 1, Math.max(0, ((lead?.currentTime || 0) - (hold ? HOLD : 0)) / 1000 / STEP)), n = Math.floor(f);
    const y = n >= ys.length - 1 ? to : ys[n] + (ys[n + 1] - ys[n]) * (f - n);
    finish(y);
    return y;
  };
}

// Past the ends the card still moves, but less and less (like iOS).
const band = (d, dim = 500) => (1 - 1 / (d * 0.55 / dim + 1)) * dim;
function rubber(y) {
  if (y < S.yFull) return S.yFull - band(S.yFull - y, 60);    // open: barely gives
  if (y > S.yMin) return S.yMin + band(y - S.yMin, 140);
  return y;
}

// ---------- the stage ----------

function ensureStage(app) {
  if (S.mounted && app.contains(S.stage)) return false;
  app.innerHTML = `<div class="stage">
      <main class="sky home base"></main>
      <div class="scrim"></div>
      <div class="sheet-frame"><div class="sheet-inner">
        <section class="card paper">
          <button class="grabber" type="button" data-grabber></button>
          <div class="pane peek"></div>
          <div class="pane full" tabindex="-1"></div>
        </section>
      </div></div>
      <div class="safe-probe"></div>
    </div>
    <div class="modal-host"></div>`;
  Object.assign(S, {
    stage: app.querySelector('.stage'), base: app.querySelector('.base'), scrim: app.querySelector('.scrim'),
    frame: app.querySelector('.sheet-frame'), inner: app.querySelector('.sheet-inner'),
    card: app.querySelector('.card'), peek: app.querySelector('.peek'), full: app.querySelector('.full'),
    host: app.querySelector('.modal-host'), mounted: true, fullHtml: '', baseHtml: '', peekHtml: '',
    modal: null, modalKey: null, fullId: null
  });
  return true;
}

export function destroy() { S.stop?.(); S.stop = null; hooks.onProgress(0, null, 0, 0); S.mounted = false; }

// On the Home Screen, iOS sometimes starts the app with a page shorter than
// the screen by the status bar's height, leaving a black strip at the bottom.
// Then the app takes its height from the screen itself.
function fitScreen() {
  const alone = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  const gap = screen.height - window.innerHeight;
  const short = alone && screen.width === window.innerWidth && gap > 0 && gap <= 70;
  const root = document.documentElement.style;
  if (short) root.setProperty('--app-h', `${screen.height}px`); else root.removeProperty('--app-h');
}
const stageH = () => S.stage.offsetHeight || window.innerHeight;

function measure() {
  fitScreen();
  S.yFull = parseFloat(getComputedStyle(S.card).top) || 0;
  const H = stageH();
  S.peekH = S.peek.offsetHeight;
  S.minH = 30 + (S.stage.querySelector('.safe-probe')?.offsetHeight || 0);   // grabber + home bar
  S.yPeek = Math.max(S.yFull + 120, H - S.peekH);
  S.cardH = S.card.offsetHeight;
  S.W = S.frame.offsetWidth || window.innerWidth; S.H = H;
  S.yMin = Math.max(S.yPeek + 40, H - S.minH);
}

// The orbit is laid out above the drawer; when the drawer tucks away, the
// orbit glides down into the middle of the freed space, moved by the card's
// own position in the same frame (a transform, so nothing is laid out again).
function setRoom() {
  S.stage.style.setProperty('--peek-h', `${S.peekH}px`);
}

const target = mode => (mode === 'full' ? S.yFull : mode === 'min' ? S.yMin : S.yPeek);

// Everything follows the card's position.
// The orbit recedes behind an opening page: a little down and smaller,
// about its top centre. (hero.js uses this too, so it reads no layout.)
// How far the card travels between resting low and open.
export const travel = () => Math.max(1, S.yPeek - S.yFull);
export const recede = p => ({ scale: 1 - 0.07 * p, dy: p * 8 });

// While the card moves, the page's band of glass stops blurring what is
// under it; it comes back when the card comes to rest.
function moving(on) {
  if (S.moving === on) return;
  S.moving = on;
  S.card.classList.toggle('moving', on);
}

// How far open the page is at y: 0 resting low, 1 open.
const openness = y => clamp((S.yPeek - y) / Math.max(1, S.yPeek - S.yFull));
// How far the orbit glides down as the drawer tucks away.
const tuckOf = y => clamp((y - S.yPeek) / Math.max(1, S.yMin - S.yPeek));   // 0 drawer, 1 tucked away
const shiftOf = y => tuckOf(y) * (S.peekH - S.minH) / 2;

// What everything looks like with the card at y.
function pose(y) {
  const p = openness(y), r = recede(p), tuck = tuckOf(y);
  // Resting low it floats, inset with round corners like an iOS 26 sheet;
  // opening, it grows to the screen's edges. The card sits in a frame with
  // round corners that is scaled in a little, and the card is scaled back out
  // by the same amount: the corners move in, the card's contents don't change.
  // Only transforms change, so the phone's GPU does it without redrawing the
  // page (a clip-path redone every frame made it repaint the whole page).
  const m = 8 * clamp((y - S.yFull) / Math.max(1, S.yPeek - S.yFull));
  const sx = (S.W - 2 * m) / S.W, sy = (S.H - m) / S.H;
  const list = [
    [S.card, { transform: `translate3d(0px, ${(y - S.yFull).toFixed(2)}px, 0px)` }],
    [S.frame, { transform: `scale(${sx.toFixed(5)}, ${sy.toFixed(5)})` }],
    [S.inner, { transform: `scale(${(1 / sx).toFixed(5)}, ${(1 / sy).toFixed(5)})` }],
    [S.base, { transform: `translate3d(0px, ${r.dy.toFixed(2)}px, 0px) scale(${r.scale.toFixed(4)})` }],
    [S.scrim, { opacity: (p * 0.45).toFixed(3) }],
    // The drawer's text gives way to the page as it comes up: quickly, so
    // the two are never read on top of each other.
    [S.peek, { opacity: S.noPeek ? '0.000' : Math.min(clamp(1 - (p - LIFT) / 0.13), clamp(1 - tuck * 1.6)).toFixed(3) }],
    // Never quite 0: a layer that is fully transparent may not be drawn ahead.
    [S.full, { opacity: Math.max(0.002, clamp((p - 0.21) / 0.25)).toFixed(3) }]
  ];
  if (S.orbit) list.push([S.orbit, { transform: `translate3d(0px, ${shiftOf(y).toFixed(2)}px, 0px)` }]);
  const flyer = hooks.flyer(p, y - S.yFull, shiftOf(y));      // the planet on its way
  if (flyer) list.push(flyer);
  return list;
}

// Put everything where the card at y wants it (following a finger).
function apply(y) {
  S.y = y;
  put(pose(y));                       // first: a planet taking off measures what is on screen
  hooks.onProgress(openness(y), S.fullId, y - S.yFull, shiftOf(y));
}

function settleFlags() {
  const open = S.mode === 'full', tucked = S.mode === 'min';
  S.base.inert = open; S.peek.inert = open || tucked; S.full.inert = !open;
  S.peek.setAttribute('aria-hidden', String(open || tucked));
  S.card.classList.toggle('tucked', tucked);
  setRoom();
  S.full.setAttribute('aria-hidden', String(!open));
  S.card.classList.toggle('open', open);
  if (open) takeNextPeek();
  rest(open);
  S.card.querySelector('.grabber')?.setAttribute('aria-label',
    open ? (S.labels?.close || 'Close') : tucked ? (S.labels?.show || 'Show') : (S.labels?.open || 'Open'));
}

function moveTo(mode, v0 = 0, hold = false) {
  S.stop?.();                                    // (leaves S.y where it was caught)
  S.mode = mode;
  if (mode !== 'full' && mode !== S.low) { S.low = mode; hooks.onLow(mode); }
  if (mode === 'full') { S.full.inert = false; S.peek.inert = true; }
  const to = target(mode);
  // Between a page and the tucked-away drawer, the drawer's own text (often
  // about somebody else) must not flash by on the way.
  S.noPeek = (mode === 'full' || S.y < S.yPeek - 1) && S.low === 'min' && mode !== 'peek' && +S.peek.style.opacity < 0.05;
  moving(true);
  rest(false);
  const flies = mode === 'full' || openness(S.y) > LIFT;         // (tucking away moves no planet)
  if (flies) hooks.onTakeOff(openness(S.y), S.fullId, S.y - S.yFull, shiftOf(S.y));
  let over = false;
  const stop = glide(S.y, to, v0, pose, () => { over = true; S.stop = null; S.noPeek = false; apply(to); moving(false); settleFlags(); }, hold);
  // Caught mid-flight: everything stays exactly where it was.
  if (!over) S.stop = () => { S.stop = null; const y = stop(); S.noPeek = false; takeNextPeek(); apply(y); };
}

// With a page open and still, the orbit behind it stands still too.
function rest(on) { S.base.classList.toggle('resting', on); }

// Put a person's page in place before it opens (it is hidden while the
// drawer rests), so the opening only has to move it: nothing is built or
// drawn for the first time mid-animation.
export function prefill(id) {
  if (!S.mounted || !id || S.mode === 'full' || S.stop || g) return;
  const html = hooks.fullFor(id);
  if (!html || (html === S.fullHtml && id === S.fullId)) return;
  S.full.innerHTML = html; S.fullHtml = html; S.fullId = id; S.full.scrollTop = 0;
}

function setPeek(html, id) {
  if (html !== S.peekHtml) { S.peek.innerHTML = html; S.peekHtml = html; }
  S.peekId = id;
}
function takeNextPeek() {
  const n = S.nextPeek; S.nextPeek = null;
  if (!n) return;
  const h = S.peekH;
  setPeek(n.html, n.id);
  measure(); setRoom();
  if (S.peekH !== h) hooks.onRoom();
}

// Called by the app on every render of the orbit or a person's page.
// parts: { base, peek, peekId, full, fullId, mode ('full' | 'low'), low, labels }
export function update(app, parts) {
  const fresh = ensureStage(app);
  S.labels = parts.labels;
  if (fresh && parts.low) S.low = parts.low;
  const mode = parts.mode === 'full' ? 'full' : S.low;
  if (parts.base !== S.baseHtml) { S.base.innerHTML = parts.base; S.baseHtml = parts.base; S.orbit = S.base.querySelector('.orbit-wrap'); }
  // A page opening may change whom the drawer is about; that waits until the
  // page covers it, so its text doesn't switch in plain sight.
  S.nextPeek = null;
  if (!fresh && mode === 'full' && (S.mode !== 'full' || S.stop)) S.nextPeek = { html: parts.peek, id: parts.peekId || null };
  else setPeek(parts.peek, parts.peekId || null);
  if (parts.full != null && (parts.full !== S.fullHtml || parts.fullId !== S.fullId)) {
    const sameId = parts.fullId === S.fullId;
    const top = S.full.scrollTop;
    S.full.innerHTML = parts.full; S.fullHtml = parts.full; S.fullId = parts.fullId;
    S.full.scrollTop = sameId ? top : 0;
  }
  const wasMode = S.mode;
  measure();
  if (fresh) {
    S.mode = mode;
    apply(target(mode));
    settleFlags();
  } else if (mode !== wasMode || (!S.stop && Math.abs(S.y - target(mode)) > 1)) {
    moveTo(mode, 0, true);
  } else { setRoom(); if (!S.stop) apply(S.y); }
}

// ---------- modal cards ----------

// modal: { key, parent, html } or null. Same key = same screen: left alone,
// so typing is never lost, unless force is set.
export function setModal(modal, { force = false } = {}) {
  if (!S.mounted) return;
  const cur = S.modal;
  if (modal) {
    if (cur && S.modalKey === modal.key && !force) return;
    if (cur && S.modalKey === modal.key) { cur.innerHTML = modal.html; return; }
    if (cur) cur.remove();
    const el = document.createElement('div');
    el.className = 'modal paper' + (modal.cls ? ' ' + modal.cls : '');
    if (modal.fixed) el.dataset.fixed = '1';     // only its own button closes it
    el.dataset.parent = modal.parent;
    el.innerHTML = modal.html;
    S.host.appendChild(el);
    S.modal = el; S.modalKey = modal.key;
    S.stage.classList.add('covered');
    S.stage.inert = true;
    window.scrollTo(0, 0);
    if (!cur && !reduced()) {
      const H = stageH();
      slide(el, H, 0, 0, null, true);
    }
    el.querySelector('[autofocus]')?.focus({ preventScroll: true });
  } else if (cur) {
    S.modal = null; S.modalKey = null;
    S.stage.classList.remove('covered');
    S.stage.inert = false;
    if (cur.dataset.gone) return;           // already sliding away; it removes itself
    if (reduced()) { cur.remove(); return; }
    cur._stop?.();
    const from = currentY(cur);
    slide(cur, from, stageH() + 40, 0, () => cur.remove());
  }
}

function currentY(el) {
  const m = /translate3d\(0(?:px)?, (-?[\d.]+)px/.exec(el.style.transform || '');
  return m ? parseFloat(m[1]) : 0;
}

const modalPose = el => y => [[el, { transform: `translate3d(0px, ${y.toFixed(2)}px, 0px)` }]];
function slide(el, from, to, v0, done, hold = false) {
  el._stop?.();
  let over = false;
  const stop = glide(from, to, v0, modalPose(el), () => { over = true; if (to === 0) el.style.transform = ''; el._stop = null; done?.(); }, hold);
  if (!over) el._stop = () => { el._stop = null; stop(); };
}

// ---------- gestures ----------

let g = null;
let swallowClickUntil = 0;

function velocity(samples) {
  const now = samples[samples.length - 1];
  let i = samples.length - 1;
  while (i > 0 && now.t - samples[i - 1].t < 90) i--;
  const a = samples[i];
  return now.t > a.t ? (now.y - a.y) / (now.t - a.t) * 1000 : 0;   // px/s
}

export function initSheet(h) {
  hooks = { ...hooks, ...h };

  document.addEventListener('touchstart', e => {
    g = null;
    if (e.touches.length !== 1 || !S.mounted) return;
    const tgt = e.target;
    if (tgt.closest('input, textarea, select, [contenteditable]')) return;
    const p = e.touches[0];
    const base = { x: p.clientX, y: p.clientY, active: false, samples: [{ t: performance.now(), y: p.clientY }] };

    const modal = tgt.closest('.modal');
    if (modal) {
      if (window.scrollY > 2 || modal !== S.modal || modal.dataset.fixed) return;
      modal._stop?.();
      g = { ...base, kind: 'modal', el: modal, start: currentY(modal) };
      return;
    }
    if (!tgt.closest('.card') || S.modal) return;
    const onGrabber = !!tgt.closest('.grabber');
    if (S.mode === 'full' && !onGrabber && !S.stop && S.full.scrollTop > 0) return;
    // A moving card can be caught mid-flight.
    S.stop?.(); S.stop = null;
    g = { ...base, kind: 'card', start: S.y, from: S.mode, onGrabber };
  }, { passive: true });

  document.addEventListener('touchmove', e => {
    if (!g) return;
    const p = e.touches[0];
    const dx = p.clientX - g.x, dy = p.clientY - g.y;
    if (!g.active) {
      let ours;
      if (g.kind === 'modal') ours = dy > 0;
      else if (g.from !== 'full' || g.onGrabber) ours = true;
      else ours = dy > 0 || S.y > S.yFull + 1;    // open page: only a pull down
      if (Math.abs(dx) > Math.abs(dy) + 2 || (dy !== 0 && !ours)) {
        if (g.kind === 'card' && S.y !== target(S.mode)) moveTo(S.mode);   // caught mid-flight, let go
        g = null; return;
      }
      if (e.cancelable) e.preventDefault();      // no rubber band from Safari
      if (Math.abs(dy) < 5) return;
      g.active = true;
      // The finger is already some way off. Rather than leap there, catch up
      // with it over the next few frames.
      g.lag = dy; g.lagAt = performance.now();
      if (g.kind === 'card') moving(true);
      if (g.kind === 'card' && g.from !== 'full' && S.peekId && S.fullId !== S.peekId) {
        const html = hooks.fullFor(S.peekId);
        S.full.innerHTML = html; S.fullHtml = html; S.fullId = S.peekId; S.full.scrollTop = 0;
      }
      if (g.kind === 'card') S.full.inert = false;
    }
    if (e.cancelable) e.preventDefault();
    g.samples.push({ t: performance.now(), y: p.clientY });
    if (g.samples.length > 8) g.samples.shift();
    const eased = dy - g.lag * Math.exp((g.lagAt - performance.now()) / 70);
    if (g.kind === 'modal') {
      const y = Math.max(0, eased) || -band(Math.max(0, -eased)) * 0.2;
      g.el.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0)`;
      g.cur = y;
    } else {
      let y = g.start + eased;
      if (!S.peekId && y < S.yPeek) y = S.yPeek - band(S.yPeek - y) * 0.25;  // empty orbit: nothing to open
      // Touches can come faster than the screen draws: draw once a frame,
      // at the latest position.
      S.dragY = rubber(y);
      if (!S.dragRaf) S.dragRaf = requestAnimationFrame(() => { S.dragRaf = 0; if (S.dragY != null) apply(S.dragY); });
    }
  }, { passive: false });

  const end = cancelled => {
    if (!g) return;
    const s = g; g = null;
    if (S.dragRaf) { cancelAnimationFrame(S.dragRaf); S.dragRaf = 0; if (S.dragY != null) apply(S.dragY); }
    S.dragY = null;
    if (!s.active) {
      if (s.kind === 'card' && Math.abs(S.y - target(S.mode)) > 1) moveTo(S.mode);
      return;
    }
    swallowClickUntil = Date.now() + 400;
    const v = cancelled ? 0 : velocity(s.samples);
    if (s.kind === 'modal') {
      const proj = (s.cur || 0) + v * 0.2;
      if (proj > 160 || v > 1100) {
        const el = s.el;
        el.dataset.gone = '1';
        slide(el, s.cur || 0, stageH() + 40, v, () => el.remove());
        hooks.navigate(el.dataset.parent);
      } else slide(s.el, s.cur || 0, 0, v);
      return;
    }
    // Where would the card come to rest if it kept gliding? Go to the
    // nearest resting place, like iOS, and a clear pull is enough to go on to
    // the next one; a clear flick always moves at least
    // one place its way, but never skips one (tucked → page goes via drawer).
    const stops = [['full', S.yFull], ['peek', S.yPeek], ['min', S.yMin]].filter(([m]) => m !== 'full' || S.fullId);
    const proj = S.y + v * 0.3;
    const nearest = list => list.reduce((a, b) => (Math.abs(b[1] - proj) < Math.abs(a[1] - proj) ? b : a));
    let mode = nearest(stops)[0];
    const here = stops.findIndex(([m]) => m === s.from);
    const moved = proj - (stops[here]?.[1] ?? proj);
    if (mode === s.from && Math.abs(moved) > PULL) mode = stops[here + (moved < 0 ? -1 : 1)]?.[0] || mode;
    if (Math.abs(v) > FLICK && here >= 0) {
      const next = stops[here + (v < 0 ? -1 : 1)];
      if (next) mode = next[0];
    }
    const wasOpen = S.mode === 'full';
    moveTo(mode, v);
    // The motion gets on its way before the app renders the new place.
    const to = mode === 'full' && !wasOpen ? '#/p/' + S.fullId : mode !== 'full' && wasOpen ? '#/' : null;
    if (to) requestAnimationFrame(() => requestAnimationFrame(() => hooks.navigate(to)));
  };
  document.addEventListener('touchend', () => end(false));
  document.addEventListener('touchcancel', () => end(true));

  document.addEventListener('click', e => {
    if (Date.now() < swallowClickUntil) { e.preventDefault(); e.stopPropagation(); return; }
    // The grabber is a button too: tap to open or close.
    if (e.target.closest('[data-grabber]') && S.mounted) {
      e.preventDefault();
      if (S.mode === 'full') hooks.navigate('#/');
      else if (S.mode === 'min') moveTo('peek');
      else if (S.peekId) hooks.navigate('#/p/' + S.peekId);
    }
  }, true);

  window.addEventListener('resize', () => {
    if (!S.mounted || g) return;
    measure();
    if (!S.stop) apply(target(S.mode));
  });
}
