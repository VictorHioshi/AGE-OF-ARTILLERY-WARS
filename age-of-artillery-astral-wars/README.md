# Age of Artillery: Astral Wars

Prototipo jugable de artillería estratégica por turnos con balística real, viento, terreno destructible y sistema de delay. Construido con TypeScript, React, Phaser 3 y Vite.

**Estado:** Fase A completada (núcleo jugable) y armazón de Fase B. El multijugador online no está simulado: su arquitectura está documentada y el adaptador local funciona.

## Qué incluye esta versión

- Motor balístico determinista a paso fijo (1/240 s) con gravedad, viento horizontal y vertical, arrastre, rebotes, perforación, fragmentación, racimos, mechas y curación.
- Viento escala 0–30 con brújula, flechas, partículas y ráfagas anunciadas.
- Terreno destructible real (rejilla de colisión + render): cada explosión cambia el mapa.
- 12 mobiles con Shots 1/2/SS, pasivas y bandas de ángulo verdadero.
- Turnos por delay acumulado, doble disparo, objetos tácticos, SS cargables, victoria/derrota.
- Bots en 5 dificultades que usan el mismo motor balístico (no hacen trampa).
- Academia con 22 lecciones evaluadas por el motor.
- Laboratorio balístico con trayectoria, impacto, ápice, tiempo y tablas generadas por simulación.
- Hangar, colección de 8 pilotos, gacha local con pity visible, misiones diarias y persistencia en IndexedDB.
- 73 pruebas automatizadas del motor, el terreno, el viento, los turnos, los bots y el gacha.

## Requisitos

- Node.js 18+ (probado con Node 24).
- npm 9+.

## Instalación y ejecución

```bash
npm install
npm run dev        # desarrollo en http://localhost:5173
npm test          # 73 pruebas automatizadas (vitest)
npm run calibrate # regenera docs/CALIBRATION_TABLES.md con el motor
npm run build     # comprobación de tipos + build de producción en dist/
npm run preview   # sirve el build de producción
```

## Controles

| Acción | Teclado |
|---|---|
| Moverse | A / D o ← / → |
| Ángulo | ↑ / ↓ o W / S |
| Potencia manual | Q / E |
| Cambiar orientación | F |
| Seleccionar disparo | 1 / 2 / 3 |
| Cargar y disparar | Mantener Espacio y soltar |
| Terminar turno | Enter |

En pantalla táctil, todos los controles del HUD son botones (mantener para cargar).

## Estructura

```
src/
  app/          interfaz React (lobby, hangar, academia, gacha, ajustes)
  game/
    ballistics/ motor balístico determinista
    terrain/    rejilla destructible y generación de mapas
    combat/     simulación de batalla, delay, daño, lecciones
    ai/         bots que simulan disparos reales
    weather/    modelo de viento
    data/       proyectiles, mobiles, pilotos, mapas, objetos, lecciones
    art/        sprites, escenarios y conversión a píxel
    scene.ts    escena Phaser (render, cámara, VFX)
  services/     gacha local
  persistence/  IndexedDB
docs/           documentación completa
server/         armazón del servidor autoritativo (no compilado en esta fase)
scripts/        calibración
```

## Lo que NO está implementado (declarado explícitamente)

- Multijugador online real, matchmaking, reconexión y espectadores (Fase C).
- Audio (música, efectos, voces) y emotes.
- Hojas de animación cuadro a cuadro: los sprites en píxel se generan por código y se animan por capas.
- Editores internos de contenido.
- Boss mundial, raids, clanes, temporadas y colaboraciones (Fase D).

El detalle completo por módulo está en [docs/IMPLEMENTATION_STATUS.md](docs/IMPLEMENTATION_STATUS.md).

## Documentación

- [Documento de diseño](docs/GAME_DESIGN_DOCUMENT.md)
- [Arquitectura](docs/ARCHITECTURE.md)
- [Guía balística](docs/BALLISTICS_GUIDE.md) y [tablas de calibración](docs/CALIBRATION_TABLES.md)
- [Viento y ángulos](docs/WIND_AND_ANGLES.md)
- [Guías de creación](docs/MOBILE_CREATION_GUIDE.md) (mobiles, proyectiles, pilotos y mapas)
- [Tubería de assets](docs/ASSET_PIPELINE.md)
- [Multijugador](docs/MULTIPLAYER_GUIDE.md)
- [Android](docs/ANDROID_GUIDE.md)
- [Pruebas](docs/TESTING.md)
- [Hoja de ruta](docs/ROADMAP.md)
- [Estado de implementación](docs/IMPLEMENTATION_STATUS.md)
- [Changelog](docs/CHANGELOG.md)

## Licencia

MIT. El proyecto no utiliza recursos, nombres ni código de franquicias existentes. Las referencias a otros juegos son inspiración funcional declarada.
