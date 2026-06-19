<div align="center">

<img src="docs/screenshots/01-title.png" width="640" alt="Poké Autobattler" />

# ⚔️ Poké Autobattler

**Un auto-battler de mochilas estilo Super Auto Pets / TFT en el universo Pokémon: monta tu equipo, activa sinergias y derrota a los 9 Líderes de Gimnasio.**

[![▶ jugar ahora](https://img.shields.io/badge/▶_jugar_ahora-2ea44f?style=flat-square)](https://gavilanbe.github.io/poke-autobattler/)
&nbsp;
[![Vite](https://img.shields.io/badge/Vite-5-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev/)
[![JavaScript](https://img.shields.io/badge/JavaScript-vanilla-F7DF1E?style=flat-square&logo=javascript&logoColor=black)](https://developer.mozilla.org/docs/Web/JavaScript)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow?style=flat-square)](LICENSE)

</div>

---

## Qué es esto

Poké Autobattler es un **auto-battler por turnos** jugable en el navegador, al estilo de *Super Auto Pets* y *Teamfight Tactics*, ambientado en el universo Pokémon. Entre rondas compras y combinas tu equipo en una tienda; cuando estás listo, el combate se resuelve **automáticamente** con un simulador propio. Reúne copias para evolucionar, encadena sinergias de tipo, equipa objetos y aguanta hasta vencer a los **9 Líderes de Gimnasio** antes de quedarte sin HP. 🔴⚪

> Sprites cortesía de [Pokémon Showdown](https://play.pokemonshowdown.com/). Proyecto hobby, sin ánimo de lucro.

## 📖 La historia

Empiezas eligiendo a tu **Comandante** y un **pack inicial** que define tu plan: *Jardín* (verde, aguanta y escala sin depender de un golpe perfecto), *Marea* (azul, arranque irregular pero picos fuertes) o *Dojo* (rojo, tempo directo que castiga rápido). A partir de ahí es tu equipo contra una **liga regional** de líderes con sus equipos canónicos. Cada victoria te deja elegir una insignia: una recompensa permanente que moldea el resto de la partida. Pierde toda tu vida y la run termina.

## 🎮 Cómo se juega

Todo se maneja con el ratón: clic y arrastrar.

| Acción | Cómo |
| --- | --- |
| 🛒 Comprar Pokémon / objetos | Clic en la tienda (3 oro Pokémon, 2 oro objeto) |
| 🔄 Refrescar / bloquear slots | Botones de la tienda |
| 🧬 Evolucionar | Compra copias de una misma línea para llenar su medidor EVO |
| 🔗 Activar sinergias | Combina tipos únicos en tu equipo |
| 🎒 Equipar objeto | Clic en el objeto, luego en el Pokémon que lo llevará |
| 🪑 Reordenar el banco | Arrastra entre activo y reserva (la posición importa) |
| 💰 Vender | Ratón sobre un Pokémon → botón de venta (refund 1 oro) |
| ⚔️ Combatir | Pulsa el botón de combate: la batalla es automática |

## 📸 Capturas

| | |
| --- | --- |
| ![Equipo inicial](docs/screenshots/02-play.png) | ![Tablero de juego](docs/screenshots/03-action.png) |

## ▶️ Jugar

**En línea:** [https://gavilanbe.github.io/poke-autobattler/](https://gavilanbe.github.io/poke-autobattler/)

**En local** (necesitas Node.js; los módulos ES no cargan desde `file://`, así que hace falta un servidor):

```bash
npm install
npm run dev
```

Abre la URL que muestre Vite (normalmente `http://localhost:5173`). Otros comandos:

```bash
npm run build     # build de producción en dist/
npm run preview   # sirve la build localmente
```

> Existe además un servidor Node opcional (`server.mjs`, `npm run server`) para un modo online en tiempo real. **No forma parte del despliegue en GitHub Pages**, que sirve únicamente el cliente estático.

## 🛠️ Bajo el capó

- 🟨 **JavaScript vanilla** (módulos ES) — sin framework de UI.
- 🧠 **Simulador de combate propio** y lógica de economía, evolución y sinergias en `src/state.js`.
- 🎨 **HTML + CSS puro** para toda la interfaz, con estética pixel-art (fuentes *Press Start 2P* y *Pixelify Sans*).
- 🖼️ **Sprites** de [Pokémon Showdown](https://play.pokemonshowdown.com/).
- 🎵 **Música y efectos** generados desde código.
- ⚡ **[Vite 5](https://vitejs.dev/)** como dev server y bundler.
- 🟩 Servidor **Node** opcional (`server.mjs`) para el modo online (no desplegado en Pages).
- Desplegado en **GitHub Pages** mediante **GitHub Actions**.

## 📦 Créditos

Hecho por [@gavilanbe](https://github.com/gavilanbe). Sprites de Pokémon Showdown. Uno más de mi colección de juegos web hobby. 🎮

## 📄 Licencia

[MIT](LICENSE)
