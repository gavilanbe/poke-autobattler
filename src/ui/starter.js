import { chooseStarterPack, currentLeagueTrainers, currentStarterPacks, returnToTitle, state, currentRivalPlayer } from '../state.js';
import { SPECIES, ANIMATED_FRONT, STATIC_FRONT } from '../data/pokemon.js';
import { TRAINER_SPRITE } from '../data/trainers.js';
import { effectiveness } from '../data/types.js';
import { el, miniIcon, typeBadge } from './components.js';
import { playSfx } from '../audio/music.js';

export function renderStarter() {
  const rivalPlayer = state.mode === 'rival' ? currentRivalPlayer() : null;
  const isOnline = state.rival?.transport === 'online';
  const packs = currentStarterPacks();
  const onBack = () => {
    playSfx('cancel');
    if (state.mode === 'rival') {
      // Salir de Rival Link puede desconectar la sala — pedimos confirmación.
      if (!confirm(isOnline ? '¿Salir de la sala online?' : '¿Salir de Rival Link?')) return;
    }
    returnToTitle();
  };
  return el('div', { class: 'starter-screen' }, [
    el('div', { class: 'starter-bg' }),
    el('main', { class: 'starter-shell' }, [
      el('div', { class: 'starter-toolbar' }, [
        el('button', {
          class: 'starter-back-btn',
          type: 'button',
          'aria-label': 'Volver al título',
          onClick: onBack,
        }, [
          el('span', { 'aria-hidden': 'true' }, ['◀']),
          el('span', {}, ['Atrás']),
        ]),
      ]),
      renderStarterContext(),
      el('section', { class: 'starter-panel' }, [
        el('div', { class: 'starter-panel-head' }, [
          el('div', {}, [
            el('div', { class: 'starter-eyebrow' }, [state.mode === 'rival' ? '◆ RIVAL LINK ◆' : '◆ ELIGE TU PLAN ◆']),
            el('h1', { class: 'starter-title' }, [rivalPlayer ? `Equipo de ${rivalPlayer.name}` : 'Equipo inicial']),
          ]),
          el('p', { class: 'starter-copy' }, [
            state.mode === 'rival'
              ? isOnline
                ? `Elige tu apertura de Gen ${rivalPlayer?.generation ?? 1}. Se guarda en la sala y luego pasas a preparación.`
                : 'Elige un pack sin mirar el del rival. Luego ambos preparan su tienda por turnos.'
              : 'Cada pack puede ganar el primer líder, pero empuja la partida hacia una estrategia distinta.',
          ]),
        ]),
        el('div', { class: 'starter-grid' }, packs.map(packCard)),
      ]),
    ]),
  ]);
}

function renderStarterContext() {
  if (state.mode === 'rival') return renderRivalStarterContext();
  const trainer = state.playerTrainer;
  const opener = currentLeagueTrainers()[0];

  return el('aside', { class: 'starter-context' }, [
    el('div', { class: 'starter-rival-card' }, [
      el('div', { class: 'starter-card-kicker' }, ['PRIMER RIVAL']),
      el('div', { class: 'starter-rival-main' }, [
        el('img', {
          class: 'starter-rival-sprite pixel',
          src: TRAINER_SPRITE(opener.sprite),
          alt: opener.name,
        }),
        el('div', { class: 'starter-rival-copy' }, [
          el('strong', {}, [opener.name]),
          el('span', {}, [opener.tagline]),
          el('div', { class: 'starter-rival-type' }, ['Tipo ', typeBadge(opener.theme)]),
        ]),
      ]),
      el('div', { class: 'starter-rival-team' }, opener.team.map((speciesId) =>
        el('span', { class: 'starter-rival-icon' }, [miniIcon(speciesId, { title: SPECIES[speciesId]?.name })]),
      )),
      opener.rule ? el('div', { class: 'starter-rule-chip' }, [
        el('span', {}, [opener.rule.name]),
        el('strong', {}, [opener.rule.text]),
      ]) : null,
    ]),
    el('div', { class: 'starter-draft-note' }, [
      el('span', {}, ['DRAFT']),
      el('strong', {}, [trainer ? `${trainer.name} · Gen ${trainer.generation}` : 'Elige identidad antes que poder bruto.']),
      el('p', {}, [trainer
        ? `Esta run usa starters y tienda de ${trainer.region}. Completar la liga marcará este prota en el título.`
        : 'La primera compra del Pokémart completa el plan: aguantar, escalar o acelerar.']),
    ]),
  ]);
}

function renderRivalStarterContext() {
  const player = currentRivalPlayer();
  const isOnline = state.rival?.transport === 'online';
  return el('aside', { class: 'starter-context rival-starter-context' }, [
    el('div', { class: 'starter-rival-card' }, [
      el('div', { class: 'starter-card-kicker' }, ['ENTRENADOR']),
      el('div', { class: 'starter-rival-main' }, [
        el('img', {
          class: 'starter-rival-sprite pixel',
          src: `https://play.pokemonshowdown.com/sprites/trainers/${player?.sprite ?? 'red'}.png`,
          alt: player?.name ?? 'Jugador',
        }),
        el('div', { class: 'starter-rival-copy' }, [
          el('strong', {}, [player?.name ?? 'Jugador']),
          el('span', {}, [player?.region ? `${player.region} · Gen ${player.generation}` : 'Duelo 1v1 local']),
          el('div', { class: 'starter-rival-type' }, [state.rival?.transport === 'online' ? 'Pool de su generación' : 'Mejor de 5 rondas']),
        ]),
      ]),
      el('div', { class: 'starter-rule-chip' }, [
        el('span', {}, ['Rival Link']),
        el('strong', {}, [isOnline
          ? 'Tu protagonista fija generación, starters y tienda. Nadie puede repetir personaje.'
          : 'Prepara en secreto, pulsa LISTO y pasa el dispositivo.']),
      ]),
    ]),
    el('div', { class: 'starter-draft-note' }, [
      el('span', {}, [isOnline ? 'SALA' : 'PLAN']),
      el('strong', {}, [isOnline ? 'Cuando elijas, espera a los demás.' : 'Gana por HP y victorias.']),
      el('p', {}, [isOnline
        ? 'La pantalla de sala te dirá exactamente quién falta para avanzar.'
        : 'Cada ronda da oro a ambos. Perder duele, pero también activa bonus de remontada.']),
    ]),
  ]);
}

function packCard(pack) {
  const totals = pack.pokemon.reduce((acc, speciesId) => {
    const stats = SPECIES[speciesId].stats;
    acc.hp += stats.hp;
    acc.atk += stats.atk;
    acc.spd += stats.spd;
    return acc;
  }, { hp: 0, atk: 0, spd: 0 });
  const read = packRead(pack, totals);

  return el('button', {
    class: `starter-card ${pack.id}`,
    onClick: () => {
      playSfx('pack');
      chooseStarterPack(pack.id);
    },
  }, [
    el('div', { class: 'starter-card-head' }, [
      el('span', { class: 'starter-pack-name' }, [pack.name]),
      el('span', { class: 'starter-pack-tag' }, [pack.tagline]),
    ]),
    el('div', { class: 'starter-pack-read' }, [
      el('span', { class: `starter-archetype ${pack.id}` }, [read.archetype]),
      el('strong', {}, [read.matchup]),
    ]),
    el('div', { class: 'starter-mons' }, pack.pokemon.map((speciesId) => {
      const species = SPECIES[speciesId];
      return el('div', { class: 'starter-mon' }, [
        el('img', {
          class: 'starter-mon-sprite pixel',
          src: ANIMATED_FRONT(speciesId),
          alt: species.name,
          onerror: function () {
            if (this.src.includes('/gen5ani/')) this.src = STATIC_FRONT(speciesId);
          },
        }),
        el('div', { class: 'starter-mon-name' }, [species.name]),
        el('div', { class: 'starter-mon-types' }, species.types.map(typeBadge)),
      ]);
    })),
    el('div', { class: 'starter-pack-stats' }, [
      statChip('HP', totals.hp),
      statChip('ATQ', totals.atk),
      statChip('VEL', totals.spd),
    ]),
    el('div', { class: 'starter-pack-bars' }, [
      planBar('Aguante', read.scores.bulk),
      planBar('Presión', read.scores.pressure),
      planBar('Ritmo', read.scores.tempo),
    ]),
    el('p', { class: 'starter-plan' }, [pack.plan]),
    el('div', { class: 'starter-card-cta' }, [state.mode === 'rival' ? 'Elegir en secreto' : 'Elegir pack']),
  ]);
}

function statChip(label, value) {
  return el('span', { class: `starter-stat-chip ${label.toLowerCase()}` }, [
    el('span', {}, [label]),
    el('strong', {}, [String(value)]),
  ]);
}

function planBar(label, value) {
  return el('div', { class: 'starter-plan-bar' }, [
    el('span', {}, [label]),
    el('div', { class: 'starter-plan-track' }, [
      el('i', { style: { '--value': Math.max(6, Math.min(100, value)) } }),
    ]),
  ]);
}

function packRead(pack, totals) {
  if (state.mode === 'rival') {
    const player = currentRivalPlayer();
    return {
      archetype: ({ garden: 'Control', tide: 'Escala', dojo: 'Tempo' })[pack.id] ?? 'Flexible',
      matchup: player?.generation ? `Pool Gen ${player.generation}` : 'Apertura equilibrada',
      scores: packScores(totals),
    };
  }

  const opener = currentLeagueTrainers()[0];
  const bestPressure = pack.pokemon.reduce((best, speciesId) => {
    const species = SPECIES[speciesId];
    const pressure = opener.team.reduce((max, targetId) => {
      const target = SPECIES[targetId];
      return target ? Math.max(max, effectiveness(species.move.type, target.types)) : max;
    }, 0);
    return pressure > best ? pressure : best;
  }, 0);
  const archetypes = {
    garden: 'Control',
    tide: 'Escala',
    dojo: 'Tempo',
  };
  const matchup = bestPressure >= 2
    ? `Castiga a ${opener.name} ×${bestPressure}`
    : bestPressure > 1
      ? `Presión favorable ×${bestPressure.toFixed(1)}`
      : 'Combate de ejecución';
  return {
    archetype: archetypes[pack.id] ?? 'Flexible',
    matchup,
    scores: packScores(totals),
  };
}

function packScores(totals) {
  return {
    bulk: Math.round((totals.hp / 190) * 100),
    pressure: Math.round((totals.atk / 150) * 100),
    tempo: Math.round((totals.spd / 190) * 100),
  };
}
