import type { BattleMobile, ProjectileConfig, ShotConfig } from '../types';

export function weaponMount(m: BattleMobile) {
  return m.config.weaponMount ?? { x: 10, y: -10, length: 20 };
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
