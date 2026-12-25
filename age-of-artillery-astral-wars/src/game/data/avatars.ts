import type { MobileConfig } from '../types';
import { HERO_ART, RIDER_ART } from './hero-art';

export type Slot = 'alas' | 'aura' | 'cabeza' | 'bandera' | 'mascota';
export type Avatar = Partial<Record<Slot, string | null>>;
/** Porcentajes que suma cada pieza. */
export interface Bonus { ataque?: number; vida?: number; defensa?: number; paso?: number }
export interface Piece { id: string; slot: Slot; name: string; price: number; bonus: Bonus }

export const SLOTS: Array<{ id: Slot; name: string }> = [
  { id: 'alas', name: 'Alas' }, { id: 'aura', name: 'Aura' }, { id: 'cabeza', name: 'Cabeza' }, { id: 'bandera', name: 'Bandera' }, { id: 'mascota', name: 'Mascota' },
];
export const BONUS_NAME: Record<keyof Bonus, string> = { ataque: 'Ataque', vida: 'Vida', defensa: 'Defensa', paso: 'Movimiento' };

/** El id es también el nombre de su hoja animada: 12 cuadros de 240 px, 4 por fila. */
export const PIECES: Piece[] = [
  { id: 'alas_fuego', slot: 'alas', name: 'Alas de Fénix', price: 1200, bonus: { ataque: 3 } },
  { id: 'alas_hielo', slot: 'alas', name: 'Alas de Hielo', price: 1200, bonus: { defensa: 3 } },
  { id: 'alas_sombra', slot: 'alas', name: 'Alas Sombrías', price: 1000, bonus: { paso: 8 } },
  { id: 'alas_oro', slot: 'alas', name: 'Alas Celestiales', price: 1800, bonus: { ataque: 2, vida: 2 } },
  { id: 'aura_fenix', slot: 'aura', name: 'Fénix Ardiente', price: 2500, bonus: { ataque: 3, vida: 2 } },
  { id: 'aura_fenixazul', slot: 'aura', name: 'Fénix Glacial', price: 2500, bonus: { defensa: 3, vida: 2 } },
  { id: 'aura_llamas', slot: 'aura', name: 'Llama Oscura', price: 900, bonus: { ataque: 2 } },
  { id: 'aura_runas', slot: 'aura', name: 'Círculo Rúnico', price: 1100, bonus: { vida: 3 } },
  { id: 'cabeza_halo', slot: 'cabeza', name: 'Halo Sagrado', price: 500, bonus: { vida: 2 } },
  { id: 'cabeza_corona', slot: 'cabeza', name: 'Corona Imperial', price: 900, bonus: { ataque: 1, defensa: 1 } },
  { id: 'cabeza_cuernos', slot: 'cabeza', name: 'Cuernos de Fuego', price: 700, bonus: { ataque: 2 } },
  { id: 'bandera_fenix', slot: 'bandera', name: 'Estandarte Fénix', price: 350, bonus: { ataque: 1 } },
  { id: 'bandera_luna', slot: 'bandera', name: 'Estandarte Lunar', price: 350, bonus: { defensa: 1 } },
  { id: 'bandera_calavera', slot: 'bandera', name: 'Estandarte Pirata', price: 350, bonus: { paso: 4 } },
  { id: 'mascota_fenix', slot: 'mascota', name: 'Cría de Fénix', price: 800, bonus: { ataque: 2 } },
  { id: 'mascota_hielo', slot: 'mascota', name: 'Cría Glacial', price: 800, bonus: { vida: 2 } },
  { id: 'mascota_cuervo', slot: 'mascota', name: 'Cuervo Sombrío', price: 700, bonus: { paso: 6 } },
];
export const FRAMES = 12;

export function bonusOf(a: Avatar): Required<Bonus> {
  const sum = { ataque: 0, vida: 0, defensa: 0, paso: 0 };
  for (const s of SLOTS) { const p = PIECES.find((x) => x.id === a[s.id]); if (p) for (const k of Object.keys(p.bonus) as Array<keyof Bonus>) sum[k] += p.bonus[k]!; }
  return sum;
}
export const bonusText = (b: Bonus): string => (Object.keys(BONUS_NAME) as Array<keyof Bonus>).filter((k) => b[k]).map((k) => `${BONUS_NAME[k]} +${b[k]}%`).join(' · ');

/** Copia del Mobile con las mejoras del avatar puestas. */
export function withAvatar(c: MobileConfig, a: Avatar): MobileConfig {
  const b = bonusOf(a); const k = 1 + b.ataque / 100;
  const up = <T extends MobileConfig['shots']['s1']>(s: T): T => {
    const p = s.projectile;
    return { ...s, projectile: { ...p, damage: p.damage * k, ...(p.fragments ? { fragments: { ...p.fragments, damage: p.fragments.damage * k } } : {}) } };
  };
  return { ...c, hp: Math.round(c.hp * (1 + b.vida / 100)), armor: c.armor + b.defensa, moveRange: c.moveRange * (1 + b.paso / 100), shots: { s1: up(c.shots.s1), s2: up(c.shots.s2), ss: up(c.shots.ss) } };
}

/** Dónde va cada pieza (unidades de HERO_ART): centro del dibujo, tamaño, si va delante del piloto y si se voltea. */
export interface Spot { x: number; y: number; size: number; front: boolean; flip?: boolean; far?: boolean }
const FIXED: Record<string, { head: number[]; back: number[] }> = { tigre: { head: [8.5, -160], back: [-16, -101] }, dragon: { head: [-2, -131], back: [-24, -84] } };
export function spotOf(hero: string, rider: string, id: string): Spot {
  const art = HERO_ART[hero]; const s = RIDER_ART.size;
  const h = rider[0] === 'h'; const seat = h ? RIDER_ART.h : RIDER_ART.m;
  const at = (fx: number, fy: number) => [art.saddle![0] + (fx - seat[0]) * s, art.saddle![1] + (fy - seat[1]) * s];
  const { head, back } = art.saddle ? { head: h ? at(0.325, 0.09) : at(0.55, 0.1), back: h ? at(0.25, 0.46) : at(0.46, 0.46) } : FIXED[hero] ?? { head: [0, -art.top], back: [0, -art.top * 0.6] };
  const put = (ax: number, ay: number, size: number, ox: number, oy: number, front: boolean, far = false): Spot => ({ x: ax + (0.5 - ox) * size, y: ay + (0.5 - oy) * size, size, front, far });
  if (id.startsWith('alas')) return put(back[0], back[1], 215, 0.684, 0.727, false);
  if (id.startsWith('aura_fenix')) return put(back[0] - 8, back[1] - 34, 330, 0.49, 0.56, false, true);
  if (id === 'aura_llamas') return put(0, 0, 330, 0.5, 0.86, false, true);
  if (id === 'aura_runas') return put(back[0] + 4, back[1] - 4, 250, 0.5, 0.5, false, true);
  if (id === 'cabeza_halo') return put(head[0], head[1] - 13, 84, 0.5, 0.49, true);
  if (id === 'cabeza_corona') return put(head[0], head[1] + 5, 72, 0.5, 0.69, true);
  if (id === 'cabeza_cuernos') return put(head[0], head[1] + 9, 92, 0.5, 0.76, true);
  if (id.startsWith('bandera')) return { ...put(back[0] - 50, back[1] + 40, 215, 0.707, 0.96, false), flip: true };
  return { x: Math.min(-140, back[0] - 128), y: back[1] - 40, size: 96, front: true };
}
