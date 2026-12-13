// Procedural original art, drawn as inline SVG. Everything is local, scalable
// and deterministic per card/enemy id, so the same card always looks the same.
import { ELEMENTS, elementOf, STATUSES } from '../data/elements.js';
import { hashString, vrand } from '../rng.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

function paletteFor(element) {
  const e = elementOf(element);
  return { main: e.color, dim: e.dim, glow: e.glow, glyph: e.glyph, motif: e.motif };
}

// ---------------------------------------------------------------------------
// Card art
// ---------------------------------------------------------------------------
const CATEGORY_MARKS = {
  attack: 'M30 150 L170 30 M120 20 L180 80 M20 120 L80 180',
  defense: 'M100 20 L165 48 V100 C165 140 135 165 100 180 C65 165 35 140 35 100 V48 Z',
  skill: 'M100 22 L172 62 V138 L100 178 L28 138 V62 Z',
  power: 'M100 15 L115 85 L185 100 L115 115 L100 185 L85 115 L15 100 L85 85 Z',
  summon: 'M100 180 C40 150 30 95 60 60 C85 30 115 30 140 60 C170 95 160 150 100 180 Z',
  movement: 'M20 100 H180 M150 60 L190 100 L150 140',
  special: 'M100 15 L185 100 L100 185 L15 100 Z',
  curse: 'M40 40 L160 160 M160 40 L40 160 M100 10 V190',
};

export function cardArtSvg(card, def, opts = {}) {
  const el = def.element ?? 'arcane';
  const p = paletteFor(el);
  const seed = hashString(`${def.id ?? card.defId}-${def.name ?? ''}`);
  const rand = vrand(seed);
  const gid = `g${seed.toString(36)}`;
  const stars = Array.from({ length: 16 }, () => {
    const x = 10 + rand() * 180, y = 8 + rand() * 104, r = 0.4 + rand() * 1.4;
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="${p.glow}" opacity="${(0.15 + rand() * 0.5).toFixed(2)}"/>`;
  }).join('');
  const arcs = Array.from({ length: 3 }, (_, i) => {
    const r = 26 + i * 12 + rand() * 6;
    return `<circle cx="100" cy="58" r="${r.toFixed(1)}" fill="none" stroke="${p.main}" stroke-width="0.7" opacity="${(0.2 + rand() * 0.25).toFixed(2)}" stroke-dasharray="${(3 + rand() * 9).toFixed(1)} ${(2 + rand() * 8).toFixed(1)}"/>`;
  }).join('');
  const mark = CATEGORY_MARKS[def.category] ?? CATEGORY_MARKS.skill;
  const shards = Array.from({ length: 5 }, () => {
    const x = 15 + rand() * 170, y = 20 + rand() * 85, s = 3 + rand() * 12;
    return `<path d="M${x} ${y} l${s} ${-s * 0.6} l${-s * 0.3} ${s} z" fill="${rand() > 0.5 ? p.main : p.glow}" opacity="${(0.15 + rand() * 0.3).toFixed(2)}"/>`;
  }).join('');
  return `<svg class="card-art" viewBox="0 0 200 116" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <radialGradient id="${gid}a" cx="50%" cy="55%" r="65%">
        <stop offset="0%" stop-color="${p.main}" stop-opacity="0.55"/>
        <stop offset="55%" stop-color="${p.dim}" stop-opacity="0.5"/>
        <stop offset="100%" stop-color="#060409" stop-opacity="0.98"/>
      </radialGradient>
      <linearGradient id="${gid}b" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${p.glow}" stop-opacity="0.9"/>
        <stop offset="100%" stop-color="${p.main}" stop-opacity="0.15"/>
      </linearGradient>
      <filter id="${gid}f"><feGaussianBlur stdDeviation="2.2"/></filter>
    </defs>
    <rect width="200" height="116" fill="#07050c"/>
    <rect width="200" height="116" fill="url(#${gid}a)"/>
    ${stars}
    ${shards}
    <g opacity="0.75">${arcs}</g>
    <g transform="translate(100 58) scale(1.35) translate(-12 -12)" fill="none" stroke="url(#${gid}b)" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">
      <path d="${p.glyph}"/>
    </g>
    <g transform="translate(100 58) scale(1.35) translate(-12 -12)" fill="${p.glow}" opacity="0.22" filter="url(#${gid}f)">
      <path d="${p.glyph}"/>
    </g>
    <path d="${mark}" fill="none" stroke="${p.glow}" stroke-width="0.8" opacity="0.22"/>
    <rect x="0" y="0" width="200" height="116" fill="none" stroke="${p.main}" stroke-opacity="0.35"/>
    <path d="M0 106 Q50 96 100 106 T200 104 V116 H0 Z" fill="#05030a" opacity="0.65"/>
  </svg>`;
}

// ---------------------------------------------------------------------------
// Enemy art
// ---------------------------------------------------------------------------
const ENEMY_BODIES = {
  knight: (p) => `<path d="M100 28 L128 48 L132 92 L124 150 L100 172 L76 150 L68 92 L72 48 Z" fill="${p.dark}" stroke="${p.main}" stroke-width="2"/><path d="M78 55 L100 38 L122 55 L118 86 L100 98 L82 86 Z" fill="${p.mid}" stroke="${p.glow}" stroke-width="1.2"/><path d="M84 68 h10 M106 68 h10" stroke="${p.glow}" stroke-width="3" stroke-linecap="round"/><path d="M100 98 V150 M80 120 H120" stroke="${p.main}" stroke-width="2" opacity="0.7"/><path d="M132 40 L158 14 M150 20 L164 8" stroke="${p.glow}" stroke-width="3"/>`,
  hound: (p) => `<path d="M38 118 Q42 84 78 76 L120 68 Q152 66 164 88 L170 118 Q160 136 142 126 L120 138 Q98 150 74 138 L52 142 Q34 136 38 118 Z" fill="${p.dark}" stroke="${p.main}" stroke-width="2"/><path d="M120 68 L132 32 L150 54 L164 38 L166 88" fill="${p.dark}" stroke="${p.main}" stroke-width="2"/><path d="M136 64 l8 2 M156 70 l8 2" stroke="${p.glow}" stroke-width="3" stroke-linecap="round"/><path d="M60 138 L52 172 M92 142 L88 172 M132 134 L140 170 M150 128 L164 160" stroke="${p.dark}" stroke-width="6" stroke-linecap="round"/><path d="M44 110 Q20 96 18 72" fill="none" stroke="${p.main}" stroke-width="3"/>`,
  wraith: (p) => `<path d="M100 22 Q140 30 144 82 L150 160 Q128 146 112 160 Q100 148 88 160 Q72 146 52 160 L56 82 Q60 30 100 22 Z" fill="${p.dark}" stroke="${p.main}" stroke-width="2"/><path d="M78 66 Q100 42 122 66 Q118 90 100 96 Q82 90 78 66 Z" fill="#05030a" stroke="${p.glow}" stroke-width="1"/><circle cx="90" cy="72" r="3" fill="${p.glow}"/><circle cx="110" cy="72" r="3" fill="${p.glow}"/><path d="M72 110 Q54 130 44 156 M128 110 Q146 130 156 156" stroke="${p.main}" stroke-width="2" fill="none" opacity="0.6"/>`,
  cultist: (p) => `<path d="M82 44 Q100 16 118 44 L140 150 Q120 164 100 150 Q80 164 60 150 Z" fill="${p.dark}" stroke="${p.main}" stroke-width="2"/><path d="M84 52 Q100 34 116 52 L112 76 Q100 88 88 76 Z" fill="#05030a" stroke="${p.glow}" stroke-width="1"/><circle cx="92" cy="62" r="2.5" fill="${p.glow}"/><circle cx="108" cy="62" r="2.5" fill="${p.glow}"/><path d="M100 96 L100 130 M84 112 L116 112" stroke="${p.glow}" stroke-width="1.5"/><circle cx="100" cy="112" r="10" fill="none" stroke="${p.main}" stroke-width="1"/>`,
  colossus: (p) => `<path d="M56 50 H144 L152 160 H48 Z" fill="${p.dark}" stroke="${p.main}" stroke-width="2"/><path d="M68 30 H132 L140 58 H60 Z" fill="${p.mid}" stroke="${p.glow}" stroke-width="1.5"/><path d="M78 44 h14 M108 44 h14" stroke="${p.glow}" stroke-width="4" stroke-linecap="round"/><path d="M60 74 H140 M52 102 H148 M48 130 H152" stroke="${p.main}" stroke-width="1.2" opacity="0.55"/><path d="M48 160 L36 184 M152 160 L164 184" stroke="${p.dark}" stroke-width="8"/>`,
  construct: (p) => `<path d="M100 18 L154 48 L154 126 L100 166 L46 126 L46 48 Z" fill="${p.dark}" stroke="${p.main}" stroke-width="2"/><path d="M100 42 L132 60 V112 L100 138 L68 112 V60 Z" fill="${p.mid}" stroke="${p.glow}" stroke-width="1.2"/><circle cx="100" cy="88" r="14" fill="#05030a" stroke="${p.glow}" stroke-width="1.5"/><circle cx="100" cy="88" r="5" fill="${p.glow}"/>`,
  beast: (p) => `<path d="M42 116 Q48 76 86 66 Q120 52 150 74 Q174 94 166 124 Q150 148 116 142 Q84 156 60 140 Q40 136 42 116 Z" fill="${p.dark}" stroke="${p.main}" stroke-width="2"/><path d="M54 74 L44 30 L76 58 L94 24 L110 58 L142 32 L136 80" fill="${p.dark}" stroke="${p.main}" stroke-width="2"/><circle cx="76" cy="92" r="4" fill="${p.glow}"/><circle cx="120" cy="92" r="4" fill="${p.glow}"/><path d="M74 116 L100 128 L126 116" stroke="${p.glow}" stroke-width="2" fill="none"/><path d="M52 142 L42 172 M86 146 L80 174 M130 142 L142 170 M154 132 L170 156" stroke="${p.dark}" stroke-width="7" stroke-linecap="round"/>`,
  moth: (p) => `<path d="M100 60 Q60 18 30 40 Q18 76 52 106 Q76 124 100 96" fill="${p.dark}" stroke="${p.main}" stroke-width="2"/><path d="M100 60 Q140 18 170 40 Q182 76 148 106 Q124 124 100 96" fill="${p.dark}" stroke="${p.main}" stroke-width="2"/><path d="M100 54 Q112 80 100 120 Q88 80 100 54 Z" fill="${p.mid}" stroke="${p.glow}" stroke-width="1"/><circle cx="72" cy="62" r="6" fill="none" stroke="${p.glow}"/><circle cx="128" cy="62" r="6" fill="none" stroke="${p.glow}"/><path d="M100 120 Q92 148 78 168 M100 120 Q108 148 122 168" stroke="${p.main}" stroke-width="1.5" fill="none"/>`,
  seraph: (p) => `<path d="M100 38 Q124 44 126 86 L132 150 Q114 138 100 150 Q86 138 68 150 L74 86 Q76 44 100 38 Z" fill="${p.dark}" stroke="${p.main}" stroke-width="2"/><path d="M76 66 Q40 46 18 70 Q44 82 66 106" fill="${p.dark}" stroke="${p.main}" stroke-width="1.5"/><path d="M124 66 Q160 46 182 70 Q156 82 134 106" fill="${p.dark}" stroke="${p.main}" stroke-width="1.5"/><path d="M78 56 Q56 30 40 34 Q58 56 72 82" fill="none" stroke="${p.glow}" stroke-width="1" opacity="0.7"/><path d="M122 56 Q144 30 160 34 Q142 56 128 82" fill="none" stroke="${p.glow}" stroke-width="1" opacity="0.7"/><circle cx="100" cy="24" r="13" fill="none" stroke="${p.glow}" stroke-width="2"/><circle cx="91" cy="70" r="2.5" fill="${p.glow}"/><circle cx="109" cy="70" r="2.5" fill="${p.glow}"/>`,
  god: (p) => `<circle cx="100" cy="98" r="62" fill="none" stroke="${p.main}" stroke-width="1.2" opacity="0.5"/><circle cx="100" cy="98" r="44" fill="none" stroke="${p.main}" stroke-width="0.8" stroke-dasharray="4 7" opacity="0.7"/><path d="M100 30 Q140 42 142 98 Q142 148 100 168 Q58 148 58 98 Q60 42 100 30 Z" fill="${p.dark}" stroke="${p.main}" stroke-width="2"/><ellipse cx="100" cy="92" rx="26" ry="16" fill="#05030a" stroke="${p.glow}" stroke-width="1.5"/><ellipse cx="100" cy="92" rx="8" ry="13" fill="${p.glow}"/><path d="M100 50 L108 20 L116 50 M84 50 L76 20 L68 50 M100 160 Q80 180 60 186 M100 160 Q120 180 140 186" stroke="${p.main}" stroke-width="2" fill="none"/><path d="M56 74 Q40 60 24 66 M144 74 Q160 60 176 66" stroke="${p.glow}" stroke-width="1.2" fill="none" opacity="0.7"/>`,
  treant: (p) => `<path d="M84 170 Q76 120 88 88 Q72 60 86 34 Q100 12 116 34 Q130 60 114 88 Q126 120 118 170 Z" fill="${p.dark}" stroke="${p.main}" stroke-width="2"/><path d="M88 88 Q54 72 38 44 M114 88 Q150 72 166 44 M88 120 Q56 120 40 144 M116 120 Q150 120 166 144" stroke="${p.dark}" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="46" cy="44" r="16" fill="${p.dark}" stroke="${p.main}"/><circle cx="158" cy="44" r="16" fill="${p.dark}" stroke="${p.main}"/><circle cx="40" cy="146" r="12" fill="${p.dark}" stroke="${p.main}"/><circle cx="162" cy="146" r="12" fill="${p.dark}" stroke="${p.main}"/><circle cx="100" cy="92" r="7" fill="${p.glow}"/><circle cx="100" cy="92" r="3" fill="#05030a"/>`,
  spore: (p) => `<path d="M60 120 Q62 64 100 54 Q138 64 140 120 Q120 132 100 120 Q80 132 60 120 Z" fill="${p.dark}" stroke="${p.main}" stroke-width="2"/><path d="M100 120 V166 M84 166 H116" stroke="${p.dark}" stroke-width="7"/><circle cx="78" cy="80" r="5" fill="${p.glow}" opacity="0.8"/><circle cx="106" cy="68" r="4" fill="${p.glow}" opacity="0.6"/><circle cx="124" cy="88" r="6" fill="${p.glow}" opacity="0.7"/><circle cx="92" cy="98" r="3" fill="${p.glow}" opacity="0.5"/>`,
  leech: (p) => `<path d="M40 100 Q70 56 110 70 Q150 84 160 110 Q140 138 104 132 Q64 128 40 100 Z" fill="${p.dark}" stroke="${p.main}" stroke-width="2"/><circle cx="118" cy="96" r="10" fill="#05030a" stroke="${p.glow}" stroke-width="1.2"/><circle cx="118" cy="96" r="4" fill="${p.glow}"/><path d="M40 100 Q20 84 16 64 M40 104 Q18 112 10 132" stroke="${p.dark}" stroke-width="5" fill="none"/>`,
  echo: (p) => `<path d="M100 20 L160 56 V144 L100 180 L40 144 V56 Z" fill="${p.dark}" stroke="${p.main}" stroke-width="1.5" opacity="0.9"/><path d="M100 40 L140 64 V136 L100 160 L60 136 V64 Z" fill="none" stroke="${p.glow}" stroke-width="1" opacity="0.6"/><path d="M100 60 L120 74 V124 L100 138 L80 124 V74 Z" fill="${p.mid}" stroke="${p.glow}" stroke-width="0.8"/><circle cx="100" cy="99" r="8" fill="${p.glow}"/>`,
  crown: (p) => `<path d="M100 52 L128 70 L132 120 L120 164 L100 178 L80 164 L68 120 L72 70 Z" fill="${p.dark}" stroke="${p.main}" stroke-width="2"/><path d="M64 54 L76 16 L92 44 L100 10 L108 44 L124 16 L136 54 Z" fill="${p.mid}" stroke="${p.glow}" stroke-width="1.2"/><circle cx="100" cy="34" r="5" fill="${p.glow}"/><circle cx="82" cy="84" r="3" fill="${p.glow}"/><circle cx="118" cy="84" r="3" fill="${p.glow}"/><path d="M100 110 V150" stroke="${p.glow}" stroke-width="1.5"/>`,
};

export function enemyArtSvg(enemy, opts = {}) {
  const p = {
    main: enemy.palette?.[0] ?? '#b18cff',
    dark: enemy.palette?.[1] ?? '#120c1e',
    mid: enemy.palette?.[1] ?? '#241334',
    glow: enemy.palette?.[2] ?? '#e3d4ff',
  };
  const body = ENEMY_BODIES[enemy.art] ?? ENEMY_BODIES.wraith;
  const seed = hashString(enemy.id ?? enemy.name ?? 'enemy');
  const id = `e${seed.toString(36)}`;
  return `<svg class="enemy-art" viewBox="0 0 200 200" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
    <defs>
      <radialGradient id="${id}g" cx="50%" cy="45%" r="55%">
        <stop offset="0%" stop-color="${p.main}" stop-opacity="0.35"/>
        <stop offset="60%" stop-color="${p.dark}" stop-opacity="0.25"/>
        <stop offset="100%" stop-color="#05030a" stop-opacity="0"/>
      </radialGradient>
      <filter id="${id}f"><feGaussianBlur stdDeviation="3"/></filter>
    </defs>
    <ellipse cx="100" cy="100" rx="90" ry="95" fill="url(#${id}g)"/>
    <g filter="url(#${id}f)" opacity="0.35">${body(p)}</g>
    ${body(p)}
    ${enemy.boss ? `<path d="M28 176 Q100 156 172 176" stroke="${p.main}" stroke-width="1" fill="none" opacity="0.6"/><path d="M40 188 Q100 172 160 188" stroke="${p.glow}" stroke-width="0.7" fill="none" opacity="0.4"/>` : ''}
  </svg>`;
}

// ---------------------------------------------------------------------------
// Class portrait
// ---------------------------------------------------------------------------
export function classPortraitSvg(cls) {
  const p = { main: cls.palette[0], second: cls.palette[1], glow: cls.palette[2], dark: '#0a0710' };
  const seed = hashString(cls.id);
  const id = `c${seed.toString(36)}`;
  return `<svg class="class-portrait" viewBox="0 0 240 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <radialGradient id="${id}g" cx="50%" cy="38%" r="62%">
        <stop offset="0%" stop-color="${p.main}" stop-opacity="0.5"/>
        <stop offset="55%" stop-color="${p.second}" stop-opacity="0.18"/>
        <stop offset="100%" stop-color="#05030a" stop-opacity="1"/>
      </radialGradient>
      <filter id="${id}f"><feGaussianBlur stdDeviation="4"/></filter>
    </defs>
    <rect width="240" height="300" fill="url(#${id}g)"/>
    <circle cx="120" cy="128" r="82" fill="none" stroke="${p.main}" stroke-width="0.8" opacity="0.35" stroke-dasharray="3 8"/>
    <circle cx="120" cy="128" r="62" fill="none" stroke="${p.glow}" stroke-width="0.6" opacity="0.25"/>
    <path d="M120 58 Q170 70 176 138 L184 258 Q156 242 120 258 Q84 242 56 258 L64 138 Q70 70 120 58 Z" fill="${p.dark}" stroke="${p.main}" stroke-width="1.5"/>
    <path d="M84 96 Q120 58 156 96 Q150 144 120 154 Q90 144 84 96 Z" fill="#05030a" stroke="${p.glow}" stroke-width="0.8" opacity="0.9"/>
    <g transform="translate(120 118) scale(2.1) translate(-12 -12)" fill="none" stroke="${p.glow}" stroke-width="0.9" opacity="0.8"><path d="${cls.symbol}"/></g>
    <g filter="url(#${id}f)" opacity="0.5"><path d="M120 70 Q160 84 166 140 L172 246 Q150 234 120 246 Q90 234 68 246 L74 140 Q80 84 120 70 Z" fill="${p.main}" opacity="0.25"/></g>
    <path d="M64 214 Q120 190 176 214" stroke="${p.main}" stroke-width="0.8" fill="none" opacity="0.5"/>
    <path d="M74 238 Q120 218 166 238" stroke="${p.second}" stroke-width="0.6" fill="none" opacity="0.4"/>
    ${Array.from({ length: 10 }, (_, i) => `<circle cx="${30 + (seed >> i) % 180}" cy="${24 + (seed >> (i + 3)) % 240}" r="${0.8 + (i % 3) * 0.5}" fill="${p.glow}" opacity="0.35"/>`).join('')}
  </svg>`;
}

// ---------------------------------------------------------------------------
// Map icons and relic/status glyphs
// ---------------------------------------------------------------------------
export const NODE_ICONS = {
  combat: '<path d="M5 19 L19 5 M8 5 L19 16 M5 8 L16 19" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/>',
  elite: '<path d="M12 3 L20 8 V15 L12 21 L4 15 V8 Z" stroke="currentColor" stroke-width="1.2" fill="none"/><circle cx="9" cy="11" r="1.3" fill="currentColor"/><circle cx="15" cy="11" r="1.3" fill="currentColor"/><path d="M9 15 Q12 13.5 15 15" stroke="currentColor" stroke-width="1" fill="none"/>',
  boss: '<path d="M4 18 L6 7 L10 12 L12 4 L14 12 L18 7 L20 18 Z" stroke="currentColor" stroke-width="1.3" fill="none" stroke-linejoin="round"/><path d="M5 18 H19" stroke="currentColor" stroke-width="1.3"/>',
  merchant: '<path d="M4 8 H20 M12 8 V19 M6 8 Q6 4 9 4 Q12 4 12 8 Q12 4 15 4 Q18 4 18 8" stroke="currentColor" stroke-width="1.2" fill="none"/><circle cx="12" cy="20" r="1" fill="currentColor"/>',
  rest: '<path d="M4 19 H20 M6 19 Q8 11 12 13 Q16 11 18 19" stroke="currentColor" stroke-width="1.3" fill="none"/><path d="M12 10 Q9 6 12 2 Q15 6 12 10 Z" fill="currentColor" opacity="0.8"/>',
  forge: '<path d="M4 17 H20 M6 17 V13 H18 V17 M9 13 V9 H15 V13 M12 9 V5 M8 5 H16" stroke="currentColor" stroke-width="1.2" fill="none"/>',
  treasure: '<rect x="4" y="9" width="16" height="11" rx="1.5" stroke="currentColor" stroke-width="1.2" fill="none"/><path d="M4 12 H20 M12 12 V20 M9 9 Q9 5 12 5 Q15 5 15 9" stroke="currentColor" stroke-width="1.1" fill="none"/>',
  event: '<circle cx="12" cy="12" r="8" stroke="currentColor" stroke-width="1.2" fill="none"/><path d="M9.5 9 Q9.5 6.5 12 6.5 Q14.5 6.5 14.5 9 Q14.5 11 12 12 V14" stroke="currentColor" stroke-width="1.3" fill="none"/><circle cx="12" cy="17" r="1" fill="currentColor"/>',
  shrine: '<path d="M12 2 L18 9 L16 22 H8 L6 9 Z" stroke="currentColor" stroke-width="1.2" fill="none"/><ellipse cx="12" cy="12" rx="3" ry="4" stroke="currentColor" stroke-width="1"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>',
  start: '<path d="M12 3 L21 12 L12 21 L3 12 Z" stroke="currentColor" stroke-width="1.2" fill="none"/><circle cx="12" cy="12" r="2" fill="currentColor"/>',
};

export function nodeIcon(type, cls = '') {
  return `<svg class="node-icon ${cls}" viewBox="0 0 24 24" aria-hidden="true">${NODE_ICONS[type] ?? NODE_ICONS.event}</svg>`;
}

const RARITY_COLORS = { common: '#9aa7b8', uncommon: '#5eead4', rare: '#ffd98a', legendary: '#ff6a3d' };

export function relicIconSvg(relic) {
  const color = RARITY_COLORS[relic?.rarity] ?? '#ffd98a';
  const seed = hashString(relic?.id ?? 'relic');
  const shape = seed % 4;
  const inner = shape === 0
    ? '<circle cx="12" cy="12" r="5" fill="none" stroke="currentColor" stroke-width="1.2"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/>'
    : shape === 1
      ? '<path d="M12 4 L19 12 L12 20 L5 12 Z" fill="none" stroke="currentColor" stroke-width="1.2"/><path d="M12 8 L15 12 L12 16 L9 12 Z" fill="currentColor" opacity="0.8"/>'
      : shape === 2
        ? '<path d="M12 3 L15 9 L21 12 L15 15 L12 21 L9 15 L3 12 L9 9 Z" fill="none" stroke="currentColor" stroke-width="1.1"/><circle cx="12" cy="12" r="2" fill="currentColor"/>'
        : '<path d="M7 20 V10 Q7 4 12 4 Q17 4 17 10 V20 Z" fill="none" stroke="currentColor" stroke-width="1.2"/><path d="M9 20 V11 Q9 7 12 7 Q15 7 15 11 V20" fill="none" stroke="currentColor" stroke-width="0.9" opacity="0.6"/>';
  return `<svg viewBox="0 0 24 24" class="relic-icon" style="color:${color}" aria-hidden="true">${inner}</svg>`;
}

export function statusIconSvg(key) {
  const meta = STATUSES[key];
  const name = meta?.name ?? key;
  const color = meta?.kind === 'buff' ? '#5eead4' : meta?.kind === 'control' ? '#b18cff' : '#ff8a8a';
  return `<span class="status-chip" style="--st:${color}" title="${esc(name)}: ${esc(meta?.desc ?? '')}"><span class="status-dot"></span>${esc(name)}</span>`;
}

export function elementOrb(element, extra = '') {
  const e = elementOf(element);
  return `<span class="el-orb ${extra}" style="--el:${e.color};--el-dim:${e.dim}" title="${e.name}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${e.glyph}"/></svg></span>`;
}

export function logoMarkSvg() {
  return `<svg class="logo-mark" viewBox="0 0 120 120" aria-hidden="true">
    <defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd98a"/><stop offset="0.45" stop-color="#ff6a3d"/><stop offset="0.75" stop-color="#b18cff"/><stop offset="1" stop-color="#5eead4"/></linearGradient></defs>
    <circle cx="60" cy="60" r="46" fill="none" stroke="url(#lg)" stroke-width="1" opacity="0.6"/>
    <circle cx="60" cy="60" r="34" fill="none" stroke="url(#lg)" stroke-width="0.6" stroke-dasharray="3 6" opacity="0.5"/>
    <path d="M60 14 L74 48 L108 60 L74 72 L60 106 L46 72 L12 60 L46 48 Z" fill="none" stroke="url(#lg)" stroke-width="1.6"/>
    <path d="M60 30 L68 52 L90 60 L68 68 L60 90 L52 68 L30 60 L52 52 Z" fill="url(#lg)" opacity="0.35"/>
    <circle cx="60" cy="60" r="5" fill="#fff6d8"/>
    <path d="M60 10 V26 M60 94 V110 M10 60 H26 M94 60 H110" stroke="url(#lg)" stroke-width="0.8" opacity="0.6"/>
  </svg>`;
}
