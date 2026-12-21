import { describe, expect, it } from 'vitest';
import { simulateShot, launchVelocity } from './engine';
import { PROJECTILES } from '../data/projectiles';

const noWind = { strength: 0, dir: 0, gust: 1 };
const flatSolid = (x: number, y: number) => y >= 900 && y <= 1080;

function shot(angle: number, power: number, wind = noWind, configId = 'standard') {
  return simulateShot({
    x: 160, y: 860, angle, power, facing: 1,
    config: PROJECTILES[configId], wind, gravity: 1150,
    solid: flatSolid, collect: false, maxSteps: 2400,
  });
}

describe('motor balístico', () => {
  it('la velocidad inicial depende de ángulo, potencia y orientación', () => {
    const v1 = launchVelocity(45, 100, 1, PROJECTILES.standard);
    expect(v1.x).toBeGreaterThan(0);
    expect(v1.y).toBeLessThan(0);
    const v2 = launchVelocity(45, 100, -1, PROJECTILES.standard);
    expect(v2.x).toBeLessThan(0);
    expect(v2.y).toBeLessThan(0);
    const v3 = launchVelocity(0, 100, 1, PROJECTILES.standard);
    expect(Math.abs(v3.y)).toBe(0);
    expect(v3.x).toBeCloseTo(Math.hypot(v1.x, v1.y), 5);
  });

  it('sin viento, 45° alcanza más que 10° y que 80°', () => {
    const r45 = shot(45, 100).distance;
    const r10 = shot(10, 100).distance;
    const r80 = shot(80, 100).distance;
    expect(r45).toBeGreaterThan(r10);
    expect(r45).toBeGreaterThan(r80);
  });

  it('más potencia alcanza más lejos (sin viento)', () => {
    expect(shot(45, 100).distance).toBeGreaterThan(shot(45, 60).distance);
  });

  it('viento a favor alarga el alcance y viento en contra lo acorta', () => {
    const base = shot(45, 80).distance;
    const favor = shot(45, 80, { strength: 20, dir: 0, gust: 1 }).distance;
    const contra = shot(45, 80, { strength: 20, dir: 180, gust: 1 }).distance;
    expect(favor).toBeGreaterThan(base);
    expect(contra).toBeLessThan(base);
  });

  it('viento ascendente aumenta el tiempo de vuelo', () => {
    const base = shot(60, 80).flightTime;
    const up = shot(60, 80, { strength: 20, dir: 90, gust: 1 }).flightTime;
    expect(up).toBeGreaterThan(base);
  });

  it('un proyectil ligero es más sensible al viento que uno pesado', () => {
    const up = { strength: 25, dir: 90, gust: 1 };
    const baseLight = shot(60, 80, noWind, 'light').apexY;
    const baseHeavy = shot(60, 80, noWind, 'heavy').apexY;
    const light = shot(60, 80, up, 'light').apexY;
    const heavy = shot(60, 80, up, 'heavy').apexY;
    const liftLight = baseLight - light;
    const liftHeavy = baseHeavy - heavy;
    expect(liftLight).toBeGreaterThan(liftHeavy);
  });

  it('es determinista: misma configuración, mismo impacto', () => {
    const a = shot(50, 75, { strength: 12, dir: 210, gust: 1 });
    const b = shot(50, 75, { strength: 12, dir: 210, gust: 1 });
    expect(a.impact).toEqual(b.impact);
    expect(a.flightTime).toBe(b.flightTime);
    expect(a.distance).toBe(b.distance);
  });

  it('el submuestreo impide atravesar una pared fina', () => {
    const wall = (x: number, y: number) => (x >= 900 && x <= 904) || y >= 1050;
    const res = simulateShot({
      x: 160, y: 500, angle: 0, power: 100, facing: 1,
      config: PROJECTILES.heavy, wind: noWind, gravity: 1150,
      solid: wall, collect: false,
    });
    expect(res.endReason).toBe('explosion');
    expect(res.impact?.x).toBeLessThan(915);
    expect(res.impact?.x).toBeGreaterThan(890);
  });

  it('las balas de rebote rebotan en el terreno', () => {
    const res = shot(30, 60, noWind, 'bounce');
    expect(res.bounces).toBeGreaterThan(0);
  });
});
