// Versioned local storage for settings and the persistent codex.
const SETTINGS_KEY = 'echobound.settings.v1';
const META_KEY = 'echobound.meta.v1';

export const DEFAULT_SETTINGS = {
  master: 0.8,
  music: 0.55,
  sfx: 0.8,
  muted: false,
  animationSpeed: 1,
  reducedMotion: false,
  screenShake: true,
  fastCombat: false,
  highContrast: false,
};

export const DEFAULT_META = {
  discoveredCards: [],
  discoveredRelics: [],
  discoveredResonances: [],
  runs: 0,
  victories: 0,
  bestAct: 1,
  seenTutorial: false,
};

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const data = JSON.parse(raw);
    return { ...fallback, ...data };
  } catch { return fallback; }
}
function write(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode */ }
}

export function loadSettings() { return read(SETTINGS_KEY, DEFAULT_SETTINGS); }
export function saveSettings(s) { write(SETTINGS_KEY, s); }
export function loadMeta() { return read(META_KEY, DEFAULT_META); }
export function saveMeta(m) { write(META_KEY, m); }

export function discover(meta, kind, id) {
  const key = kind === 'card' ? 'discoveredCards' : kind === 'relic' ? 'discoveredRelics' : 'discoveredResonances';
  if (!meta[key].includes(id)) { meta[key].push(id); saveMeta(meta); }
}

export function recordRun(meta, { victory, act }) {
  meta.runs += 1;
  if (victory) meta.victories += 1;
  meta.bestAct = Math.max(meta.bestAct ?? 1, act ?? 1);
  saveMeta(meta);
}
