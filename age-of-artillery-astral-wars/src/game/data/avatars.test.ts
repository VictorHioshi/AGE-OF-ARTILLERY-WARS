import { describe, expect, it } from 'vitest';
import { PIECES, bonusOf, spotOf, withAvatar } from './avatars';
import { HEROES } from './heroes';
import { RIG } from './hero-rig';
import { hd } from '../hd-art';
import { windPower } from '../weather/wind';
import { BattleSim } from '../combat/battle';

describe('avatares', () => {
  it('cada pieza y cada parte móvil tiene su dibujo y un lugar en todos los Mobiles', () => {
    for (const p of PIECES) { expect(hd(p.id), p.id).toBeTruthy(); for (const h of HEROES) { const s = spotOf(h.id, 'm_base', p.id); expect(Number.isFinite(s.x + s.y + s.size)).toBe(true); } }
    for (const h of HEROES) for (const p of RIG[h.id]) expect(hd(`${h.id}_${p.k}`), h.id + p.k).toBeTruthy();
  });
  it('las mejoras se quedan pequeñas y no tocan el Mobile original', () => {
    const best = { alas: 'alas_fuego', aura: 'aura_fenix', cabeza: 'cabeza_cuernos', bandera: 'bandera_fenix', mascota: 'mascota_fenix' };
    expect(bonusOf(best).ataque).toBeLessThanOrEqual(12);
    const base = HEROES[0]; const dmg = base.shots.s1.projectile.damage; const up = withAvatar(base, best);
    expect(up.shots.s1.projectile.damage).toBeCloseTo(dmg * 1.11); expect(base.shots.s1.projectile.damage).toBe(dmg);
  });
  it('la corrección por viento que muestra la ayuda deja el tiro cerca del punto sin viento', () => {
    const sim = new BattleSim({ mapId: 'cielo', seed: 4, mode: 'solo', friendlyFire: 'none', turnSeconds: 30, fields: false, players: [
      { mobileId: 'tigre', team: 0, pilotId: null, isBot: false, items: [], spawnIndex: 0 }, { mobileId: 'dragon', team: 1, pilotId: null, isBot: true, difficulty: 'normal', items: [], spawnIndex: 1 }] });
    while (sim.phase !== 'aim') sim.step(0.05);
    // Distancia al volver a la altura del cañón, con y sin viento.
    const m = sim.playerMobile()!; const reach = (angle: number, power: number, strength: number, dir: number) => {
      m.angle = angle; m.power = power; const pts = sim.getTrajectoryPreview('live', { strength, dir, gust: 1 })!.points; const y0 = pts[0].y;
      const i = pts.findIndex((q, k) => k > 5 && q.y >= y0); return i < 0 ? null : Math.abs(pts[i].x - pts[0].x);
    };
    for (const [a, p] of [[45, 55], [55, 55], [65, 50], [70, 50]]) for (const dir of [0, 45, 90, 135, 180, 225, 270, 315]) {
      const wind = { strength: 6, dir, gust: 1 }; const fix = windPower(wind, m.facing, a, p);
      const base = reach(a, p, 0, 0)!; const got = reach(a, p + fix, 6, dir)!;
      expect(Math.abs(got - base), `${a}° viento a ${dir}`).toBeLessThan(26); // la mitad del radio de la explosión
    }
  });
});
