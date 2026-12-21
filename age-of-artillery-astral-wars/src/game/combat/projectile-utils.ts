import type { BattleMobile, ProjectileConfig, ShotConfig } from '../types';

export function muzzleOf(m: BattleMobile): { x: number; y: number } {
  return { x: m.x + m.facing * 30, y: m.y - 10 };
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
