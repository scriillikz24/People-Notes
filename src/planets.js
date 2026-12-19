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

// ---------- drawing helpers (unit circle: radius 1) ----------

const f2 = n => n.toFixed(3);
// A band across a planet with wavy edges (turbulent cloud belts).
function wavyBand(y0, y1, amp, waves, phase, fill, opacity = 1) {
  const N = 28, top = [], bot = [];
  for (let i = 0; i <= N; i++) {
    const x = -1.05 + 2.1 * i / N;
    top.push(`${f2(x)},${f2(y0 + amp * Math.sin(x * waves + phase))}`);
    bot.push(`${f2(x)},${f2(y1 + amp * 0.8 * Math.sin(x * waves * 1.3 + phase + 1.7))}`);
  }
  return `<path d="M${top.join('L')}L${bot.reverse().join('L')}Z" fill="${fill}" opacity="${opacity}"/>`;
}
// A crater: dark floor, a lit rim toward the upper left, a soft shadow inside.
function crater(cx, cy, r, floor = '#6E675F', rim = '#E2DAD0') {
  return `<circle cx="${f2(cx)}" cy="${f2(cy)}" r="${f2(r)}" fill="${floor}" opacity="0.55"/>
    <circle cx="${f2(cx + r * 0.18)}" cy="${f2(cy + r * 0.18)}" r="${f2(r * 0.78)}" fill="#000" opacity="0.12"/>
    <path d="M${f2(cx - r)},${f2(cy)}A${f2(r)},${f2(r)} 0 0,1 ${f2(cx)},${f2(cy - r)}" fill="none" stroke="${rim}" stroke-width="${f2(r * 0.28)}" stroke-linecap="round" opacity="0.5"/>`;
}
// A soft cloud streak: a wide faint stroke under a thin brighter one.
function cloud(d, w = 0.12, o = 0.55, color = '#FFFFFF') {
  return `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" opacity="${(o * 0.4).toFixed(2)}"/>
    <path d="${d}" fill="none" stroke="${color}" stroke-width="${(w * 0.4).toFixed(3)}" stroke-linecap="round" opacity="${o}"/>`;
}
const grain = (o = 0.5) => `<image href="img/grain.png" x="-1" y="-1" width="2" height="2" preserveAspectRatio="none" opacity="${o}"/>`;

// Everything the planets and the sun share. Ids are prefixed "pn-".
export function defs() {
  return `<defs>
    <clipPath id="pn-unit"><circle r="1"/></clipPath>
    <clipPath id="pn-lower"><rect x="-3" y="0" width="6" height="3"/></clipPath>
    <radialGradient id="pn-shade" cx="0.82" cy="0.5" r="1.05" fx="0.86" fy="0.5">
      <stop offset="0" stop-color="#FFF8E6" stop-opacity="0.28"/>
      <stop offset="0.24" stop-color="#FFF8E6" stop-opacity="0"/>
      <stop offset="0.4" stop-color="#02040C" stop-opacity="0.12"/>
      <stop offset="0.49" stop-color="#02040C" stop-opacity="0.45"/>
      <stop offset="0.58" stop-color="#02040C" stop-opacity="0.78"/>
      <stop offset="0.72" stop-color="#02040C" stop-opacity="0.92"/>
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
    <!-- Depth for every planet: darker toward the edge, a bright rim of
         atmosphere on the sunlit side, a glint on oceans and clouds. -->
    <radialGradient id="pn-limb" r="0.5">
      <stop offset="0.55" stop-color="#03050E" stop-opacity="0"/>
      <stop offset="0.85" stop-color="#03050E" stop-opacity="0.16"/>
      <stop offset="1" stop-color="#03050E" stop-opacity="0.42"/>
    </radialGradient>
    <linearGradient id="pn-rim-warm" x1="0" y1="0.5" x2="1" y2="0.5">
      <stop offset="0.55" stop-color="#FFF3DC" stop-opacity="0"/><stop offset="1" stop-color="#FFF3DC" stop-opacity="0.75"/>
    </linearGradient>
    <linearGradient id="pn-rim-blue" x1="0" y1="0.5" x2="1" y2="0.5">
      <stop offset="0.5" stop-color="#BFE0FF" stop-opacity="0"/><stop offset="1" stop-color="#CFE8FF" stop-opacity="0.9"/>
    </linearGradient>
    <radialGradient id="pn-spec" r="0.5"><stop offset="0" stop-color="#FFFFFF" stop-opacity="0.38"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></radialGradient>

    <radialGradient id="pn-g-earth" cx="0.42" cy="0.4" r="0.66"><stop offset="0" stop-color="#4F98EE"/><stop offset="0.7" stop-color="#2459B8"/><stop offset="1" stop-color="#173A82"/></radialGradient>
    <linearGradient id="pn-land" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#78B463"/><stop offset="0.6" stop-color="#4E8A44"/><stop offset="1" stop-color="#3B6E37"/></linearGradient>
    <linearGradient id="pn-desert" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#DEC586"/><stop offset="1" stop-color="#B58C55"/></linearGradient>
    <radialGradient id="pn-g-mars" cx="0.42" cy="0.38" r="0.68"><stop offset="0" stop-color="#F29C63"/><stop offset="0.65" stop-color="#C55A30"/><stop offset="1" stop-color="#8A381D"/></radialGradient>
    <linearGradient id="pn-g-jupiter" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#A89277"/><stop offset="0.25" stop-color="#E7D2B0"/><stop offset="0.75" stop-color="#E3CCA6"/><stop offset="1" stop-color="#A08A70"/></linearGradient>
    <radialGradient id="pn-grs" cx="0.45" cy="0.45" r="0.6"><stop offset="0" stop-color="#E07B52"/><stop offset="0.7" stop-color="#BE5638"/><stop offset="1" stop-color="#A8492F"/></radialGradient>
    <linearGradient id="pn-g-saturn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#B9AE95"/><stop offset="0.3" stop-color="#EBD7A6"/><stop offset="1" stop-color="#D7BC86"/></linearGradient>
    <linearGradient id="pn-ring-b" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#D8BF8C"/><stop offset="0.5" stop-color="#F4E3BA"/><stop offset="1" stop-color="#CDB27E"/></linearGradient>
    <radialGradient id="pn-g-neptune" cx="0.42" cy="0.38" r="0.68"><stop offset="0" stop-color="#6A9BF6"/><stop offset="0.65" stop-color="#3155C6"/><stop offset="1" stop-color="#1C2C80"/></radialGradient>
    <radialGradient id="pn-g-uranus" cx="0.42" cy="0.38" r="0.68"><stop offset="0" stop-color="#D5F8F8"/><stop offset="0.6" stop-color="#97D9DF"/><stop offset="1" stop-color="#5EAEBF"/></radialGradient>
    <radialGradient id="pn-g-venus" cx="0.42" cy="0.38" r="0.68"><stop offset="0" stop-color="#FBEDC4"/><stop offset="0.6" stop-color="#E7C584"/><stop offset="1" stop-color="#B98A4C"/></radialGradient>
    <radialGradient id="pn-g-mercury" cx="0.42" cy="0.38" r="0.68"><stop offset="0" stop-color="#C9C1B5"/><stop offset="0.6" stop-color="#958C81"/><stop offset="1" stop-color="#635C55"/></radialGradient>

    <g id="pn-earth">
      <circle r="1" fill="url(#pn-g-earth)"/>
      <g clip-path="url(#pn-unit)">
        <g fill="none" stroke="#7DC0F5" stroke-width="0.1" opacity="0.35" stroke-linejoin="round">
          <path d="M-0.15,-0.62C0.05,-0.7 0.32,-0.62 0.42,-0.48C0.55,-0.32 0.45,-0.2 0.3,-0.16C0.38,-0.02 0.46,0.12 0.38,0.3C0.3,0.5 0.18,0.62 0.08,0.58C0.02,0.45 0.06,0.3 -0.02,0.16C-0.12,0.04 -0.26,0.02 -0.3,-0.12C-0.36,-0.3 -0.3,-0.52 -0.15,-0.62Z"/>
          <path d="M-0.92,-0.3C-0.78,-0.42 -0.6,-0.36 -0.58,-0.2C-0.56,-0.06 -0.66,0.04 -0.62,0.18C-0.58,0.32 -0.68,0.5 -0.8,0.56C-0.9,0.5 -0.98,0.2 -0.98,-0.05Z"/>
        </g>
        <path d="M-0.15,-0.62C0.05,-0.7 0.32,-0.62 0.42,-0.48C0.55,-0.32 0.45,-0.2 0.3,-0.16C0.38,-0.02 0.46,0.12 0.38,0.3C0.3,0.5 0.18,0.62 0.08,0.58C0.02,0.45 0.06,0.3 -0.02,0.16C-0.12,0.04 -0.26,0.02 -0.3,-0.12C-0.36,-0.3 -0.3,-0.52 -0.15,-0.62Z" fill="url(#pn-land)"/>
        <path d="M0.05,0.02C0.18,-0.04 0.32,0.02 0.34,0.14C0.32,0.26 0.2,0.3 0.1,0.24C0.02,0.18 0,0.08 0.05,0.02Z" fill="url(#pn-desert)"/>
        <path d="M-0.12,-0.48C0,-0.55 0.16,-0.5 0.2,-0.4C0.14,-0.32 -0.02,-0.34 -0.12,-0.48Z" fill="#3A6A35" opacity="0.7"/>
        <path d="M-0.92,-0.3C-0.78,-0.42 -0.6,-0.36 -0.58,-0.2C-0.56,-0.06 -0.66,0.04 -0.62,0.18C-0.58,0.32 -0.68,0.5 -0.8,0.56C-0.9,0.5 -0.98,0.2 -0.98,-0.05Z" fill="url(#pn-land)"/>
        <path d="M-0.84,-0.12C-0.74,-0.16 -0.68,-0.06 -0.72,0.04C-0.78,0.08 -0.86,0.02 -0.84,-0.12Z" fill="url(#pn-desert)" opacity="0.85"/>
        <path d="M0.62,-0.28C0.76,-0.34 0.9,-0.22 0.94,-0.05C0.96,0.1 0.86,0.16 0.76,0.1C0.66,0.04 0.6,-0.12 0.62,-0.28Z" fill="url(#pn-land)"/>
        <ellipse cx="0.58" cy="0.46" rx="0.09" ry="0.05" fill="#5E9A50"/><ellipse cx="0.7" cy="0.55" rx="0.05" ry="0.03" fill="#5E9A50"/>
        <ellipse cx="-0.42" cy="0.72" rx="0.08" ry="0.04" fill="#5E9A50"/>
        <ellipse cx="0" cy="-1" rx="0.78" ry="0.3" fill="#F1F7FF" opacity="0.35"/><ellipse cx="0" cy="-1" rx="0.62" ry="0.22" fill="#F4F9FF" opacity="0.95"/>
        <ellipse cx="0" cy="1.01" rx="0.68" ry="0.26" fill="#F1F7FF" opacity="0.35"/><ellipse cx="0" cy="1.01" rx="0.52" ry="0.18" fill="#F4F9FF" opacity="0.95"/>
        ${cloud('M-0.95,-0.05C-0.6,-0.2 -0.2,0.05 0.2,-0.08C0.5,-0.18 0.75,-0.05 0.98,-0.12', 0.14, 0.6)}
        ${cloud('M-0.85,0.42C-0.45,0.32 -0.05,0.52 0.35,0.4C0.6,0.33 0.8,0.45 0.95,0.38', 0.12, 0.5)}
        ${cloud('M-0.7,-0.66C-0.35,-0.76 0.05,-0.62 0.45,-0.72C0.6,-0.76 0.72,-0.7 0.82,-0.66', 0.1, 0.45)}
        ${cloud('M-0.3,0.16C-0.15,0.1 0,0.2 0.15,0.14', 0.08, 0.4)}
        <path d="M0.62,-0.42a0.06,0.06 0 1,1 -0.07,-0.06a0.11,0.11 0 1,1 0.13,0.12a0.16,0.16 0 0,1 -0.2,-0.1" fill="none" stroke="#FFFFFF" stroke-width="0.035" stroke-linecap="round" opacity="0.75"/>
      </g>
    </g>
    <g id="pn-mars">
      <circle r="1" fill="url(#pn-g-mars)"/>
      <g clip-path="url(#pn-unit)">
        <path d="M0.12,-0.58C0.34,-0.64 0.58,-0.48 0.52,-0.26C0.47,-0.1 0.64,0.04 0.52,0.18C0.4,0.3 0.24,0.16 0.19,-0.02C0.13,-0.2 -0.02,-0.46 0.12,-0.58Z" fill="#6E2C14" opacity="0.42"/>
        <path d="M-0.62,-0.32C-0.48,-0.4 -0.34,-0.3 -0.38,-0.18C-0.44,-0.08 -0.6,-0.14 -0.62,-0.32Z" fill="#7A3218" opacity="0.3"/>
        ${wavyBand(0.3, 0.55, 0.06, 5, 0.4, '#7A3218', 0.32)}
        <path d="M-0.74,0.3C-0.56,0.2 -0.4,0.14 -0.12,-0.04" fill="none" stroke="#5A220E" stroke-width="0.05" stroke-linecap="round" opacity="0.6"/>
        <path d="M-0.75,0.26C-0.57,0.16 -0.41,0.1 -0.13,-0.08" fill="none" stroke="#F7B48A" stroke-width="0.02" stroke-linecap="round" opacity="0.45"/>
        ${crater(-0.36, -0.58, 0.07, '#8C3B1C', '#F6B08A')}${crater(0.64, 0.36, 0.06, '#8C3B1C', '#F6B08A')}
        ${crater(-0.12, 0.66, 0.05, '#8C3B1C', '#F6B08A')}${crater(0.36, -0.76, 0.04, '#8C3B1C', '#F6B08A')}
        <ellipse cx="0.04" cy="-0.97" rx="0.5" ry="0.2" fill="#FFE9DC" opacity="0.4"/>
        <ellipse cx="0.04" cy="-0.97" rx="0.36" ry="0.13" fill="#FFF6F0"/>
        ${grain(0.9)}
      </g>
    </g>
    <g id="pn-jupiter">
      <circle r="1" fill="url(#pn-g-jupiter)"/>
      <g clip-path="url(#pn-unit)">
        ${wavyBand(-0.7, -0.62, 0.015, 9, 0.2, '#9C7552', 0.8)}
        ${wavyBand(-0.52, -0.4, 0.025, 7, 1.1, '#B98A5E')}
        ${wavyBand(-0.3, -0.08, 0.035, 8, 2.0, '#9E623A')}
        ${wavyBand(-0.06, 0.1, 0.02, 6, 0.7, '#F4E8D2', 0.85)}
        ${wavyBand(0.12, 0.3, 0.035, 8, 2.6, '#A86C42')}
        ${wavyBand(0.42, 0.5, 0.02, 7, 1.4, '#B98C62')}
        ${wavyBand(0.64, 0.7, 0.015, 9, 3.0, '#A0815F', 0.8)}
        <g fill="none" stroke="#7E4B2C" stroke-width="0.025" stroke-linecap="round" opacity="0.55">
          <path d="M-0.6,-0.06C-0.55,0.02 -0.48,0.04 -0.42,0.08"/><path d="M-0.1,-0.07C-0.04,0.01 0.04,0.03 0.1,0.07"/><path d="M0.5,-0.06C0.56,0.01 0.62,0.03 0.7,0.06"/>
        </g>
        <ellipse cx="0.32" cy="0.38" rx="0.27" ry="0.15" fill="#F4DCC0" opacity="0.85"/>
        <ellipse cx="0.32" cy="0.38" rx="0.2" ry="0.1" fill="url(#pn-grs)"/>
        <ellipse cx="0.31" cy="0.375" rx="0.11" ry="0.05" fill="none" stroke="#F0A27E" stroke-width="0.025" opacity="0.7"/>
        <ellipse cx="-0.38" cy="0.52" rx="0.07" ry="0.035" fill="#FFF6E8" opacity="0.9"/>
        <ellipse cx="-0.12" cy="0.55" rx="0.05" ry="0.025" fill="#FFF6E8" opacity="0.85"/>
        <ellipse cx="-0.55" cy="-0.45" rx="0.06" ry="0.03" fill="#FFF6E8" opacity="0.7"/>
      </g>
    </g>
    <g id="pn-saturn">
      <g transform="rotate(-20)" opacity="0.95">
        <path d="${ring(1.5, 0.36, 1.24, 0.298)}" fill="#BBA27A" fill-rule="evenodd" opacity="0.4"/>
        <path d="${ring(1.95, 0.468, 1.5, 0.36)}" fill="url(#pn-ring-b)" fill-rule="evenodd"/>
        <path d="${ring(2.32, 0.557, 2.03, 0.487)}" fill="#D8C090" fill-rule="evenodd" opacity="0.88"/>
        <ellipse rx="2.2" ry="0.528" fill="none" stroke="#7E6A48" stroke-width="0.018" opacity="0.7"/>
        <ellipse rx="1.72" ry="0.413" fill="none" stroke="#C4A671" stroke-width="0.04" opacity="0.6"/>
      </g>
      <circle r="1" fill="url(#pn-g-saturn)"/>
      <g clip-path="url(#pn-unit)">
        <ellipse cx="0" cy="-0.95" rx="0.42" ry="0.16" fill="#8E9A8C" opacity="0.6"/>
        ${wavyBand(-0.62, -0.5, 0.012, 6, 0.3, '#CDB07A', 0.8)}
        ${wavyBand(-0.2, -0.1, 0.01, 6, 1.2, '#D8BE89', 0.7)}
        ${wavyBand(0.22, 0.38, 0.015, 6, 2.2, '#C6A56C', 0.75)}
        ${wavyBand(0.58, 0.66, 0.01, 6, 0.9, '#C9AA74', 0.6)}
        <path d="${ring(1.05, 0.25, 0.9, 0.2)}" transform="rotate(-20) translate(0 0.12)" fill="#5E4E34" fill-rule="evenodd" opacity="0.3"/>
      </g>
      <g transform="rotate(-20)" clip-path="url(#pn-lower)" opacity="0.95">
        <path d="${ring(1.5, 0.36, 1.24, 0.298)}" fill="#BBA27A" fill-rule="evenodd" opacity="0.4"/>
        <path d="${ring(1.95, 0.468, 1.5, 0.36)}" fill="url(#pn-ring-b)" fill-rule="evenodd"/>
        <path d="${ring(2.32, 0.557, 2.03, 0.487)}" fill="#D8C090" fill-rule="evenodd" opacity="0.88"/>
        <ellipse rx="2.2" ry="0.528" fill="none" stroke="#7E6A48" stroke-width="0.018" opacity="0.7"/>
        <ellipse rx="1.72" ry="0.413" fill="none" stroke="#C4A671" stroke-width="0.04" opacity="0.6"/>
      </g>
    </g>
    <g id="pn-neptune">
      <circle r="1" fill="url(#pn-g-neptune)"/>
      <g clip-path="url(#pn-unit)">
        ${wavyBand(-0.42, -0.3, 0.03, 5, 0.6, '#86ACFF', 0.35)}
        ${wavyBand(0.3, 0.42, 0.03, 5, 2.1, '#86ACFF', 0.3)}
        ${wavyBand(0.62, 0.74, 0.02, 4, 1.0, '#1A2878', 0.35)}
        <ellipse cx="-0.25" cy="0.1" rx="0.22" ry="0.11" fill="#4A6FD6" opacity="0.6"/>
        <ellipse cx="-0.27" cy="0.1" rx="0.16" ry="0.075" fill="#14215F"/>
        ${cloud('M-0.5,-0.04C-0.36,-0.1 -0.16,-0.08 -0.04,-0.02', 0.07, 0.8, '#EEF4FF')}
        ${cloud('M0.2,-0.5C0.4,-0.56 0.6,-0.5 0.78,-0.54', 0.06, 0.6, '#EEF4FF')}
        ${cloud('M0.3,0.52C0.45,0.48 0.6,0.52 0.7,0.5', 0.05, 0.5, '#EEF4FF')}
      </g>
    </g>
    <g id="pn-uranus">
      <g transform="rotate(78)"><ellipse rx="1.6" ry="0.34" fill="none" stroke="#DDF4F6" stroke-width="0.045" opacity="0.5"/><ellipse rx="1.75" ry="0.37" fill="none" stroke="#DDF4F6" stroke-width="0.02" opacity="0.35"/></g>
      <circle r="1" fill="url(#pn-g-uranus)"/>
      <g clip-path="url(#pn-unit)">
        <circle cx="-0.38" cy="-0.12" r="0.6" fill="#FFFFFF" opacity="0.16"/>
        <circle cx="-0.38" cy="-0.12" r="0.32" fill="#FFFFFF" opacity="0.16"/>
        <g fill="none" stroke="#5FB0BE" opacity="0.18"><circle cx="-0.38" cy="-0.12" r="0.85" stroke-width="0.06"/><circle cx="-0.38" cy="-0.12" r="1.15" stroke-width="0.08"/></g>
      </g>
      <g transform="rotate(78)" clip-path="url(#pn-lower)"><ellipse rx="1.6" ry="0.34" fill="none" stroke="#DDF4F6" stroke-width="0.045" opacity="0.5"/><ellipse rx="1.75" ry="0.37" fill="none" stroke="#DDF4F6" stroke-width="0.02" opacity="0.35"/></g>
    </g>
    <g id="pn-venus">
      <circle r="1" fill="url(#pn-g-venus)"/>
      <g clip-path="url(#pn-unit)">
        ${cloud('M-0.95,-0.42C-0.5,-0.62 0.1,-0.3 0.95,-0.55', 0.2, 0.45, '#FFF6DA')}
        ${cloud('M-0.9,0.5C-0.4,0.35 0.2,0.66 0.9,0.42', 0.18, 0.4, '#FFF6DA')}
        <g fill="none" stroke="#C0904E" stroke-linecap="round" opacity="0.5">
          <path d="M0.95,-0.12C0.4,-0.1 0.05,-0.02 -0.3,-0.3C-0.5,-0.45 -0.7,-0.5 -0.95,-0.48" stroke-width="0.14"/>
          <path d="M0.4,-0.1C0.1,0.05 -0.2,0.2 -0.5,0.28C-0.7,0.33 -0.85,0.32 -0.95,0.3" stroke-width="0.12"/>
        </g>
        ${cloud('M-0.9,0.05C-0.5,-0.08 -0.1,0.12 0.3,0.02C0.55,-0.04 0.75,0.06 0.95,0.02', 0.1, 0.35, '#FFF3D0')}
      </g>
    </g>
    <g id="pn-mercury">
      <circle r="1" fill="url(#pn-g-mercury)"/>
      <g clip-path="url(#pn-unit)">
        <path d="M-0.6,-0.1C-0.4,-0.3 -0.1,-0.2 -0.05,0.05C0,0.25 -0.3,0.35 -0.5,0.25C-0.65,0.15 -0.72,0.02 -0.6,-0.1Z" fill="#6D665E" opacity="0.4"/>
        <path d="M0.3,0.35C0.45,0.28 0.62,0.38 0.6,0.52C0.55,0.62 0.38,0.6 0.3,0.5Z" fill="#6D665E" opacity="0.35"/>
        ${crater(-0.35, -0.38, 0.2)}${crater(0.38, 0.18, 0.15)}${crater(0.05, 0.62, 0.1)}
        ${crater(0.52, -0.46, 0.08)}${crater(-0.66, 0.36, 0.07)}${crater(-0.1, -0.05, 0.06)}${crater(0.72, -0.05, 0.05)}${crater(-0.3, 0.72, 0.05)}
        <g stroke="#ECE6DC" stroke-width="0.02" opacity="0.35" stroke-linecap="round">
          <path d="M0.18,-0.2L0.5,-0.32M0.18,-0.2L-0.05,-0.5M0.18,-0.2L0.02,0.12M0.18,-0.2L0.45,0.02"/>
        </g>
        <circle cx="0.18" cy="-0.2" r="0.045" fill="#F4EFE7" opacity="0.9"/>
        ${grain(1)}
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
    <circle r="${(r * 7).toFixed(1)}" fill="url(#pn-halo)" class="halo"/>
    <circle r="${(r * 2.6).toFixed(1)}" fill="url(#pn-corona)" class="corona"/>
    <circle r="${r}" fill="url(#pn-sun)"/>
    <text y="4" text-anchor="middle" class="you">${label}</text>
  </g>`;
}

// One planet at the origin, radius R. The caller moves it into place and
// turns the shade layer toward the sun.
// glow: recent talks (0–1) · dim: far from the sun (0–0.5)
// The rim of atmosphere each kind has on its sunlit edge (Mercury has none),
// and which ones get a glint of sunlight (oceans and bright clouds).
const RIM = { earth: 'blue', neptune: 'blue', uranus: 'blue', venus: 'warm', jupiter: 'warm', saturn: 'warm', mars: 'warm' };
const SPEC = { earth: 1, neptune: 0.7, venus: 0.5, uranus: 0.5 };

export function planetBody(type, R, { dim = 0, glow = 0 } = {}) {
  const r = R.toFixed(2);
  const rim = RIM[type] ? `<circle r="${(R * 0.965).toFixed(2)}" fill="none" stroke="url(#pn-rim-${RIM[type]})" stroke-width="${(R * 0.09).toFixed(2)}"${type === 'mars' ? ' opacity="0.5"' : ''}/>` : '';
  const spec = SPEC[type] ? `<ellipse cx="${(R * 0.42).toFixed(2)}" cy="${(-R * 0.16).toFixed(2)}" rx="${(R * 0.34).toFixed(2)}" ry="${(R * 0.24).toFixed(2)}" fill="url(#pn-spec)" opacity="${SPEC[type]}"/>` : '';
  return `${glow > 0 ? `<circle class="glow" r="${(R * 1.6).toFixed(2)}" fill="url(#pn-glow-${type})" opacity="${glow}"/>` : ''}
    <g transform="scale(${r})"><use href="#pn-${type}"/></g>
    <circle r="${r}" fill="url(#pn-limb)"/>
    <g class="shade"><circle r="${r}" fill="url(#pn-shade)"/>${spec}${rim}</g>
    ${dim > 0 ? `<circle r="${r}" fill="#05070F" opacity="${dim.toFixed(2)}"/>` : ''}`;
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

// The sky by the clock: dawn 5–8, day 8–17, dusk 17–21, night otherwise.
export const skyPhase = hour => (hour >= 5 && hour < 8 ? 'dawn' : hour >= 8 && hour < 17 ? 'day' : hour >= 17 && hour < 21 ? 'dusk' : 'night');

// The farther out, the less sunlight: nothing inside "due", up to 0.5 far out.
export const dimFor = ratio => Math.min(0.5, Math.max(0, (ratio - 1) * 0.32));
