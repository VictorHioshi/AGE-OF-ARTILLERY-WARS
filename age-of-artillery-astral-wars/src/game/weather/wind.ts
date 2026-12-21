import type { WindState } from '../types';
import { degToRad } from '../math';
import type { Rng } from '../math';

// Escala de viento: aceleración (px/s²) por unidad de intensidad con sensibilidad 1.
export const WIND_ACCEL_SCALE = 42;

export function windAccel(wind: WindState, sensitivity: number): { x: number; y: number } {
  const s = wind.strength * WIND_ACCEL_SCALE * sensitivity * (wind.gust || 1);
  const rad = degToRad(wind.dir);
  return { x: Math.cos(rad) * s, y: -Math.sin(rad) * s };
}

export function rollWind(maxStrength: number, rng: Rng): WindState {
  const strength = Math.floor(rng() * (maxStrength + 1));
  const dir = Math.floor(rng() * 360);
  return { strength, dir, gust: 1 };
}

export function windLabel(strength: number): string {
  if (strength === 0) return 'Sin viento';
  if (strength <= 5) return 'Viento leve';
  if (strength <= 10) return 'Viento moderado';
  if (strength <= 20) return 'Viento fuerte';
  return 'Viento extremo';
}

export function windDirectionLabel(dir: number): string {
  const names = ['Este', 'Nordeste', 'Norte', 'Noroeste', 'Oeste', 'Suroeste', 'Sur', 'Sureste'];
  const idx = Math.round(((dir % 360) + 360) % 360 / 45) % 8;
  return names[idx];
}

export function describeWind(wind: WindState): string {
  return `${windLabel(wind.strength)} hacia el ${windDirectionLabel(wind.dir)} (${wind.strength})`;
}
