# Changelog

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
