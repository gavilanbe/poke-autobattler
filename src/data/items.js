// Held items — equip on a Pokémon for a passive battle effect.
// Effects are resolved at specific points in the battle loop.
//
// Pricing/availability: items appear in the shop occasionally. Cost = 2 gold.

/** @typedef {{
 *   id: string,
 *   name: string,
 *   sprite: string,            // PS itemicons key, e.g. 'choice-band'
 *   description: string,       // short rule text shown in tooltip
 *   apply: (ctx: any) => void, // mutates a 'fighter' context (see battle.js)
 *   trigger: 'start' | 'preTurn' | 'onAttack' | 'onTakeHit' | 'onKill' | 'onDeath',
 * }} Item */

function pushEvent(f, ctx, event) {
  const log = ctx?.log ?? f.log;
  if (log) log.push(event);
}

function queueAfterAttack(ctx, effect) {
  if (!ctx) return;
  ctx.afterAttack = ctx.afterAttack ?? [];
  ctx.afterAttack.push(effect);
}

/** @type {Item[]} */
export const ITEMS = [
  {
    id: 'choice-band',
    name: 'Banda Elegida',
    sprite: 'choice-band',
    description: '+30 % Ataque',
    trigger: 'start',
    apply: (f) => { f.atk = Math.round(f.atk * 1.3); f.tags.push('lockedMove'); },
  },
  {
    id: 'choice-scarf',
    name: 'Pañuelo Elegido',
    sprite: 'choice-scarf',
    description: '+30 % Velocidad',
    trigger: 'start',
    apply: (f) => { f.spd = Math.round(f.spd * 1.3); },
  },
  {
    id: 'leftovers',
    name: 'Restos',
    sprite: 'leftovers',
    description: 'Cura 8 % HP máx. cada turno',
    trigger: 'preTurn',
    apply: (f, ctx) => {
      const heal = Math.round(f.maxHp * 0.08);
      const before = f.hp;
      f.hp = Math.min(f.maxHp, f.hp + heal);
      if (f.hp !== before) {
        f.healingDone = (f.healingDone ?? 0) + (f.hp - before);
        pushEvent(f, ctx, {
          kind: 'heal',
          side: f.side, idx: f.idx, name: f.name,
          amount: f.hp - before, hp: f.hp, maxHp: f.maxHp,
          source: 'leftovers',
        });
      }
    },
  },
  {
    id: 'focus-sash',
    name: 'Banda Focus',
    sprite: 'focus-sash',
    description: 'Sobrevive con 1 HP a un golpe letal (1 vez)',
    trigger: 'onTakeHit',
    apply: (f, ctx) => {
      if (f.tags.includes('sashUsed')) return;
      if (f.hp - ctx.incoming <= 0) {
        ctx.incoming = Math.max(0, f.hp - 1);
        f.tags.push('sashUsed');
        pushEvent(f, ctx, { kind: 'sash', side: f.side, idx: f.idx, name: f.name });
      }
    },
  },
  {
    id: 'life-orb',
    name: 'Vida Orbe',
    sprite: 'life-orb',
    description: '+20 % daño, pierde 8 % HP al atacar',
    trigger: 'onAttack',
    apply: (f, ctx) => {
      ctx.outgoing = Math.round(ctx.outgoing * 1.2);
      queueAfterAttack(ctx, (fighter, attackCtx) => {
        const recoil = Math.round(fighter.maxHp * 0.08);
        const before = fighter.hp;
        fighter.hp = Math.max(0, fighter.hp - recoil);
        const amount = before - fighter.hp;
        if (amount <= 0) return;
        fighter.damageTaken = (fighter.damageTaken ?? 0) + amount;
        pushEvent(fighter, attackCtx, {
          kind: 'recoil',
          side: fighter.side, idx: fighter.idx, name: fighter.name,
          amount, hp: fighter.hp, maxHp: fighter.maxHp,
        });
      });
    },
  },
  {
    id: 'eviolite',
    name: 'Mineral Evolutivo',
    sprite: 'eviolite',
    description: '+50 % Defensa si NO está totalmente evolucionado',
    trigger: 'start',
    apply: (f) => {
      if (f.species.evolvesTo) f.defense = (f.defense ?? 1) * 0.66; // takes ~33% less dmg
    },
  },
  {
    id: 'lucky-egg',
    name: 'Huevo Suerte',
    sprite: 'lucky-egg',
    description: '+1 oro al equipo cada vez que mata',
    trigger: 'onKill',
    apply: (f, ctx) => {
      ctx.bonusGold = (ctx.bonusGold ?? 0) + 1;
      f.bonusGold = (f.bonusGold ?? 0) + 1;
      pushEvent(f, ctx, { kind: 'gold', side: f.side, idx: f.idx, name: f.name, amount: 1 });
    },
  },
  {
    id: 'big-root',
    name: 'Raíz Grande',
    sprite: 'big-root',
    description: 'Roba 25 % del daño causado como HP',
    trigger: 'onAttack',
    apply: (f, ctx) => {
      queueAfterAttack(ctx, (fighter, attackCtx) => {
        const damage = attackCtx.finalDamage ?? attackCtx.incoming ?? 0;
        const drain = Math.round(damage * 0.25);
        if (drain <= 0) return;
        const before = fighter.hp;
        fighter.hp = Math.min(fighter.maxHp, fighter.hp + drain);
        const amount = fighter.hp - before;
        if (amount <= 0) return;
        fighter.healingDone = (fighter.healingDone ?? 0) + amount;
        pushEvent(fighter, attackCtx, {
          kind: 'heal',
          side: fighter.side, idx: fighter.idx, name: fighter.name,
          amount, hp: fighter.hp, maxHp: fighter.maxHp,
          source: 'drain',
        });
      });
    },
  },
];

export const ITEMS_BY_ID = Object.fromEntries(ITEMS.map((i) => [i.id, i]));

export const ITEM_SPRITE = (key) =>
  `https://play.pokemonshowdown.com/sprites/itemicons/${key}.png`;
