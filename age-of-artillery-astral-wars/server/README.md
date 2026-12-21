# Servidor autoritativo (armazón — Fase C)

Este directorio **no es un servidor ejecutable en esta versión**. Contiene los contratos y un esqueleto de referencia para implementar el backend en la Fase C. El cliente actual funciona completamente en local.

## Principios

- El cliente envía intenciones; el servidor valida y simula.
- La simulación usa `BattleSim` con semilla compartida para que cliente y servidor produzcan el mismo resultado.
- El servidor es la fuente de verdad: turnos, ángulo, potencia, proyectiles, inventario, cooldowns, colisiones, daño, terreno y resultado.
- Sin secretos ni claves administrativas en el frontend.

## Archivos

- `src/types.ts`: contratos de intención, snapshot, eventos y sala.
- `src/validation.ts`: validaciones de referencia de cada acción.
- `src/rooms.ts`: esqueleto de gestión de salas y turnos.

## Para continuar

1. Crear `server/package.json` con `ws`, `typescript` y scripts.
2. Importar `BattleSim` desde `src/game/combat/battle` (compartir código o paquete).
3. Implementar el bucle de sala: validar intención → aplicar → difundir eventos y snapshot.
4. Añadir reconexión (snapshot + hash de terreno), espectadores, chat, emoticones y límites de tasa.
5. Probar con dos clientes locales antes de desplegar.
6. Persistencia online con PostgreSQL/Supabase para cuentas, inventarios y ranking.

## Validaciones mínimas

- Identidad y pertenencia a la sala.
- Turno correcto.
- Ángulo y potencia dentro de límites.
- Proyectil desbloqueado y SS con carga.
- Objeto en inventario y no usado este turno.
- Coste de delay aplicado una sola vez.
- Protección contra comandos duplicados y límites de solicitudes.
