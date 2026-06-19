# GDD actual y propuesta de coherencia

## Lectura rapida

Este documento describe el juego tal como existe ahora en el proyecto, evalua su coherencia de diseño y propone una direccion 2.0 mas enfocada.

El juego actual es un auto-battler de entrenadores inspirado por Pokemon, Super Auto Pets y TFT. Su mejor nucleo no es "chess"; es: **leer el proximo lider, preparar una respuesta con recursos limitados y ver si tu formacion de 5 aguanta el combate automatico**.

La propuesta es convertirlo en **Poké Autobattler** (subdirección: Gym Gauntlet): una liga roguelite de combates tacticos donde cada ronda pregunta algo claro, cada compra responde a una necesidad visible y cada derrota ensena una leccion explicita.

---

# 0. Como se juega ahora mismo

Esta seccion explica el juego como reglas reales de jugador, no como vision de diseño.

## 0.1 Que haces en una partida

En Liga:

1. Eliges protagonista/generacion en la pantalla de titulo.
2. Eliges uno de tres packs iniciales: Jardin, Marea o Dojo.
3. Entras a preparacion con 5 oro, 16 HP, 5 ranuras activas y 4 de reserva.
4. Ves al lider actual, su tipo, su equipo y su regla especial.
5. Compras en una tienda de 5 slots.
6. Ordenas tu equipo en las 5 ranuras.
7. Puedes equipar objetos y enseñar MTs.
8. Pulsas combatir.
9. La batalla se juega sola.
10. Si ganas, avanzas de lider y eliges insignia.
11. Si pierdes o empatas, no avanzas: preparas revancha contra el mismo lider.
12. Si tu HP llega a 0, pierdes la run.

El jugador no controla ataques durante la pelea. El juego se decide en preparacion.

## 0.2 Que hay en la tienda

Cada tienda tiene 5 slots. Cada slot puede ser:

- Pokemon.
- Objeto.
- MT.

Costes:

- Pokemon: 3 oro.
- Objeto: 2 oro.
- MT: 2 oro.
- Reroll: 1 oro.
- Buscar counter: 2 oro.
- Vender Pokemon: devuelve 1 oro.

Probabilidades por slot:

- 18% objeto.
- 16% MT.
- 66% Pokemon aproximadamente.

La tienda no usa todos los Pokemon a la vez. Usa el pool de la generacion del protagonista.

Ademas, la tienda pondera lo que sale. Da mas peso a:

- Pokemon de tu generacion.
- Pokemon cuya rareza ya toca por ronda.
- Copias de lineas que ya tienes y pueden evolucionar.
- Pokemon que acercan una sinergia.
- Pokemon que tienen buen matchup contra el lider actual.
- Pokemon que cubren roles que faltan en tu equipo, como tanque o carry.

Esto significa que la tienda intenta ayudarte, pero no te lo explica de forma suficientemente clara.

## 0.3 Que Pokemon aparecen en la tienda

La tienda solo vende formas base. Las evoluciones se consiguen comprando copias.

### Gen 1 / Kanto

Caterpie, Pidgey, Rattata, Magikarp, Oddish, Bellsprout, Bulbasaur, Charmander, Squirtle, Pikachu, Voltorb, Vulpix, Geodude, Machop, Diglett, Grimer, Sandshrew, Abra, Gastly, Eevee, Staryu, Koffing, Magnemite, Poliwag, Shellder, Rhyhorn, Growlithe, Onix, Snorlax, Lapras, Dratini.

### Gen 2 / Johto

Sentret, Hoothoot, Spinarak, Hoppip, Chikorita, Cyndaquil, Totodile, Mareep, Chinchou, Teddiursa, Tyrogue, Wooper, Phanpy, Murkrow, Misdreavus, Houndour, Swinub, Heracross, Sneasel, Skarmory, Larvitar.

### Gen 3 / Hoenn

Zigzagoon, Poochyena, Taillow, Wingull, Lotad, Treecko, Torchic, Mudkip, Shroomish, Nincada, Makuhita, Meditite, Electrike, Numel, Ralts, Aron, Nosepass, Duskull, Swablu, Spheal, Trapinch.

### Gen 4 / Sinnoh

Bidoof, Starly, Budew, Cherubi, Turtwig, Chimchar, Piplup, Shinx, Buizel, Shellos, Cranidos, Shieldon, Skorupi, Bronzor, Drifloon, Spiritomb, Hippopotas, Snover, Riolu, Gible.

### Gen 5 / Teselia

Patrat, Pidove, Sewaddle, Tympole, Snivy, Tepig, Oshawott, Sandile, Timburr, Sawk, Blitzle, Darumaka, Dwebble, Drilbur, Joltik, Litwick, Vanillite, Cubchoo, Axew, Deino, Larvesta.

Algunos Pokemon aparecen solo como enemigos de lideres y no salen en tienda. Por ejemplo, muchos equipos de gimnasio usan especies canonicas aunque no sean parte del pool comprable.

## 0.4 Cuando aparecen rarezas

La rareza no cambia el precio. Todos los Pokemon cuestan 3 oro. La rareza cambia la probabilidad y desde que ronda pueden aparecer.

Regla practica:

- Rondas 1-2: salen rarezas 1 y 2.
- Ronda 3: entra rareza 3.
- Ronda 5: entra rareza 4.
- Ronda 7: entra rareza 5.

Las rarezas 5, como Dratini/Larvitar/Trapinch/Gible/Axew/Deino/Larvesta, aparecen tarde y con poco peso. Si ya empezaste una linea legendaria/premium, sus copias pesan mas para que evolucionarla sea posible.

## 0.5 Como evolucionan los Pokemon

Comprar una copia de una linea que ya tienes no crea otro Pokemon si hay una evolucion posible. En su lugar sube el medidor EVO del Pokemon existente.

Ejemplo:

- Tienes Bulbasaur.
- Compras otro Bulbasaur.
- Bulbasaur gana progreso EVO.
- Cuando llega al requisito, evoluciona a Ivysaur.
- Luego nuevas copias de Bulbasaur pueden avanzar a Ivysaur hacia Venusaur.

Reglas importantes:

- Las evoluciones no aparecen en tienda.
- El Pokemon evolucionado conserva objeto.
- El Pokemon evolucionado conserva MT aprendida.
- La mayoria de evoluciones requieren 2 copias.
- Algunas lineas premium requieren 3.
- Payoffs muy fuertes pueden requerir 4.

## 0.6 Que hacen las 5 posiciones

Las posiciones son parte del sistema de combate. No son cosmeticas.

1. **FRONT / Muro:** +20% HP, -10% Velocidad.
2. **GUARD / Guardia:** recibe -12% daño.
3. **CORE / Nucleo:** +12% Ataque.
4. **FLEX / Tempo:** +15% Velocidad.
5. **ANCHOR / Remate:** +10% critico.

Los huecos vacios se respetan. Si solo tienes dos Pokemon, puedes colocarlos en CORE y ANCHOR, por ejemplo. El equipo no se compacta automaticamente al frente.

## 0.7 Como atacan los Pokemon

Cada Pokemon tiene un solo movimiento activo:

- Su movimiento natural.
- O una MT, si le enseñaste una.

No elige entre varios ataques. No hay IA de seleccion de movimientos. Cuando le toca actuar, usa su unico movimiento contra un objetivo elegido por reglas de targeting.

Orden de una batalla:

1. El juego crea los luchadores desde las ranuras.
2. Aplica bonus de posicion.
3. Aplica sinergias.
4. Aplica habilidades.
5. Aplica objetos.
6. Aplica reglas del lider.
7. Aplica insignias.
8. Empieza el combate.

Cada ronda de combate:

1. Se ordenan todos los Pokemon vivos por Velocidad.
2. El mas rapido actua primero.
3. Cada Pokemon vivo actua una vez.
4. Si un Pokemon muere antes de su turno, no actua.
5. Si un lado se queda sin Pokemon, la ronda se corta.

Empates de velocidad:

- Si empatan jugador y enemigo, el jugador tiene una ligera prioridad.
- Si empatan dentro del mismo lado, decide la posicion.

## 0.8 Como eligen objetivo

El objetivo depende del tipo del movimiento.

### Ataques melee / fisicos

Golpean siempre al enemigo vivo mas frontal.

Tipos melee actuales:

- Normal.
- Lucha.
- Veneno.
- Tierra.
- Volador.
- Bicho.
- Roca.
- Fantasma.
- Acero.

Esto hace que FRONT y GUARD puedan proteger al resto.

### Ataques ranged / especiales

Pueden pegar a la backline. No eligen siempre al ultimo, sino con peso hacia posiciones mas profundas.

Tipos ranged actuales:

- Fuego.
- Agua.
- Planta.
- Electrico.
- Psiquico.
- Hielo.
- Dragon.
- Siniestro.
- Hada.

Si hay 5 enemigos vivos, las probabilidades aproximadas por slot son:

- Slot 1: 1/15.
- Slot 2: 2/15.
- Slot 3: 3/15.
- Slot 4: 4/15.
- Slot 5: 5/15.

Por eso un atacante especial puede saltarse tu tanque, pero no de forma totalmente garantizada.

## 0.9 Como se calcula el daño

La formula exacta tiene muchos modificadores, pero la logica es:

Daño base:

- Ataque del Pokemon.
- Poder del movimiento.

Multiplicadores principales:

- STAB: si el movimiento coincide con un tipo del Pokemon, hace mas daño.
- Efectividad de tipo: x2, x0.5, x0, etc.
- Critico.
- Bonus de habilidad.
- Bonus de objeto.
- Bonus de sinergia.
- Bonus de insignia.
- Mitigacion defensiva.
- Regla del lider.

Ejemplo conceptual:

- Pikachu usando Electrico contra Water/Flying pega muy fuerte.
- Geodude en FRONT tiene mas HP y puede absorber ataques frontales.
- Un Pokemon con Banda Elegida pega mas fuerte.
- Un Pokemon con MT Hielo puede responder a Dragon/Volador aunque su especie original no fuera counter.

## 0.10 Como se decide quien gana una batalla

Al terminar:

1. Gana el lado con mas Pokemon vivos.
2. Si ambos lados tienen el mismo numero de vivos, gana el que tenga mas HP total.
3. Si tambien empatan en HP total, es empate.

En Liga:

- Victoria: avanzas al siguiente lider y curas hasta 2 HP.
- Derrota: pierdes HP, cobras bonus de remontada y repites lider.
- Empate: no avanzas, pero cobras algo de oro.

## 0.11 Que hacen los lideres

Los lideres no compran ni improvisan. Tienen equipos fijos por ronda.

Cada lider define:

- Equipo.
- Posiciones.
- Objetos opcionales.
- Regla especial.
- Tipo/tema principal.

Ejemplos:

- Brock: equipo Roca, recibe menos daño.
- Misty: Agua con mas Velocidad.
- Surge: Electricos con iniciativa/velocidad.
- Erika: regeneracion.
- Koga: veneno.
- Sabrina: critico y esquiva.
- Blaine: Fuego con mas Ataque.
- Giovanni: tanques reforzados.
- Lance: Dragon/Volador con Ataque y Velocidad.

En otras generaciones se reutiliza la misma idea: cada lider es un jefe con una regla.

## 0.12 Que son las sinergias

Las sinergias se calculan con el equipo activo, no con la reserva.

Si juntas suficientes Pokemon de un tipo, activas un bonus de equipo.

Ejemplos:

- 2 Fuego: mas Ataque.
- 2 Agua: mas HP.
- 2 Electrico: mas Velocidad.
- 3 Electrico: ademas paralisis al primer golpe.
- 2 Planta: regeneracion.
- 2 Roca: menos daño recibido.
- 2 Volador: iniciativa.
- 2 Dragon: Ataque y HP.

Regla real del codigo:

- Una especie unica cuenta como 1.
- Una copia duplicada de una especie ya vista cuenta como 0.5.
- El numero se redondea hacia abajo para activar tiers.

Ejemplo:

- Pikachu + Voltorb = 2 Electricos, activa sinergia.
- Pikachu + Pikachu = 1.5 Electricos, no llega a 2.

## 0.13 Que criterios debe usar el jugador

Cuando estas en tienda, las preguntas utiles son:

1. **Necesito ganar ahora o escalar?**
   - Si necesitas ganar ya, compra counters, MTs u objetos.
   - Si puedes aguantar, compra copias para evolucionar.

2. **Que amenaza tiene el lider?**
   - Mira tipo, regla y equipo enemigo.
   - Si el lider pega rapido, necesitas velocidad, frontline o Focus Sash.
   - Si regenera, necesitas burst o veneno.
   - Si tiene tanques, necesitas ventaja de tipo o penetracion.

3. **Mi formacion protege mi carry?**
   - Ataques melee van al frente.
   - Ataques ranged pueden buscar backline.
   - Un carry fragil en ANCHOR puede morir si el rival usa ataques especiales.

4. **Tengo cobertura real?**
   - No basta tener buenos stats.
   - Una MT correcta puede cambiar un matchup entero.

5. **Estoy gastando o guardando para interes?**
   - Cada 5 oro da interes.
   - Guardar oro acelera la economia, pero puede costar HP.

## 0.14 Que deberia entender el jugador despues de perder

Ahora mismo el juego no lo explica suficiente, pero las causas reales suelen ser:

- Tu FRONT murio demasiado pronto.
- El rival tenia mas Velocidad y actuo antes.
- Tus ataques eran poco eficaces por tipo.
- Te falto una MT de cobertura.
- No llegaste a una evolucion clave.
- Tu carry estaba en una posicion vulnerable.
- El lider tenia una regla que no countereaste.
- Tu composicion tenia muchas piezas sueltas sin sinergia ni rol claro.

Esta es precisamente la parte que el rediseño deberia mejorar con un informe post-combate.

## 0.15 Por que el equipo enemigo pega tan fuerte

Los enemigos pegan fuerte porque no son simples Pokemon base puestos en fila. El simulador les aplica muchas de las mismas capas que al jugador, mas capas propias de lider.

Capas que recibe el enemigo:

1. **Stats y movimientos de especies evolucionadas.**
   - Muchos lideres usan Pokemon ya evolucionados o de alto stat.
   - Ejemplo: Starmie, Raichu, Alakazam, Arcanine, Dragonite, Garchomp, Metagross.

2. **Roles de posicion.**
   - El enemigo tambien usa FRONT, GUARD, CORE, FLEX y ANCHOR.
   - Si un enemigo cae en CORE, gana +12% Ataque.
   - Si cae en FLEX, gana +15% Velocidad.
   - Si cae en ANCHOR, gana +10% critico.
   - El juego asigna automaticamente sus Pokemon a las posiciones que mejor les convienen, no los coloca al azar.

3. **Sinergias.**
   - El equipo enemigo tambien activa sinergias por tipos.
   - Si un lider trae varios Agua, Fuego, Electrico, Roca, Volador, etc., puede recibir buffs de equipo igual que el jugador.

4. **Habilidades de especie.**
   - Los enemigos si pueden tener habilidades si su especie esta registrada en `SPECIES_ABILITIES`.
   - Ejemplos: Pikachu/Raichu tienen Electricidad Estatica; Pidgey/Pidgeotto/Pidgeot tienen Viento Afin; Geodude/Onix tienen Robustez; Gyarados tiene Intimidacion.
   - Pero no todos los enemigos tienen habilidad. Muchas especies solo-de-lider no estan mapeadas con habilidad.

5. **Objetos de lider.**
   - Algunos lideres llevan objetos ya asignados.
   - Choice Band: +30% Ataque.
   - Choice Scarf: +30% Velocidad.
   - Life Orb: +20% dano.
   - Focus Sash: sobrevive a un golpe letal.
   - Leftovers: regenera.
   - Eviolite: reduce dano si no esta totalmente evolucionado.

6. **Regla especial del lider.**
   - Cada lider tiene una regla que suele buffar su identidad.
   - Brock: recibe menos dano.
   - Misty: Agua gana Velocidad.
   - Surge: Electricos ganan iniciativa/velocidad.
   - Erika: regeneracion.
   - Koga: veneno.
   - Sabrina: critico y esquiva.
   - Blaine: Fuego gana +18% Ataque.
   - Giovanni: tanques ganan HP/defensa.
   - Lance/Campeones Dragon: Dragon/Volador ganan Ataque y Velocidad.

7. **Escalado por ronda.**
   - En liga, desde ronda 2, los enemigos escalan automaticamente.
   - HP enemigo: +2.5% por ronda despues de la primera.
   - Ataque enemigo: +2% por ronda despues de la primera.
   - Velocidad enemiga: +1% por ronda desde ronda 5.
   - Poder del movimiento enemigo: +1.2% por ronda desde ronda 6.
   - En ronda 9 esto ya significa aproximadamente +20% HP, +16% Ataque, +5% Velocidad y +4.8% poder de movimiento.

8. **STAB y ventaja de tipo.**
   - Si el enemigo usa un movimiento de su mismo tipo, gana STAB.
   - Si ademas es supereficaz, el daño sube mucho.
   - STAB x1.5 + supereficaz x2 = x3 antes de otros buffs.
   - Si encima hay objeto, regla de lider o critico, el golpe puede parecer brutal.

Conclusion: si un enemigo te pega "demasiado", normalmente no es una sola razon. Puede ser CORE + STAB + ventaja de tipo + regla de lider + item + escalado de ronda.

## 0.16 Que NO reciben los enemigos

Los enemigos de liga no reciben todo lo que recibe el jugador.

No reciben:

- Insignias del jugador.
- Bonus de revancha del jugador.
- Economia.
- Tienda.
- Evolucion durante la run.
- Objetos comprados dinamicamente.

Si reciben:

- Posicion.
- Sinergias.
- Habilidades si estan mapeadas.
- Objetos predefinidos.
- Regla del lider.
- Escalado por ronda.

En Rival Link, el "enemigo" es otro jugador, asi que si puede tener objetos, MTs, compras, formacion y perks ranked.

## 0.17 Por que no estan todos los Pokemon de cada generacion

Ahora mismo cada generacion tiene un pool curado, no una Pokedex completa.

Hay tres razones principales.

### 1. Balance de tienda

La partida dura 9 rondas y la tienda tiene solo 5 slots. Si metes todos los Pokemon de una generacion, el pool se diluye demasiado.

Consecuencia:

- Verias menos copias de la misma linea.
- Evolucionar seria mucho mas dificil.
- Los counters aparecerian menos.
- El jugador sentiria que la tienda no tiene direccion.

Por eso el juego usa unas 20-31 bases por generacion, no cientos.

### 2. Cada Pokemon necesita datos hechos a mano

Cada especie necesita:

- Stats adaptados al juego.
- Tipo o tipos.
- Movimiento.
- Poder del movimiento.
- Evolucion.
- Rareza.
- Posible habilidad.
- Balance dentro de su generacion.

No se esta importando toda la Pokedex oficial con stats reales. Es una version abstraida para auto-battler.

### 3. Roles de diseno

El pool no busca ser "todos los Pokemon", sino cubrir funciones:

- Tanques.
- Carries.
- Tempo.
- Counters.
- Evoluciones baratas.
- Payoffs caros.
- Tipos clave para lideres.
- Lineas iconicas.

Por eso algunos Pokemon canonicos aparecen como enemigos de lider pero no como comprables. Sirven al encuentro, no necesariamente al draft.

Si se quisiera meter toda la generacion, habria que cambiar el sistema de tienda. Por ejemplo:

- Subpools por ruta.
- Packs por bioma.
- Baneo/rotacion de especies por run.
- Tienda por tipos.
- Mas slots.
- Mas rondas.
- Sistema de huevos o rutas para buscar familias concretas.

Meter todos sin cambiar tienda empeoraria el juego, aunque suene mas completo.

---

# 1. GDD del juego actual

## 1.1 Vision actual implementada

**High concept:** auto-battler por rondas donde eliges un pack inicial, compras Pokemon, objetos y MTs, ordenas un equipo de 5 ranuras, activas sinergias por tipo y derrotas una liga de 9 lideres antes de quedarte sin HP.

**Fantasia de jugador:** ser un entrenador que no controla los ataques durante el combate, sino la preparacion: draft, evolucion, formacion, counters, objetos y economia.

**Promesa jugable actual:** si entiendes el rival, los tipos y tu economia, puedes convertir una tienda aleatoria en una composicion ganadora.

**Estado de contenido inspeccionado:**

- 314 especies totales en datos, incluyendo especies de tienda y especies solo de lider.
- 114 especies base elegibles para tienda.
- 5 generaciones jugables: Kanto, Johto, Hoenn, Sinnoh y Teselia.
- Pools de tienda por generacion: Gen 1 tiene 31 bases, Gen 2 tiene 21, Gen 3 tiene 21, Gen 4 tiene 20, Gen 5 tiene 21.
- 45 encuentros de liga: 9 por generacion.
- 16 sinergias de tipo.
- 15 habilidades de linea.
- 8 objetos equipables.
- 14 MTs.
- 13 insignias/recompensas de liga.

## 1.2 Modos de juego

### Liga

Modo principal para un jugador.

Flujo:

1. En titulo eliges protagonista/generacion.
2. Empiezas con 5 oro y 16 HP.
3. Eliges uno de tres packs iniciales.
4. Preparas equipo en tienda.
5. Peleas contra el lider actual.
6. Si ganas, avanzas y eliges insignia.
7. Si pierdes o empatas, repites el mismo lider.
8. Si HP llega a 0, game over.
9. Si superas el ultimo lider/campeon, victoria y desbloqueo de la siguiente generacion.

Las generaciones se desbloquean secuencialmente: Gen 1 esta abierta por defecto; completar una generacion abre la siguiente. Tambien existen cheats en `window.pokeAutobattlerCheat` / `window.coliseoCheat`.

Rutas actuales:

- Gen 1: Brock > Misty > Lt. Surge > Erika > Koga > Sabrina > Blaine > Giovanni > Lance.
- Gen 2: Falkner > Bugsy > Whitney > Morty > Chuck > Jasmine > Pryce > Clair > Lance.
- Gen 3: Roxanne > Brawly > Wattson > Flannery > Norman > Winona > Tate & Liza > Wallace > Steven.
- Gen 4: Roark > Gardenia > Maylene > Wake > Fantina > Byron > Candice > Volkner > Cynthia.
- Gen 5: Trio Gres > Lenora > Burgh > Elesa > Clay > Skyla > Brycen > Drayden > Alder.

### Rival Link local

Modo 1v1 en el mismo dispositivo.

Flujo:

1. Dos jugadores preparan por turnos.
2. Cada uno elige pack inicial.
3. Cada ronda ambos compran, ordenan y pulsan listo.
4. El combate se resuelve como duelo automatico.
5. Gana quien sobreviva mejor tras un maximo de 5 rondas o deje al rival sin HP.

Actualmente es mas simple que online: usa esencialmente apertura Kanto y no aprovecha del todo los perfiles ranked de entrenadores.

### Rival Link online

Modo sala online de 2 a 5 jugadores con servidor Node.

Flujo:

1. Un host crea sala con codigo de 5 caracteres.
2. Los jugadores se unen con protagonista unico.
3. El host inicia la partida desde 2 jugadores.
4. Cada jugador elige pack de su generacion.
5. Cada jugador prepara y envia snapshot.
6. El servidor empareja vivos por ronda; si hay numero impar, un jugador descansa.
7. El servidor simula combate, aplica dano, ingresos y progreso.
8. La partida termina por eliminacion o tras 5 rondas.

Online si usa perfiles ranked por entrenador:

- Red: fundamentos compactos.
- Ethan: aguante.
- Brendan: tempo.
- Lucas: evolucion/ingenieria.
- Hilbert: variedad/adaptacion.

## 1.3 Loop principal

El loop real es:

1. **Anticipar:** ver lider actual, regla, tipo dominante, equipo enemigo y lectura del coach.
2. **Comprar:** usar tienda de 5 slots con Pokemon, objetos y MTs.
3. **Comprometer:** evolucionar lineas mediante copias, equipar objetos, ensenar MTs.
4. **Formar:** ordenar 5 ranuras activas y hasta 4 de reserva.
5. **Resolver:** simular batalla secuencial automatica.
6. **Recompensar/castigar:** aplicar resultado, oro, HP, racha, insignia o revancha.
7. **Iterar:** avanzar o preparar otra revancha.

## 1.4 Recursos y limites

Valores principales:

- HP inicial: 16.
- Oro inicial: 5.
- Equipo activo: 5 ranuras.
- Reserva: 4 ranuras.
- Tienda: 5 slots.
- Comprar Pokemon: 3 oro.
- Comprar objeto: 2 oro.
- Comprar MT: 2 oro.
- Reroll: 1 oro.
- Buscar counter: 2 oro.
- Vender Pokemon: +1 oro.
- Curacion al ganar en liga: hasta 2 HP.
- Dano maximo por derrota en liga: 3 HP.
- Bonus de remontada por derrota en liga: +3 oro.

## 1.5 Preparacion y tienda

La tienda mezcla tres tipos de slot:

- Pokemon.
- Objeto.
- MT.

Probabilidades por slot:

- 18% objeto.
- 16% MT.
- Resto Pokemon.

La tienda no es aleatoria pura. El pool de Pokemon se pondera por:

- Generacion seleccionada.
- Ronda/rareza disponible.
- Lineas ya empezadas que pueden evolucionar.
- Sinergias cercanas a breakpoint.
- Counters contra el lider actual.
- Roles de formacion faltantes.
- Perfil economico de la linea: tempo, stable, premium, elite, legendary.

Esto hace que la tienda intente ayudar al plan del jugador. El lado malo es que gran parte de esa ayuda es invisible.

Acciones de tienda:

- Reroll: cambia tienda por 1 oro.
- Lock: conserva slots para la siguiente ronda.
- Counter scout: por 2 oro, pone dos Pokemon con ataques eficaces y una MT de counter en la tienda.
- Compra de Pokemon: si ya hay una linea compatible, suma progreso de evolucion; si no, entra en activo o reserva.
- Compra de objeto/MT: se selecciona primero el slot y luego el portador.

## 1.6 Packs iniciales

Cada generacion tiene tres packs, con la misma intencion de arquetipo:

- **Jardin:** control, seguridad, desgaste, sustain.
- **Marea:** riesgo, evolucion, payoff.
- **Dojo:** tempo directo, presion temprana.

Cada pack entrega 2 Pokemon y orienta las primeras compras.

## 1.7 Evolucion

Las formas evolucionadas no aparecen directamente en tienda. Se consiguen comprando copias de la linea.

Reglas:

- Comprar una copia compatible sube `evoProgress`.
- Si el medidor llega al requisito, el Pokemon evoluciona.
- La evolucion conserva objeto y MT aprendida.
- El requisito real varia entre 2 y 4 copias segun rareza, poder final y payoff.
- La mayoria de evoluciones requieren 2 copias; algunas premium requieren 3; pocas lineas/payoffs llegan a 4.

Intencion actual: que evolucionar sea una decision economica y no un merge automatico sin coste.

## 1.8 Equipo, reserva y formacion

El equipo activo tiene 5 ranuras con roles fijos. Los huecos vacios se respetan, asi que una composicion de 2 o 3 Pokemon puede ocupar roles concretos sin compactarse.

Roles:

- Slot 1, FRONT / Muro: +20% HP, -10% Velocidad.
- Slot 2, GUARD / Guardia: -12% dano recibido.
- Slot 3, CORE / Nucleo: +12% Ataque.
- Slot 4, FLEX / Tempo: +15% Velocidad.
- Slot 5, ANCHOR / Remate: +10% critico.

La reserva tiene 4 huecos. Sirve para guardar lineas de evolucion, counters situacionales y piezas que no entran aun en el tablero.

La interfaz permite:

- Arrastrar entre activo y reserva.
- Intercambiar posiciones.
- Promover desde reserva.
- Vender.
- Mover objetos entre portadores.
- Autoordenar por muro, tempo o balance.

## 1.9 Sinergias

Las sinergias se activan por tipos del equipo activo.

Tipos implementados con sinergia:

- Normal.
- Fuego.
- Agua.
- Hielo.
- Electrico.
- Planta.
- Veneno.
- Tierra.
- Bicho.
- Psiquico.
- Roca.
- Acero.
- Fantasma.
- Volador.
- Dragon.
- Lucha.

Ejemplos de efectos:

- Fuego: Ataque global.
- Agua: HP global.
- Electrico: Velocidad y paralisis en tier alto.
- Planta: regeneracion.
- Veneno: veneno/toxico al golpear.
- Roca/Acero: mitigacion.
- Volador: iniciativa.
- Dragon: Ataque y HP.
- Lucha: critico.

Nota de implementacion importante: el README dice que cuentan especies unicas, pero el codigo permite que duplicados de especie aporten 0.5 a la sinergia. Es una regla potencialmente buena, pero hoy esta poco comunicada.

## 1.10 Habilidades de linea

Cada linea puede tener una identidad propia.

Habilidades principales:

- Drenaje Semilla: cura parte del dano causado.
- Corazon Igneo: mas dano bajo 50% HP.
- Caparazon: reduce el primer golpe recibido.
- Electricidad Estatica: puede paralizar al atacante.
- Viento Afin: sube velocidad del equipo.
- Oportunista: mas dano contra objetivos bajos de HP.
- Fe Inutil / Intimidacion: Magikarp escala; Gyarados intimida.
- Robustez: sobrevive a primer golpe letal.
- Combo: gana Ataque al conectar golpes.
- Premonicion: critico y esquiva.
- Maldicion: al caer dana al atacante.
- Adaptabilidad: mejora STAB.
- Siesta: regeneracion por ronda.
- Escama Creciente: escala Ataque y Velocidad por ronda.

## 1.11 Objetos

Objetos actuales:

- Banda Elegida: +30% Ataque.
- Panuelo Elegido: +30% Velocidad.
- Restos: cura 8% HP max por turno.
- Banda Focus: sobrevive a un golpe letal.
- Vida Orbe: +20% dano, recoil al atacar.
- Mineral Evolutivo: defensa si no esta totalmente evolucionado.
- Huevo Suerte: oro al matar.
- Raiz Grande: robo de vida.

Los objetos son de portador unico y se pueden reemplazar o mover.

## 1.12 MTs

Las MTs son movimientos de cobertura de un solo aprendizaje activo. Un Pokemon puede tener una MT a la vez; aprender otra reemplaza la anterior. La evolucion mantiene el movimiento aprendido.

Hay 14 MTs que cubren Agua, Fuego, Electrico, Planta, Hielo, Lucha, Veneno, Tierra, Volador, Psiquico, Fantasma, Roca, Dragon y Bicho.

Su rol de diseno actual es permitir responder al lider sin depender solo de encontrar una especie concreta.

## 1.13 Insignias

En liga, tras ganar una ronda no final, el jugador elige una insignia entre 3 opciones.

Las insignias son modificadores permanentes de la run:

- Vanguardia: mejora FRONT/GUARD.
- Corriente: mejora Agua.
- Chispa: da Iniciativa al mas rapido.
- Jardin: regeneracion global.
- Veneno: primer golpe aplica veneno.
- Mente: critico y esquiva global.
- Volcan: dano bajo HP.
- Tierra: HP en frontline y bonus si hay 5 activos.
- Campeon: mejora Dragon/Volador.
- Marana: Bicho/Veneno critico y esquiva.
- Brisa: Volador/Hada esquiva y velocidad.
- Forja: Acero/Roca defensa y HP.
- Tesoro: +1 oro al inicio de cada preparacion.

Las pools de insignia estan predefinidas por ronda.

## 1.14 Lideres y reglas de encuentro

Cada lider tiene:

- Ronda.
- Nombre.
- Sprite.
- Tipo/tema.
- Tagline.
- Equipo.
- Posibles objetos.
- Regla especial.

La progresion de tamano del equipo enemigo es:

- Ronda 1: 2 Pokemon.
- Rondas 2-3: 3 Pokemon.
- Rondas 4-5: 4 Pokemon.
- Rondas 6-9: 5 Pokemon.

Reglas recurrentes actuales:

- Roca Viva / variantes: el equipo recibe menos dano.
- Corriente: Agua gana Velocidad.
- Alto Voltaje: Electricos con iniciativa/velocidad.
- Jardin Vivo: regeneracion.
- Tecnica Toxica: veneno.
- Premonicion: critico y esquiva.
- Sobrecalentar: Fuego gana Ataque.
- Jefe Final: tanques con HP/defensa.
- Campeon / linaje Dragon: Dragon y Volador ganan Ataque/Velocidad.

La mayoria de generaciones reutilizan estas familias de reglas con nombres nuevos.

## 1.15 Combate

El combate activo es `battle-realtime.js`, no el simulador legacy `battle.js`.

Orden general:

1. Crear luchadores desde ranuras.
2. Aplicar habilidad innata.
3. Aplicar rol de ranura.
4. Aplicar sinergias.
5. Aplicar perks ranked, si es Rival Online.
6. Escalar stats enemigos por ronda en liga.
7. Aplicar regla del lider.
8. Aplicar insignias.
9. Aplicar ayuda de revancha en liga, si hay derrotas seguidas.
10. Aplicar habilidades de inicio de equipo.
11. Aplicar objetos de inicio.
12. Resolver iniciativa.
13. Resolver rondas hasta wipe o maximo de 30.

Targeting:

- Movimientos de tipo fisico/melee golpean al enemigo vivo mas frontal.
- Movimientos especiales/ranged eligen objetivo vivo con peso hacia backline.
- Esto hace que la posicion importe tanto defensiva como ofensivamente.

Orden de accion:

- Todos los vivos actuan una vez por ronda.
- Se ordenan por Velocidad descendente.
- Empates favorecen levemente al jugador y luego indice de ranura.

Formula de dano simplificada:

- Ataque.
- Poder de movimiento.
- STAB.
- Multiplicador de tipo.
- Critico.
- Modificadores de habilidad/sinergia/objeto.
- Defensa/mitigacion.

Sistemas adicionales de combate:

- Dodge.
- Critico.
- Veneno/toxico.
- Paralisis.
- Fango/reduccion de velocidad.
- Recoil.
- Drenaje.
- Sash/robustez.
- Last Stand: si queda un solo luchador en un lado, gana Ataque y Velocidad.
- Revenge: al caer un aliado, los supervivientes ganan Ataque hasta un limite.
- Type chain: repetir tipo de movimiento del mismo atacante sube un poco el dano.

Condicion de victoria:

1. Gana quien tenga mas Pokemon vivos.
2. Si empatan en vivos, gana quien conserve mas HP total.
3. Si empatan tambien, draw.

## 1.16 Economia post-combate

### Liga

El ingreso se cobra al pasar del resultado a la siguiente preparacion.

Formula:

- Base: `4 + floor(round / 2)`.
- Insignia Tesoro: +1 a base.
- Interes: +1 por cada 5 oro guardado, max +4.
- Victoria: +1.
- Empate: +1.
- Derrota: +3 remontada.
- Racha: hasta +2 si se sigue ganando.
- Objetos: Huevo Suerte puede sumar oro por kills.

Derrota:

- Resta HP segun ronda y supervivientes enemigos.
- Cap de dano: 3.
- No avanzas de lider.
- Aumenta `lossStreak`.

Victoria:

- Cura hasta 2 HP.
- Resetea `lossStreak`.
- Avanza al siguiente lider si no era final.
- Ofrece insignia si no es victoria final.

Revancha:

- El equipo recibe ayuda oculta acumulable por `lossStreak`: mas HP, Ataque y Velocidad, con cap.

### Rival

El modo rival usa una economia parecida, con:

- Base por ronda.
- Interes.
- Bonus por victoria/draw.
- Bonus por derrota.
- Bonus por racha.
- Bonus de objeto.

Hay una diferencia de tuning entre Rival local y servidor online: el servidor usa una curva base distinta a la local. Esto no rompe el juego, pero si crea drift de reglas.

## 1.17 UX actual

Pantallas:

- Titulo con selector de protagonista.
- Starter packs.
- Preparacion/tienda.
- Battle replay.
- Resultado.
- Game over/victoria.
- Rival handoff.
- Online lobby/result.

Herramientas de claridad ya existentes:

- Coach bar.
- Confianza/readiness.
- Lectura de coverage.
- Autoordenar formacion.
- Tooltips de Pokemon, objetos, MTs y tipos.
- Replay con velocidad, pausa y skip.
- Feed de combate.
- Pantalla de resultado con recompensas.

El juego ya intenta ensenar. El problema no es falta de UI; es exceso de sistemas compitiendo por ser "la causa" de lo que acaba de pasar.

---

# 2. Evaluacion critica

## 2.1 Lo que ya funciona

### El nucleo de preparacion es fuerte

Comprar, evolucionar, equipar, ensenar MT y ordenar 5 ranuras produce decisiones reales. No es un clicker de stats. El jugador puede sentir que gano antes de que empiece la pelea.

### La formacion de 5 roles es la mejor idea sistemica

FRONT, GUARD, CORE, FLEX y ANCHOR hacen que el tablero tenga identidad. El targeting melee/ranged refuerza esa identidad: proteger backline, colocar tanque, decidir donde va el carry.

### Los lideres dan una estructura excelente

Una liga de 9 jefes es una forma natural de crear arco. Cada lider puede ser una pregunta tactica. Esto encaja muy bien con Pokemon y con roguelite.

### El sistema de MTs es una gran valvula anti-RNG

Permite que el jugador resuelva matchups sin esperar exactamente el Pokemon correcto. Es una herramienta limpia porque tiene coste, portador y renuncia.

### El modo online tiene una base sorprendentemente completa

Codigo de sala, servidor autoritativo, protagonistas unicos, emparejamientos, byes, validacion de snapshots y perks por entrenador. Eso ya es mas que un prototipo casual.

## 2.2 Problema central de coherencia

El juego actual tiene muchas buenas ideas, pero no todas obedecen a la misma promesa.

Ahora mismo conviven estas fantasias:

- Liga roguelite de jefes.
- Auto-chess.
- Super Auto Pets con shop/economia.
- Pokemon type puzzle.
- Ranked multiplayer.
- RPG de evoluciones.
- Puzzle de counters.
- Espectaculo de batalla con muchas pasivas ocultas.

Cada una es buena. Juntas, sin jerarquia, generan ruido.

El jugador puede perder y pensar: "fue por tipos, por velocidad, por dodge, por lane, por badge, por regla del lider, por una habilidad, por last stand, por revenge, por una MT, por shop RNG o por el buff oculto de revancha". Si hay diez posibles explicaciones, no hay aprendizaje limpio.

## 2.3 Diagnostico de diseno

### Nombre y promesa estan fragmentados

[Resuelto] Historicamente el repo se llamaba `poke-tactics`, el README decia Poké Tactics, el titulo decia POKECHESS, el subtitulo Trainer Tactics, y storage/cheats usaban `coliseo`.

Esto no era solo estetico. "Chess" prometia precision posicional, informacion perfecta y poca aleatoriedad. El juego real es mas una liga roguelite de preparacion y counters. Renombrado a **Poké Autobattler** (repo `poke-autobattler`, cheats en `window.pokeAutobattlerCheat`, storage `coliseo` se mantiene como nombre interno legacy). El nombre ahora promete lo que el juego hace mejor: un auto-battler.

### Hay demasiadas capas de modificadores

Capas actuales:

- Stats base.
- Tipo ofensivo/defensivo.
- STAB.
- Rol de lane.
- Sinergia.
- Habilidad.
- Objeto.
- MT.
- Insignia.
- Regla de lider.
- Escalado por ronda.
- Ayuda de revancha.
- Ranked perk.
- Last Stand.
- Revenge.
- Chain bonus.
- Crit/dodge/status.

Muchas son interesantes, pero no todas merecen existir como reglas globales. Algunas deberian ser recompensas, habilidades concretas o eventos visibles, no normas silenciosas.

### Las sinergias compiten con el type chart

Pokemon ya tiene una gramatica fuerte: Fuego vence Planta, Electrico castiga Agua/Volador, Tierra anula Electrico, etc.

Encima de eso, las sinergias por tipo convierten cada tipo tambien en "buff global". Esto puede funcionar, pero 16 sinergias con breakpoints distintos convierten el tipo en dos cosas a la vez:

- Una respuesta de matchup.
- Una etiqueta de build.

El resultado es potente, pero dificil de leer.

### La tienda ayuda demasiado en secreto

El shop pondera evoluciones, sinergias, counters y roles. Eso mejora el feel, pero reduce la sensacion de dominio si el jugador no entiende por que aparecen ciertas piezas.

Una buena regla de diseno: **si el sistema toma una decision estrategica por el jugador, debe convertirla en una eleccion visible**.

### Las derrotas se corrigen de forma demasiado invisible

El bonus de revancha por `lossStreak` sube HP, Ataque y Velocidad. Es compasivo, pero peligroso: el jugador puede ganar la revancha sin saber que aprendio. Mejor transformar derrota en una eleccion explicita de aprendizaje.

### Los lideres son buenos como estructura, pero no todos son buenos como preguntas

Hay 45 encuentros, pero muchas reglas son plantillas reutilizadas con otro nombre. Esto crea contenido amplio, aunque no siempre memorable. Un lider deberia ser recordable por la pregunta que hizo: "como rompo armadura", "como sobrevivo a backline", "como gano contra sustain".

### Solo y online estan disenados como dos juegos

Liga usa insignias, jefes, revancha y desbloqueo de generaciones. Online usa perfiles ranked, protagonista unico, emparejamiento y sin badges. Esta separacion es normal, pero falta una filosofia comun para que ambos parezcan el mismo juego.

### Hay drift de reglas y documentacion

Ejemplos:

- README habla de una estructura mas pequena que la actual.
- README dice que las sinergias cuentan especies unicas, pero el codigo da 0.5 por duplicado.
- Hay un simulador legacy y uno realtime.
- Rival local y online no comparten exactamente la misma economia.
- Kanto tiene muchas mas bases de tienda que las otras generaciones.

Nada de esto invalida el prototipo. Senala que el juego crecio rapido y ahora necesita una columna vertebral.

## 2.4 Veredicto

Como prototipo: **muy prometedor**.

Como GDD coherente: **sobrecargado**.

La mejor direccion no es anadir mas contenido. Es elegir una frase rectora y hacer que cada sistema la sirva.

Frase recomendada:

> Lee al lider. Elige un plan. Forma cinco roles. Gana porque entendiste la pelea antes de verla.

---

# 3. GDD propuesto: Poké Autobattler

## 3.1 Vision 2.0

**Titulo recomendado:** Poké Autobattler (subdirección de campaña: Gym Gauntlet).

**Genero:** roguelite tactical auto-battler.

**Duracion objetivo de run:** 25-35 minutos.

**Plataforma:** web.

**Camara de diseno:** la partida se gana en preparacion y se celebra en combate.

**Pitch:** elige un entrenador, recorre una liga de 9 jefes y arma un equipo de 5 Pokemon con economia limitada. Cada lider plantea una pregunta tactica. Tu respuesta combina cobertura de tipo, formacion, evolucion y una recompensa permanente.

## 3.2 Promesa central

El jugador debe sentir:

- "Entendi que venia."
- "Inverti en una respuesta."
- "Vi en combate por que funciono o por que fallo."
- "La proxima preparacion la hare mejor."

Si una regla no ayuda a una de esas cuatro sensaciones, debe simplificarse, hacerse visible o eliminarse.

## 3.3 Pilares de diseno

### Pilar 1: Claridad antes que cantidad

Cada ronda debe tener tres preguntas visibles:

- Que amenaza trae el lider.
- Que respuesta tengo.
- Que compromiso economico estoy haciendo.

El jugador no necesita ver todas las matematicas, pero si debe entender la causa principal.

### Pilar 2: Cinco ranuras, cinco responsabilidades

La formacion es el corazon. El juego debe vender que los cinco slots importan:

- FRONT absorbe y decide el primer contacto.
- GUARD protege el plan.
- CORE concentra dano estable.
- FLEX gana tempo o cubre huecos.
- ANCHOR remata o castiga backline.

Toda nueva mecanica debe preguntarse: "como afecta a estas cinco responsabilidades?".

### Pilar 3: Tipo para matchup, trait para build

Los tipos ya hacen demasiado trabajo. En la version propuesta:

- **Tipo** responde a quien pegas y quien te pega.
- **Trait tactico** responde a que clase de composicion estas construyendo.

Esto permite reducir las 16 sinergias de tipo a un conjunto mas legible de traits.

### Pilar 4: Derrota como leccion explicita

Perder no debe regalar stats invisibles. Perder debe abrir una eleccion:

- Analizar: counter scout gratis o mejorado.
- Entrenar: bonus temporal visible a un rol de lane.
- Ahorrar: oro extra para pivotar.

La ayuda sigue existiendo, pero el jugador la reclama conscientemente.

### Pilar 5: Jefes memorables, no solo rosters

Cada lider debe tener:

- Una pregunta.
- Una regla visible.
- Un tell antes del combate.
- Dos o tres respuestas validas.
- Una recompensa que dialogue con lo aprendido.

## 3.4 Loop 2.0

1. **Preview del lider:** amenaza, regla, tipos clave y patron de targeting.
2. **Eleccion de foco de tienda:** evolucion, counter o rol.
3. **Compra y compromiso:** Pokemon, item, MT o ahorro.
4. **Formacion:** cinco roles con preview de targets.
5. **Combate automatico:** replay legible, con causas resaltadas.
6. **Informe:** tres motivos principales del resultado.
7. **Recompensa o leccion:** insignia si ganas, leccion si pierdes.
8. **Siguiente lider o revancha.**

## 3.5 Sistemas que se mantienen

Mantener casi intacto:

- Liga de 9 rondas por generacion.
- HP 16 y oro 5 inicial.
- Equipo activo de 5.
- Reserva de 4.
- Tienda de 5 slots.
- Packs Jardin/Marea/Dojo.
- Evolucion por copias.
- Objetos equipables.
- MTs como cobertura.
- Lideres con reglas.
- Battle replay secuencial.
- Rival Link online.

Estos sistemas ya son la base. La propuesta no pide empezar desde cero.

## 3.6 Sistemas que deben cambiar

### 3.6.1 Unificar identidad

Elegir un nombre visible y usarlo en:

- Titulo.
- README.
- UI.
- localStorage nuevo.
- Copy de online.

Recomendacion:

- Producto: **Poké Autobattler** (campaña: Gym Gauntlet).
- Modo solo: **League Run** / **Liga**.
- Modo multi: **Rival Link**.
- Evitar volver a "Pokechess" salvo que se rediseñe el tablero hacia reglas mas chess-like.

### 3.6.2 Convertir shop weighting en foco visible

La tienda debe seguir siendo generosa, pero con agencia.

Botones propuestos:

- **EVOLVE**: aumenta peso de lineas ya empezadas.
- **COUNTER**: dos slots y una MT buscan respuesta al lider actual.
- **ROLE**: busca una pieza que mejore FRONT, CORE o ANCHOR segun tu formacion.

Reroll neutral sigue existiendo.

Resultado: el jugador entiende por que la tienda lo ayuda. La suerte se vuelve una conversacion, no una mano invisible.

### 3.6.3 Reemplazar 16 sinergias por 8 traits tacticos

Propuesta de traits:

- **Bulwark:** tanques, mitigacion, frontline.
- **Torrent:** HP, control, supervivencia.
- **Spark:** velocidad, iniciativa, tempo.
- **Bloom:** sustain, veneno, desgaste.
- **Flare:** burst, dano bajo HP, agresion.
- **Mind:** precision, critico, esquiva controlada.
- **Wild:** oportunismo, economia, flexibilidad.
- **Dragon:** escalado raro, payoff final.

Los Pokemon conservarian sus tipos para el type chart, pero ganarian 1 trait principal. Algunos podrian tener trait secundario si el coste cognitivo lo permite.

Breakpoints recomendados:

- 2 piezas: identidad basica.
- 4 piezas: payoff fuerte.

Evitar breakpoints de 3 salvo en traits muy concretos. Con equipo de 5, `2/4` es mas limpio y fuerza decisiones claras.

### 3.6.4 Hacer visibles las reglas globales o retirarlas

Reglas candidatas a retirar del global:

- Last Stand.
- Revenge.
- Type chain.
- Ayuda de revancha invisible.

Opciones:

- Convertirlas en insignias.
- Convertirlas en habilidades de lineas concretas.
- Convertirlas en reglas de lider.
- Mostrarlas en HUD si se mantienen.

Regla: no debe haber un multiplicador importante sin nombre visible.

### 3.6.5 Rehacer la derrota

Sistema propuesto: **Lecciones de revancha**.

Al perder contra un lider, eliges una de tres ayudas para el proximo intento:

- **Analizar:** proximo Counter scout gratis o con +1 slot.
- **Entrenar:** elige una lane; esa lane gana un bonus temporal visible contra este lider.
- **Reorganizar:** +2 oro inmediato y un reroll gratis.

Cada derrota aumenta la potencia de la leccion, pero siempre como eleccion visible. No mas stats ocultos aplicados automaticamente.

### 3.6.6 Lideres como preguntas tacticas

Estructura recomendada de la liga:

| Ronda | Pregunta de diseno | Ejemplo Kanto | Respuestas validas |
|---|---|---|---|
| 1 | Puedes romper armadura? | Brock | Agua/Planta/Lucha, MT, CORE fuerte |
| 2 | Puedes sobrevivir presion rapida/backline? | Misty | HP, Spark propio, Guardia, Electrico |
| 3 | Puedes resolver iniciativa? | Surge | Tierra, frontline, velocidad, sash |
| 4 | Puedes superar sustain? | Erika | Burst, veneno, Fuego, focus carry |
| 5 | Puedes jugar contra status? | Koga | Tempo, limpieza via burst, sustain |
| 6 | Puedes reducir varianza de crit/evasion? | Sabrina | Acero/Roca, precision, backline pressure |
| 7 | Puedes aguantar burst? | Blaine | Agua/Roca, HP, Focus Sash |
| 8 | Puedes matar tanques finales? | Giovanni | penetracion, ramp, counters Tierra |
| 9 | Puedes combinar todo? | Campeon | composicion completa, no hard-counter unico |

Las generaciones pueden cambiar nombres y rosters, pero la curva pedagogica debe mantenerse.

### 3.6.7 Insignias como recompensa de aprendizaje

Cada lider deberia ofrecer 3 recompensas que dialoguen con su pregunta:

- **Dominio:** mejora el estilo que acaba de vencer al lider.
- **Tecnica:** da herramienta contra amenazas futuras.
- **Economia:** recompensa mas flexible, menor poder de combate.

Ejemplo Brock:

- Dominio: FRONT/GUARD reciben menos dano.
- Tecnica: primer golpe contra enemigos con defensa alta hace mas dano.
- Economia: +1 oro al ganar una pelea con al menos un Rock/Ground/Steel.

Esto hace que la insignia se sienta ganada por entender el combate, no como loot generico.

## 3.7 Combate 2.0

Mantener:

- Combate secuencial.
- Orden por velocidad.
- Roles de lane.
- Type chart.
- STAB.
- Objetos/MTs.
- Replay con pausa, velocidad y skip.

Simplificar:

- Critico y esquiva deben estar mas controlados.
- Si Fantasma da dodge, que el HUD lo anuncie.
- Si una regla sube dano por revenge/last stand, debe tener icono.
- Evitar que tres sistemas distintos expliquen el mismo comeback.

Mejora clave: informe post-combate.

Tras cada pelea, mostrar:

- **MVP:** quien hizo mas por tu equipo.
- **Amenaza:** quien te castigo mas.
- **Motivo 1:** mayor fuente de dano/derrota.
- **Motivo 2:** problema de formacion o tipo.
- **Motivo 3:** sugerencia accionable para prep.

Ejemplo:

> Perdiste porque Raichu ataco antes 4 veces, tu FRONT cayo en ronda 2 y no tenias ataque Tierra/Electrico efectivo. Prueba ROLE para encontrar frontline o COUNTER para buscar Tierra.

## 3.8 Economia 2.0

Mantener:

- Pokemon 3 oro.
- Objetos/MT 2 oro.
- Reroll 1.
- Interes por 5 oro.
- Vender por 1.
- Racha.
- Comeback economico.

Ajustar:

- Interes maximo visible: +4 esta bien si la UI lo ensena.
- Counter scout debe ser parte de un sistema de foco, no boton aislado.
- El bonus de derrota debe elegirse como leccion.
- Local y online deben compartir curva base.

Requisito de evolucion propuesto:

- Tempo/common: 2 copias.
- Core/stable: 3 copias.
- Payoff/legendary: 4 copias.

La carta de tienda debe mostrar siempre:

- Linea.
- Progreso.
- Copias restantes.
- Que gana al evolucionar.

## 3.9 Progresion 2.0

La progresion por generaciones debe ensenar capas, no solo abrir contenido.

Propuesta:

- **Gen 1:** fundamentos: tipos, lanes, evolucion, objetos.
- **Gen 2:** introduce traits y mejores reglas de lider.
- **Gen 3:** introduce MTs como sistema central.
- **Gen 4:** introduce lideres con formaciones mas sofisticadas.
- **Gen 5:** introduce perfiles de entrenador y online competitivo.

Si se prefiere no bloquear mecanicas, al menos bloquear complejidad en tutorial/UX:

- Primera run muestra menos ruido.
- Las capas avanzadas aparecen como "nuevas herramientas" tras victorias.

No recomiendo meta-progreso con buffs permanentes. Para este juego, desbloquear opciones es mejor que desbloquear poder. El poder permanente rompe la lectura tactica.

## 3.10 Modos 2.0

### Liga

Modo principal, balanceado como experiencia roguelite.

Debe usar:

- Generacion/pool.
- Lideres.
- Insignias.
- Lecciones de derrota.
- Final de campeon.

### Rival Link

Modo competitivo tactico.

Debe usar:

- Mismas reglas de tienda/economia que liga, con curvas PvP.
- Sin insignias permanentes o con draft simetrico.
- Perfiles de entrenador visibles desde el inicio.
- Preparacion simultanea online, por turnos local.

### Ranked Room

No debe sentirse como otro juego. Es Rival Link con:

- Protagonistas unicos.
- Perks simetricamente balanceados.
- Emparejamiento por ronda.
- Byes con compensacion clara.

## 3.11 UX 2.0

La pantalla de preparacion debe contestar, en este orden:

1. **Que me va a matar?**
2. **Que respuesta tengo ahora?**
3. **Que compra mejora mas mi plan?**
4. **Que pasa si no gasto y ahorro?**

Cambios recomendados:

- Un panel "Amenaza del lider" con icono de regla y mayor peligro.
- Un panel "Tu respuesta" con coverage y lane problem.
- Botones de foco de tienda.
- Stack compacto de modificadores activos: habilidad, item, badge, trait.
- Preview de targeting: flechas melee al front, ranged a probabilidades de backline.
- Resultado con causas, no solo outcome.

## 3.12 Reglas de contenido para futuro

Cada nueva especie debe tener:

- Rol preferente: tanque, carry, tempo, tech, economy, scaler.
- Tipo ofensivo relevante.
- Lane recomendada.
- Una habilidad o pertenecer claramente a una familia de habilidad.
- Evolucion con coste justificado por payoff.

Cada nuevo lider debe tener:

- Pregunta tactica.
- Regla de una frase.
- Counter principal.
- Counter secundario.
- Una trampa para composiciones perezosas.
- Recompensas que dialoguen con esa pregunta.

Cada nueva insignia debe:

- Cambiar decisiones de compra o formacion.
- Evitar ser solo "+X% stat" salvo que sea la version mas clara.
- Tener una condicion o identidad visible.

## 3.13 Roadmap recomendado

### Fase 1: Coherencia verbal y reglas visibles

- Elegir nombre final.
- Actualizar README.
- Documentar reglas reales: duplicados 0.5, lanes, target, revancha.
- Mostrar modificadores globales en battle HUD.
- Unificar economia local/online.

### Fase 2: Shop focus

- Convertir ponderaciones invisibles en tres botones: EVOLVE, COUNTER, ROLE.
- Mantener reroll neutral.
- Mostrar razon de cada slot recomendado.

### Fase 3: Informe de combate

- Usar el `report` ya generado por el simulador.
- Mostrar MVP, amenaza y tres motivos.
- Conectar motivos con acciones de prep.

### Fase 4: Revancha explicita

- Reemplazar buff oculto por Lecciones de revancha.
- Hacer que cada perdida ensene una decision.

### Fase 5: Traits 2.0

- Anadir trait tactico a especies.
- Reducir sinergias visibles de 16 tipos a 8 traits.
- Mantener type chart como sistema de matchup.

### Fase 6: Lider pass

- Reescribir cada lider como pregunta.
- Evitar que generaciones sean solo reskins.
- Ajustar recompensas por lider.

## 3.14 Definicion de exito

El rediseño funciona si:

- Un jugador puede explicar por que perdio en una frase.
- Una tienda mala aun ofrece una decision interesante.
- Una tienda buena no gana sola: pide formacion correcta.
- Cada lider se recuerda por su problema.
- La batalla sorprende, pero no confunde.
- El jugador siente que la revancha la gano por aprender, no porque el juego le subio stats en secreto.

---

# 4. Decision de direccion

Mi recomendacion es no hacer el juego mas grande todavia.

El prototipo ya tiene suficiente contenido. Lo que necesita ahora es convertir su abundancia en intencion:

> Menos reglas ocultas. Mas preguntas claras. Menos sinergias genericas. Mas identidad por formacion y lider. Menos "todo es ruido y suerte". Mas "preparaste bien, por eso ganaste".

Ese es el camino con mas coherencia y mas potencial.
