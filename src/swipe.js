// People Notes — swipe gestures for the phone.
// On the orbit, drag the notebook drawer up to open that person's page.
// On a person's page, drag down from the top to go back to the orbit.
// The buttons still work; this only adds the gesture.
//
// Elements opt in with data-swipe="open" (plus data-id of the person) or
// data-swipe="close". Listeners sit on the document, so they survive every
// re-render of the screen.

const START = 6;        // px before we decide whose gesture it is
const OPEN_AT = 70;     // px up to open
const CLOSE_AT = 110;   // px down to close
const FLICK = 0.45;     // px/ms: a quick flick counts even if short

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

let g = null;              // the gesture in progress
let swallowClickUntil = 0; // a drag that ends over a link must not also tap it
let entering = null;       // animation for the next screen

export function initSwipe(navigate) {
  document.addEventListener('touchstart', e => {
    g = null;
    if (e.touches.length !== 1) return;
    const el = e.target.closest('[data-swipe]');
    if (!el || e.target.closest('input, textarea, select')) return;
    const kind = el.dataset.swipe;
    // Closing only from the very top of the page; lower down, a drag scrolls.
    if (kind === 'close' && window.scrollY > 2) return;
    const p = e.touches[0];
    g = { el, kind, x: p.clientX, y: p.clientY, dy: 0, active: false, lastY: p.clientY, lastT: performance.now(), v: 0 };
  }, { passive: true });

  document.addEventListener('touchmove', e => {
    if (!g) return;
    const p = e.touches[0];
    const dx = p.clientX - g.x, dy = p.clientY - g.y;
    const ours = g.kind === 'open' ? dy < 0 : dy > 0;
    if (!g.active) {
      // Sideways, or the wrong way (scrolling the page up): not ours.
      if (Math.abs(dx) > Math.abs(dy) + 2 || (dy !== 0 && !ours)) { g = null; return; }
      // Ours from the first pixel, so Safari doesn't start its rubber band.
      if (e.cancelable) e.preventDefault();
      if (Math.abs(dy) < START) return;
      g.active = true;
      g.el.classList.add('dragging');
    }
    if (e.cancelable) e.preventDefault();
    const now = performance.now(), dt = now - g.lastT;
    if (dt > 0) g.v = (p.clientY - g.lastY) / dt;
    g.lastY = p.clientY; g.lastT = now;
    g.dy = g.kind === 'open' ? Math.min(0, dy) : Math.max(0, dy);
    g.el.style.transform = `translateY(${g.dy}px)`;
  }, { passive: false });

  const end = () => {
    if (!g) return;
    const s = g; g = null;
    if (!s.active) return;
    swallowClickUntil = Date.now() + 400;
    if (s.kind === 'open' && (s.dy < -OPEN_AT || s.v < -FLICK)) {
      // Carry the drawer up to where the page's sheet will be, then switch.
      const top = s.el.getBoundingClientRect().top;
      settle(s.el, s.dy - (top - 96), 200, () => {
        entering = { sel: '.sheet', cls: 'enter-up' };
        navigate('#/p/' + s.el.dataset.id);
      });
    } else if (s.kind === 'close' && (s.dy > CLOSE_AT || s.v > FLICK)) {
      settle(s.el, window.innerHeight, 220, () => {
        entering = { sel: '.drawer', cls: 'rise' };
        navigate('#/');
      });
    } else {
      settle(s.el, 0, 180, () => { s.el.style.transition = ''; s.el.style.transform = ''; });
    }
  };
  document.addEventListener('touchend', end);
  document.addEventListener('touchcancel', () => { if (g) { g.v = 0; g.dy = 0; } end(); });

  document.addEventListener('click', e => {
    if (Date.now() < swallowClickUntil) { e.preventDefault(); e.stopPropagation(); }
  }, true);
}

// Called after each render: plays the arrival of the new screen.
export function afterRender(root) {
  const a = entering; entering = null;
  if (!a || reduced()) return;
  root.querySelector(a.sel)?.classList.add(a.cls);
}

function settle(el, y, ms, then) {
  el.classList.remove('dragging');
  if (reduced()) { then(); return; }
  el.style.transition = `transform ${ms}ms cubic-bezier(.2,.8,.2,1)`;
  el.style.transform = `translateY(${y}px)`;
  let done = false;
  const finish = () => { if (!done) { done = true; then(); } };
  el.addEventListener('transitionend', finish, { once: true });
  setTimeout(finish, ms + 80);
}
