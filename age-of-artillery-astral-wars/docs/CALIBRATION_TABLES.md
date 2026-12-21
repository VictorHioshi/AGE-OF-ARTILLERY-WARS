# Tablas de calibración generadas por el motor

> Generadas automáticamente por `npm run calibrate` (scripts/calibrate.ts).
> Todas las distancias son píxeles del mundo de referencia (1920×1080).
> Origen del disparo: x=160, y=860; suelo plano en y=900.

## Alcance sin viento (g = 1150 px/s²)

| Ángulo | Potencia 40 | Potencia 60 | Potencia 80 | Potencia 100 |
|---|---|---|---|---|
| 10° | 222 | 383 | 587 | 839 |
| 20° | 281 | 539 | 891 | 1.338 |
| 30° | 327 | 664 | 1.131 | 1.727 |
| 45° | 348 | 731 | 1.265 | 1.842 |
| 60° | 291 | 621 | 1.080 | 1.664 |
| 75° | 169 | 357 | 620 | 956 |
| 85° | 69 | 129 | 219 | 334 |

## Alcance a 45° con viento horizontal (potencia 80)

| Viento | A favor (dir 0°) | Sin viento | En contra (dir 180°) |
|---|---|---|---|
| 0 | 1265 | 1265 | 1265 |
| 5 | 1502 | 1265 | 1027 |
| 10 | 1739 | 1265 | 788 |
| 15 | 1842 | 1265 | 550 |
| 20 | 1846 | 1265 | 313 |
| 25 | 1848 | 1265 | 83 |
| 30 | 1852 | 1265 | 172 |

## Deriva con viento cruzado a 90° (potencia 80, ángulo 45°)

| Proyectil | Sensibilidad | Alcance sin viento | Alcance con viento 25 a 90° | Diferencia |
|---|---|---|---|---|
| Bala pesada | 0.68 | 1088 | 1938 | 850 |
| Bala estándar | 1 | 1265 | 2046 | 781 |
| Bala ligera | 1.38 | 1665 | 1782 | 117 |
| Proyectil de plasma | 1.15 | 1828 | 1890 | 62 |

## Gravedad de los mapas (45°, potencia 100, sin viento)

| Mapa | Gravedad | Alcance simulado |
|---|---|---|
| Santuario Sakura | 1150 | 1842 |
| Abismo Infernal | 1250 | 1796 |
| Neo Tokyo | 1150 | 1842 |
| Mar Astral | 900 | 1895 |
| Reino Glacial | 1150 | 1842 |
| Ruinas de Solaris | 1200 | 1841 |

## Tiempo de vuelo y altura máxima (sin viento)

| Ángulo | Potencia | Tiempo (s) | Altura máxima (px) |
|---|---|---|---|
| 15° | 100 | 0.76 | 64 |
| 30° | 100 | 1.35 | 241 |
| 45° | 100 | 1.77 | 481 |
| 60° | 100 | 2.27 | 720 |
| 75° | 100 | 2.53 | 895 |
| 85° | 100 | 2.60 | 951 |

## Constantes del motor

| Constante | Valor | Unidad |
|---|---|---|
| Paso fijo | 1/240 | s |
| Velocidad por punto de potencia | 15 | px/s |
| Escala de aceleración del viento | 42 | px/s² por unidad |
| Restitución de rebote | 0.58 | — |
| Submuestreo máximo | 3 | px |
| Radio de mobile | 26 | px |
