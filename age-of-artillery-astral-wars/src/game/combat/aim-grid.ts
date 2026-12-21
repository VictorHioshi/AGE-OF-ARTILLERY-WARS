import { MOBILE_RADIUS, type ShotSimulation } from '../ballistics/engine';

// World units, never viewport pixels. Art and camera zoom do not change the ruler.
export const AIM_CELL = MOBILE_RADIUS * 2;
export const PRACTICE_WIND_LEVELS = [0,4,8,12] as const;

export function landingPoint(shot: ShotSimulation | null) {
  return shot && (shot.endReason === 'explosion' || shot.endReason === 'stick') ? shot.impact : null;
}

export function landingShift(base: ShotSimulation | null, blown: ShotSimulation | null): number | null {
  const a = landingPoint(base), b = landingPoint(blown);
  return a && b ? Math.round((b.x-a.x)*10/AIM_CELL)/10 || 0 : null;
}

export function formatShift(cells: number | null) {
  if (cells === null) return 'sin impacto comparable';
  if (cells === 0) return '0 anchos';
  const value = Math.abs(cells);
  return `${value.toLocaleString('es-PE')} ${value === 1 ? 'ancho' : 'anchos'} ${cells > 0 ? 'a la derecha' : 'a la izquierda'}`;
}
