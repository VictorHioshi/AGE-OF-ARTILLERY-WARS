# Guía de Android

## Estado

**Pendiente.** El juego es web y funciona en navegador móvil, pero el empaquetado con Capacitor y las optimizaciones específicas de Android no están implementados en esta fase. No se ha probado en un dispositivo real.

## Pasos previstos

1. Añadir Capacitor:
   ```bash
   npm install @capacitor/core @capacitor/cli
   npx cap init "Age of Artillery" "com.aoaw.astralwars" --web-dir=dist
   npx cap add android
   ```
2. Generar el build web (`npm run build`) y sincronizar (`npx cap sync android`).
3. Configurar orientación horizontal inmersiva y `android:hardwareAccelerated`.
4. Probar en gama media (Adreno/Mali) y ajustar el perfil gráfico.
5. Configurar carga progresiva y compresión de texturas cuando existan assets finales.

## Requisitos de la versión móvil

- Interfaz horizontal y controles táctiles (ya implementados en el HUD).
- Zonas seguras para cámaras y recortes.
- Pausa al cambiar de aplicación y reconexión al volver.
- 60 FPS objetivo en gama media; perfiles de calidad ya distinguidos (baja/media/alta).
- Texturas comprimidas y reutilización de recursos (pendiente de assets).

## Limitaciones actuales para Android

- Phaser 3 con WebGL funciona en móviles modernos, pero no se ha medido el rendimiento real.
- No hay gestión específica de memoria ni interrupciones.
- No hay compilación AAB/APK.
- El audio no existe todavía, por lo que no hay gestión de canales en segundo plano.

## Notas de diseño

- Resolución de referencia 1920×1080 con `Scale.FIT`; se adapta a 16:9, 18:9 y 20:9 con barras.
- El HUD usa `clamp()` y media queries; en pantallas pequeñas se ocultan paneles secundarios.
- Los botones de movimiento y disparo usan eventos de puntero con `touch-action: none` en el botón de disparo.
