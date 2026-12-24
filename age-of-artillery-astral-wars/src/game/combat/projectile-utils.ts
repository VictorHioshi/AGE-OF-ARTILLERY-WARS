import type { BattleMobile, ProjectileConfig, ShotConfig } from '../types';
import { MOBILE_RADIUS } from '../ballistics/engine';

const MOUNT_SCALE = 1.36;

export function weaponMount(m: BattleMobile) {
  // Los datos describen el arma en el tamaño original del mobile; el sprite la escala.
  const raw = m.config.weaponMount ?? { x: 10, y: -10, length: 20 };
  return { x: raw.x * MOUNT_SCALE, y: raw.y * MOUNT_SCALE - 8, length: raw.length * MOUNT_SCALE };
}

export function muzzleOf(m: BattleMobile, angle = m.angle, facing = m.facing): { x: number; y: number } {
  const socket = weaponMount(m);
  const rad = angle * Math.PI / 180;
  return {
    x: m.x + (socket.x + Math.cos(rad) * socket.length) * facing,
    y: m.y + socket.y - Math.sin(rad) * socket.length,
  };
}

// El proyectil efectivo combina la sensibilidad base con la afinidad del mobile
// y el Velo de Viento si está activo.
export function effectiveProjectile(m: BattleMobile, shot: ShotConfig): ProjectileConfig {
  const ws = shot.projectile.windSensitivity * m.config.windAffinity * (m.windShield ? 0.25 : 1);
  return { ...shot.projectile, windSensitivity: ws };
}

export function inTrueAngle(m: BattleMobile, angle: number): boolean {
  return angle >= m.config.trueAngle[0] && angle <= m.config.trueAngle[1];
}

export function slowFactor(m: BattleMobile): number {
  return m.statuses.some((s) => s.kind === 'slow') ? 0.5 : 1;
}

/** Zona del piloto: lo que se ve montado sobre el mobile también se puede golpear. */
export const PILOT_HIT = { x: -10, y: -54, r: 20 };

export function touchesMobile(m: BattleMobile, x: number, y: number, extra: number): boolean {
  if (Math.hypot(m.x - x, m.y - y) <= MOBILE_RADIUS + extra) return true;
  return !m.isDummy && Math.hypot(m.x + PILOT_HIT.x * m.facing - x, m.y + PILOT_HIT.y - y) <= PILOT_HIT.r + extra;
}
