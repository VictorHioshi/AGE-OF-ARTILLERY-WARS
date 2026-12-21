// Validaciones de referencia (Fase C). No se ejecutan en esta versión.
// Cada función debe lanzar un error de validación con código estable.

import type { MatchSnapshot, PlayerIntent } from './types';

export class ValidationError extends Error {
  constructor(public code: string, message: string) {
    super(message);
  }
}

export function validateIntent(intent: PlayerIntent, snapshot: MatchSnapshot): void {
  if (!snapshot || snapshot.roomId !== intent.roomId) {
    throw new ValidationError('ROOM_MISMATCH', 'La sala no coincide.');
  }
  if (snapshot.phase !== 'aim') {
    throw new ValidationError('NOT_AIMING', 'No se puede actuar fuera de la fase de apuntado.');
  }
  const active = snapshot.mobiles.find((m) => m.id === snapshot.turn.activeId);
  if (!active) throw new ValidationError('NO_ACTIVE', 'No hay mobile activo.');
  if (active.id !== intent.playerId) {
    throw new ValidationError('NOT_YOUR_TURN', 'No es tu turno.');
  }
  if (intent.type === 'aim' || intent.type === 'fire') {
    if (intent.angle !== undefined && (intent.angle < 0 || intent.angle > 90)) {
      throw new ValidationError('ANGLE_RANGE', 'Ángulo fuera de rango.');
    }
    if (intent.power !== undefined && (intent.power < 0 || intent.power > 100)) {
      throw new ValidationError('POWER_RANGE', 'Potencia fuera de rango.');
    }
    if (intent.type === 'fire') {
      if (!intent.shot) throw new ValidationError('NO_SHOT', 'Falta el disparo.');
      if (intent.shot === 'ss' && active.charge < 3) {
        throw new ValidationError('SS_NOT_READY', 'La SS no está cargada.');
      }
    }
  }
  if (intent.type === 'useItem' && !intent.itemId) {
    throw new ValidationError('NO_ITEM', 'Falta el objeto.');
  }
}

export function hashTerrain(grid: Uint8Array): string {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < grid.length; i++) {
    h ^= grid[i];
    h = Math.imul(h, 16777619);
  }
  return h.toString(16);
}
