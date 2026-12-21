# Estado de implementación

Leyenda: **Implementado y probado** · **Implementado sin verificar** · **Parcialmente implementado** · **Armazón preparado** · **Pendiente**.

| Módulo | Estado | Funcionalidades implementadas | Pruebas | Limitaciones | Trabajo pendiente |
|---|---|---|---|---|---|
| Motor balístico | Implementado y probado | Gravedad, viento, arrastre, rebotes, perforación, fragmentación, racimo, mechas, curvas, curación, escudo, cadena, teleportación, submuestreo anti-túnel | 9 pruebas + tablas de calibración | Sin proyectiles guiados, orbitales ni boomerang | Guiado con corrección limitada |
| Viento | Implementado y probado | Escala 0–30, dirección completa, sensibilidad por proyectil, ráfagas anunciadas, brújula y partículas | 4 pruebas | Sin zonas de viento por mapa | Fenómenos ambientales |
| Ángulos y potencia | Implementado y probado | 0–90° relativo, banda verdadera, carga 1.4 s, potencia manual, orientación, previos | Pruebas de combate | Sin ayuda predictiva en competitivo (por diseño) | Retroceso y curva solo vía mobiles |
| Terreno destructible | Implementado y probado | Rejilla 4 px, cráteres, elipses, caídas, reconstrucción con objeto, claraboyas de spawn | 5 pruebas | 2D; sin túneles ni materiales resistentes | Materiales y plataformas móviles |
| Mobiles (12) | Implementado sin verificar | 12 configuraciones con S1/S2/SS, pasivas, colores y siluetas | Integración probada; balance no exhaustivo | Balance no validado estadísticamente | Simulación de balance y ajuste |
| Proyectiles | Implementado y probado | 22 configuraciones con comportamientos distinguibles | Motor probado | Sin guiado, orbital, boomerang ni absorción | Nuevos comportamientos |
| Turnos y delay | Implementado y probado | Iniciativa acumulada, cola visible, costes, penalización por tiempo, doble disparo | 2 pruebas | Sin planificación simultánea por equipos | Modos masivos |
| Daño y estados | Implementado y probado | Directo, área, caída, crítico, armadura, escudo, quemadura, veneno, ralentización, resistencias | Cobertura en pruebas de combate | Sin aturdimiento aplicado | Más estados y cleanse |
| Objetos tácticos | Implementado sin verificar | 6 objetos con coste, cooldown por partida y efectos reales | Curación verificada; resto sin prueba individual | Máximo 2 tipos por partida | Más objetos y contrajuego |
| SS y carga | Implementado y probado | Carga por turno, bono de piloto, cinemática breve, consumo | Prueba de bloqueo y uso | Cinemáticas simples | Cinemáticas completas |
| Bots | Implementado y probado | 5 dificultades, búsqueda por simulación, error gaussiano, objetos, movimiento | 2 pruebas (incluida partida completa) | Sin cooperación ni uso avanzado de objetos | IA cooperativa y evaluación de riesgos |
| Academia | Implementado sin verificar | 22 lecciones con teoría, objetivo y evaluación real por el motor | 2 lecciones automatizadas | Progreso manual; sin cinemáticas | Editor de lecciones y más ejercicios |
| Laboratorio | Implementado sin verificar | Ángulo, potencia, viento, gravedad, masa/sensibilidad, objetivo, tabla generada por simulación | Verificación manual en navegador | Sin comparación multi-trayectoria | Guardar y exportar experimentos |
| Lobby / menú | Implementado sin verificar | Inicio, preparación de partida, navegación, perfil y monedas | Render verificado en navegador | Sin música ni animaciones complejas | Audio y arte final |
| Hangar | Implementado sin verificar | Selección de mobile, piloto y 2 objetos, vista previa | Render verificado | Sin capas de avatar | Avatares equipables |
| Pilotos / roster | Implementado sin verificar | 8 pilotos, rareza, lore, pasivas de progresión, afinidad | Render verificado | Sin voces ni skins | Audio y cosméticos |
| Gacha | Implementado y probado | Tasas visibles, pity UR/SR+, historial, duplicados, moneda local | 4 pruebas | Local; sin servidor | Validación en servidor |
| Misiones | Implementado sin verificar | 3 misiones diarias con progreso y recompensas | Render verificado | Sin semanales ni logros | Más misiones y temporadas |
| Persistencia | Implementado sin verificar | IndexedDB para perfil, ajustes, gacha, misiones, lecciones y dominio | Verificado en recarga de navegador | Sin migraciones versionadas | Versionado y respaldo |
| VFX | Implementado sin verificar | Chispas, anillos, estelas, números de daño, flash de SS, sacudida | Render verificado | Provisionales; sin shaders ni pooling | Shaders y object pooling |
| Cámara | Implementado sin verificar | Seguimiento de mobile/proyectil, zoom 1/1.25/1.5, sacudida | Render verificado | Sin cinemáticas completas | Cámara libre y presets |
| Audio | Pendiente | — | — | Sin archivos ni gestor | Música, SFX, voces, canales |
| Multijugador | Armazón preparado | Documentación, contratos y validaciones de referencia en `server/` | No ejecutado | Sin servidor real | WebSocket, salas, matchmaking |
| Boss / raids | Pendiente | — | — | — | NEXARION, fases, recompensas |
| Editores internos | Pendiente | — | — | — | Mobile, proyectil, mapa, piloto, boss |
| Android | Pendiente | — | — | — | Capacitor y optimización |
| Documentación | Implementado y probado | 16 documentos + tablas | Revisión cruzada | — | Actualización por fase |
| Pruebas | Implementado y probado | 34 pruebas automatizadas | `npm test` | Sin UI ni red | E2E y Android |

## Notas de honestidad

- El único modo de partida verificado de extremo a extremo es el local contra bots; no se ha simulado ningún servidor ni usuario online.
- Los bots no leen el resultado ni teletransportan proyectiles: usan `simulateShot` con el mismo motor.
- El arte es vectorial provisional y está identificado como tal.
- El gacha es local y no procesa pagos; los resultados definitivos deberán validarse en servidor.

## Revisión 0.1

Este apartado actualiza la matriz original. Los cambios de este corte están descritos en [PROJECT_STATUS.md](PROJECT_STATUS.md). Se ejecutaron 45 pruebas; el Android físico, el arte final, el balance de plantel y el multijugador continúan sin validar.
