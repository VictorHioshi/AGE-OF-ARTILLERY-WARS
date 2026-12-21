import { describe, expect, it } from 'vitest';
import { rollWind, windAccel, windLabel, describeWind } from './wind';
import { makeRng } from '../math';

describe('viento', () => {
  it('rollWind respeta el máximo del mapa', () => {
    const rng = makeRng(1);
    for (let i = 0; i < 200; i++) {
      const w = rollWind(24, rng);
      expect(w.strength).toBeGreaterThanOrEqual(0);
      expect(w.strength).toBeLessThanOrEqual(24);
      expect(w.dir).toBeGreaterThanOrEqual(0);
      expect(w.dir).toBeLessThan(360);
    }
  });

  it('el viento empuja en su dirección', () => {
    expect(windAccel({ strength: 10, dir: 0, gust: 1 }, 1).x).toBeGreaterThan(0);
    expect(windAccel({ strength: 10, dir: 180, gust: 1 }, 1).x).toBeLessThan(0);
    expect(windAccel({ strength: 10, dir: 90, gust: 1 }, 1).y).toBeLessThan(0);
    expect(windAccel({ strength: 10, dir: 270, gust: 1 }, 1).y).toBeGreaterThan(0);
  });

  it('la sensibilidad y las ráfagas escalan la aceleración', () => {
    const base = Math.abs(windAccel({ strength: 10, dir: 0, gust: 1 }, 1).x);
    const double = Math.abs(windAccel({ strength: 10, dir: 0, gust: 1 }, 2).x);
    const gust = Math.abs(windAccel({ strength: 10, dir: 0, gust: 1.4 }, 1).x);
    expect(double).toBeCloseTo(base * 2, 5);
    expect(gust).toBeCloseTo(base * 1.4, 5);
  });

  it('etiquetas coherentes', () => {
    expect(windLabel(0)).toBe('Sin viento');
    expect(windLabel(4)).toBe('Viento leve');
    expect(windLabel(9)).toBe('Viento moderado');
    expect(windLabel(15)).toBe('Viento fuerte');
    expect(windLabel(25)).toBe('Viento extremo');
    expect(describeWind({ strength: 12, dir: 90, gust: 1 })).toContain('Norte');
  });
});
