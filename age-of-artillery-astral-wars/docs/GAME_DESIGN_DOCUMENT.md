# Documento de diseño — Age of Artillery: Astral Wars

## 1. Visión

Artillería estratégica por turnos donde el jugador gana por dominar la física: ángulo, potencia, viento, terreno y economía de delay. La colección de personajes y machines amplía opciones, pero no compra la victoria.

## 2. Pilares

1. **Física honesta.** Ninguna trayectoria está predeterminada. El mismo motor calcula la vista previa, el disparo del jugador y el de los bots.
2. **Información legible.** Viento, delay y costes visibles; la incertidumbre viene del entorno, no de la interfaz.
3. **Dominio, no rareza.** Un piloto entrenado con un mobile común puede vencer a uno coleccionado.
4. **Estética anime propia.** Identidad visual y universo originales, sin assets de terceros.
5. **Escalabilidad.** Contenido en datos, sistemas separados del motor.

## 3. Bucle de combate

1. El turno llega al mobile con menor delay acumulado.
2. El jugador se desplaza dentro de su rango, ajusta orientación, ángulo y potencia, consulta el viento y elige Shot 1, Shot 2, SS u objetos.
3. Dispara: el proyectil vuela con física real; puede rebotar, fragmentarse, adherirse o curar.
4. Se resuelven explosiones, daño, estados, destrucción de terreno y caídas.
5. Se paga el delay (disparo + objetos + tiempo) y se pasa al siguiente mobile.
6. Gana el equipo que elimina a todos los rivales o los hace caer del mapa.

## 4. Sistemas del núcleo

- **Balística:** velocidad inicial = potencia × 15 px/s; gravedad por mapa; viento con aceleración 42 px/s² por unidad; sensibilidad por proyectil; arrastre configurable; paso fijo 1/240 s; submuestreo de 3 px para evitar atravesar celdas.
- **Viento:** escala 0–30; calma, leve, moderado, fuerte y extremo; dirección completa; ráfagas anunciadas (8% por turno) que multiplican ×1,4 la fuerza durante ese turno.
- **Ángulos:** 0–90° relativos al frente; bandas de disparo rasante, bajo, estándar, alto y vertical; banda de ángulo verdadero por mobile que mejora crítico y daño.
- **Delay:** cada acción suma coste; el orden se recalcula cada turno. El tiempo agotado penaliza +40.
- **SS:** requiere 3 cargas (1 por turno propio, bonificable por piloto); se consume al usarla.
- **Objetos:** 2 tipos por partida, cada uno con usos y coste de delay; doble disparo, curación, escudo, velo de viento, reparador y acelerador de iniciativa.
- **Terreno:** rejilla de 4 px; círculos de explosión reales; caídas letales; claraboyas de spawn para evitar bloqueos.

## 5. Mobiles (12)

DRAKONYX, CELESTIA, ARACHNIS, LEVIATHAN, KITSUNE EX, TITAN ZERO, PHANTOM, THUNDER WOLF, BLOOM, GRAVITON, BASTION y CHRONOS. Cada uno tiene rol, estadísticas, banda de ángulo, tres disparos y una pasiva. Ver [MOBILE_CREATION_GUIDE.md](MOBILE_CREATION_GUIDE.md).

## 6. Progresión y economía

- Cuenta con XP y nivel; monedas y gemas; dominio por mobile; afinidad por piloto.
- Gacha local con tasas visibles (R 55 / SR 30 / SSR 12 / UR 3) y pity (UR a 80, SR+ cada 10).
- Misiones diarias de partidas, lecciones y disparos.
- Sin pagos reales. Las pasivas de piloto afectan economía, no combate, para no vender ventaja competitiva.

## 7. Modos

Implementados: Entrenamiento (objetivo infinito, trayectoria visible), 1 vs 1 y 2 vs 2 contra bots, Academia (22 lecciones). Armazón para 3v3, 4v4, todos contra todos, PvE, raids y boss mundial.

## 8. Dirección artística

Paleta astral (azul, violeta, dorado, negro profundo, cian), mobiles con silueta reconocible (dragón, ángel, araña, zorro, coloso…), retratos anime vectoriales provisionales. El arte final se incorporará por tubería de assets sin tocar la lógica.

## 9. Audio

Pendiente. Se definieron los canales (música, efectos, voces, interfaz, ambiente, cinemáticas) en la guía de tubería; no hay archivos de audio en esta versión.

## 10. Ética y alcance

- Sin urgencias falsas ni manipulación en el gacha.
- Sin ventajas competitivas compradas.
- Sin recursos de franquicias externas.
- El prototipo no finge funciones: el estado real está en [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md).

## Referencia funcional pública

La [ficha oficial de GunboundM](https://play.google.com/store/apps/details?id=com.DargomStudio.GunboundM.Global) describe combate por turnos, diferentes tanques, nubes y tótems. Se usa como referencia de variedad y lectura. No se atribuyen a ese título las cifras de rapidez, viento, daño, demora o progresión de Astral Wars: son reglas propias de este juego.
