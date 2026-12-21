# Guía balística

## Unidades y convenciones

- Unidades: píxeles del mundo de referencia 1920×1080, segundos.
- Eje Y crece hacia abajo. Un ángulo positivo apunta hacia arriba.
- Ángulos relativos al frente del mobile: 0° horizontal, 90° vertical.
- Origen de disparo: `x + facing×30`, `y − 10` (boca del cañón).
- Paso fijo: `FIXED_DT = 1/240 s`.

## Fórmulas del motor

```
velocidad = potencia × 15 × speedScale        // px/s
vx = velocidad × cos(ángulo) × facing
vy = −velocidad × sin(ángulo)

ax = vientoAx × sensibilidad
ay = gravedad × gravityScale + vientoAy × sensibilidad
```

Integración semi-implícita de Euler en cada paso fijo:

```
vx += ax × dt ; vy += ay × dt
vx *= (1 − drag × dt) ; vy *= (1 − drag × dt)
x  += vx × dt ; y  += vy × dt
```

El arrastre es un factor por segundo (0.01–0.04); es despreciable en distancias cortas y estabiliza vuelos largos.

## Viento

El viento es una aceleración constante durante el disparo:

```
s = strength × 42 × sensibilidad × gust
ax = cos(dir) × s
ay = −sin(dir) × s
```

`dir` en grados: 0° = derecha, 90° = arriba, 180° = izquierda, 270° = abajo. La sensibilidad depende del proyectil (pesado 0.68, ligero 1.38, plasma 1.15). El viento permanece estable durante el disparo; las ráfagas anunciadas multiplican ×1,4 y se declaran antes del turno.

## Colisiones

- Terreno: rejilla de celdas de 4 px. Se consulta la celda del punto actual.
- Submuestreo: el desplazamiento del paso se divide en tramos de ≤3 px y se comprueba cada tramo. Así un proyectil a 1500 px/s no atraviesa una pared de 4 px.
- Mobiles: prueba circular de radio 26 px + radio del proyectil. El propietario se excluye para no explotar en su propia boca.
- Rebote: la normal se estima muestreando 8 direcciones alrededor del contacto; se refleja la velocidad con restitución 0.58 y se desplaza el proyectivo 6 px fuera de la superficie.
- Perforación: consume una carga de `pierce` y abre un pequeño agujero (r=9) para continuar.
- Mecha: al tocar terreno, se adhiere y detona tras `fuse` segundos.

## Comportamientos compuestos

- **Fragmentación:** al explotar, genera N hijos con abanico de ±spreadDeg y velocidad propia; cada hijo tiene su propio daño y radio.
- **Racimo:** en el ápice (cambio de signo de vy) libera submuniciones que caen.
- **Cadena:** al explotar, daña hasta N enemigos dentro de `chain.radius` ordenados por cercanía.
- **Curación / escudo:** aplican a los aliados dentro del radio, incluido el propietario.
- **Teleportación:** reubica al propietario en el punto de impacto (con `settle` para no quedar bajo tierra).
- **Empuje / atracción:** impulso radial con `knockback`; los valores negativos atraen hacia el centro (singularidad).

## Daño, críticos y estados

```
daño = base × factorDistancia × (1 + bonoÁnguloVerdadero)
factorDistancia = 1 − 0.6 × max(0, d − 26) / radio   // mínimo 0.35
armadura: daño × (1 − min(0.45, armadura / 200))
escudo: absorbe antes de la vida
crítico: prob. 8% + bono de banda verdadera → ×1.5
```

Estados: quemadura (DoT por turno), veneno (DoT por turno), ralentización (movimiento ×0.5) y aturdimiento. Las resistencias pasivas reducen daño y probabilidad de estado.

## Ángulo verdadero

Cada mobile tiene una banda (p. ej. DRAKONYX 45°–60°). Disparar dentro de la banda añade bono de crítico y daño. La banda se muestra en el HUD y en el detalle del mobile.

## Determinismo

- Sin `Math.random` en la simulación. El PRNG es `mulberry32(seed)`.
- El terreno se genera con la misma semilla; dos ejecuciones con la misma semilla y acciones producen el mismo terreno, viento e impactos (ver pruebas).
- El render no alimenta la física: los FPS no alteran el resultado.

## Calibración

Las tablas de alcance, viento, gravedad de mapas y tiempos de vuelo se generan con el propio motor:

```bash
npm run calibrate   # escribe docs/CALIBRATION_TABLES.md
```

Resultado en [CALIBRATION_TABLES.md](CALIBRATION_TABLES.md).

## Ajuste recomendado

| Quiero… | Ajusto |
|---|---|
| Alcances más largos | `POWER_SPEED` o `gravity` del mapa |
| Viento más decisivo | `WIND_ACCEL_SCALE` o `windMax` |
| Menos rebotes caóticos | `BOUNCE_RESTITUTION` |
| Partidas más largas | vida de mobiles o `explosionRadius` |
| Más destrucción | `carveRadius` de los proyectiles |

## Verificación

`npm test` ejecuta 34 pruebas, incluidas: determinismo, submuestreo anti-túnel, viento a favor/en contra, sensibilidad ligero/pesado, turnos, caída, lecciones y bots.

## Contrato del motor en Astral Awakening

Las unidades son píxeles, segundos y aceleraciones del juego ficticio. El ápice se detecta al cambiar el signo de velocidad vertical; un racimo se separa una única vez allí. La perforación registra los IDs ya tocados por cada proyectil. El laboratorio, la previsualización en modos de práctica y los bots usan la misma evolución temporal, con sus entornos de colisión explícitos.
