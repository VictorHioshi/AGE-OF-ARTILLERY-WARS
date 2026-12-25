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

/** Puntos de fuerza que hay que sumar para llegar igual de lejos que sin viento. `sens` = cuánto le afecta el viento a ese disparo. */
export function windPower(wind: WindState, facing: number, angle: number, power: number, sens = 1, gravity = 1150): number {
  const a = windAccel(wind, sens); const r = degToRad(angle); const s = Math.sin(r); const c = Math.cos(r);
  const g = gravity + a.y; // el eje Y crece hacia abajo
  const k = (s * c) / g + (a.x * facing * s * s) / (g * g);
  return k <= 0 ? 100 : power * (Math.sqrt((s * c) / gravity / k) - 1);
}

/** Qué le hace el viento a un tiro lanzado hacia donde mira el Mobile. */
export function windEffect(wind: WindState, facing: number, angle: number, power: number, sens = 1): { word: string; tone: string; tip: string } {
  if (wind.strength === 0) return { word: 'Sin viento', tone: '', tip: 'Tu tiro cae justo donde marca la guía.' };
  const r = degToRad(wind.dir); const x = Math.cos(r) * facing; const y = Math.sin(r);
  const word = Math.abs(x) >= Math.abs(y) * 0.6 ? (x > 0 ? 'A favor' : 'En contra') : y > 0 ? 'Hacia arriba' : 'Hacia abajo';
  const n = Math.round(windPower(wind, facing, angle, power, sens));
  return { word, tone: n > 0 ? 'bad' : 'good', tip: n === 0 ? 'Casi no cambia tu tiro.' : power + n > 100 ? 'Es demasiado fuerte para tu ángulo: baja el ángulo.' : `Con tu ángulo de ${Math.round(angle)}°, ${n > 0 ? 'sube' : 'baja'} la fuerza de ${Math.round(power)} a ${Math.round(power) + n}.` };
}
