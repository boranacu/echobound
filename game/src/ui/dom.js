// Shared DOM helpers and the card renderer used by every screen.
import { resolveCard, cardCost, cardElements, xpToNext, canEvolve, mutationText, MUTATION_BY_ID } from '../engine/cards.js';
import { elementOf } from '../data/elements.js';
import { RELIC_BY_ID } from '../data/relics.js';
import { cardArtSvg, relicIconSvg, statusIconSvg, elementOrb } from './art.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
export const q = (sel, root = document) => root.querySelector(sel);
export const qa = (sel, root = document) => [...root.querySelectorAll(sel)];

const RARITY_LABEL = { common: 'Common', uncommon: 'Uncommon', rare: 'Rare', legendary: 'Legendary' };

export function cardHtml(card, opts = {}) {
  if (!card) return '';
  const def = resolveCard(card);
  const cost = cardCost(card);
  const el = elementOf(def.element);
  const els = cardElements(card);
  const ready = canEvolve(card);
  const disabled = opts.disabled ? ' disabled' : '';
  const selected = opts.selected ? ' selected' : '';
  const targetable = opts.targetable ? ' targetable' : '';
  const compact = opts.compact ? ' compact' : '';
  const mutations = (card.mutations ?? []).map((m) => `<span class="mut-pip" title="${esc(MUTATION_BY_ID.get(m)?.desc ?? m)}">${esc(MUTATION_BY_ID.get(m)?.name?.[0] ?? '?')}</span>`).join('');
  const xp = opts.showXp ? `<div class="card-xp"><div class="card-xp-bar"><i style="width:${Math.min(100, (card.xp / xpToNext(card)) * 100)}%"></i></div><span>${card.xp}/${xpToNext(card)}</span></div>` : '';
  const stage = card.stage ? `<span class="card-stage" title="Evolution stage ${card.stage}">${'✦'.repeat(card.stage)}</span>` : '';
  return `<article class="card rarity-${def.rarity ?? 'common'} el-${def.element}${compact}${selected}${disabled}${targetable}" data-uid="${esc(card.uid)}" ${opts.action ?? 'data-action="card"'} tabindex="0" role="button" aria-label="${esc(def.name)}, cost ${cost}">
    <div class="card-frame">
      <div class="card-art-wrap">${cardArtSvg(card, def)}<span class="card-cost" style="--el:${el.color}">${cost}</span><span class="card-rarity">${RARITY_LABEL[def.rarity] ?? ''}</span>${stage}${mutations ? `<span class="card-mutations">${mutations}</span>` : ''}${ready ? '<span class="card-ready" title="Ready to evolve">✦</span>' : ''}</div>
      <div class="card-body">
        <h3 class="card-name">${esc(def.name)}</h3>
        <div class="card-el">${els.map((e) => elementOrb(e)).join('')}<span class="card-type">${esc(def.category)}</span></div>
        <p class="card-text">${esc(def.text ?? '')}</p>
        ${def.keywords?.length ? `<p class="card-keywords">${def.keywords.filter((k) => k !== 'Power').map((k) => `<span>${esc(k)}</span>`).join('')}</p>` : ''}
      </div>
      ${xp}
    </div>
  </article>`;
}

export function cardMiniHtml(card, opts = {}) {
  const def = resolveCard(card);
  const el = elementOf(def.element);
  return `<button class="card-mini rarity-${def.rarity}" data-action="${opts.action ?? 'deck-card'}" data-uid="${esc(card.uid)}" ${opts.disabled ? 'disabled' : ''}>
    <span class="mini-cost" style="--el:${el.color}">${cardCost(card)}</span>
    <span class="mini-name">${esc(def.name)}</span>
    <span class="mini-el">${elementOrb(def.element)}</span>
    ${opts.showXp ? `<span class="mini-xp">${card.xp}/${xpToNext(card)}</span>` : ''}
    ${canEvolve(card) ? '<span class="mini-ready">✦</span>' : ''}
  </button>`;
}

export function hpBar(hp, max, cls = '') {
  const pct = Math.max(0, Math.min(100, (hp / Math.max(1, max)) * 100));
  return `<div class="hp-bar ${cls}"><div class="hp-fill" style="width:${pct}%"></div><span>${hp} / ${max}</span></div>`;
}

export function statusRow(ent) {
  const entries = Object.entries(ent.statuses ?? {}).filter(([, n]) => n > 0);
  if (!entries.length) return '';
  return `<div class="status-row">${entries.map(([k, n]) => `<span class="status" data-status="${k}" title="${esc(k)}">${statusIconSvg(k)}<b>${n}</b></span>`).join('')}</div>`;
}

export function relicBar(relics) {
  return `<div class="relic-bar">${relics.map((id) => {
    const r = RELIC_BY_ID.get(id);
    return r ? `<span class="relic" title="${esc(r.name)}: ${esc(r.desc)}">${relicIconSvg(r)}</span>` : '';
  }).join('')}</div>`;
}

export function elementPips(elements) {
  return `<span class="element-pips">${elements.map((e) => elementOrb(e)).join('')}</span>`;
}

export function sectionTitle(kicker, title, sub = '') {
  return `<header class="section-title"><span class="kicker">${esc(kicker)}</span><h2>${esc(title)}</h2>${sub ? `<p>${esc(sub)}</p>` : ''}</header>`;
}

export function toast(text, kind = 'info', ms = 2600) {
  const root = q('#toast');
  if (!root) return;
  const node = document.createElement('div');
  node.className = `toast toast-${kind}`;
  node.innerHTML = text;
  root.appendChild(node);
  setTimeout(() => node.classList.add('out'), ms);
  setTimeout(() => node.remove(), ms + 400);
}

let modalCloser = null;
export function openModal(html, opts = {}) {
  const root = q('#modal');
  if (!root) return;
  root.innerHTML = `<div class="modal-backdrop" data-action="close-modal"></div><div class="modal-panel ${opts.wide ? 'wide' : ''}" role="dialog" aria-modal="true">${opts.dismissible === false ? '' : '<button class="modal-close" data-action="close-modal" aria-label="Close">×</button>'}${html}</div>`;
  root.classList.add('open');
  modalCloser = opts.onClose ?? null;
}
export function closeModal() {
  const root = q('#modal');
  if (!root) return;
  root.classList.remove('open');
  root.innerHTML = '';
  if (modalCloser) { const fn = modalCloser; modalCloser = null; fn(); }
}

export function mutationLines(card) {
  return mutationText(card).map((t) => `<li>${esc(t)}</li>`).join('');
}
