# Guía de creación de mapas

## Archivo

`src/game/data/maps.ts`. Seis mapas iniciales: Santuario Sakura, Abismo Infernal, Neo Tokyo, Mar Astral, Reino Glacial y Ruinas de Solaris.

## Campos

| Campo | Efecto |
|---|---|
| `gravity` | gravedad real del mapa (900–1250 px/s²) |
| `windMax` | intensidad máxima de viento |
| `layout.baseTopY` | altura del suelo base |
| `layout.islands` | número de islas flotantes |
| `layout.islandYRange` | rango vertical de islas |
| `layout.islandW/H` | tamaño de islas |
| `layout.gapChance` | variedad de cráteres |
| `spawns` | posiciones de aparición (4) |
| `palette` | cielo, fondo, terreno y acento |
| `phenomenaNote` | descripción de fenómenos |

## Generación

1. Suelo base ondulado.
2. Islas flotantes aleatorias con cráteres.
3. Plataformas de aparición garantizadas.
4. Claraboyas de disparo: se retira el terreno sobre cada spawn para que ninguna isla bloqueé los disparos iniciales.
5. Puntos de aparición apoyados sobre el terreno.

La generación es determinista por semilla. Dos partidas con la misma semilla tienen el mismo mapa.

## Añadir un mapa

1. Añadir la configuración a `MAPS`.
2. Elegir paleta con contraste entre cielo, fondo y terreno.
3. Comprobar que `baseTopY` deja espacio aéreo suficiente (≥300 px sobre el suelo).
4. Probar spawns en 1v1 y 2v2: no deben quedar bajo islas (la claraboya lo evita).
5. Verificar el efecto de `gravity` en el Laboratorio.

## Fenómenos ambientales

Definidos en el diseño pero **no implementados** en esta fase: tornados, campos gravitatorios, portales, campos eléctricos, lluvia astral, eclipses, escudos ambientales, zonas de amplificación y espejos energéticos. Solo el viento (con ráfagas) está activo. `phenomenaNote` es descriptivo.

## Peligros de mapa

La lava, el hielo resbaladizo y las tormentas de arena están documentados en el diseño pero no modifican la física todavía. Las caídas fuera del mapa sí son letales en todos los mapas.

## Arte

El fondo y el terreno son formas y gradientes procedurales. Al incorporar assets finales, se reemplazarán las capas de cielo, fondo y terreno sin tocar la generación ni las colisiones.
