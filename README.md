# Poké Tactics

Un auto-battler por turnos al estilo *Super Auto Pets* / *TFT* ambientado en el universo Pokémon. Reúne, evoluciona y combina tu equipo entre rondas. Activa sinergias de tipo, equipa objetos y vence a los 9 Líderes de Gimnasio antes de quedarte sin HP.

Sprites cortesía de [Pokémon Showdown](https://play.pokemonshowdown.com/).

## Cómo jugar

- **Pack inicial**: al empezar eliges entre tres planes de partida. Cada uno trae 2 Pokémon y orienta la build.
- **Comprar Pokémon** (tienda inferior): cuestan 3 oro. Si ya tienes una línea compatible en activo o reserva, comprar otra copia sube su medidor de evolución.
- **Evolucionar**: la mayoría de líneas necesita 2 copias extra para evolucionar; las evoluciones de etapa 3 y payoffs como Magikarp necesitan 3. Ej.: compra Bulbasaur dos veces para subir a Ivysaur, y luego tres copias más para llegar a Venusaur.
- **Sinergias**: combina tipos para activar buffs de equipo (2 Fuego = +15% ATQ, 2 Agua = +20% HP, 2 Eléctrico = +25% VEL, etc.). Las sinergias cuentan especies *únicas*.
- **Objetos**: cuestan 2 oro. Haz clic en el objeto y luego en el Pokémon que lo llevará.
- **Reserva**: cuando el equipo activo está lleno, las compras nuevas van a una reserva de 4 huecos. Arrastra entre activo y reserva o usa “AL CAMPO”.
- **Habilidades**: cada línea tiene una identidad propia (Caparazón, Combo, Drenaje Semilla, Intimidación, etc.) que se activa durante el combate.
- **Insignias**: al vencer a un líder eliges una recompensa permanente para esa run.
- **Reordenar**: arrastra Pokémon en el banco. La posición *importa* — las primeras ranuras son la frontline y reciben los ataques antes.
- **Vender**: ratón sobre un Pokémon → botón rojo en la esquina (refund: 1 oro).
- **Refrescar tienda**: 1 oro. Bloquea la tienda para mantener los slots actuales hasta la próxima ronda.
- **Buscar counter**: 2 oro. Rellena parte de la tienda con Pokémon que tienen ataques eficaces contra el líder actual.
- **Combatir**: pulsa el botón cuando estés listo. La batalla es automática.

### Economía

- Ingreso por combate = `base de ronda + interés + bonus`
- **Interés**: +1 oro por cada 5 oro guardado (máx +3)
- **Victoria**: +1 oro
- **Empate**: +1 oro
- **Derrota**: +2 oro de remontada y revancha contra el mismo líder
- **Racha**: bonus por victoria consecutiva (máx +2)

### Pérdida de HP

Si pierdes un combate pierdes HP según ronda y supervivientes enemigos. Empiezas con 12. A 0 → game over.
Solo avanzas de líder al ganar; perder o empatar te manda a preparar una revancha.

## Ejecutar

Necesita un servidor estático (los módulos ES no cargan desde `file://`). La forma más limpia es con Vite:

```bash
cd ~/projects/poke-tactics
npm install
npm run dev
```

Y abre la URL que te muestre (típicamente `http://localhost:5173`).

Alternativas sin Vite:

```bash
# Python (incluido en macOS)
python3 -m http.server 8000
# luego abre http://localhost:8000

# Node sin instalar nada extra
npx serve .
```

## Estructura

```
poke-tactics/
├── index.html          # entry HTML
├── styles.css          # toda la UI
├── package.json        # vite (opcional)
└── src/
    ├── main.js         # bootstrap + phase router
    ├── state.js        # game state + shop logic
    ├── data/
    │   ├── pokemon.js  # roster (15 líneas evolutivas)
    │   ├── items.js    # objetos equipables
    │   ├── synergies.js# rasgos de tipo
    │   ├── trainers.js # líderes de gimnasio
    │   └── types.js    # tabla de tipos + colores
    ├── game/
    │   └── battle.js   # simulador de combate
    └── ui/
        ├── components.js # slot, tooltip, toast
        ├── title.js
        ├── shop.js
        ├── battle.js
        └── result.js
```

## Ideas para extender

- Más generaciones de Pokémon (gen2-9)
- Más sinergias (Hada, Hielo, Acero, Bicho, Tierra)
- Eventos aleatorios entre rondas (huevo misterioso, intercambio, gym desafío)
- Modo *Endless* tras vencer al final
- Persistencia de meta-progreso (Pokédex desbloqueada → buffs permanentes)
- Multijugador asíncrono (subes tu mejor equipo, te enfrentas al de otro jugador)
- Más habilidades por línea y eventos de ruta entre líderes
