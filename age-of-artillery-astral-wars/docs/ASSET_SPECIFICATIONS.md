# Entrega de arte · Astral Awakening

Este corte no sustituye ni fabrica arte definitivo. Los espacios sin entrada o con retratos que no cargan conservan la presentación provisional.

- Mobiles prioritarios: **Drakonyx, Celestia y Arachnis**. Hojas PNG/WebP, fondo transparente, fotogramas alineados; el personaje debe mirar a la derecha en el arte base. Mantener el pivote anclado al contacto con el terreno y separar el encuadre del punto de salida. Un mismo tamaño de celda por hoja. Los límites iniciales de presupuesto son 4 Mi píxeles por atlas, no por imagen de cada fotograma.
- Entregar primero idle, aim, shot1, shot2, ss, fall, hurt y critical. Otras animaciones están previstas en el vocabulario del manifiesto; que un clip tenga metadatos no implica que el combate ya lo reproduzca.
- Entregar retratos de tres pilotos, un fondo separado del terreno, y los archivos de proyectiles, efectos y audio separados por acción. Las entradas de audio, efectos y proyectiles se validan como metadatos; están pendientes sus conexiones de reproducción.
- Nombrar cada recurso usando IDs del juego, incluir autor y licencia y registrar dimensiones, fotogramas, velocidad y pivotes, según `src/game/assets/registry.ts`. Usar rutas relativas dentro de `public/`; no URL de terceros ni elementos temporales de Flow.
- Verificar a escala real en navegador: sin saltos de pivote, sin bordes opacos, cañón orientado al disparo, y aterrizaje correspondiente a la rejilla destructible. Calidad Baja–Ultra modifica densidad visual, no simulación.
