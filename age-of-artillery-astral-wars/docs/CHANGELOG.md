# Changelog

## Mobiles articulados y tienda de avatares

- Patas, garras, colas, alas y pinzas separadas del dibujo (`hero-rig.ts`): caminan según la distancia recorrida, con polvo y ruedas que giran. Los Mobiles avanzan un 40% más por turno.
- Tienda por piezas (`avatars.ts`, `Armario.tsx`): alas, auras, cabeza, banderas y mascotas, con hojas animadas de 12 cuadros. Suman mejoras pequeñas al Mobile propio.
- El medidor de viento dice si va a favor o en contra y abre una explicación al tocarlo.
- Regalo único de 1500 de oro por la apertura de la tienda.


## Cámara y controles

- Mobiles a cerca de la mitad de tamaño (`scaleOf`) y explosiones a escala (`BLAST`): el mapa se siente el doble de grande.
- Se ve toda la altura del escenario y los costados se alargan reflejando el borde (dibujo y colisión).
- Arco de ángulo sobre el Mobile con zona ideal, ángulo anterior y aguja; regla de movimiento; tirador arrastrable (`aimTo`).
- Controles nuevos en una fila, retratos con vida y carga SS, viento y turno en un solo medidor.
- Guía de tiro completa, del cañón al punto de caída sin viento, con marca al final.
- Flecha en el borde superior cuando el disparo sale de la pantalla.

## Contenido HD 2

- Mobiles nuevos: Tortuga Titán, Escorpión Tóxico, Rino Trueno y Ciervo Celeste, con cañón giratorio y piloto separado (`HERO_ART.saddle`).
- Pilotos Alise y Zero con 4 sets cada uno; armario con compra en oro (`outfits.ts`, `Armario.tsx`).
- Mapas Volcán del Titán y Fortaleza de Hielo; brasas y nieve siguen el viento real.
- Modo Jefe: Coloso de Lava, con punto débil (`MobileConfig.weak`).
- Efectos pintados en hojas de 24 cuadros (`fx_*.webp`). Disparos con efecto propio (`ShotConfig.self`).

## Diseño HD (rama diseno-hd)

- Inicio y combate rehechos con el diseño aprobado: arte pintado en `src/assets/hd`, separado en fondo, suelo, Mobiles, cañones e interfaz.
- Mapa nuevo `cielo` (Ruinas del Cielo): la colisión sale del propio dibujo (`cielo-mask.ts`) y cada explosión recorta el suelo pintado.
- Mobiles `tigre` y `dragon` (`heroes.ts`), con silueta de impacto propia (`hit`) para que cuenten los golpes a la cabeza.
- Controles del diseño: mover, ítems 1-5, barra de fuerza, ángulo y FIRE. En vertical la pantalla se dibuja girada.
- Las pantallas en píxel (hangar, tienda, academia, etc.) siguen en `src/app/screens`, pero no están enlazadas.

## Estilo: auras, alas, mascotas y acabados

- Pantalla **Estilo** con vista animada para probar y desbloquear cosméticos con monedas del juego. Son solo visuales.
- 7 auras, 4 alas, 6 mascotas, 5 acabados de mobile y 4 estelas de disparo (`src/game/data/cosmetics.ts`, dibujos en `src/game/art/fx.ts`).
- Cada mobile tiene además su propio efecto permanente: fuego, rayos, burbujas, pétalos, engranajes…
- La mascota sigue a su dueño, celebra los aciertos y se asusta con los golpes. El contorno late cuando el especial está listo.
- Los rivales aparecen con conjuntos al azar.
- Más detalle: 1,5 px de mundo por píxel de arte (antes 2), luz de rebote, mechas del cabello, luces aditivas y bosques en los fondos.
- Los mobiles se ven un 18% más grandes; el cañón y la zona de impacto del piloto suben con ellos.

## Rediseño en píxel 2.5D

### Visual

- Sprites en píxel de los 12 mobiles y los 10 pilotos, dibujados por código (`src/game/art/`), con cinco expresiones por piloto.
- Suelo 2.5D: cara superior visible, flecos de césped y pared de roca con volumen (`src/game/terrain/paint.ts`).
- 12 escenarios con tres planos de profundidad; pétalos, brasas o nieve se mueven con el viento del turno.
- Explosiones, onomatopeyas, retroceso, reacciones y piloto despedido al caer su mobile.
- Cinemática del disparo especial y cámara lenta antes de un impacto decisivo.
- Interfaz nueva: placas de duelo con retrato y vida, viento y reloj al centro. Respeta «reducir movimiento».

### Corregido

- Los cráteres ya se borran del dibujo, no solo de la colisión.
- El Acelerador de Iniciativa resta 70 de delay al cerrar el turno.
- El aturdimiento suma 45 de delay; ralentización y aturdimiento de un turno ya no expiran antes de aplicarse.

### Cambios de juego que conviene conocer

- Los mobiles se ven más grandes: el piloto también recibe impactos y el cañón dispara desde más arriba. Las tablas de `CALIBRATION_TABLES.md` son anteriores a este cambio.
- Los rivales empiezan mirando hacia el centro.

## Astral Awakening 0.1 · revisión jugable

- Corrige ápice, perforación, viento fijo y desplazamiento sin exceder el límite.
- Unifica el punto de tiro entre dibujo, bots, cálculo y práctica; el laboratorio permite un blanco que detiene el proyectil y una referencia.
- Cancela la carga táctil cuando se pierde el toque; añade Ultra sin alterar la simulación.
- Prepara la integración del arte con pivotes y fallback. 45 pruebas y compilación web.

## v1.0.0 — 2026-12-21

Primera entrega jugable (Fase A completa y armazón de Fase B).

### Añadido

- Motor balístico determinista con paso fijo de 1/240 s, viento horizontal/vertical, arrastre, rebotes, perforación, fragmentación, racimo, mechas, trayectorias curvas, curación, escudo, cadena y teleportación.
- Sistema de viento 0–30 con ráfagas anunciadas, brújula y partículas.
- Terreno destructible por rejilla con cráteres, caídas letales y claraboyas de spawn.
- 12 mobiles originales con Shot 1, Shot 2, SS y pasivas.
- 22 configuraciones de proyectiles con comportamiento distinguible.
- Turnos por delay acumulado, doble disparo, objetos tácticos, SS cargables, victoria y derrota.
- Bots en cinco dificultades que simulan disparos con el motor real.
- Academia Astral con 22 lecciones evaluadas por el motor.
- Laboratorio balístico con trayectoria, impactos, ápice y tablas generadas por simulación.
- Lobby, hangar, roster de 8 pilotos, gacha local con pity visible, misiones diarias y persistencia en IndexedDB.
- Interfaz de combate con brújula, cola de turnos, cronómetro, barra de potencia, disparos, objetos y log.
- 34 pruebas automatizadas.
- Documentación completa (diseño, arquitectura, balística, viento, guías de creación, assets, multijugador, Android, pruebas, hoja de ruta, estado y changelog).
- Armazón del servidor autoritativo en `server/` (no compilado).

### Limitaciones conocidas

- Sin audio.
- Sin multijugador online real.
- Arte vectorial provisional.
- Sin editores internos, boss mundial ni Android.
- Balance de los 12 mobiles no validado estadísticamente.

### Notas

- El gacha es local y no procesa pagos.
- Ninguna función online está simulada; el estado real está documentado.
