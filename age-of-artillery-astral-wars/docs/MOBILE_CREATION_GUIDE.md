# Guía de creación de mobiles

## Dónde se definen

`src/game/data/mobiles.ts`. Cada mobile es un objeto `MobileConfig` y se registra automáticamente en hangar, roster, combate e IA.

## Campos

| Campo | Significado |
|---|---|
| `id`, `name`, `title`, `role` | identidad |
| `element` | elemento para resistencias y VFX |
| `lore` | historia breve |
| `hp`, `armor`, `shieldMax` | supervivencia (armadura reduce hasta 45%) |
| `moveSpeed`, `moveRange` | px/s y px por turno |
| `angleMin`, `angleMax` | rango de ángulo relativo |
| `trueAngle` | banda con bono de crítico/daño |
| `trueBonus` | bono aplicado dentro de la banda |
| `windAffinity` | multiplicador de sensibilidad al viento |
| `shots` | `s1`, `s2` y `ss` |
| `passive` | tipo, valor y descripción |
| `colors` | paleta para retrato y render |
| `silhouette` | forma base para el arte provisional |

### Shot

`ShotConfig` combina un proyectil (con overrides), coste de delay, número de proyectiles, dispersión, intervalo y, para la SS, la carga requerida y el nombre de cinemática.

### Pasivas implementadas

`fireResist`, `poisonResist`, `slowResist`, `electricResist`, `darkResist`, `gravityResist`, `shieldRegen`, `speed`, `armor`, `coopHeal`, `frontalGuard`, `delayReduce`.

## Añadir un mobile (checklist)

1. Elegir rol y banda de ángulo (evita bandas que hagan trivial el disparo).
2. Definir S1 (uso frecuente, coste 100), S2 (coste 145) y SS (carga 3, coste 210).
3. Elegir proyectiles existentes o crear uno nuevo en `projectiles.ts`.
4. Asignar pasiva coherente con el rol; no debe garantizar victoria automática.
5. Comprobar que la SS no mate de un golpe a un mobile con vida completa salvo impacto directo y banda verdadera.
6. Ejecutar `npm test` y jugar una partida de entrenamiento.
7. Añadir una lección de dominio en `lessons.ts` si aporta una mecánica nueva.

## Equilibrio

| Mobile | Vida | Armadura | Mov. | Rol | Identidad |
|---|---|---|---|---|---|
| DRAKONYX | 1150 | 30 | 130 | artillería pesada | fuego y fragmentación |
| CELESTIA | 950 | 15 | 150 | soporte | escudo y regeneración |
| ARACHNIS | 1000 | 20 | 170 | control de zona | veneno y minas |
| LEVIATHAN | 1050 | 20 | 160 | artillería media | rebote y racimo |
| KITSUNE EX | 900 | 10 | 220 | skirmisher | movilidad y curvas |
| TITAN ZERO | 1350 | 45 (+25) | 105 | asedio | demolición y empuje |
| PHANTOM | 920 | 12 | 160 | precisión | perforación y oscuridad |
| THUNDER WOLF | 980 | 18 | 150 | control | cadenas eléctricas |
| BLOOM | 1000 | 15 | 150 | apoyo | curación cooperativa |
| GRAVITON | 950 | 18 | 140 | control | trayectorias y atracción |
| BASTION | 1250 | 45 | 110 | defensa | escudo frontal |
| CHRONOS | 940 | 15 | 150 | turno | mechas y delay |

## Objetivo futuro

Más de 50 mobiles. Para escalar, conviene extraer los mobiles a archivos JSON por mobile y cargarlos con validación de esquema; la estructura actual ya lo permite.
