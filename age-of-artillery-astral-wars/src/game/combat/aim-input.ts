import { clamp, degToRad } from '../math';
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

export type ShotAim = Pick<BattleMobile, 'angle' | 'power' | 'facing'>;

const HANDLE_MIN = 82;
const HANDLE_PER_POWER = 3.05;
const SWITCH_MARGIN = 22;

/** The visible handle and pointer input share the same angle/radius mapping. */
export function shotHandle(aim: ShotAim) {
  const rad = degToRad(aim.angle);
  const distance = HANDLE_MIN + aim.power * HANDLE_PER_POWER;
  return { x: Math.cos(rad) * distance * aim.facing, y: -Math.sin(rad) * distance };
}

/** Move the handle as a single vector. The gesture never chooses or locks an axis. */
export function dragShotAim(
  initial: ShotAim,
  delta: { x: number; y: number },
  limits: { angleMin: number; angleMax: number },
  currentFacing: ShotAim['facing'],
): ShotAim {
  const start = shotHandle(initial);
  const baseline = { angle:initial.angle,power:initial.power,facing:initial.facing };
  const x = start.x + delta.x;
  const y = Math.min(0, start.y + delta.y);
  if (!Number.isFinite(x) || !Number.isFinite(y) || (delta.x === 0 && delta.y === 0)) return baseline;
  const facing = x > SWITCH_MARGIN ? 1 : x < -SWITCH_MARGIN ? -1 : currentFacing;
  const radius = Math.hypot(x,y);
  const angle = radius < 10 ? initial.angle : Math.atan2(-y,Math.abs(x)) * 180 / Math.PI;
  return {
    facing,
    angle: clamp(Math.round(angle),limits.angleMin,limits.angleMax),
    power: clamp(Math.round((radius-HANDLE_MIN)/HANDLE_PER_POWER),MIN_POWER,MAX_POWER),
  };
}
