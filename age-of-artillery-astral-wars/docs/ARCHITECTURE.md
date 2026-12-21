# Arquitectura

## Principios

- **Simulación separada del render.** `BattleSim` es TypeScript puro sin Phaser; la escena solo lee estado y dibuja. La interfaz React tampoco muta la física: llama a métodos de la simulación.
- **Paso fijo.** `BattleSim.step(dt)` acumula y ejecuta pasos de 1/240 s; el resultado no depende de los FPS.
- **Contenido en datos.** Mobiles, proyectiles, pilotos, mapas, objetos y lecciones viven en `src/game/data` y se combinan sin reprogramar el motor.
- **Determinismo.** Las decisiones aleatorias usan `mulberry32` con semilla; el terreno se genera con la misma semilla; el motor no usa `Math.random`.

## Capas

```
UI React (zustand + IndexedDB)
        │ acciones (setAngle, fire, useItem)
        ▼
BattleSim  ──── Terrain (rejilla) ──── Wind
        │                           │
        └── stepProjectile (motor) ◄─┘
                    │ eventos
                    ▼
             BattleScene (Phaser) ── VFX, cámara, HUD overlay
```

## Módulos

| Ruta | Responsabilidad |
|---|---|
| `src/game/ballistics/engine.ts` | vuelo, colisiones, rebotes, fragmentación, mechas, vista previa |
| `src/game/terrain/terrain.ts` | rejilla sólida, cráteres, generación de mapas, pintado |
| `src/game/weather/wind.ts` | escala, dirección, aceleración, etiquetas |
| `src/game/combat/battle.ts` | turnos, delay, daño, estados, objetos, lecciones, victoria |
| `src/game/combat/projectile-utils.ts` | proyectil efectivo, muzzle, bandas de ángulo |
| `src/game/ai/bot.ts` | búsqueda de ángulo/potencia por simulación y perfiles de error |
| `src/game/data/*` | contenido configurable |
| `src/game/scene.ts` | render, cámara, partículas, números de daño |
| `src/game/bridge.ts` | punto de encuentro sim ↔ escena ↔ React |
| `src/app/store.ts` | perfil, gacha, misiones, ajustes, persistencia |
| `src/persistence/idb.ts` | almacenamiento IndexedDB para zustand |
| `src/services/gacha.ts` | invocación local con pity |

## Flujo de un turno

1. `startTurn()` elige el mobile con menor `nextAt`, lanza el viento, aplica pasivas y estados.
2. El jugador ajusta `angle`, `power` y `facing`; `fire()` valida el disparo, crea proyectiles y pasa a `flying`.
3. `update()` avanza proyectiles con `stepProjectile`; los eventos se aplican en `handleProjectileEvent` (explosión, rebote, mecha, perforación).
4. Al resolver todos los proyectiles y mechas, `endTurn()` suma el coste, normaliza el delay y devuelve el turno.
5. `checkVictory()` corta la partida cuando queda un solo equipo.

## Render

La escena Phaser crea una textura de lienzo de 1920×1080 para el terreno. Cuando una explosión destruye terreno, solo se repinta la región afectada y se refresca la textura. Los mobiles son contenedores con gráficos y un cañón que rota según `facing` y `angle`; la barra de vida se redibuja solo cuando cambia. La cámara sigue al mobile activo o al último proyectil, con zoom configurable y sacudida en impactos.

## Estado y persistencia

Zustand con `persist` y almacenamiento en IndexedDB (`idbStorage`). Se guarda perfil, ajustes, mobile/piloto seleccionados, loadout, gacha, misiones, progreso de lecciones y dominio. La pantalla de batalla no se persiste.

## Multijugador (armazón)

`server/` contiene la interfaz de adaptador y un esqueleto de sala con validaciones. No está compilado ni ejecutado en esta fase; el cliente funciona completamente en local. Ver [MULTIPLAYER_GUIDE.md](MULTIPLAYER_GUIDE.md).

## Extensión

- **Nuevo mobile:** añadir configuración en `data/mobiles.ts`; el combate, la IA, el hangar y el laboratorio lo usan automáticamente.
- **Nuevo proyectil:** añadir a `data/projectiles.ts` con comportamiento por componentes.
- **Nuevo mapa:** añadir a `data/maps.ts`; el generador construye terreno, spawns y claraboyas.
- **Nueva lección:** añadir a `data/lessons.ts`; el objetivo se evalúa en `BattleSim.evaluateLesson`.

## Límites conocidos

- El viento se representa como aceleración constante; los mapas con zonas de viento diferenciadas están pendientes.
- El terreno es 2D; no hay plataformas móviles.
- El render usa arte vectorial procedural, no assets finales.
- El servidor autoritativo no existe todavía.
