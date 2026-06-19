// Reusable UI fragments (slot, type badge, tooltip content, toast).

import { SPECIES, ANIMATED_FRONT, STATIC_FRONT, evolutionRequirement } from '../data/pokemon.js';
import { ITEMS_BY_ID, ITEM_SPRITE } from '../data/items.js';
import { TMS_BY_ID } from '../data/tms.js';
import { TYPE_COLORS, TYPE_NAMES_ES, isRangedType } from '../data/types.js';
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

export function uiAsset(name, extraClass = '') {
  return el('span', {
    class: ['ui-asset', `ui-asset-${name}`, extraClass].filter(Boolean).join(' '),
    'aria-hidden': 'true',
  });
}

function costTag(cost) {
  if (!cost) return null;
  return el('div', { class: 'slot-cost-tag' }, [
    el('span', { class: 'slot-cost-icon', 'aria-hidden': 'true' }),
    el('span', { class: 'slot-cost-value' }, [String(cost)]),
  ]);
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
        dataset: { type: move.type, range: isRangedType(move.type) ? 'ranged' : 'melee' },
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
    costTag(cost),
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
  attachTouchTooltip(node, (event) => showPokemonTooltip(event, instance), { hasPrimaryAction: !!onClick });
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
  const ready = remaining === 0;
  return el('div', {
    class: `slot-evo-meter ${ready ? 'is-ready' : ''}`,
    title: ready
      ? `Lista para evolucionar a ${next.name}`
      : `Faltan ${remaining} ${copySpecies.name} para evolucionar a ${next.name}`,
  }, [
    el('div', { class: 'slot-evo-row' }, [
      el('div', { class: 'slot-evo-from' }, [
        miniIcon(copySpeciesId, { title: copySpecies.name }),
        el('span', { class: 'slot-evo-count' }, [`×${remaining || '✓'}`]),
      ]),
      el('span', { class: 'slot-evo-arrow', 'aria-hidden': 'true' }, ['→']),
      el('div', { class: 'slot-evo-to' }, [
        miniIcon(species.evolvesTo, { title: next.name }),
        el('span', { class: 'slot-evo-to-name' }, [next.name]),
      ]),
    ]),
    el('div', {
      class: `slot-evo-pips ${required >= 4 ? 'dense' : ''}`,
      style: { '--evo-required': String(required) },
      role: 'progressbar',
      'aria-valuenow': String(progress),
      'aria-valuemin': '0',
      'aria-valuemax': String(required),
      'aria-label': ready
        ? `Lista para evolucionar a ${next.name}`
        : `Faltan ${remaining} ${copySpecies.name} para evolucionar a ${next.name}`,
    },
      Array.from({ length: required }, (_, i) =>
        el('span', { class: `slot-evo-pip ${i < progress ? 'filled' : ''}` }))),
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

  const node = el('div', {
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
    costTag(cost),
    hint ? el('div', { class: `slot-shop-hint ${hintTone}` }, [hint]) : null,
  ]);
  attachTouchTooltip(node, (event) => showItemTooltip(event, item), { hasPrimaryAction: !!onClick });
  return node;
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

  const node = el('div', {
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
    costTag(cost),
    hint ? el('div', { class: `slot-shop-hint ${hintTone}` }, [hint]) : null,
  ]);
  attachTouchTooltip(node, (event) => showTmTooltip(event, tm), { hasPrimaryAction: !!onClick });
  return node;
}

// ── Tooltip ────────────────────────────────────────────────────────

const tooltipEl = () => document.getElementById('tooltip');
const TOUCH_TOOLTIP_DELAY_MS = 360;
const TOUCH_TOOLTIP_MOVE_PX = 10;

function prefersTouchTooltip() {
  return window.matchMedia?.('(hover: none), (pointer: coarse)').matches ?? false;
}

function isTouchLikeEvent(e) {
  return e?.pointerType === 'touch'
    || e?.pointerType === 'pen'
    || e?.type?.startsWith('touch')
    || e?.sourceCapabilities?.firesTouchEvents
    || prefersTouchTooltip();
}

function prepareTooltip(tt, e) {
  const touchMode = isTouchLikeEvent(e);
  tt.classList.toggle('touch-tooltip', touchMode);
  tt.style.left = '';
  tt.style.top = '';
  tt.style.right = '';
  tt.style.bottom = '';
  tt.innerHTML = '';
  if (touchMode) {
    tt.appendChild(el('button', {
      class: 'tooltip-close',
      type: 'button',
      'aria-label': 'Cerrar',
      onClick: hideTooltip,
    }, ['×']));
  }
}

function attachTouchTooltip(node, show, opts = {}) {
  const hasPrimaryAction = !!opts.hasPrimaryAction;
  let press = null;
  let suppressClickUntil = 0;

  node.addEventListener('click', (e) => {
    if (performance.now() <= suppressClickUntil) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  }, true);

  node.addEventListener('pointerdown', (e) => {
    if (!isTouchLikeEvent(e) || e.button > 0) return;
    if (e.target instanceof Element && e.target.closest('button')) return;
    const eventForTooltip = {
      clientX: e.clientX,
      clientY: e.clientY,
      pointerType: e.pointerType,
      type: 'touchlongpress',
    };
    press = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      longPressed: false,
      timer: setTimeout(() => {
        if (!press) return;
        press.longPressed = true;
        suppressClickUntil = performance.now() + 900;
        show(eventForTooltip);
      }, TOUCH_TOOLTIP_DELAY_MS),
    };
  });

  node.addEventListener('pointermove', (e) => {
    if (!press || e.pointerId !== press.pointerId || press.longPressed) return;
    const moved = Math.hypot(e.clientX - press.startX, e.clientY - press.startY);
    if (moved > TOUCH_TOOLTIP_MOVE_PX) clearTouchPress();
  });

  node.addEventListener('pointerup', (e) => {
    if (!press || e.pointerId !== press.pointerId) return;
    const current = press;
    clearTouchPress();
    if (current.longPressed) {
      e.preventDefault();
      return;
    }
    if (!hasPrimaryAction) show(e);
  });

  node.addEventListener('pointercancel', clearTouchPress);

  function clearTouchPress() {
    if (press?.timer) clearTimeout(press.timer);
    press = null;
  }
}

export function showPokemonTooltip(e, instance) {
  const tt = tooltipEl();
  if (!tt) return;
  const species = SPECIES[instance.speciesId];
  const item = instance.item ? ITEMS_BY_ID[instance.item] : null;
  const move = effectiveMove(instance);
  const learnedMove = !!instance.move;
  const ability = abilityForSpecies(instance.speciesId);
  prepareTooltip(tt, e);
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
    el('span', { style: { color: 'var(--text-dim)', fontSize: '10px' } }, [
      `Pot ${move.power} · ${isRangedType(move.type) ? '⊕ Distancia' : '⚔ C.a.C.'}${learnedMove ? ' · MT' : ''}`,
    ]),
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
  prepareTooltip(tt, e);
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
  prepareTooltip(tt, e);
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
  if (tt.classList.contains('touch-tooltip')) return;
  if (typeof e?.clientX !== 'number' || typeof e?.clientY !== 'number') return;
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
  if (tt) {
    tt.hidden = true;
    tt.classList.remove('touch-tooltip');
  }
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

// ── Float number popup ──────────────────────────────────────────────

/**
 * Spawn a transient "+N" / "-N" popup centered above an origin element.
 * Used by the gold/HP diff hook in main.js to give a visible reaction
 * when state numbers change (purchase, sale, KO damage, heal).
 *
 * @param {HTMLElement} originEl
 * @param {string|number} value   - Already formatted (e.g., "+3" or "-5")
 * @param {'gain'|'loss'|'heal'} [kind='gain']
 */
export function floatNumber(originEl, value, kind = 'gain') {
  if (!originEl || !document.body.contains(originEl)) return null;
  const rect = originEl.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) return null;
  const node = el('div', {
    class: `float-number ${kind}`,
    style: {
      left: `${rect.left + rect.width / 2}px`,
      top: `${rect.top - 4}px`,
    },
  }, [String(value)]);
  document.body.appendChild(node);
  setTimeout(() => node.remove(), 1100);
  return node;
}

// ── Spinner ─────────────────────────────────────────────────────────

/** Inline pixel-friendly spinner. Pair with disabled buttons or empty zones. */
export function spinner({ label, size = 'md' } = {}) {
  return el('span', { class: `ui-spinner ui-spinner-${size}`, role: 'status', 'aria-live': 'polite' }, [
    el('span', { class: 'ui-spinner-disc', 'aria-hidden': 'true' }),
    label ? el('span', { class: 'ui-spinner-label' }, [label]) : null,
  ]);
}

// ── Modal with focus trap ───────────────────────────────────────────

const FOCUSABLE_SEL = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

/**
 * Build an accessible modal. Caller owns the body content; this wraps it
 * with role=dialog, aria-modal=true, ESC-to-close, focus trap, and
 * focus return on close.
 *
 * @param {object} opts
 * @param {string} [opts.title]                    - Optional accessible label
 * @param {string} [opts.titleId]                  - DOM id used for aria-labelledby
 * @param {Node|Node[]} opts.body                  - Modal body content
 * @param {string} [opts.className]                - Extra class for overlay
 * @param {string} [opts.cardClassName]            - Extra class for card
 * @param {boolean} [opts.dismissOnBackdrop=true]  - Click-outside to close
 * @param {boolean} [opts.dismissOnEsc=true]
 * @param {() => void} [opts.onClose]
 * @returns {{ overlay: HTMLElement, card: HTMLElement, close: () => void }}
 */
export function createModal({ title, titleId, body, className = '', cardClassName = '', dismissOnBackdrop = true, dismissOnEsc = true, onClose } = {}) {
  const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const card = el('div', {
    class: `modal-card ${cardClassName}`.trim(),
    tabindex: '-1',
  }, Array.isArray(body) ? body : [body]);
  const overlay = el('div', {
    class: `modal-overlay ${className}`.trim(),
    role: 'dialog',
    'aria-modal': 'true',
    'aria-labelledby': titleId || null,
    'aria-label': !titleId && title ? title : null,
    onClick: (e) => {
      if (dismissOnBackdrop && e.target === overlay) close();
    },
  }, [card]);

  function trapTab(e) {
    if (e.key !== 'Tab') return;
    const items = overlay.querySelectorAll(FOCUSABLE_SEL);
    const enabled = Array.from(items).filter((node) => !node.disabled && node.offsetParent !== null);
    if (!enabled.length) {
      e.preventDefault();
      card.focus();
      return;
    }
    const first = enabled[0];
    const last = enabled[enabled.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  function onKey(e) {
    if (dismissOnEsc && e.key === 'Escape') {
      e.stopPropagation();
      close();
      return;
    }
    trapTab(e);
  }

  let closed = false;
  function close() {
    if (closed) return;
    closed = true;
    document.removeEventListener('keydown', onKey, true);
    overlay.remove();
    if (previouslyFocused && document.contains(previouslyFocused)) previouslyFocused.focus();
    onClose?.();
  }

  document.addEventListener('keydown', onKey, true);
  document.body.appendChild(overlay);

  // Focus the first interactive element, or the card itself.
  requestAnimationFrame(() => {
    const first = overlay.querySelector(FOCUSABLE_SEL);
    (first || card).focus({ preventScroll: true });
  });

  return { overlay, card, close };
}

// ── Trainer card ────────────────────────────────────────────────────

/**
 * Reusable trainer presentation used across title, starter, online lobby
 * and rival handoff screens. The variant controls the surrounding chrome.
 *
 * @param {object} opts
 * @param {object} opts.trainer                  - { id, name, sprite, region?, generation? }
 * @param {string} [opts.variant='card']         - 'card' | 'mini' | 'banner'
 * @param {string} [opts.subline]                - Secondary line under the name
 * @param {string} [opts.kicker]                 - Optional eyebrow text
 * @param {string} [opts.statusLabel]            - Right-aligned status pill ('LOCK', 'OK', 'TURN')
 * @param {boolean} [opts.selected]
 * @param {boolean} [opts.locked]
 * @param {boolean} [opts.completed]
 * @param {(e: Event) => void} [opts.onClick]
 * @param {object} [opts.dataset]
 */
export function trainerCard(opts) {
  const { trainer, variant = 'card', subline, kicker, statusLabel, selected, locked, completed, onClick, dataset } = opts;
  if (!trainer) return el('div', { class: `trainer-card trainer-card-${variant} empty` });
  const tag = onClick ? 'button' : 'div';
  const classes = [
    'trainer-card',
    `trainer-card-${variant}`,
    selected ? 'is-selected' : '',
    locked ? 'is-locked' : '',
    completed ? 'is-completed' : '',
    onClick ? 'is-clickable' : '',
  ].filter(Boolean).join(' ');
  const spriteSrc = trainer.spriteUrl || (trainer.sprite ? `https://play.pokemonshowdown.com/sprites/trainers/${trainer.sprite}.png` : null);
  return el(tag, {
    class: classes,
    type: tag === 'button' ? 'button' : null,
    'aria-disabled': locked ? 'true' : null,
    onClick: locked ? null : onClick,
    dataset,
  }, [
    statusLabel != null ? el('span', { class: 'trainer-card-status' }, [statusLabel]) : null,
    spriteSrc ? el('img', { class: 'trainer-card-sprite pixel', src: spriteSrc, alt: trainer.name }) : null,
    el('div', { class: 'trainer-card-body' }, [
      kicker ? el('span', { class: 'trainer-card-kicker' }, [kicker]) : null,
      el('strong', { class: 'trainer-card-name' }, [trainer.name ?? 'Jugador']),
      el('em', { class: 'trainer-card-sub' }, [
        subline
          || (trainer.region && trainer.generation != null
            ? `${trainer.region} · Gen ${trainer.generation}`
            : trainer.region || (trainer.generation != null ? `Gen ${trainer.generation}` : '')),
      ]),
    ]),
  ]);
}

// ── Stats pill ──────────────────────────────────────────────────────

/**
 * Small badge for HP / gold / streak / interest, etc. Used by shop header,
 * battle HUD, rival pills.
 *
 * @param {object} opts
 * @param {string} opts.label
 * @param {string|number} opts.value
 * @param {string} [opts.tone]    - 'gold' | 'hp' | 'interest' | 'streak' | 'badge' | ''
 * @param {string} [opts.icon]    - uiAsset name (optional)
 * @param {string} [opts.title]
 */
export function statsPill({ label, value, tone = '', icon, title }) {
  return el('span', {
    class: `stat-pill ${tone}`.trim(),
    title,
  }, [
    icon ? uiAsset(icon, 'stat-art') : null,
    el('span', { class: 'stat-label' }, [label]),
    el('strong', {}, [String(value)]),
  ]);
}

// ── Room code block ─────────────────────────────────────────────────

/**
 * Big, copyable room code display. Used in the rival handoff while
 * waiting for opponents and anywhere else the room code is the
 * primary thing to share.
 *
 * @param {object} opts
 * @param {string} opts.code      - The 5-char room code
 * @param {string} [opts.label='Código de sala']
 */
export function roomCodeBlock({ code, label = 'CÓDIGO DE SALA' }) {
  const value = String(code || '').toUpperCase();
  const copyBtn = el('button', {
    class: 'room-code-copy-btn',
    type: 'button',
    title: 'Copiar al portapapeles',
    'aria-label': `Copiar código ${value}`,
    onClick: async (e) => {
      e.stopPropagation();
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(value);
        } else {
          const ta = document.createElement('textarea');
          ta.value = value;
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          ta.remove();
        }
        copyBtn.classList.add('is-copied');
        copyBtn.textContent = 'COPIADO';
        toast(`Código ${value} copiado`, 'success');
        setTimeout(() => {
          copyBtn.classList.remove('is-copied');
          copyBtn.textContent = 'COPIAR';
        }, 1600);
      } catch {
        toast('No pude copiar — selecciona el código a mano', 'error');
      }
    },
  }, ['COPIAR']);

  return el('div', { class: 'room-code-block', role: 'group', 'aria-label': label }, [
    el('span', { class: 'room-code-block-label' }, [label]),
    el('strong', { class: 'room-code-block-value', 'aria-live': 'polite' }, [value]),
    copyBtn,
  ]);
}

// ── Progress bar ────────────────────────────────────────────────────

/**
 * Linear progress / pip strip used for league progression and rival rounds.
 *
 * @param {object} opts
 * @param {Array<{key?: any, label: string, state?: string, title?: string}>} opts.items
 * @param {string} [opts.variant='pips']  - 'pips' | 'bar'
 * @param {string} [opts.label]
 * @param {string} [opts.className]
 */
export function progressBar({ items, variant = 'pips', label, className = '' }) {
  return el('section', { class: `progress-bar progress-bar-${variant} ${className}`.trim(), 'aria-label': label || null }, [
    label ? el('span', { class: 'progress-bar-label' }, [label]) : null,
    el('div', { class: 'progress-bar-track' },
      items.map((item, idx) => el('span', {
        class: `progress-pip ${item.state || ''}`.trim(),
        title: item.title || item.label,
        dataset: { idx: String(idx) },
      }, [item.label]))),
  ]);
}
