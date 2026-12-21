# Guía de multijugador

## Estado real

**No hay servidor online en esta versión.** No se simulan jugadores ni partidas online. El cliente funciona completo en local contra bots. La arquitectura está preparada y el armazón del servidor está en `server/` (no compilado ni ejecutado en esta fase).

## Principios

- Servidor autoritativo: el cliente envía intenciones; el servidor valida y simula.
- El servidor es la fuente de verdad para turnos, ángulo, potencia, proyectiles, inventario, cooldowns, colisiones, daño, terreno y resultado.
- La simulación es determinista con semilla: servidor y cliente deben producir el mismo resultado para la misma configuración.
- Sin secretos ni claves administrativas en el frontend.

## Adaptador

`src/multiplayer/types.ts` (pendiente de crear en Fase C) definirá:

```ts
interface MatchAdapter {
  connect(roomCode: string): Promise<void>;
  send(intent: PlayerIntent): Promise<void>;
  onState(cb: (snapshot: MatchSnapshot) => void): void;
  onEvent(cb: (event: MatchEvent) => void): void;
  disconnect(): void;
}
```

Implementaciones previstas: `LocalAdapter` (misma máquina, ya cubierta por `BattleSim`) y `WebSocketAdapter` (Fase C).

## Validaciones del servidor

- Identidad y pertenencia a la sala.
- Es el turno del jugador.
- Ángulo y potencia dentro de límites.
- Proyectil desbloqueado, SS con carga suficiente.
- Objeto en inventario y no usado este turno.
- Cooldowns y coste de delay.
- Colisiones y daño calculados por el servidor.
- Estado del terreno autoritativo (hash de rejilla).
- Protección contra comandos duplicados y límites de tasa.

## Armazón incluido

`server/src/` contiene:

- `types.ts`: contratos de intención, snapshot y eventos.
- `validation.ts`: validaciones de acciones (referencia).
- `rooms.ts`: gestión de salas y turnos (referencia).

Estos archivos son un esqueleto documentado, no un servidor ejecutable. Para continuar:

1. Crear `server/package.json` con `ws` y `typescript`.
2. Implementar el bucle de sala usando `BattleSim` con semilla compartida.
3. Añadir retransmisión de eventos, snapshots y reconciliación.
4. Probar con dos clientes locales antes de desplegar.

## Características previstas (no implementadas)

Salas públicas y privadas, códigos de invitación, matchmaking, equipos, preparación, selección de mobile/piloto, reconexión, desconexiones, espectadores, chat, emoticonos, historial, repeticiones, ping, sincronización, antitrampas y límites de solicitudes.

## Cómo probar el núcleo sin conexión

El modo Entrenamiento, la Academia, el Laboratorio y las partidas contra bots no requieren red. Son la base que el servidor reutilizará.
