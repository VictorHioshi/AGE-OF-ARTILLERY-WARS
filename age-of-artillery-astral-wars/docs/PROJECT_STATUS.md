# Astral Awakening — Estado del primer corte 0.1

Base auditada: `3a521208268dbe042379f1cbfe2b0ae3ffb44b48`, rama `main`. Se conserva React, Phaser, TypeScript y Vite. No se reinició el proyecto.

| Fase | Resultado |
| --- | --- |
| A · Auditoría | Instalación reproducible desde el lockfile, 34 pruebas iniciales y compilación base correctas. |
| B · Duelo local | Motor, terreno y bots existentes. Corregidos el racimo en el ápice, la perforación por contacto, el origen de proyectil, el viento fijo de lecciones y el avance terrestre. La trayectoria del laboratorio usa el motor de combate. |
| C · Academia, entrada y arte | Academia y laboratorio en navegador, cancelar el toque sin disparar, cuatro perfiles visuales, y manifiesto para integrar arte original. No incluye arte definitivo ni APK. |
| D–E | Sin servidor de juego operativo, matchmaking ni raides. Gacha y progresión siguen locales y no usan dinero real. |

La revisión se concentra en Drakonyx, Celestia y Arachnis sin quitar los otros Mobiles. La cobertura automatizada subió a **45 pruebas**; TypeScript y build de producción pasaron. No se certificó el balance de todo el plantel, ni rendimiento en un Android físico.

Siguientes pasos: recibir hojas de animación y retratos originales, integrar el primer mapa con una silueta alineada a la rejilla, hacer una pasada completa de las nueve habilidades iniciales en un teléfono real y calibrar el duelo con datos de juego. Ver [especificaciones](ASSET_SPECIFICATIONS.md), [pruebas](TESTING.md) y [publicación](DEPLOYMENT.md).

## Revisión: Duelo Astral

La portada separa duelo contra la IA, práctica y configuración. Hay **11 arenas** y tres pilotos disponibles desde el inicio (Raven, Solén y Nera); los perfiles conservan su progreso previo. El 1v1 devuelve el turno tras el tiro del bot. Viento 0 es fijo para toda la partida; las zonas pueden desactivarse por separado.

Paso del Vendaval, Torres de Tormenta, Observatorio Prisma, Templo de Luz Solar y Jardín de Luz Lunar tienen zonas visibles que modifican el proyectil al cruzar. La guía punteada móvil usa las reglas de la zona pero ignora el viento salvo que se elija la guía con viento en práctica. Los bonus de tiro se conceden al impactar rivales: bajo +2%, medio +4%, alto +7%, ultra alto +10%, súper +15% en un impacto directo desde 78°. No se modifica el daño de la Academia. El arte y los avatares siguen siendo provisionales.
