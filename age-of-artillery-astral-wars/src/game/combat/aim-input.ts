import { clamp } from '../math';
import type { BattleMobile } from '../types';
import { MIN_POWER, MAX_POWER } from '../ballistics/engine';
import { weaponMount } from './projectile-utils';

export function touchAimAt(mobile: BattleMobile, point: { x: number; y: number }): { facing: -1 | 1; angle: number; power: number } | null {
  if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) return null;
  const dx = point.x - mobile.x;
  const dy = mobile.y + weaponMount(mobile).y - point.y;
  if (Math.hypot(dx,dy) < 15) return null;
  const facing = Math.abs(dx) < 8 ? mobile.facing : dx < 0 ? -1 : 1;
  const angle = Math.atan2(Math.max(0,dy),Math.abs(dx)) * 180 / Math.PI;
  // Map the pull distance to game power, not to render pixels or time held.
  // Ignore points below the ground when measuring extension.
  const reach = Math.hypot(dx,Math.max(0,dy));
  const power = clamp(Math.round(reach / 3.65), MIN_POWER, MAX_POWER);
  return { facing, angle: clamp(Math.round(angle),mobile.config.angleMin,mobile.config.angleMax), power };
}
