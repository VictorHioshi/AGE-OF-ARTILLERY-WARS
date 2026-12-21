# Hoja de ruta

## Fase A — Núcleo obligatorio jugable — COMPLETADA

- Motor balístico determinista.
- Viento, ángulos, potencia.
- Terreno destructible.
- Movimiento, turnos y delay.
- Daño, estados, caídas.
- Bots en cinco dificultades.
- Tres mobiles con comportamientos distintos (y los 12 configurados).
- Un mapa funcional (y seis configurados).
- Academia básica (22 lecciones) y laboratorio balístico.
- Victoria y derrota.
- 34 pruebas automatizadas.

## Fase B — Armazón general — PARCIAL

Completado:
- Lobby, hangar, roster de pilotos y mobiles.
- Inventario y selección de objetos.
- Gacha local con pity visible.
- Configuraciones de 12 mobiles y 8 pilotos.
- Seis mapas configurados y generados.
- Gestores de VFX y cámara.
- Persistencia IndexedDB.

Pendiente:
- Sistema de audio (música, SFX, voces, canales, transiciones).
- Editores internos (mobile, proyectil, mapa, piloto, boss).
- Avatares equipables por capas, emoticonos y voces.
- Misiones semanales y logros.
- Arte final.

## Fase C — Infraestructura — ARMAZÓN PREPARADO

Pendiente:
- Servidor autoritativo con WebSocket.
- Salas, códigos de invitación, matchmaking.
- 1 vs 1 y 2 vs 2 online.
- Reconexión, espectadores, chat, repeticiones.
- Persistencia online (Supabase/PostgreSQL).
- Validación antitrampas.

El armazón de servidor está en `server/` y la guía en [MULTIPLAYER_GUIDE.md](MULTIPLAYER_GUIDE.md).

## Fase D — Expansión — PENDIENTE

- Modos masivos (3v3 a 8v8, todos contra todos, supervivencia).
- PvE cooperativo, raids de 4/8/16 y boss mundial NEXARION.
- Clanes, torneos, temporadas y colaboraciones.
- Android (Capacitor).

## Próximos pasos recomendados (orden)

1. Sistema de audio y manifiestos.
2. Validación de balance de los 12 mobiles con simulaciones masivas.
3. Editores internos para acelerar contenido.
4. Servidor autoritativo y salas 1v1.
5. Assets finales y Android.

## Orden de cierre de Astral Awakening

Primero validar el duelo local con los tres Mobiles prioritarios y un mapa; después integrar el arte original, medir en Android real y afinar lectura/balance. El servidor, matchmaking, clanes y raides no son parte del criterio de aceptación del primer corte.
