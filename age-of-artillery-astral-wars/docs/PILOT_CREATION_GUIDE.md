# Guía de creación de pilotos

## Archivo

`src/game/data/pilots.ts`. Ocho pilotos iniciales: Seraphina, Lilith, Mika, Aster, Yuki, Raven, Luna y Kael.

## Campos

| Campo | Uso |
|---|---|
| `id`, `name`, `title` | identidad |
| `rarity` | R, SR, SSR, UR (etiqueta y pool de gacha) |
| `element` | temática y color |
| `faction` | universo |
| `story`, `personality`, `quote` | lore de la ficha |
| `colors` | cabello, ojos, atuendo y acento para el retrato |
| `passive` | bono de progresión (XP, monedas, afinidad o carga de SS) |

## Pasivas de piloto

Las pasivas son de progresión o utilidad, no de combate directo, para no vender ventaja competitiva:

- `xpBonus`: más experiencia de cuenta.
- `coinBonus`: más monedas por partida.
- `affinityStart`: afinidad inicial extra.
- `chargeBonus`: la SS se carga un turno antes (afecta al mobile equipado).

## Añadir un piloto

1. Añadir el objeto a `PILOTS`.
2. Elegir rareza según la fuerza de la pasiva y el peso narrativo.
3. Comprobar que el retrato (`PilotPortrait`) se genera bien con sus colores.
4. Actualizar el pool de gacha (automático: lee `PILOTS`).
5. Añadir una línea en el changelog.

## Integración con el gacha

- Las tasas son R 55%, SR 30%, SSR 12%, UR 3%.
- Pity UR a 80 invocaciones; SR o superior garantizado cada 10.
- Los duplicados otorgan +40 monedas y aumentan la afinidad (+2) y el contador de copias.
- La afinidad se muestra en el roster; su uso narrativo (diálogos, skins) está pendiente.

## Pendiente

- Voces, emoticonos, atuendos y animaciones por piloto (Fase B/D).
- Cinemáticas de selección y derrota.
- Avatares equipables por capas.
