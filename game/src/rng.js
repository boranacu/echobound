// Deterministic gameplay randomness. Visual-only randomness lives in ui/art.js.
export class RNG {
  constructor(seed) {
    this.state = (Number(seed) >>> 0) || 0x9e3779b9;
  }
  next() {
    let t = (this.state += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  int(n) { return Math.floor(this.next() * n); }
  range(a, b) { return a + this.int(b - a + 1); }
  chance(p) { return this.next() < p; }
  pick(list) { return list.length ? list[this.int(list.length)] : undefined; }
  shuffle(list) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = this.int(i + 1);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  weighted(entries) {
    const total = entries.reduce((s, e) => s + e.weight, 0);
    let roll = this.next() * total;
    for (const e of entries) { roll -= e.weight; if (roll < 0) return e.value; }
    return entries[entries.length - 1]?.value;
  }
  save() { return this.state >>> 0; }
  static from(state) { const r = new RNG(1); r.state = state >>> 0; return r; }
}

export function hashString(text) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export function makeSeed() {
  return (Math.floor(Math.random() * 900000) + 100000).toString();
}

export function seedNumber(text) {
  if (/^\d+$/.test(String(text))) return Number(text) >>> 0;
  return hashString(String(text));
}

// Visual-only helper: independent of run state so animation never changes gameplay.
export function vrand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
