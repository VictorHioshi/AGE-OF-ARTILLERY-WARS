# Viento y ángulos

## Viento

### Escala

| Intensidad | Etiqueta | Efecto esperado |
|---|---|---|
| 0 | Sin viento | trayectoria balística pura |
| 1–5 | Leve | corrección pequeña |
| 6–10 | Moderado | compensación visible |
| 11–20 | Fuerte | exige cambiar ángulo o potencia |
| 21–30 | Extremo | puede invertir el sentido del proyectil |

La escala máxima es configurable por mapa (20–32). El viento se sortea al inicio de cada turno y se mantiene estable durante el disparo. En las lecciones es fijo para que el ejercicio sea reproducible.

### Dirección

0° derecha, 90° arriba, 180° izquierda, 270° abajo; ángulos intermedios diagonales. La brújula del HUD rota la flecha según la dirección y muestra el valor numérico, la etiqueta y el viento del turno anterior.

### Ráfagas

Con probabilidad del 8% por turno (excepto en lecciones y entrenamiento) se anuncia una ráfaga: el viento se multiplica ×1,4 durante ese turno. Se muestra una insignia "Ráfaga anunciada" y un mensaje antes de disparar. Nunca hay cambios a mitad de vuelo.

### Sensibilidad

| Proyectil | Sensibilidad |
|---|---|
| Pesado | 0.68 |
| Estándar | 1.0 |
| Ligero | 1.38 |
| Plasma | 1.15 |
| Demolición | 0.62 |

La afinidad del mobile multiplica la sensibilidad base y el Velo de Viento la reduce al 25%.

### Representación

- Brújula circular con ticks y flecha.
- Valor numérico grande y etiqueta de intensidad.
- Partículas ambientales que derivan con el viento.
- Aviso de ráfaga y viento anterior.

## Ángulos

### Bandas de disparo

| Banda | Rango | Uso |
|---|---|---|
| Rasante | 0–20° | golpes tensos, riesgo de obstáculos |
| Bajo | 20–40° | distancias cortas y medias |
| Estándar | 40–60° | equilibrio de alcance y altura |
| Alto | 60–80° | superar obstáculos, más exposición al viento |
| Vertical | 80–90° | atacar tras muros, máxima sensibilidad |
| Retroceso | frente opuesto | usar viento a favor para regresar |
| Curvo | según mobile | rodear obstáculos (GRAVITON, KITSUNE) |
| Rebote | según proyectil | alcanzar objetivos protegidos |

### Ángulo verdadero

Cada mobile define `[min, max]`. Disparar dentro de la banda añade bono de crítico (p. ej. +6%) y daño (+10%). La banda se muestra en el detalle y se enseña en la lección 4 de la Academia.

### Controles

- Ajuste fino con botones o teclado.
- El ángulo se conserva entre disparos y se muestra el ángulo y potencia anteriores.
- En entrenamiento y academia puede verse la trayectoria; en 1 vs 1 y 2 vs 2 nunca.
- La carga de potencia es lineal (1.4 s para 100%) y se cancela antes de soltar.

### Evaluación de lecciones

Las lecciones combinan objetivo real, viento fijo y evaluación por impacto: acertar, acertar en zona, alcanzar distancia mínima, disparar en banda de ángulo, destruir terreno, provocar caída, usar objeto o proteger aliado.

## Viento fijo y orientación

En una lección con condiciones bloqueadas el viento no se vuelve a sortear entre turnos y la gravedad específica de la lección llega también a bots y proyectiles. El ángulo es relativo al lado al que mira el Mobile: 90° sigue siendo vertical y 35° se refleja al mirar a la izquierda. La posición donde sale el proyectil se obtiene del mismo anclaje que usa el dibujo.
