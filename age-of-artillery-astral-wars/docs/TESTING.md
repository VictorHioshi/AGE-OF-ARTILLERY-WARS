# Pruebas

## Comandos

```bash
npm test          # vitest, 45 pruebas automatizadas
npm run build     # comprobación de tipos + build de producción
npm run calibrate # regenera tablas de calibración con el motor
```

## Cobertura de la base auditada (34 de las 45 actuales)

### Motor balístico (9)

1. Velocidad inicial según ángulo, potencia y orientación.
2. 45° alcanza más que 10° y 80°.
3. Más potencia, más alcance.
4. Viento a favor alarga; viento en contra acorta.
5. Viento ascendente aumenta el tiempo de vuelo.
6. Un proyectil ligero es más sensible al viento que uno pesado.
7. Determinismo: misma configuración, mismo impacto.
8. Submuestreo: no atraviesa una pared fina.
9. Rebotes reales en el terreno.

### Terreno (5)

1. Cráteres cambian la colisión.
2. Reconstrucción con `fillCircle`.
3. Spawns apoyados en el terreno.
4. Generación determinista por semilla.
5. Límites de la rejilla.

### Viento (4)

1. Límites de intensidad y dirección.
2. Empuje en la dirección correcta.
3. Sensibilidad y ráfagas escalan la aceleración.
4. Etiquetas coherentes.

### Combate (10)

1. Turno inicial del jugador.
2. Disparo consume el turno y pasa el turno.
3. SS requiere carga y se consume.
4. Carga de potencia crece y se cancela.
5. Objetos tácticos se consumen y limitan a uno por turno.
6. Determinismo de viento y terreno con la misma semilla.
7. Caída del mapa elimina y termina la partida.
8. Entrenamiento: objetivo nunca actúa, vista previa habilitada.
9. Lección fallida tras agotar intentos.
10. Lección superada con un disparo calculado por el motor.

### Bots (2)

1. Un bot dispara usando el motor real.
2. Partida completa entre bots termina con daño y victoria.

### Gacha (4)

1. Tasas suman 100.
2. Pity UR garantizado a la 80.
3. Pity SR+ en la décima.
4. Invocación múltiple devuelve pilotos válidos y pity coherente.

## Pruebas manuales realizadas (navegador headless)

- Inicio renderiza lobby, retratos y mapas.
- Partida de entrenamiento: terreno, mobiles, viento, trayectoria y disparo resuelven.
- Hangar, pilotos, academia, laboratorio, invocación y misiones renderizan sin errores de consola.
- Invocación ×1 descuenta gemas, actualiza pity e historial y muestra el resultado.
- Persistencia en IndexedDB: el estado sobrevive a la recarga.

## Limitaciones de las pruebas

- El navegador headless ejecuta requestAnimationFrame a ~5 fps, así que la carga mantenida no se pudo medir con precisión en vivo; está cubierta por prueba unitaria.
- No hay pruebas de Android, de audio ni de red.
- No se ha jugado una partida completa humana contra bots en navegador; sí se han ejecutado partidas completas entre bots en pruebas.
- El balance de los 12 mobiles no está validado estadísticamente.

## Guía manual recomendada

1. Entrenamiento: mover, girar, ajustar ángulo, cargar y disparar. Ver trayectoria.
2. 1 vs 1 normal: ganar y perder; comprobar delay y SS.
3. 2 vs 2: comprobar fuego aliado reducido y cola de turnos.
4. Academia: lecciones 1, 4, 8, 13 y 17.
5. Laboratorio: comparar viento 0 y 20; guardar referencia.
6. Gacha: invocar ×10 con gemas suficientes y revisar pity.
7. Ajustes: cambiar calidad y ayuda de trayectoria.
8. Recargar la página y comprobar persistencia.

## Nuevas regresiones del corte 0.1

Se ejecutaron 45 pruebas y compiló TypeScript/Vite. Los casos nuevos verifican ápice y racimo, impacto final en la curva, espejo y tiro vertical, una única colisión por objetivo perforado, cancelar toque sin gastar munición, viento y gravedad controlados, límite de movimiento parcial, coincidencia de origen previsto/real y rechazo de manifiestos de arte no válidos. Esta cifra no certifica Android físico.

La compilación estática se probó en Chromium: guardar una trayectoria y cambiar la orientación en el laboratorio, turno del jugador y respuesta del bot en 1v1, inicio de una lección y disparo táctil en pantalla de 844×390. Una cancelación táctil conservó el contador en cero; un toque completo lo subió a uno. No se usó un Android físico.

### Flujo móvil del combate

En 844×390 y 667×375 el terreno debe ocupar el ancho entre márgenes, sin cubrir la fila táctil. En 390×844 se mantienen el ángulo, la potencia y el disparo, junto al aviso para girar. Revisar que el menú y la configuración abran aparte, y que cerrar Opciones devuelve el control. Una cancelación táctil no dispara; mantener y soltar dispara una vez. Comprobar también un disparo con barra espaciadora en escritorio.

Antes de entrar a la partida, seleccionar otro Mobile y verificar que sus tres nombres de disparo cambian. En el campo, pulsar y arrastrar desde ambos lados del Mobile debe orientar y ajustar el ángulo sin disparar. Con el primer tiro confirmado debe aparecer una marca de potencia y el ángulo anterior. En pantalla completa se conserva la partida. La cámara arranca centrada y solo sigue al proyectil al activar la opción.

### Tiro táctil sin carga temporizada

En móvil, arrastrar sobre el campo modifica ángulo y potencia según la distancia. La curva punteada ignora el viento, el disparo real no. Verificar que mantener el botón de disparo quieto no cambia la potencia y soltarlo encima confirma un solo tiro; cancelar no consume turno ni disparo. Las flechas de movimiento y S1/S2/SS están en una sola fila. El teclado de PC conserva la carga por tiempo.

La mira azul mueve un solo vector radial libre: al girarla cambia el ángulo y al alejarla aumenta la potencia. Se puede arrastrar la mira o iniciar el mismo gesto en cualquier punto del campo para no taparla. Debe poder cambiar de lado al cruzar el eje del Mobile, sin oscilar cerca del centro. Tocar no altera el tiro; cancelar restaura ángulo, potencia y lado. Soltar mantiene la nueva puntería; solo Disparar confirma. La curva punteada muestra la trayectoria, y un aro dorado marca el impacto previsto cuando lo hay.

### Duelo Astral: fenómenos y guía

Verificar los 11 mapas y los cinco campos (tornado, trueno, láser, solar, lunar). Los campos no se acumulan al quedarse dentro de la zona. La guía sin viento sigue usando el terreno y el efecto de campo; el disparo real sí recibe viento. En navegador se probó Nera con Celestia en Luz Lunar, viento 0, disparo del bot y recuperación del turno, y la guía con viento en práctica. No es una prueba en un teléfono físico.

### Cuadrícula y laboratorio de viento

Una casilla mide 52 unidades del mundo (diámetro del Mobile estándar), independientemente del zoom. En un duelo verifica que se puede ocultar la cuadrícula en Opciones, que la × rosa es el primer impacto de tu último disparo y que un disparo rival no la reemplaza.

En Práctica, activa Comparar viento. El aro dorado es el impacto sin viento y el verde, previsto con viento. Selecciona 0, 4, 8 o 12 y cambia la dirección; esos ajustes no se aplican a duelos. Medir tiro actual muestra el desvío horizontal por intensidad de ese ángulo, potencia, Mobile y disparo, con el mismo terreno. Si no hay un impacto comparable, no hay número. En salvas con dispersión o fragmentos, se compara el proyectil de referencia, no cada submunición.

### Marca de impacto en vivo (Práctica)

El jugador mueve la mira manualmente. El aro verde indica la colisión prevista para el viento, el terreno y el primer proyectil del arma. Al mover el ángulo o la potencia, cambiar el viento o cambiar de arma, el aro se recalcula sin ajustar el tiro ni gastar munición. No hay aro si el proyectil sale del campo, la SS no está lista o el tiro está en vuelo. Con Comparar viento, el aro dorado muestra la misma simulación con viento cero. El aro verde no se muestra en duelos ni en Academia.
