# Tubería de assets

## Estado actual

Todos los recursos visuales son **provisionales y generados por código**:

- Retratos de piloto: SVG procedural (`PilotPortrait`) con colores por piloto.
- Mobiles: SVG e ilustraciones en Phaser (`MobilePortrait`, `drawBody` en la escena).
- Terreno: pintado por celdas con paleta del mapa.
- Fondos: gradientes, siluetas y estrellas.
- VFX: partículas y anillos dibujados con Graphics.
- No hay audio.

Están identificados como provisionales en la UI y en la documentación. No se confunden con arte final.

## Estructura preparada

```
public/assets/
  pilots/      retratos, ilustraciones, sprites
  mobiles/     sprites o modelos
  maps/        capas parallax
  bosses/      (futuro)
  projectiles/ (futuro)
  vfx/
  voices/
  music/
  emotes/
  ui/
```

## Formatos previstos

PNG transparente, WebP, spritesheets, texture atlases, animaciones esqueléticas, GLB/GLTF, partículas y shaders. Phaser 3 soporta los principales; el render actual se puede sustituir por `Sprite`/`Container` con atlas sin tocar la simulación.

## Integración de arte final

1. Sustituir `drawBody` por un sprite del mobile (manteniendo el cañón rotatorio o usando animación esquelética).
2. Sustituir `MobilePortrait`/`PilotPortrait` por ilustraciones finales en React.
3. Cargar las capas de parallax desde `assets/maps/<id>/` en la escena.
4. Incorporar VFX con texturas y shaders; conservar el object pooling actual para chispas.
5. Añadir manifiestos de audio por canal (música, SFX, voces, UI, ambiente, cinemáticas).

## Reglas

- No usar recursos de franquicias externas sin autorización.
- Todo asset debe tener licencia documentada en un manifiesto.
- Mantener la lógica independiente del arte: el motor no conoce nombres de archivo.
- Optimizar para 1920×1080 y para gama media Android (texturas comprimidas, atlas).

## Lista de pendientes de arte

- Ilustraciones finales de 8 pilotos (retrato, full body, expresiones).
- Modelos o sprites de 12 mobiles con animaciones idle/disparo/daño/victoria.
- 6 mapas con capas parallax y elementos animados.
- VFX de 22 proyectiles.
- Audio: música de lobby/combate/boss/victoria/derrota, SFX y voces en 4 idiomas.
- Emoticonos y marcos de perfil.
