// Reusable UI fragments (slot, type badge, tooltip content, toast).

import { SPECIES, ANIMATED_FRONT, STATIC_FRONT, evolutionRequirement } from '../data/pokemon.js';
import { ITEMS_BY_ID, ITEM_SPRITE } from '../data/items.js';
import { TMS_BY_ID } from '../data/tms.js';
import { TYPE_COLORS, TYPE_NAMES_ES } from '../data/types.js';
import { pokeIconPosition, ICONS_SHEET_URL } from '../data/icons.js';
import { abilityForSpecies } from '../data/abilities.js';
import { playSfx } from '../audio/music.js';

/**
 * Make a DOM element from a tag and props in one shot.
 * @param {string} tag
 * @param {object} [props]
 * @param {(Node|string|null|false|undefined)[]} [children]
 */
export function el(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'class') node.className = v;
    else if (k === 'style' && typeof v === 'object') {
      for (const [prop, value] of Object.entries(v)) {
        if (value == null) continue;
        if (prop.startsWith('--')) node.style.setProperty(prop, String(value));
        else node.style[prop] = value;
      }
    }
    else if (k === 'dataset') Object.assign(node.dataset, v);
    else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k in node) node[k] = v;
    else node.setAttribute(k, v);
  }
  for (const c of children.flat()) {
    if (c == null || c === false) continue;
    node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
  }
  return node;
}

export function typeBadge(type) {
  const color = TYPE_COLORS[type] ?? '#888';
  return el('span', {
    class: `type-badge type-${type}`,
    title: TYPE_NAMES_ES[type] || type,
    style: { '--type-color': color },
    dataset: { type },
  }, [TYPE_NAMES_ES[type] || type]);
}

export function effectiveMove(instance) {
  const species = SPECIES[instance.speciesId];
  return instance.move ?? species.move;
}

/**
 * Pokémon mini-icon (PC-box style) using the official PS spritesheet.
 * Returns a div with background-position pointing to the right cell.
 */
export function miniIcon(speciesId, opts = {}) {
  const { size = 1, title } = opts;
  const pos = pokeIconPosition(speciesId);
  const node = el('div', {
    class: 'poke-icon',
    title: title ?? SPECIES[speciesId]?.name,
    style: {
      backgroundImage: `url(${ICONS_SHEET_URL})`,
      backgroundPosition: `${pos.x}px ${pos.y}px`,
      transform: size !== 1 ? `scale(${size})` : null,
      transformOrigin: 'center',
    },
    dataset: { speciesId },
  });
  return node;
}

export function spriteImg(speciesId, opts = {}) {
  const animated = opts.animated ?? true;
  return el('img', {
    class: 'slot-sprite pixel',
    src: animated ? ANIMATED_FRONT(speciesId) : STATIC_FRONT(speciesId),
    alt: SPECIES[speciesId].name,
    onerror: function () {
      // fallback to static if animated 404
      if (this.src.includes('/gen5ani/')) this.src = STATIC_FRONT(speciesId);
    },
  });
}

/**
 * Render a Pokémon slot card.
 * @param {object} opts
 * @param {object|null} opts.instance  - { speciesId, item } or null
 * @param {string} [opts.role] - 'bench' | 'shop' | 'preview'
 * @param {boolean} [opts.disabled]
 * @param {boolean} [opts.canAfford]
 * @param {boolean} [opts.evolves] - shop card that advances/evolves a line if bought
 * @param {string}  [opts.evolvesTo] - species ID of the resulting evolution (for tooltip)
 * @param {object}  [opts.evoPreview] - evolution progress preview for shop card
 * @param {(e: Event) => void} [opts.onClick]
 * @param {(e: Event) => void} [opts.onSell]
 * @param {(e: Event) => void} [opts.onMoveItem]
 * @param {object} [opts.dataset]
 * @param {string} [opts.cost]
 * @param {string} [opts.hint]
 * @param {string} [opts.hintTone]
 */
export function slotCard(opts) {
  const { instance, role = 'bench', disabled, canAfford = true, onClick, onSell, onMoveItem, itemSelected, dataset, cost, evolves, evolvesTo, evoPreview, hint, hintTone = 'neutral' } = opts;

  if (!instance) {
    return el('div', {
      class: `slot empty ${role === 'shop' ? 'shop-slot' : ''}`,
      dataset,
    });
  }

  const species = SPECIES[instance.speciesId];
  const item = instance.item ? ITEMS_BY_ID[instance.item] : null;
  const move = effectiveMove(instance);
  const learnedMove = !!instance.move;
  const ability = abilityForSpecies(instance.speciesId);
  const primary = species.types[0];

  const slotClasses = [
    'slot',
    'has-mon',
    role === 'shop' ? 'shop-slot' : '',
    disabled ? 'disabled' : '',
    !canAfford && role === 'shop' ? 'disabled' : '',
    evolves ? 'evolves' : '',
  ].filter(Boolean).join(' ');

  const node = el('div', {
    class: slotClasses,
    style: {
      '--type-color': TYPE_COLORS[primary],
    },
    dataset: { ...(dataset || {}), speciesId: instance.speciesId, instId: instance.id || '' },
    onClick: onClick,
    onMouseenter: (e) => showPokemonTooltip(e, instance),
    onMouseleave: hideTooltip,
    onMousemove: (e) => moveTooltip(e),
  }, [
    el('div', { class: 'slot-bg-types' }),
    role === 'bench'
      ? stageMarker(species.stage)
      : null,
    item && role === 'bench'
      ? el(onMoveItem ? 'button' : 'div', {
          class: `slot-item-badge ${onMoveItem ? 'is-movable' : ''} ${itemSelected ? 'is-selected' : ''}`,
          title: onMoveItem ? `Mover ${item.name}` : item.name,
          'aria-label': onMoveItem ? `Mover ${item.name}` : null,
          onClick: onMoveItem ? (e) => { e.stopPropagation(); onMoveItem(e); } : null,
        }, [
          el('img', { src: ITEM_SPRITE(item.sprite), alt: item.name, class: 'pixel' }),
        ])
      : null,
    learnedMove && role === 'bench'
      ? el('div', { class: 'slot-tm-badge', title: `Movimiento aprendido: ${move.name}` }, ['MT'])
      : null,
    role === 'bench' && onSell
      ? el('button', {
          class: 'slot-sell-btn',
          title: 'Vender (+1 oro)',
          onClick: (e) => { e.stopPropagation(); onSell(e); },
        }, ['×'])
      : null,
    el('div', { class: 'slot-sprite-wrap' }, [
      spriteImg(instance.speciesId),
    ]),
    el('div', { class: 'slot-info' }, [
      el('div', { class: 'slot-name-row' }, [
        el('span', { class: 'slot-pc-icon' }, [miniIcon(instance.speciesId, { title: species.name })]),
        el('div', { class: 'slot-name' }, [species.name]),
      ]),
      el('div', { class: 'slot-types' }, species.types.map(typeBadge)),
      ability ? el('div', { class: 'slot-ability-chip', title: ability.text }, [
        el('span', { class: 'slot-ability-dot' }),
        el('span', { class: 'slot-ability-name' }, [ability.name]),
      ]) : null,
      role === 'bench' ? evolutionMeter(instance) : null,
      el('div', {
        class: `slot-move-chip type-${move.type} ${learnedMove ? 'learned' : ''}`,
        title: `${move.name} (${TYPE_NAMES_ES[move.type] || move.type})${learnedMove ? ' · aprendido por MT' : ''}`,
        style: { '--move-color': TYPE_COLORS[move.type] },
        dataset: { type: move.type },
      }, [
        el('span', { class: 'slot-move-dot' }),
        el('span', { class: 'slot-move-label' }, [learnedMove ? 'MT' : 'ATQ']),
        el('span', { class: 'slot-move-name' }, [move.name]),
      ]),
      el('div', { class: 'slot-stats-mini' }, [
        el('span', { class: 's-hp' }, [`♥ ${species.stats.hp}`]),
        el('span', { class: 's-atk' }, [`⚔ ${species.stats.atk}`]),
        el('span', { class: 's-spd' }, [`⚡ ${species.stats.spd}`]),
      ]),
    ]),
    cost ? el('div', { class: 'slot-cost-tag' }, [`💰 ${cost}`]) : null,
    hint ? el('div', { class: `slot-shop-hint ${hintTone}` }, [hint]) : null,
    evolves ? el('div', {
      class: 'slot-evolve-badge',
      title: evolvesTo
        ? evoPreview?.willEvolve
          ? `Evoluciona a ${SPECIES[evolvesTo]?.name}`
          : `Avanza evolución: ${evoPreview?.after ?? '?'} / ${evoPreview?.required ?? '?'}`
        : 'Avanza la evolución',
    }, [evoPreview?.willEvolve ? '✨ EVOLUCIONA' : `EVO +1 · ${evoPreview?.after ?? '?'}/${evoPreview?.required ?? '?'}`]) : null,
  ]);
  return node;
}

function evolutionMeter(instance) {
  const species = SPECIES[instance.speciesId];
  const required = evolutionRequirement(instance.speciesId);
  if (!species?.evolvesTo || required <= 0) return null;
  const progress = Math.min(required, instance.evoProgress ?? 0);
  const remaining = Math.max(0, required - progress);
  const next = SPECIES[species.evolvesTo];
  const copySpeciesId = evolutionCopySpeciesId(instance.speciesId);
  const copySpecies = SPECIES[copySpeciesId] ?? species;
  return el('div', {
    class: 'slot-evo-meter',
    title: `Faltan ${remaining} ${copySpecies.name} para evolucionar a ${next.name}`,
  }, [
    el('div', { class: 'slot-evo-head' }, [
      el('span', { class: 'slot-evo-label' }, [`EVO ${progress}/${required}`]),
      el('span', { class: 'slot-evo-next' }, [`→ ${next.name}`]),
    ]),
    el('div', { class: 'slot-evo-icons' },
      Array.from({ length: required }, (_, i) =>
        el('span', { class: `slot-evo-copy ${i < progress ? 'filled' : 'empty'}` }, [
          miniIcon(copySpeciesId, { title: copySpecies.name }),
        ]))),
  ]);
}

function evolutionCopySpeciesId(speciesId) {
  let copySpeciesId = speciesId;
  while (true) {
    const preEvolution = Object.entries(SPECIES).find(([, sp]) => sp.evolvesTo === copySpeciesId)?.[0];
    if (!preEvolution) return copySpeciesId;
    copySpeciesId = preEvolution;
  }
}

export function stageMarker(currentStage) {
  // 3 pips, 'lit' for stages reached
  const total = 3;
  const pips = [];
  for (let i = 1; i <= total; i++) {
    pips.push(el('span', { class: `stage-pip ${i <= currentStage ? '' : 'empty'}` }));
  }
  return el('div', { class: 'slot-stage-marker', title: `Etapa ${currentStage}/3` }, pips);
}

export function itemSlotCard(opts) {
  const { itemId, disabled, canAfford = true, onClick, dataset, cost, hint, hintTone = 'neutral' } = opts;
  const item = ITEMS_BY_ID[itemId];
  if (!item) return el('div', { class: 'slot empty' });

  const slotClasses = [
    'slot', 'has-mon', 'shop-slot', 'item-slot',
    disabled ? 'disabled' : '',
    !canAfford ? 'disabled' : '',
  ].filter(Boolean).join(' ');

  return el('div', {
    class: slotClasses,
    dataset,
    onClick,
    onMouseenter: (e) => showItemTooltip(e, item),
    onMouseleave: hideTooltip,
    onMousemove: (e) => moveTooltip(e),
  }, [
    el('div', { class: 'slot-sprite-wrap' }, [
      el('img', { class: 'item-icon', src: ITEM_SPRITE(item.sprite), alt: item.name }),
    ]),
    el('div', { class: 'slot-info' }, [
      el('div', { class: 'item-name' }, [item.name]),
      el('div', { class: 'item-desc' }, [item.description]),
    ]),
    cost ? el('div', { class: 'slot-cost-tag' }, [`💰 ${cost}`]) : null,
    hint ? el('div', { class: `slot-shop-hint ${hintTone}` }, [hint]) : null,
  ]);
}

export function tmSlotCard(opts) {
  const { tmId, disabled, canAfford = true, onClick, dataset, cost, hint, hintTone = 'neutral' } = opts;
  const tm = TMS_BY_ID[tmId];
  if (!tm) return el('div', { class: 'slot empty' });

  const slotClasses = [
    'slot', 'has-mon', 'shop-slot', 'tm-slot',
    disabled ? 'disabled' : '',
    !canAfford ? 'disabled' : '',
  ].filter(Boolean).join(' ');

  return el('div', {
    class: slotClasses,
    style: { '--type-color': TYPE_COLORS[tm.move.type] },
    dataset,
    onClick,
    onMouseenter: (e) => showTmTooltip(e, tm),
    onMouseleave: hideTooltip,
    onMousemove: (e) => moveTooltip(e),
  }, [
    el('div', { class: 'slot-bg-types' }),
    el('div', { class: 'slot-sprite-wrap tm-sprite-wrap' }, [
      el('div', { class: 'tm-disc', style: { '--type-color': TYPE_COLORS[tm.move.type] } }, ['MT']),
    ]),
    el('div', { class: 'slot-info' }, [
      el('div', { class: 'item-name tm-name' }, [tm.name]),
      el('div', { class: 'tm-move-line' }, [
        typeBadge(tm.move.type),
        el('span', {}, [`Pot ${tm.move.power}`]),
      ]),
      el('div', { class: 'item-desc' }, [tm.move.name]),
    ]),
    cost ? el('div', { class: 'slot-cost-tag' }, [`💰 ${cost}`]) : null,
    hint ? el('div', { class: `slot-shop-hint ${hintTone}` }, [hint]) : null,
  ]);
}

// ── Tooltip ────────────────────────────────────────────────────────

const tooltipEl = () => document.getElementById('tooltip');

export function showPokemonTooltip(e, instance) {
  const tt = tooltipEl();
  if (!tt) return;
  const species = SPECIES[instance.speciesId];
  const item = instance.item ? ITEMS_BY_ID[instance.item] : null;
  const move = effectiveMove(instance);
  const learnedMove = !!instance.move;
  const ability = abilityForSpecies(instance.speciesId);
  tt.innerHTML = '';
  tt.appendChild(el('div', { class: 'tt-title' }, [
    species.name,
    species.evolvesTo
      ? el('span', { style: { fontSize: '10px', color: 'var(--text-dim)', fontWeight: '500' } }, [`→ ${SPECIES[species.evolvesTo].name}`])
      : null,
  ]));
  tt.appendChild(el('div', { class: 'tt-types' }, species.types.map(typeBadge)));
  tt.appendChild(el('div', { class: 'tt-evo-note' }, [
    species.evolvesTo
      ? `Etapa ${species.stage}/3 · Faltan ${Math.max(0, evolutionRequirement(instance.speciesId) - (instance.evoProgress ?? 0))} copias de la línea para evolucionar a ${SPECIES[species.evolvesTo].name}.`
      : species.stage > 1
        ? `Etapa ${species.stage}/3 · Evolución máxima.`
        : 'Sin evolución.',
  ]));
  tt.appendChild(el('div', { class: 'tt-stats' }, [
    el('div', { class: 'tt-stat', style: { color: 'var(--hp)' } }, [
      el('span', { class: 'tt-stat-label' }, ['HP']),
      el('span', { class: 'tt-stat-val' }, [String(species.stats.hp)]),
    ]),
    el('div', { class: 'tt-stat', style: { color: 'var(--atk)' } }, [
      el('span', { class: 'tt-stat-label' }, ['ATQ']),
      el('span', { class: 'tt-stat-val' }, [String(species.stats.atk)]),
    ]),
    el('div', { class: 'tt-stat', style: { color: 'var(--spd)' } }, [
      el('span', { class: 'tt-stat-label' }, ['VEL']),
      el('span', { class: 'tt-stat-val' }, [String(species.stats.spd)]),
    ]),
  ]));
  tt.appendChild(el('div', { class: 'tt-move' }, [
    el('span', { class: 'tt-move-name' }, [move.name]),
    typeBadge(move.type),
    el('span', { style: { color: 'var(--text-dim)', fontSize: '10px' } }, [`Pot ${move.power}${learnedMove ? ' · MT' : ''}`]),
  ]));
  if (ability) {
    tt.appendChild(el('div', { class: 'tt-ability' }, [
      el('div', { class: 'tt-ability-name' }, [ability.name]),
      el('div', { class: 'tt-ability-text' }, [ability.text]),
    ]));
  }
  if (item) {
    tt.appendChild(el('div', { class: 'tt-item' }, [
      el('img', { src: ITEM_SPRITE(item.sprite), class: 'pixel', alt: item.name }),
      el('div', { class: 'tt-item-info' }, [
        el('div', { class: 'tt-item-name' }, [item.name]),
        el('div', { class: 'tt-item-desc' }, [item.description]),
      ]),
    ]));
  }
  tt.hidden = false;
  moveTooltip(e);
}

export function showItemTooltip(e, item) {
  const tt = tooltipEl();
  if (!tt) return;
  tt.innerHTML = '';
  tt.appendChild(el('div', { class: 'tt-title' }, [item.name]));
  tt.appendChild(el('div', { class: 'tt-item-desc', style: { fontSize: '12px', color: 'var(--text-dim)', marginBottom: '8px' } }, [item.description]));
  tt.appendChild(el('div', { style: { fontSize: '10px', color: 'var(--text-faint)' } }, [
    'Haz clic en el objeto y luego en el Pokémon que lo llevará.',
  ]));
  tt.hidden = false;
  moveTooltip(e);
}

export function showTmTooltip(e, tm) {
  const tt = tooltipEl();
  if (!tt) return;
  tt.innerHTML = '';
  tt.appendChild(el('div', { class: 'tt-title' }, [tm.name]));
  tt.appendChild(el('div', { class: 'tt-move' }, [
    el('span', { class: 'tt-move-name' }, [tm.move.name]),
    typeBadge(tm.move.type),
    el('span', { style: { color: 'var(--text-dim)', fontSize: '10px' } }, [`Pot ${tm.move.power}`]),
  ]));
  tt.appendChild(el('div', { class: 'tt-item-desc', style: { fontSize: '12px', color: 'var(--text-dim)', marginBottom: '8px' } }, [tm.description]));
  tt.appendChild(el('div', { style: { fontSize: '10px', color: 'var(--text-faint)' } }, [
    'Haz clic en la MT y luego en un Pokémon. Reemplaza su ataque actual.',
  ]));
  tt.hidden = false;
  moveTooltip(e);
}

export function moveTooltip(e) {
  const tt = tooltipEl();
  if (!tt || tt.hidden) return;
  const pad = 14;
  const w = tt.offsetWidth;
  const h = tt.offsetHeight;
  let x = e.clientX + pad;
  let y = e.clientY + pad;
  if (x + w > window.innerWidth - 8) x = e.clientX - w - pad;
  if (y + h > window.innerHeight - 8) y = e.clientY - h - pad;
  tt.style.left = x + 'px';
  tt.style.top = y + 'px';
}

export function hideTooltip() {
  const tt = tooltipEl();
  if (tt) tt.hidden = true;
}

// ── Toast ──────────────────────────────────────────────────────────

export function toast(msg, type = '') {
  const layer = document.getElementById('toast-layer');
  if (!layer) return;
  if (type === 'error') playSfx('error');
  else if (type === 'success') playSfx('equip', { throttle: 0.08 });
  const t = el('div', { class: `toast ${type}` }, [msg]);
  layer.appendChild(t);
  setTimeout(() => t.remove(), 2800);
}
