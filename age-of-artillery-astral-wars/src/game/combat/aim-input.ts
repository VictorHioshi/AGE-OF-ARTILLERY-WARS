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

export type AimDragAxis = 'angle' | 'power' | 'both';

export function aimDragAxis(delta: {x:number; y:number}): AimDragAxis | null {
  const x = Math.abs(delta.x), y = Math.abs(delta.y);
  if (Math.max(x,y) < 9) return null;
  if (x > y*1.55) return 'power';
  if (y > x*1.55) return 'angle';
  return 'both';
}

/** Mobile: adjust the saved aim from a finger delta, not where it lands. */
export function relativeTouchAim(
  start: Pick<BattleMobile,'angle' | 'power'>,
  delta: { x: number; y: number },
  limits: { angleMin: number; angleMax: number },
  axis: AimDragAxis = 'both',
): { angle: number; power: number } {
  const dead = (v: number) => {
    if (!Number.isFinite(v) || Math.abs(v) <= 5) return 0;
    return Math.sign(v)*(Math.abs(v)-5);
  };
  return {
    angle: clamp(Math.round(start.angle - (axis === 'power' ? 0 : dead(delta.y)*0.28)),limits.angleMin,limits.angleMax),
    power: clamp(Math.round(start.power + (axis === 'angle' ? 0 : dead(delta.x)*0.26)),MIN_POWER,MAX_POWER),
  };
}
