# Guia de pipeline visual con imagegen

Esta guia sirve para pedir assets con sentido y evitar el problema de "pegatinas bonitas" aplicadas sin un lugar claro. La regla principal:

**Un asset = una zona concreta = un tamano concreto = un anclaje concreto = una funcion concreta.**

Antes de generar cualquier imagen, hay que saber donde vive, que tapa, que deja libre, en que estados aparece y como se valida.

## Pipeline recomendado

### 1. Mapa de zona

Primero elegimos la zona exacta de UI:

- `title`: pantalla de titulo, logo, botones, selector de entrenador.
- `starter`: seleccion de pack inicial, cards, arquetipos, rival preview.
- `prep`: preparacion, header, oro, coach, equipo activo, reserva, tienda.
- `shop`: slots de tienda, coste, lock, reroll, counter, seleccion de item/MT.
- `team`: slot activo, slot reserva, roles de posicion, drag/swap, items equipados.
- `battle`: HUD, barras HP, dialogo, controles, combat feed, FX.
- `result`: victoria, derrota, empate, recompensas, insignias.
- `rival-online`: sala, codigo, ready, jugadores, duelo, resultado online.
- `tutorial-feedback`: tutorial, foco, tooltip, toast, avisos.

### 2. Subtipo

Luego elegimos el subtipo. Ejemplos:

- `frame`: marco decorativo que contiene contenido.
- `plate`: placa pequena para texto corto.
- `button`: fondo de boton o icono de accion.
- `icon`: simbolo pequeno.
- `badge`: insignia de estado o recompensa.
- `meter`: barra, track o relleno.
- `slot`: contenedor para una pieza, Pokemon, item o reserva.
- `fx`: efecto visual animado o puntual.
- `overlay`: foco, seleccion, hover, target.
- `empty-state`: placeholder para hueco vacio.

### 3. Spec del asset

Cada asset se define asi:

```txt
Asset id:
Zona:
Subtipo:
Uso:
Tamano CSS:
Canvas fuente:
Safe area:
Anclaje:
Estados:
Contenido encima:
Restricciones:
```

Ejemplo:

```txt
Asset id: prep-shop-slot-frame
Zona: prep/shop
Subtipo: slot/frame
Uso: marco de cada carta de tienda
Tamano CSS: 160x188 px
Canvas fuente: 512x640 PNG
Safe area: centro libre para sprite, nombre, coste y hint
Anclaje: center
Estados: normal, hover, selected, disabled, unaffordable
Contenido encima: sprite Pokemon/item/MT, coste, etiqueta tactica
Restricciones: no texto, no logos oficiales, no magenta dentro del asset
```

### 4. Generacion

Para assets transparentes se usa fondo magenta `#ff00ff`, luego se quita localmente. Pedir siempre:

- Fondo plano `#ff00ff`.
- Sin sombras proyectadas al fondo.
- Sin texto salvo que se pida literal.
- Piezas separadas si es sheet.
- Padding suficiente.
- No usar magenta/rosa dentro del asset.

### 5. Normalizacion

Despues de generar:

- Quitar magenta a alpha.
- Recortar por alpha.
- Recentrar en canvas estandar.
- Mantener padding consistente.
- Crear preview con fondo checker.
- Guardar manifest con tamano, anclaje y safe area.

### 6. Integracion

No aplicar assets globalmente si no fueron disenados para esa zona. Integrar con clases dedicadas:

```css
.prep-shop-slot-frame {}
.prep-wallet-hud-frame {}
.battle-dialog-frame {}
.result-medal-win {}
.tutorial-focus-frame {}
```

### 7. QA visual

Antes de darlo por bueno:

- Screenshot desktop.
- Screenshot mobile.
- Texto no pisa asset.
- El asset no tapa informacion importante.
- Hover, selected, disabled y error se leen.
- El oro sigue visible al hacer scroll.
- Los FX no ocultan HP ni resultado.

## Familias y subtipos

### A. Foundations / chrome

Son piezas base reutilizables, pero no decoracion suelta.

Subtipos:

- `panel-frame`: marco grande para modal, lobby, resultado.
- `card-frame`: marco para card individual.
- `button-plate`: fondo de boton.
- `input-frame`: campo de texto.
- `tab-frame`: pestanas activas/inactivas.
- `dialog-frame`: caja de dialogo de batalla.
- `tooltip-frame`: tooltip pequeno.
- `toast-frame`: mensaje temporal.
- `meter-frame`: barras vacias.
- `meter-fill`: rellenos de barras.
- `corner-cap`: esquinas decorativas.
- `separator`: divisores y remaches.

Que pedir:

```txt
Genera familia foundations/chrome, subtipo card-frame.
Necesito 4 variantes: neutral, red, blue, gold.
Uso: cards de seleccion, sin texto, centro limpio.
Canvas 512x640, safe area central 70%.
Fondo magenta plano #ff00ff.
```

### B. Prep / economia

Assets para que el jugador entienda oro, coste y gasto pendiente.

Subtipos:

- `wallet-hud`: bloque de oro actual.
- `cost-chip`: moneda + coste.
- `interest-chip`: interes actual.
- `pending-cost`: "si compras esto te queda X".
- `income-pop`: ganancia de oro.
- `spend-pop`: gasto de oro.
- `lock-indicator`: tienda bloqueada.
- `reroll-button-icon`: refrescar tienda.
- `counter-button-icon`: buscar counter.
- `afford-state`: puede/no puede pagar.

Que pedir:

```txt
Genera familia prep/economy, subtipo wallet-hud.
Uso: barra pegajosa visible sobre equipo y tienda.
Tamano CSS 360x74, canvas 1024x256.
Safe area izquierda para icono de monedas, centro para numero grande, derecha para interes.
Variantes: normal, low-gold, pending-spend.
Sin texto ni numeros.
Fondo #ff00ff.
```

### C. Prep / shop

Assets para tienda. Aqui hay que ser muy exactos porque conviven sprites, nombres, costes y hints.

Subtipos:

- `shop-slot-pokemon`: marco de Pokemon en tienda.
- `shop-slot-item`: marco de objeto.
- `shop-slot-tm`: marco de MT.
- `shop-slot-empty`: hueco vacio.
- `shop-slot-selected`: overlay de seleccion.
- `shop-slot-disabled`: estado sin oro.
- `shop-hint-badge`: etiqueta tactica.
- `shop-evolution-badge`: evolucion disponible.
- `shop-plaque`: encabezado de tienda.

Que pedir:

```txt
Genera familia prep/shop, subtipo shop-slot-frame.
Necesito 3 variantes: pokemon, item, MT.
Tamano CSS 150x180, canvas 512x640.
Safe area: sprite arriba, nombre centro, coste abajo derecha, hint arriba derecha.
No poner texto. No poner criaturas.
Separar variantes con 64px de magenta.
```

### D. Prep / team

Assets para equipo activo, reserva y roles.

Subtipos:

- `active-slot-frame`: slot activo.
- `reserve-slot-frame`: slot de reserva.
- `empty-slot-token`: hueco vacio.
- `lane-role-chip`: front, guard, core, flex, anchor.
- `item-badge-frame`: objeto equipado.
- `tm-learned-badge`: MT aprendida.
- `drag-handle`: arrastrar/intercambiar.
- `drop-target`: destino valido.
- `evolution-meter`: progreso de evolucion.
- `promote-button`: subir desde reserva.

Que pedir:

```txt
Genera familia prep/team, subtipo lane-role-icons.
Necesito 5 iconos: front HP, guard shield, core sword, flex speed, anchor crown.
Uso: chips pequenos encima de slots activos.
Tamano final 28-40px.
Fondo magenta, sin texto.
```

### E. Battle / HUD

Assets funcionales de combate. Deben ser legibles y no tapar sprites.

Subtipos:

- `battle-top-hud`: cabecera de combate.
- `team-hp-bar`: vida global.
- `unit-hp-bar`: vida individual.
- `round-indicator`: ronda actual.
- `combat-feed-frame`: feed de eventos.
- `dialog-frame`: dialogo inferior.
- `speed-control`: botones 1x/2x/3x.
- `pause-button`: pausa.
- `skip-button`: saltar resultado.
- `status-tray`: estados activos.
- `nameplate`: nombre de unidad.

Que pedir:

```txt
Genera familia battle/hud, subtipo unit-hp-bar.
Necesito frame vacio y fill verde/amarillo/rojo.
Tamano CSS 96x12, canvas 384x64.
Debe leerse encima de campo de batalla.
Sin texto.
```

### F. Battle / FX

FX separados por funcion, no una explosion generica para todo.

Subtipos:

- `damage-hit`: golpe fisico.
- `critical-hit`: critico.
- `heal`: curacion.
- `shield-block`: bloqueo.
- `speed-buff`: velocidad.
- `attack-buff`: ataque.
- `debuff`: bajada de stat.
- `status-poison`: veneno.
- `status-burn`: quemadura.
- `status-paralyze`: paralisis.
- `type-fire`, `type-water`, `type-electric`, etc.
- `ko`: derrota de unidad.
- `synergy-activate`: sinergia activada.
- `evolution`: evolucion.
- `gold-income`: oro ganado.
- `targeting`: reticula objetivo.

Que pedir:

```txt
Genera familia battle/fx, subtipo type-hit-fx.
Necesito 6 efectos: fire, water, electric, grass, psychic, dark.
Tamano final 96-160px.
Cada efecto separado con 80px de magenta.
Sin numeros, sin texto, sin personajes.
Debe funcionar sobre sprites pixel-art.
```

### G. Progression / results

Assets para que los resultados tengan jerarquia.

Subtipos:

- `result-win-medal`.
- `result-loss-medal`.
- `result-draw-medal`.
- `scoreboard-frame`.
- `reward-card-frame`.
- `badge-choice-frame`.
- `badge-icon-frame`.
- `league-progress-node`.
- `champion-crown`.
- `gameover-smoke`.
- `victory-confetti`.

Que pedir:

```txt
Genera familia results, subtipo result-medals.
Necesito win, lose, draw.
Uso: encima del titulo del resultado.
Tamano CSS 96x96, canvas 384x384.
Sin texto. Simbolos claros: copa, escudo roto, balanza.
```

### H. Title / starter / lobby

Assets de entrada y eleccion, mas grandes y con mas personalidad.

Subtipos:

- `title-logo-plaque`.
- `start-button-hero`.
- `rival-button-hero`.
- `trainer-card-frame`.
- `trainer-selected-overlay`.
- `starter-pack-card`.
- `starter-archetype-icon`.
- `online-room-card`.
- `room-code-key`.
- `ready-badge`.
- `connection-status`.

Que pedir:

```txt
Genera familia title/starter, subtipo starter-pack-card.
Necesito 3 variantes: garden, tide, dojo.
Tamano CSS 280x360, canvas 768x1024.
Safe area superior para nombre, centro para tres sprites, inferior para stats.
No texto, no criaturas generadas.
```

### I. Tutorial / feedback

Assets de ayuda, sin robar atencion al juego.

Subtipos:

- `tutorial-modal-frame`.
- `tutorial-focus-frame`.
- `tutorial-step-pip`.
- `choice-selected-overlay`.
- `tooltip-frame`.
- `toast-success`.
- `toast-error`.
- `toast-warning`.
- `inline-help-icon`.
- `attention-pulse`.

Que pedir:

```txt
Genera familia tutorial-feedback, subtipo focus-overlay.
Uso: destacar una zona de UI durante tutorial.
Canvas 512x256.
Debe ser un marco luminoso escalable, no tapar el contenido.
Fondo magenta, sin texto.
```

## Plantilla para pedirme assets

Copia esto y rellena:

```txt
Quiero assets con imagegen para:

Familia:
Subtipo:
Zona exacta de la UI:
Problema que resuelve:
Tamano CSS final:
Canvas fuente:
Safe area:
Anclaje:
Estados/variantes:
Contenido que ira encima:
Estilo:
Restricciones:
Como validar:
```

Ejemplo completo:

```txt
Quiero assets con imagegen para:

Familia: prep/shop
Subtipo: shop-slot-frame
Zona exacta de la UI: cartas de tienda en la fase de preparacion
Problema que resuelve: diferenciar Pokemon, item y MT sin depender solo de texto
Tamano CSS final: 150x180
Canvas fuente: 512x640
Safe area: centro libre para sprite y nombre; coste abajo derecha; hint arriba derecha
Anclaje: center
Estados/variantes: normal, hover, selected, disabled
Contenido que ira encima: sprite, nombre, tipos, coste, hint
Estilo: Pokemon-like tactico, pixel/painterly, bordes negros, metal y papel
Restricciones: sin texto, sin logos oficiales, fondo #ff00ff
Como validar: screenshot mobile y desktop, no solapa coste ni nombre
```

## Lo que no hay que pedir

Evitar:

```txt
Haz assets de toda la UI.
Haz iconos bonitos.
Hazlo mas espectacular.
Haz una sheet con todo lo que se te ocurra.
```

Mejor:

```txt
Haz la familia prep/shop, subtipo shop-slot-frame, con variantes normal/selected/disabled, safe area para sprite y coste.
```

## Definition of done

Un paquete de assets esta terminado cuando tiene:

- Sheet magenta original.
- Version transparente.
- Recortes con nombres estables.
- Preview de recortes.
- Manifest con tamano y uso.
- CSS/JS aplicado solo en su zona.
- Screenshot desktop/mobile.
- Estados normal, hover, selected, disabled revisados.

