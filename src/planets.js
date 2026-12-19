// People Notes — the planets. Pure SVG strings, no DOM: each person is a
// planet (type chosen from their id, so it never changes), you are the sun.
// Planets are drawn in unit size (radius 1) and scaled; the light falls from
// the sun, so the shading is a separate layer turned toward the centre.

export const TYPES = ['earth', 'mars', 'jupiter', 'saturn', 'neptune', 'uranus', 'venus', 'mercury'];
// Size of each kind, relative to a standard dot.
export const SCALE = { earth: 1, mars: 0.84, jupiter: 1.25, saturn: 0.86, neptune: 1.04, uranus: 0.98, venus: 0.95, mercury: 0.76 };

function hash(id) {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) { h ^= id.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
// Different bits from the orbit angle's hash, so kind and place don't correlate.
export const typeFor = id => TYPES[(hash(id + '·planet') >>> 3) % TYPES.length];
// The planet a person is drawn as: their own pick, else one from their id.
export const planetOf = person => (TYPES.includes(person.planet) ? person.planet : typeFor(person.id));

// Rings for the years you have known them: 1 from a year, 2 from 3, 3 from 7, 4 from 15.
export const ringsFor = years => (years >= 15 ? 4 : years >= 7 ? 3 : years >= 3 ? 2 : years >= 1 ? 1 : 0);
// Atmosphere for how often you talked in the last 3 months.
export const glowFor = talks => (talks >= 6 ? 1 : talks >= 3 ? 0.65 : talks >= 1 ? 0.35 : 0);
const GLOW = { earth: '#7FB2FF', mars: '#FF9A6B', jupiter: '#F6C996', saturn: '#F3DEAA', neptune: '#7F9DFF', uranus: '#A6F0F4', venus: '#FFE3A2', mercury: '#DDD6CC' };

// Saturn's ring, as an even-odd band (outer ellipse minus inner).
const ring = (rx, ry, rx2, ry2) => `M${-rx},0a${rx},${ry} 0 1,0 ${2 * rx},0a${rx},${ry} 0 1,0 ${-2 * rx},0ZM${-rx2},0a${rx2},${ry2} 0 1,0 ${2 * rx2},0a${rx2},${ry2} 0 1,0 ${-2 * rx2},0Z`;

// Everything the planets and the sun share. Ids are prefixed "pn-".
export function defs() {
  return `<defs>
    <clipPath id="pn-unit"><circle r="1"/></clipPath>
    <clipPath id="pn-lower"><rect x="-3" y="0" width="6" height="3"/></clipPath>
    <radialGradient id="pn-shade" cx="0.82" cy="0.5" r="1.05" fx="0.86" fy="0.5">
      <stop offset="0" stop-color="#FFF8E6" stop-opacity="0.28"/>
      <stop offset="0.24" stop-color="#FFF8E6" stop-opacity="0"/>
      <stop offset="0.42" stop-color="#02040C" stop-opacity="0.18"/>
      <stop offset="0.55" stop-color="#02040C" stop-opacity="0.72"/>
      <stop offset="0.7" stop-color="#02040C" stop-opacity="0.9"/>
    </radialGradient>
    <radialGradient id="pn-sun" cx="0.45" cy="0.42" r="0.6">
      <stop offset="0" stop-color="#FFFBEA"/><stop offset="0.45" stop-color="#FFE69A"/>
      <stop offset="0.85" stop-color="#FFB547"/><stop offset="1" stop-color="#F08A24"/>
    </radialGradient>
    <radialGradient id="pn-corona" r="0.5">
      <stop offset="0.3" stop-color="#FFC56B" stop-opacity="0.55"/><stop offset="0.55" stop-color="#FF9F43" stop-opacity="0.16"/>
      <stop offset="1" stop-color="#FF9F43" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="pn-halo" r="0.5">
      <stop offset="0" stop-color="#FFB45A" stop-opacity="0.09"/><stop offset="1" stop-color="#FFB45A" stop-opacity="0"/>
    </radialGradient>
    ${TYPES.map(t => `<radialGradient id="pn-glow-${t}" r="0.5"><stop offset="0.5" stop-color="${GLOW[t]}" stop-opacity="0.6"/><stop offset="0.72" stop-color="${GLOW[t]}" stop-opacity="0.2"/><stop offset="1" stop-color="${GLOW[t]}" stop-opacity="0"/></radialGradient>`).join('')}
    <radialGradient id="pn-moon" cx="0.4" cy="0.35" r="0.65"><stop offset="0" stop-color="#F4F2EE"/><stop offset="1" stop-color="#9C978F"/></radialGradient>
    <linearGradient id="pn-g-earth" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4C8FE8"/><stop offset="1" stop-color="#1F4BA5"/></linearGradient>
    <linearGradient id="pn-g-mars" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E2814A"/><stop offset="1" stop-color="#A9452A"/></linearGradient>
    <linearGradient id="pn-g-neptune" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5E8FF0"/><stop offset="1" stop-color="#2944A8"/></linearGradient>
    <linearGradient id="pn-g-uranus" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#BDF0F2"/><stop offset="1" stop-color="#6CC3CF"/></linearGradient>
    <linearGradient id="pn-g-venus" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F7E3B0"/><stop offset="1" stop-color="#D4A55F"/></linearGradient>
    <linearGradient id="pn-g-mercury" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#C4BFB7"/><stop offset="1" stop-color="#7C766F"/></linearGradient>
    <linearGradient id="pn-g-ring" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#C9B07E"/><stop offset="0.5" stop-color="#F0DDB2"/><stop offset="1" stop-color="#B99C68"/></linearGradient>

    <g id="pn-earth">
      <circle r="1" fill="url(#pn-g-earth)"/>
      <g clip-path="url(#pn-unit)">
        <path d="M-0.62,-0.52C-0.3,-0.78 0.1,-0.62 0.06,-0.32C0.02,-0.06 -0.33,-0.02 -0.44,0.24C-0.54,0.46 -0.86,0.22 -0.82,-0.1Z" fill="#5E9C52"/>
        <path d="M-0.3,-0.45C-0.15,-0.55 0,-0.45 -0.05,-0.35C-0.12,-0.25 -0.28,-0.32 -0.3,-0.45Z" fill="#B59A62"/>
        <path d="M0.26,0.04C0.52,-0.12 0.82,0.04 0.76,0.36C0.7,0.62 0.4,0.76 0.26,0.56C0.15,0.4 0.1,0.2 0.26,0.04Z" fill="#6AA65A"/>
        <path d="M-0.2,0.55C-0.05,0.48 0.1,0.62 0,0.78C-0.12,0.86 -0.3,0.72 -0.2,0.55Z" fill="#5E9C52"/>
        <ellipse cx="0" cy="-0.98" rx="0.6" ry="0.2" fill="#F4F8FF"/>
        <ellipse cx="0" cy="0.99" rx="0.5" ry="0.16" fill="#F4F8FF"/>
        <path d="M-0.95,-0.12C-0.45,-0.3 0.15,-0.04 0.85,-0.26M-0.7,0.38C-0.2,0.25 0.3,0.48 0.9,0.3M-0.4,-0.7C0,-0.82 0.4,-0.66 0.7,-0.74" fill="none" stroke="#FFFFFF" stroke-width="0.09" stroke-linecap="round" opacity="0.55"/>
      </g>
      <circle r="1.03" fill="none" stroke="#9CC6FF" stroke-width="0.06" opacity="0.55"/>
    </g>
    <g id="pn-mars">
      <circle r="1" fill="url(#pn-g-mars)"/>
      <g clip-path="url(#pn-unit)">
        <path d="M-0.8,0.1C-0.5,-0.1 -0.2,0.15 0.1,0.05C0.4,-0.05 0.6,0.2 0.9,0.1L0.9,0.35C0.5,0.45 0.2,0.3 -0.1,0.4C-0.4,0.5 -0.6,0.3 -0.9,0.4Z" fill="#7E3418" opacity="0.45"/>
        <ellipse cx="-0.35" cy="-0.35" rx="0.22" ry="0.12" fill="#8B3A1B" opacity="0.4"/>
        <circle cx="0.4" cy="-0.2" r="0.08" fill="#6E2C14" opacity="0.5"/>
        <ellipse cx="0.05" cy="-0.95" rx="0.38" ry="0.13" fill="#FFF3EA"/>
      </g>
    </g>
    <g id="pn-jupiter">
      <circle r="1" fill="#D9B58C"/>
      <g clip-path="url(#pn-unit)">
        <rect x="-1" y="-0.78" width="2" height="0.16" fill="#B8875C"/>
        <rect x="-1" y="-0.46" width="2" height="0.22" fill="#EBD6B2"/>
        <path d="M-1,-0.2C-0.5,-0.26 0,-0.14 0.5,-0.22C0.7,-0.25 0.9,-0.2 1,-0.22L1,0.02C0.5,0.06 0,-0.04 -1,0.04Z" fill="#A87248"/>
        <rect x="-1" y="0.12" width="2" height="0.16" fill="#E6CBA2"/>
        <path d="M-1,0.38C-0.4,0.34 0.3,0.44 1,0.36L1,0.52C0.3,0.58 -0.4,0.48 -1,0.54Z" fill="#B98A5E"/>
        <rect x="-1" y="0.7" width="2" height="0.3" fill="#C9A57D"/>
        <ellipse cx="0.34" cy="0.3" rx="0.24" ry="0.13" fill="#E9C3A0"/>
        <ellipse cx="0.34" cy="0.3" rx="0.17" ry="0.085" fill="#C35A3B"/>
      </g>
    </g>
    <g id="pn-saturn">
      <g transform="rotate(-20)"><path d="${ring(2.15, 0.52, 1.32, 0.32)}" fill="url(#pn-g-ring)" fill-rule="evenodd" opacity="0.92"/>
        <ellipse rx="1.72" ry="0.415" fill="none" stroke="#6E5C40" stroke-width="0.06" opacity="0.6"/></g>
      <circle r="1" fill="#E4CC98"/>
      <g clip-path="url(#pn-unit)">
        <rect x="-1" y="-0.62" width="2" height="0.18" fill="#CDB07A"/>
        <rect x="-1" y="-0.16" width="2" height="0.12" fill="#D6BC88"/>
        <rect x="-1" y="0.3" width="2" height="0.2" fill="#C8A86F"/>
      </g>
      <g transform="rotate(-20)" clip-path="url(#pn-lower)"><path d="${ring(2.15, 0.52, 1.32, 0.32)}" fill="url(#pn-g-ring)" fill-rule="evenodd" opacity="0.92"/>
        <ellipse rx="1.72" ry="0.415" fill="none" stroke="#6E5C40" stroke-width="0.06" opacity="0.6"/></g>
    </g>
    <g id="pn-neptune">
      <circle r="1" fill="url(#pn-g-neptune)"/>
      <g clip-path="url(#pn-unit)">
        <path d="M-1,-0.3C-0.4,-0.38 0.4,-0.24 1,-0.34L1,-0.24C0.4,-0.14 -0.4,-0.28 -1,-0.2Z" fill="#8FB3FF" opacity="0.45"/>
        <path d="M-1,0.36C-0.3,0.3 0.4,0.44 1,0.34L1,0.42C0.4,0.52 -0.3,0.38 -1,0.44Z" fill="#8FB3FF" opacity="0.35"/>
        <ellipse cx="-0.28" cy="0.08" rx="0.2" ry="0.1" fill="#16246A" opacity="0.7"/>
        <path d="M-0.5,-0.05C-0.35,-0.1 -0.15,-0.08 -0.05,-0.02" fill="none" stroke="#E6EEFF" stroke-width="0.06" stroke-linecap="round" opacity="0.7"/>
      </g>
      <circle r="1.03" fill="none" stroke="#9DB8FF" stroke-width="0.05" opacity="0.45"/>
    </g>
    <g id="pn-uranus">
      <g transform="rotate(78)"><ellipse rx="1.6" ry="0.34" fill="none" stroke="#DDF4F6" stroke-width="0.05" opacity="0.5"/></g>
      <circle r="1" fill="url(#pn-g-uranus)"/>
      <g clip-path="url(#pn-unit)">
        <rect x="-0.32" y="-1" width="0.12" height="2" fill="#E0FAFB" opacity="0.35"/>
        <rect x="0.22" y="-1" width="0.08" height="2" fill="#5AB0BD" opacity="0.3"/>
      </g>
      <g transform="rotate(78)" clip-path="url(#pn-lower)"><ellipse rx="1.6" ry="0.34" fill="none" stroke="#DDF4F6" stroke-width="0.05" opacity="0.5"/></g>
    </g>
    <g id="pn-venus">
      <circle r="1" fill="url(#pn-g-venus)"/>
      <g clip-path="url(#pn-unit)" fill="none" stroke-linecap="round">
        <path d="M-0.9,-0.4C-0.4,-0.6 0.3,-0.2 0.9,-0.5" stroke="#FFF6DC" stroke-width="0.14" opacity="0.5"/>
        <path d="M-0.95,0.1C-0.3,-0.05 0.2,0.25 0.95,0.05" stroke="#E9C98A" stroke-width="0.16" opacity="0.6"/>
        <path d="M-0.8,0.55C-0.2,0.4 0.4,0.7 0.85,0.5" stroke="#FFF6DC" stroke-width="0.12" opacity="0.45"/>
      </g>
    </g>
    <g id="pn-mercury">
      <circle r="1" fill="url(#pn-g-mercury)"/>
      <g clip-path="url(#pn-unit)">
        <circle cx="-0.35" cy="-0.3" r="0.22" fill="#8C867E"/><circle cx="-0.38" cy="-0.33" r="0.17" fill="#9E988F"/>
        <circle cx="0.35" cy="0.25" r="0.16" fill="#8C867E"/><circle cx="0.33" cy="0.22" r="0.12" fill="#A39D94"/>
        <circle cx="0.05" cy="0.62" r="0.1" fill="#857F77"/>
        <circle cx="0.5" cy="-0.45" r="0.08" fill="#857F77"/>
        <circle cx="-0.62" cy="0.35" r="0.07" fill="#8C867E"/>
      </g>
    </g>
  </defs>`;
}

// A fixed sky of faint stars (seeded, so it is the same every time).
export function stars(size, count = 70) {
  let s = 1234567;
  const rnd = () => ((s = Math.imul(s, 1103515245) + 12345 >>> 0) / 4294967296);
  let out = '';
  for (let i = 0; i < count; i++) {
    const x = (rnd() * size).toFixed(1), y = (rnd() * size).toFixed(1);
    const r = (0.35 + rnd() * 0.75).toFixed(2), o = (0.25 + rnd() * 0.55).toFixed(2);
    const tw = i % 7 === 0 ? ` class="tw tw${i % 3}"` : '';
    out += `<circle cx="${x}" cy="${y}" r="${r}" fill="#E8ECF7" opacity="${o}"${tw}/>`;
  }
  return `<g class="stars" aria-hidden="true">${out}</g>`;
}

// The sun: you, at the centre.
export function sun(cx, cy, r, label) {
  return `<g class="sun" transform="translate(${cx} ${cy})">
    <circle r="${(r * 7).toFixed(1)}" fill="url(#pn-halo)"/>
    <circle r="${(r * 2.6).toFixed(1)}" fill="url(#pn-corona)" class="corona"/>
    <circle r="${r}" fill="url(#pn-sun)"/>
    <text y="4" text-anchor="middle" class="you">${label}</text>
  </g>`;
}

// Thin rings for the years known, tilted like Saturn's. The back half is
// drawn behind the planet, the front half over it.
function yearRings(type, R, n, front) {
  if (!n) return '';
  const start = type === 'saturn' ? 2.35 : 1.55;
  let out = '';
  for (let i = 0; i < n; i++) {
    const rx = start + 0.2 * i;
    out += `<ellipse class="yr-ring" rx="${rx.toFixed(2)}" ry="${(rx * 0.26).toFixed(3)}"/>`;
  }
  return `<g transform="scale(${R.toFixed(2)}) rotate(-20)"${front ? ' clip-path="url(#pn-lower)"' : ''} class="yr-rings">${out}</g>`;
}

// One planet at the origin, radius R. The caller moves it into place and
// turns the shade layer toward the sun.
// rings: years known (0–4) · glow: recent talks (0–1) · dim: far from the sun (0–0.5)
export function planetBody(type, R, { dim = 0, rings = 0, glow = 0 } = {}) {
  const r = R.toFixed(2);
  return `${glow > 0 ? `<circle class="glow" r="${(R * 1.6).toFixed(2)}" fill="url(#pn-glow-${type})" opacity="${glow}"/>` : ''}
    ${yearRings(type, R, rings, false)}
    <g transform="scale(${r})"><use href="#pn-${type}"/></g>
    <g class="shade"><circle r="${r}" fill="url(#pn-shade)"/></g>
    ${dim > 0 ? `<circle r="${r}" fill="#05070F" opacity="${dim.toFixed(2)}"/>` : ''}
    ${yearRings(type, R, rings, true)}`;
}

// Where moon k of n is at angle phi: a tilted circle around the planet.
// behind: on the far side and covered by the planet.
export function moonPos(R, phi) {
  const d = R * 1.45 + 2, a = -20 * Math.PI / 180;
  const x0 = d * Math.cos(phi), y0 = d * 0.34 * Math.sin(phi);
  const x = x0 * Math.cos(a) - y0 * Math.sin(a), y = x0 * Math.sin(a) + y0 * Math.cos(a);
  return { x, y, behind: Math.sin(phi) < 0 && Math.hypot(x, y) < R + 1 };
}
export const moonSize = R => Math.max(1.8, R * 0.17);
export const moonStart = (k, n) => (k / n) * 2 * Math.PI + 0.6;

// Moons for the open questions (up to 3); a follow-up whose day has come is gold.
export function moons(list, R) {
  if (!list.length) return '';
  return `<g class="moons">${list.slice(0, 3).map((m, k, all) => {
    const p = moonPos(R, moonStart(k, all.length));
    return `<circle class="moon${m.gold ? ' gold' : ''}" r="${moonSize(R).toFixed(2)}" cx="${p.x.toFixed(2)}" cy="${p.y.toFixed(2)}" data-k="${k}" data-n="${all.length}"${p.behind ? ' opacity="0"' : ''}/>`;
  }).join('')}</g>`;
}

// The farther out, the less sunlight: nothing inside "due", up to 0.5 far out.
export const dimFor = ratio => Math.min(0.5, Math.max(0, (ratio - 1) * 0.32));
