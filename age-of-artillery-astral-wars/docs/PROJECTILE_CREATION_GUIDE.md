# Guía de creación de proyectiles

## Archivo

`src/game/data/projectiles.ts`. Un proyectil es un `ProjectileConfig` con comportamiento por componentes; no hay clases por tipo.

## Campos principales

| Campo | Efecto |
|---|---|
| `damage` | daño base de área |
| `explosionRadius` | radio de daño |
| `carveRadius` | destrucción de terreno |
| `speedScale` | multiplicador de velocidad |
| `gravityScale` | multiplicador de gravedad |
| `windSensitivity` | multiplicador de viento |
| `drag` | pérdida de velocidad por segundo |
| `bounces` | rebotes en terreno |
| `pierce` | perforaciones (mobiles y terreno) |
| `fragments` | hijos al explotar |
| `cluster` | submuniciones en el ápice |
| `fuse` | mecha tras adherirse |
| `airFuse` | explosión tras N segundos en vuelo |
| `curve` | aceleración perpendicular (trayectoria curva) |
| `status` | quemadura, veneno, ralentización |
| `heal`, `shield` | apoyo |
| `chain` | daño encadenado |
| `teleport` | reubica al propietario |
| `knockback` | empuje (negativo = atracción) |
| `size`, `color`, `trail`, `shape`, `vfx`, `sfx` | presentación |

## Proyectiles implementados

Estándar, pesada, ligera, explosiva, perforante, fragmentada (con hijos), de racimo (con bomblets), de rebote, incendiaria, venenosa, glacial, eléctrica (cadena), gravitatoria (curva), de plasma, de demolición, de mina (mecha), de curación, de escudo, de teleportación y de carga retardada.

## Pendientes declarados

Orbital (cambio de trayectoria por tiempo), boomerang (retorno), de absorción (recuperar recursos bajo condiciones), definitiva exclusiva por mobile más allá de las SS actuales y guiada (corrección limitada). Estos requieren lógica adicional en el motor; no están simulados.

## Añadir un proyectil

1. Definir el comportamiento con campos existentes (sin código nuevo si es posible).
2. Elegir `vfx` y `color` coherentes con el elemento.
3. Ajustar daño/radio para que no compita con una SS de coste 210.
4. Probar en el Laboratorio y en Entrenamiento.
5. Si introduce mecánica nueva (p. ej. corrección guiada), añadirla en `stepProjectile` con pruebas.
6. Actualizar este documento y el estado de implementación.

## Reglas de diseño

- Cada proyectil debe tener un comportamiento distinguible, no solo un color.
- La sensibilidad al viento debe reflejar masa/energía.
- Las mechas y los racimos deben tener contrajuego: se pueden ver venir.
- Las curaciones no deben superar el valor de un disparo ofensivo de similar coste.
