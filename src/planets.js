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
      <stop offset="0.42" stop-color="#0A1030" stop-opacity="0"/>
      <stop offset="0.52" stop-color="#0A1030" stop-opacity="0.3"/>
      <stop offset="0.62" stop-color="#0A1030" stop-opacity="0.6"/>
      <stop offset="0.76" stop-color="#0A1030" stop-opacity="0.78"/>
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
    <!-- Glossy, like Apple's emoji planets: smooth colour, soft shapes, a broad
         highlight toward the sun and a little bounce light on the shadow side. -->
    <radialGradient id="pn-limb" r="0.5">
      <stop offset="0.6" stop-color="#0A0F2A" stop-opacity="0"/>
      <stop offset="0.9" stop-color="#0A0F2A" stop-opacity="0.12"/>
      <stop offset="1" stop-color="#0A0F2A" stop-opacity="0.3"/>
    </radialGradient>
    <linearGradient id="pn-rim-warm" x1="0" y1="0.5" x2="1" y2="0.5">
      <stop offset="0.6" stop-color="#FFF6E4" stop-opacity="0"/><stop offset="1" stop-color="#FFF6E4" stop-opacity="0.6"/>
    </linearGradient>
    <linearGradient id="pn-rim-blue" x1="0" y1="0.5" x2="1" y2="0.5">
      <stop offset="0.55" stop-color="#CFE8FF" stop-opacity="0"/><stop offset="1" stop-color="#DDEEFF" stop-opacity="0.75"/>
    </linearGradient>
    <linearGradient id="pn-bounce" x1="1" y1="0.5" x2="0" y2="0.5">
      <stop offset="0.7" stop-color="#9DB6FF" stop-opacity="0"/><stop offset="1" stop-color="#9DB6FF" stop-opacity="0.16"/>
    </linearGradient>
    <radialGradient id="pn-spec" r="0.5"><stop offset="0" stop-color="#FFFFFF" stop-opacity="0.7"/><stop offset="0.45" stop-color="#FFFFFF" stop-opacity="0.22"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></radialGradient>
    ${[['cloud', '#FFFFFF', 0.95], ['ice', '#F6FBFF', 1], ['mars-dark', '#8C3214', 0.55], ['mars-cap', '#FFF7F2', 1], ['crater', '#857D73', 0.7],
       ['grs', '#D9603F', 1], ['grs-halo', '#FBE3C8', 0.9], ['storm', '#FFF8EE', 1], ['nep-spot', '#142266', 0.9], ['nep-cloud', '#F2F7FF', 0.95],
       ['ura-haze', '#FFFFFF', 0.45], ['mars-crater', '#9A3E1C', 0.6]]
      .map(([id, c, o]) => `<radialGradient id="pn-soft-${id}" r="0.5"><stop offset="0" stop-color="${c}" stop-opacity="${o}"/><stop offset="0.55" stop-color="${c}" stop-opacity="${(o * 0.85).toFixed(2)}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`).join('')}

    <radialGradient id="pn-g-earth" cx="0.4" cy="0.36" r="0.7"><stop offset="0" stop-color="#6CC2FF"/><stop offset="0.55" stop-color="#2F86EA"/><stop offset="1" stop-color="#1A4FB4"/></radialGradient>
    <linearGradient id="pn-land" x1="0" y1="0" x2="0.6" y2="1"><stop offset="0" stop-color="#9BE07A"/><stop offset="0.55" stop-color="#5DBA4F"/><stop offset="1" stop-color="#3D9142"/></linearGradient>
    <linearGradient id="pn-desert" x1="0" y1="0" x2="0.6" y2="1"><stop offset="0" stop-color="#F3DB9A"/><stop offset="1" stop-color="#D3AC66"/></linearGradient>
    <radialGradient id="pn-g-mars" cx="0.4" cy="0.36" r="0.7"><stop offset="0" stop-color="#FFB27A"/><stop offset="0.55" stop-color="#EC6E3E"/><stop offset="1" stop-color="#B2421F"/></radialGradient>
    <linearGradient id="pn-g-jupiter" x1="0.5" y1="0" x2="0.5" y2="1" gradientTransform="rotate(-10 0.5 0.5)">
      <stop offset="0" stop-color="#C79E78"/><stop offset="0.1" stop-color="#EBD3B1"/><stop offset="0.2" stop-color="#C98F60"/>
      <stop offset="0.3" stop-color="#F6E7CE"/><stop offset="0.4" stop-color="#C27F50"/><stop offset="0.48" stop-color="#F8EDDA"/>
      <stop offset="0.58" stop-color="#F0DDC0"/><stop offset="0.66" stop-color="#C48A5A"/><stop offset="0.76" stop-color="#EEDAB9"/>
      <stop offset="0.88" stop-color="#CFA77F"/><stop offset="1" stop-color="#B08B69"/>
    </linearGradient>
    <linearGradient id="pn-g-saturn" x1="0.5" y1="0" x2="0.5" y2="1" gradientTransform="rotate(-20 0.5 0.5)">
      <stop offset="0" stop-color="#D9B57A"/><stop offset="0.22" stop-color="#F8E4B6"/><stop offset="0.38" stop-color="#E8C58A"/>
      <stop offset="0.52" stop-color="#FAE8C0"/><stop offset="0.68" stop-color="#E2BE82"/><stop offset="0.84" stop-color="#F1D8A6"/><stop offset="1" stop-color="#C9A064"/>
    </linearGradient>
    <linearGradient id="pn-ring-b" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#E2C996"/><stop offset="0.5" stop-color="#FBEBC6"/><stop offset="1" stop-color="#D8BC87"/></linearGradient>
    <linearGradient id="pn-ring-a" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#D2B47E"/><stop offset="0.5" stop-color="#EFD9AE"/><stop offset="1" stop-color="#CCAD76"/></linearGradient>
    <radialGradient id="pn-g-neptune" cx="0.4" cy="0.36" r="0.7"><stop offset="0" stop-color="#7DB6FF"/><stop offset="0.55" stop-color="#3D72EE"/><stop offset="1" stop-color="#2140B0"/></radialGradient>
    <linearGradient id="pn-nep-bands" x1="0.5" y1="0" x2="0.5" y2="1">
      <stop offset="0.2" stop-color="#A9CBFF" stop-opacity="0"/><stop offset="0.3" stop-color="#A9CBFF" stop-opacity="0.4"/><stop offset="0.38" stop-color="#A9CBFF" stop-opacity="0"/>
      <stop offset="0.66" stop-color="#A9CBFF" stop-opacity="0"/><stop offset="0.72" stop-color="#A9CBFF" stop-opacity="0.3"/><stop offset="0.8" stop-color="#A9CBFF" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="pn-g-uranus" cx="0.4" cy="0.36" r="0.7"><stop offset="0" stop-color="#E6FCFC"/><stop offset="0.55" stop-color="#A5E6EB"/><stop offset="1" stop-color="#62B9C9"/></radialGradient>
    <radialGradient id="pn-g-venus" cx="0.4" cy="0.36" r="0.7"><stop offset="0" stop-color="#FFF4D2"/><stop offset="0.55" stop-color="#F5CF86"/><stop offset="1" stop-color="#CF9550"/></radialGradient>
    <linearGradient id="pn-ven-bands" x1="0.5" y1="0" x2="0.5" y2="1" gradientTransform="rotate(-14 0.5 0.5)">
      <stop offset="0.15" stop-color="#FFFFFF" stop-opacity="0"/><stop offset="0.25" stop-color="#FFFFFF" stop-opacity="0.35"/><stop offset="0.35" stop-color="#FFFFFF" stop-opacity="0"/>
      <stop offset="0.45" stop-color="#C98E45" stop-opacity="0"/><stop offset="0.53" stop-color="#C98E45" stop-opacity="0.35"/><stop offset="0.62" stop-color="#C98E45" stop-opacity="0"/>
      <stop offset="0.7" stop-color="#FFFFFF" stop-opacity="0"/><stop offset="0.78" stop-color="#FFFFFF" stop-opacity="0.3"/><stop offset="0.86" stop-color="#FFFFFF" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="pn-g-mercury" cx="0.4" cy="0.36" r="0.7"><stop offset="0" stop-color="#ECE7E0"/><stop offset="0.55" stop-color="#BDB5AB"/><stop offset="1" stop-color="#857E75"/></radialGradient>

    <g id="pn-earth">
      <circle r="1" fill="url(#pn-g-earth)"/>
      <g clip-path="url(#pn-unit)">
        <path d="M-0.15,-0.62C0.05,-0.7 0.32,-0.62 0.42,-0.48C0.55,-0.32 0.45,-0.2 0.3,-0.16C0.38,-0.02 0.46,0.12 0.38,0.3C0.3,0.5 0.18,0.62 0.08,0.58C0.02,0.45 0.06,0.3 -0.02,0.16C-0.12,0.04 -0.26,0.02 -0.3,-0.12C-0.36,-0.3 -0.3,-0.52 -0.15,-0.62Z" fill="url(#pn-land)"/>
        <path d="M0.06,0.03C0.18,-0.03 0.31,0.03 0.33,0.14C0.31,0.25 0.2,0.28 0.11,0.23C0.03,0.17 0.01,0.08 0.06,0.03Z" fill="url(#pn-desert)"/>
        <path d="M-0.92,-0.3C-0.78,-0.42 -0.6,-0.36 -0.58,-0.2C-0.56,-0.06 -0.66,0.04 -0.62,0.18C-0.58,0.32 -0.68,0.5 -0.8,0.56C-0.9,0.5 -0.98,0.2 -0.98,-0.05Z" fill="url(#pn-land)"/>
        <path d="M0.62,-0.28C0.76,-0.34 0.9,-0.22 0.94,-0.05C0.96,0.1 0.86,0.16 0.76,0.1C0.66,0.04 0.6,-0.12 0.62,-0.28Z" fill="url(#pn-land)"/>
        <ellipse cx="0" cy="-1" rx="0.8" ry="0.3" fill="url(#pn-soft-ice)"/>
        <ellipse cx="0" cy="1.02" rx="0.7" ry="0.26" fill="url(#pn-soft-ice)"/>
        <ellipse cx="-0.3" cy="-0.1" rx="0.5" ry="0.1" transform="rotate(-8 -0.3 -0.1)" fill="url(#pn-soft-cloud)" fill-opacity="0.8"/>
        <ellipse cx="0.42" cy="-0.16" rx="0.36" ry="0.08" transform="rotate(6 0.42 -0.16)" fill="url(#pn-soft-cloud)" fill-opacity="0.75"/>
        <ellipse cx="0.05" cy="0.42" rx="0.55" ry="0.09" transform="rotate(-5 0.05 0.42)" fill="url(#pn-soft-cloud)" fill-opacity="0.7"/>
        <ellipse cx="-0.05" cy="-0.68" rx="0.45" ry="0.08" fill="url(#pn-soft-cloud)" fill-opacity="0.6"/>
        <ellipse cx="0.58" cy="-0.44" rx="0.13" ry="0.11" fill="url(#pn-soft-cloud)" fill-opacity="0.85"/>
      </g>
    </g>
    <g id="pn-mars">
      <circle r="1" fill="url(#pn-g-mars)"/>
      <g clip-path="url(#pn-unit)">
        <ellipse cx="0.3" cy="-0.2" rx="0.34" ry="0.42" transform="rotate(15 0.3 -0.2)" fill="url(#pn-soft-mars-dark)"/>
        <ellipse cx="-0.45" cy="-0.25" rx="0.2" ry="0.14" fill="url(#pn-soft-mars-dark)" fill-opacity="0.7"/>
        <ellipse cx="-0.05" cy="0.45" rx="0.8" ry="0.16" transform="rotate(-6 -0.05 0.45)" fill="url(#pn-soft-mars-dark)" fill-opacity="0.6"/>
        <ellipse cx="-0.42" cy="0.14" rx="0.3" ry="0.035" transform="rotate(-28 -0.42 0.14)" fill="url(#pn-soft-mars-dark)"/>
        <circle cx="-0.36" cy="-0.58" r="0.09" fill="url(#pn-soft-mars-crater)"/><circle cx="0.62" cy="0.36" r="0.07" fill="url(#pn-soft-mars-crater)"/>
        <circle cx="-0.1" cy="0.68" r="0.06" fill="url(#pn-soft-mars-crater)"/>
        <ellipse cx="0.03" cy="-0.97" rx="0.52" ry="0.2" fill="url(#pn-soft-mars-cap)"/>
      </g>
    </g>
    <g id="pn-jupiter">
      <circle r="1" fill="url(#pn-g-jupiter)"/>
      <g clip-path="url(#pn-unit)">
        <ellipse cx="0.32" cy="0.34" rx="0.32" ry="0.18" transform="rotate(-10 0.32 0.34)" fill="url(#pn-soft-grs-halo)"/>
        <ellipse cx="0.32" cy="0.34" rx="0.21" ry="0.11" transform="rotate(-10 0.32 0.34)" fill="url(#pn-soft-grs)"/>
        <ellipse cx="-0.4" cy="0.56" rx="0.09" ry="0.05" transform="rotate(-10 -0.4 0.56)" fill="url(#pn-soft-storm)"/>
        <ellipse cx="-0.12" cy="0.6" rx="0.07" ry="0.04" transform="rotate(-10 -0.12 0.6)" fill="url(#pn-soft-storm)"/>
        <ellipse cx="-0.5" cy="-0.36" rx="0.08" ry="0.04" transform="rotate(-10 -0.5 -0.36)" fill="url(#pn-soft-storm)" fill-opacity="0.8"/>
      </g>
    </g>
    <g id="pn-saturn">
      <g transform="rotate(-20)">
        <path d="${ring(1.86, 0.446, 1.3, 0.312)}" fill="url(#pn-ring-b)" fill-rule="evenodd"/>
        <path d="${ring(2.28, 0.547, 1.95, 0.468)}" fill="url(#pn-ring-a)" fill-rule="evenodd" fill-opacity="0.9"/>
      </g>
      <circle r="1" fill="url(#pn-g-saturn)"/>
      <g transform="rotate(-20)" clip-path="url(#pn-lower)">
        <path d="${ring(1.86, 0.446, 1.3, 0.312)}" fill="url(#pn-ring-b)" fill-rule="evenodd"/>
        <path d="${ring(2.28, 0.547, 1.95, 0.468)}" fill="url(#pn-ring-a)" fill-rule="evenodd" fill-opacity="0.9"/>
      </g>
    </g>
    <g id="pn-neptune">
      <circle r="1" fill="url(#pn-g-neptune)"/>
      <g clip-path="url(#pn-unit)">
        <rect x="-1" y="-1" width="2" height="2" fill="url(#pn-nep-bands)"/>
        <ellipse cx="-0.26" cy="0.1" rx="0.2" ry="0.1" fill="url(#pn-soft-nep-spot)"/>
        <ellipse cx="-0.24" cy="-0.04" rx="0.18" ry="0.04" fill="url(#pn-soft-nep-cloud)"/>
        <ellipse cx="0.45" cy="-0.52" rx="0.24" ry="0.04" fill="url(#pn-soft-nep-cloud)" fill-opacity="0.8"/>
      </g>
    </g>
    <g id="pn-uranus">
      <g transform="rotate(78)"><ellipse rx="1.62" ry="0.34" fill="none" stroke="#E6F8FA" stroke-width="0.05" stroke-opacity="0.55"/></g>
      <circle r="1" fill="url(#pn-g-uranus)"/>
      <g clip-path="url(#pn-unit)">
        <circle cx="-0.36" cy="-0.14" r="0.62" fill="url(#pn-soft-ura-haze)"/>
      </g>
      <g transform="rotate(78)" clip-path="url(#pn-lower)"><ellipse rx="1.62" ry="0.34" fill="none" stroke="#E6F8FA" stroke-width="0.05" stroke-opacity="0.55"/></g>
    </g>
    <g id="pn-venus">
      <circle r="1" fill="url(#pn-g-venus)"/>
      <g clip-path="url(#pn-unit)"><rect x="-1" y="-1" width="2" height="2" fill="url(#pn-ven-bands)"/></g>
    </g>
    <g id="pn-mercury">
      <circle r="1" fill="url(#pn-g-mercury)"/>
      <g clip-path="url(#pn-unit)">
        <circle cx="-0.34" cy="-0.36" r="0.22" fill="url(#pn-soft-crater)"/><circle cx="0.4" cy="0.2" r="0.16" fill="url(#pn-soft-crater)"/>
        <circle cx="0.05" cy="0.6" r="0.12" fill="url(#pn-soft-crater)"/><circle cx="0.5" cy="-0.45" r="0.09" fill="url(#pn-soft-crater)"/>
        <circle cx="-0.64" cy="0.34" r="0.09" fill="url(#pn-soft-crater)"/><circle cx="-0.1" cy="-0.02" r="0.07" fill="url(#pn-soft-crater)"/>
      </g>
    </g>
  </defs>`;
}

// A fixed sky of faint stars (seeded, so it is the same every time), as its
// own layer behind the orbit: the planets move every frame, the stars never
// need drawing again. Eight of them twinkle: each a dot of its own, a few
// pixels big. (Whole see-through layers of twinkling stars, each far larger
// than the screen, cost more to blend than everything else together.)
// pad: also cover this much around the square (for a sky you can pan over),
// at the same density.
export function stars(size, count = 70, pad = 0) {
  let s = 1234567;
  const rnd = () => ((s = Math.imul(s, 1103515245) + 12345 >>> 0) / 4294967296);
  const span = size + 2 * pad;
  count = Math.round(count * (span / size) ** 2);
  // Hundreds of separate circles are slow for the browser to handle every
  // frame, so stars of about the same brightness are one path.
  const BRIGHT = [0.3, 0.45, 0.6, 0.75];
  const paths = BRIGHT.map(() => '');
  let dots = '', n = 0;
  for (let i = 0; i < count; i++) {
    const x = rnd() * span - pad, y = rnd() * span - pad;
    const r = 0.35 + rnd() * 0.75, o = 0.25 + rnd() * 0.55;
    const pc = v => (v / size * 100).toFixed(1) + '%';
    if (n < 8 && r > 0.7 && x > 0 && x < size && y > -size * 0.2 && y < size * 1.1) {
      dots += `<svg class="tw tw${n++ % 3}" width="4" height="4" viewBox="-2 -2 4 4" data-x="${pc(x)}" data-y="${pc(y)}"><circle r="${(r * 0.9).toFixed(2)}" fill="#E8ECF7"/></svg>`;
      continue;
    }
    paths[Math.min(3, Math.floor((o - 0.25) / 0.1375))] += `M${(x - r).toFixed(1)} ${y.toFixed(1)}a${r.toFixed(2)} ${r.toFixed(2)} 0 1 0 ${(2 * r).toFixed(2)} 0a${r.toFixed(2)} ${r.toFixed(2)} 0 1 0 ${(-2 * r).toFixed(2)} 0`;
  }
  return `<div class="stars" aria-hidden="true"><svg class="sky-map" viewBox="0 0 ${size} ${size}" fill="#E8ECF7">${paths.map((d, b) => d ? `<path d="${d}" fill-opacity="${BRIGHT[b]}"/>` : '').join('')}</svg>${dots}</div>`;
}

// The sun: you, at the centre.
export function sun(cx, cy, r, label) {
  return `<g class="sun" transform="translate(${cx} ${cy})">
    <circle r="${(r * 7).toFixed(1)}" fill="url(#pn-halo)" class="halo"/>
    <circle r="${(r * 2.6).toFixed(1)}" fill="url(#pn-corona)" class="corona"/>
    <circle r="${r}" fill="url(#pn-sun)"/>
    <text y="4" text-anchor="middle" class="you">${label}</text>
  </g>`;
}

// The sun for the orbit, as three layers (sky.js places and sizes them):
// the wide halo, the corona (which breathes by a CSS animation of its layer,
// so the GPU does it), and the disc. Halo and corona are soft glows: they
// are drawn once and only ever scaled by the GPU (a sharp redraw at every
// zoom would make the halo layer huge and gain nothing). "You" is text over it.
export function sunLayers(r, label) {
  const part = (E, body, soft = false) => `<svg class="sun-part"${soft ? ' data-soft="1"' : ''} data-e="${E}" viewBox="${-E} ${-E} ${2 * E} ${2 * E}" aria-hidden="true" focusable="false">${body}</svg>`;
  const H = +(r * 7).toFixed(1), K = +(r * 2.6).toFixed(1);
  return `<div class="sun" aria-hidden="true">
    ${part(H, `<circle r="${H}" fill="url(#pn-halo)" class="halo"/>`, true)}
    <div class="sun-corona">${part(K, `<circle r="${K}" fill="url(#pn-corona)" class="corona"/>`, true)}</div>
    ${part(r + 1, `<circle r="${r}" fill="url(#pn-sun)"/>`)}
    <span class="you">${label}</span>
  </div>`;
}

// One planet at the origin, radius R. The caller moves it into place and
// turns the shade layer toward the sun.
// glow: recent talks (0–1) · dim: far from the sun (0–0.5)
// The rim of atmosphere each kind has on its sunlit edge (Mercury has none).
const RIM = { earth: 'blue', neptune: 'blue', uranus: 'blue', venus: 'warm', jupiter: 'warm', saturn: 'warm', mars: 'warm' };

// glow: recent talks (0–1) · dim: far from the sun (0–0.5)
// Light layers sit in .shade, which is turned toward the sun: a broad glossy
// highlight on the near side, a soft bounce light along the far edge.
export function planetBody(type, R, { dim = 0, glow = 0 } = {}) {
  const r = R.toFixed(2), k = n => (R * n).toFixed(2);
  const rim = RIM[type] ? `<circle r="${k(0.97)}" fill="none" stroke="url(#pn-rim-${RIM[type]})" stroke-width="${k(0.07)}"/>` : '';
  return `${glow > 0 ? `<circle class="glow" r="${k(1.6)}" fill="url(#pn-glow-${type})" fill-opacity="${glow}"/>` : ''}
    <g transform="scale(${r})"><use href="#pn-${type}"/></g>
    <circle r="${r}" fill="url(#pn-limb)"/>
    <g class="shade"><circle r="${r}" fill="url(#pn-shade)"/>
      <circle r="${k(0.95)}" fill="none" stroke="url(#pn-bounce)" stroke-width="${k(0.09)}"/>
      <ellipse cx="${k(0.34)}" cy="${k(-0.08)}" rx="${k(0.5)}" ry="${k(0.36)}" fill="url(#pn-spec)" fill-opacity="0.55"/>
      <ellipse cx="${k(0.46)}" cy="${k(-0.06)}" rx="${k(0.16)}" ry="${k(0.1)}" fill="url(#pn-spec)" fill-opacity="0.7"/>
      ${rim}</g>
    ${dim > 0 ? `<circle r="${r}" fill="#05070F" fill-opacity="${dim.toFixed(2)}"/>` : ''}`;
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
    return `<circle class="moon${m.gold ? ' gold' : ''}" r="${moonSize(R).toFixed(2)}" cx="${p.x.toFixed(2)}" cy="${p.y.toFixed(2)}" data-k="${k}" data-n="${all.length}"${p.behind ? ' visibility="hidden"' : ''}/>`;
  }).join('')}</g>`;
}

// The page's big planet keeps its moons as small layers of their own over
// it (sky.js moves them), so the planet itself is drawn once, not every frame.
// k: screen px per unit of the planet's drawing.
export function moonLayers(list, R, k) {
  if (!list.length) return '';
  const s = moonSize(R), e = s + 0.8, w = +(2 * e * k).toFixed(1);
  return `<span class="hero-moons" aria-hidden="true">${list.slice(0, 3).map((m, i, all) =>
    `<svg class="hmoon" width="${w}" height="${w}" viewBox="${-e} ${-e} ${2 * e} ${2 * e}" data-k="${i}" data-n="${all.length}" data-px="${k}" data-half="${w / 2}"><circle class="moon${m.gold ? ' gold' : ''}" r="${s.toFixed(2)}"/></svg>`).join('')}</span>`;
}

// The sky by the clock: dawn 5–8, day 8–17, dusk 17–21, night otherwise.
export const skyPhase = hour => (hour >= 5 && hour < 8 ? 'dawn' : hour >= 8 && hour < 17 ? 'day' : hour >= 17 && hour < 21 ? 'dusk' : 'night');

// The farther out, the less sunlight: nothing inside "due", up to 0.5 far out.
export const dimFor = ratio => Math.min(0.5, Math.max(0, (ratio - 1) * 0.32));
