# ⚔️ Poké Autobattler

Un auto-battler por turnos al estilo *Super Auto Pets* / *Teamfight Tactics* ambientado en el universo Pokémon. Reúne, evoluciona y combina tu equipo entre rondas, activa sinergias de tipo, equipa objetos y vence a los 9 Líderes de Gimnasio antes de quedarte sin HP. 🔴⚪

> Sprites cortesía de [Pokémon Showdown](https://play.pokemonshowdown.com/). Proyecto hobby, sin ánimo de lucro.

## ✨ Características

- 🛒 **Tienda y economía**: compra Pokémon (3 oro) y objetos (2 oro), refresca, bloquea slots, busca counters y gestiona el interés (+1 oro por cada 5 guardados).
- 🧬 **Evolución por copias**: comprar copias de una misma línea llena su medidor EVO, ponderado por stats finales, STAB, typing y rareza.
- 🔗 **Sinergias de tipo**: combina tipos únicos para activar buffs de equipo (2 Fuego = +15% ATQ, 2 Agua = +20% HP, 2 Eléctrico = +25% VEL, etc.).
- 🎒 **Objetos y habilidades**: equipa objetos a Pokémon concretos; cada línea tiene una identidad propia (Caparazón, Combo, Drenaje, Intimidación...) que se activa en combate.
- 🏟️ **9 Líderes de Gimnasio**: progresión regional con equipos canónicos; al ganar eliges una insignia (recompensa permanente para esa run).
- 🪑 **Banco con roles posicionales**: reordena por arrastre entre activo y reserva; cada ranura (CORE, TEMPO, ANCHOR) tiene su rol.
- ⚔️ **Combate automático** con simulador propio y revanchas tras una derrota.
- 🌐 **Modo online opcional**: servidor Node incluido (`server.mjs`) para partidas en tiempo real.
- 🎵 **Música y efectos** generados desde código.

## 🚀 Cómo jugar / ejecutar

Necesita un servidor estático (los módulos ES no cargan desde `file://`). Lo más limpio es con Vite:

```bash
npm install
npm run dev
```

Abre la URL que te muestre (normalmente `http://localhost:5173`).

Otros comandos disponibles:

```bash
npm run build     # build de producción con Vite
npm run preview   # sirve el build de producción
npm run server    # arranca el servidor de modo online (Node)
```

## 🎮 Controles

- 🖱️ **Ratón**: toda la interacción es por clic y arrastrar.
- 🛒 Clic en la tienda para comprar Pokémon y objetos.
- 🔀 Arrastra Pokémon entre el banco activo y la reserva para reordenar (la posición importa).
- 🎒 Clic en un objeto y luego en el Pokémon que lo llevará.
- 💰 Ratón sobre un Pokémon → botón rojo para venderlo (refund: 1 oro).
- ⚔️ Pulsa el botón de combate cuando estés listo: la batalla es automática.

## 🛠️ Tecnología

- 🟨 **JavaScript vanilla** (módulos ES) — sin framework de UI.
- ⚡ **Vite** como dev server y bundler.
- 🟩 **Node.js** (`server.mjs`, `http` nativo) para el modo online en tiempo real.
- 🎨 HTML + CSS puro para toda la interfaz (estilo pixel-art con fuentes *Press Start 2P* / *Pixelify Sans*).

## 📦 Parte de mi colección de juegos

Este es uno de mis juegos web hobby. Forma parte de mi colección personal de pequeños juegos hechos por diversión. 🎮
