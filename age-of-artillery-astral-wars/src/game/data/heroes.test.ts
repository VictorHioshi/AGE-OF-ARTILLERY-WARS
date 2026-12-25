import { describe, expect, it } from 'vitest';
import { BattleSim } from '../combat/battle';
import { blastDistance, touchesMobile } from '../combat/projectile-utils';
import { ART, BOSS, HD_MAPS, HEROES } from './heroes';

const duel = (seed: number, bots: boolean, flip = false) => {
  const [a, b] = flip ? [HEROES[1], HEROES[0]] : HEROES;
  return new BattleSim({ mapId: 'cielo', seed, mode: 'solo', friendlyFire: 'none', turnSeconds: 30, fields: false, players: [
    { mobileId: a.id, team: 0, pilotId: null, isBot: bots, difficulty: 'normal', spawnIndex: 0 }, { mobileId: b.id, team: 1, pilotId: null, isBot: true, difficulty: 'normal', spawnIndex: 1 }] });
};

const fight = (a: string, b: string, mapId: string, seed: number, bots = false) => new BattleSim({ mapId, seed, mode: 'solo', friendlyFire: 'none', turnSeconds: 30, fields: false, players: [
  { mobileId: a, team: 0, pilotId: null, isBot: bots, difficulty: 'normal', spawnIndex: 0 }, { mobileId: b, team: 1, pilotId: null, isBot: true, difficulty: 'normal', spawnIndex: b === BOSS.id && mapId === 'volcan' ? 2 : 1 }] });

describe('Diseño HD', () => {
  it('apoya a los dos Mobiles sobre el suelo dibujado', () => {
    const sim = duel(1, false);
    for (const m of sim.mobiles) {
      expect(m.x).toBeGreaterThan(ART.x); expect(m.x).toBeLessThan(ART.x + ART.w);
      expect(sim.terrain.solidAt(m.x, m.y + 24)).toBe(true); expect(sim.terrain.solidAt(m.x, m.y)).toBe(false);
    }
  });
  it('cuenta el golpe en la cabeza del piloto y mide la explosión desde la silueta', () => {
    const m = duel(1, false).mobiles[0];
    expect(touchesMobile(m, m.x + 4, m.y - 46, 0)).toBe(true);
    expect(touchesMobile(m, m.x + 4, m.y - 90, 0)).toBe(false);
    expect(blastDistance(m, m.x + 4, m.y - 46)).toBeLessThan(40);
  });
  it('apoya a todos los Mobiles y al jefe en cada mapa', () => {
    for (const map of HD_MAPS) for (const h of HEROES) {
      const sim = fight(h.id, map.id === 'volcan' ? BOSS.id : HEROES[0].id, map.id, 3);
      for (const m of sim.mobiles) { expect(sim.terrain.hasSupport(m.x, m.y + 22)).toBe(true); expect(sim.terrain.solidAt(m.x, m.y)).toBe(false); }
    }
  });
  it('el núcleo del jefe recibe 50% más de daño', () => {
    const hit = (dx: number, dy: number) => {
      const sim = fight('tigre', BOSS.id, 'volcan', 5); const b = sim.mobiles[1];
      const s1 = sim.mobiles[0].config.shots.s1.projectile;
      (sim as unknown as { explode: (x: number, y: number, c: typeof s1, id: string, t: number, d: string) => void }).explode(b.x + dx * b.facing, b.y + dy, s1, sim.mobiles[0].id, 0, b.id);
      return b.maxHp - b.hp;
    };
    expect(hit(BOSS.weak!.x, BOSS.weak!.y) / hit(-45, 0)).toBeGreaterThan(1.4);
  });
  it('el ciervo se cura y se protege al disparar', () => {
    const sim = fight('ciervo', 'tigre', 'cielo', 2); const m = sim.mobiles[0];
    if (sim.activeMobile() !== m) return;
    m.hp -= 200; sim.fire('s1'); expect(m.hp).toBe(m.maxHp - 175);
  });
  it('la guía llega hasta donde cae el disparo cuando no hay viento', () => {
    for (const h of HEROES) {
      const sim = fight(h.id, 'tigre', 'hielo', 4); if (sim.activeMobile() !== sim.mobiles[0]) continue;
      sim.setAngle(50); sim.setPower(55); sim.wind = { ...sim.wind, strength: 0 };
      const end = sim.getManualAimGuide(false, true).reference!.impact!; sim.fire('s1');
      let land: { x: number; y: number } | null = null;
      for (let i = 0; i < 900 && !land; i++) { sim.step(1 / 60); for (const e of sim.drainEvents()) if (e.type === 'explosion') land ??= e; }
      expect(Math.hypot(land!.x - end.x, land!.y - end.y)).toBeLessThan(6);
    }
  });
  it('las partidas entre bots terminan', () => {
    for (let i = 0; i < 18; i++) {
      const sim = fight(HEROES[i % 6].id, i % 6 === 5 ? BOSS.id : HEROES[(i + 2) % 6].id, HD_MAPS[i % 3].id, 100 + i, true);
      for (let k = 0; k < 60 * 1500 && sim.phase !== 'over'; k++) { sim.step(1 / 60); sim.drainEvents(); }
      expect(sim.phase).toBe('over');
    }
  }, 240000);
});
