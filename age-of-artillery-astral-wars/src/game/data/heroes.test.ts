import { describe, expect, it } from 'vitest';
import { BattleSim } from '../combat/battle';
import { blastDistance, touchesMobile } from '../combat/projectile-utils';
import { ART, HEROES } from './heroes';

const duel = (seed: number, bots: boolean, flip = false) => {
  const [a, b] = flip ? [HEROES[1], HEROES[0]] : HEROES;
  return new BattleSim({ mapId: 'cielo', seed, mode: 'solo', friendlyFire: 'none', turnSeconds: 30, fields: false, players: [
    { mobileId: a.id, team: 0, pilotId: null, isBot: bots, difficulty: 'normal', spawnIndex: 0 }, { mobileId: b.id, team: 1, pilotId: null, isBot: true, difficulty: 'normal', spawnIndex: 1 }] });
};

describe('Ruinas del Cielo', () => {
  it('apoya a los dos Mobiles sobre el suelo dibujado', () => {
    const sim = duel(1, false);
    for (const m of sim.mobiles) {
      expect(m.x).toBeGreaterThan(ART.x); expect(m.x).toBeLessThan(ART.x + ART.w);
      expect(sim.terrain.solidAt(m.x, m.y + 24)).toBe(true); expect(sim.terrain.solidAt(m.x, m.y)).toBe(false);
    }
  });
  it('cuenta el golpe en la cabeza del piloto y mide la explosión desde la silueta', () => {
    const m = duel(1, false).mobiles[0];
    expect(touchesMobile(m, m.x + 8, m.y - 120, 0)).toBe(true);
    expect(touchesMobile(m, m.x + 8, m.y - 190, 0)).toBe(false);
    expect(blastDistance(m, m.x + 8, m.y - 120)).toBeLessThan(40);
  });
  it('las partidas entre bots terminan y ningún Mobile domina', () => {
    let tiger = 0; let done = 0; let turns = 0; const n = 60;
    for (let i = 0; i < n; i++) {
      const sim = duel(100 + i, true, i % 2 === 1);
      for (let k = 0; k < 60 * 900 && sim.phase !== 'over'; k++) { sim.step(1 / 60); sim.drainEvents(); }
      if (sim.phase !== 'over') continue;
      done++; turns += sim.turnIndex;
      if (sim.mobiles.find((m) => m.team === sim.winnerTeam)?.config.id === 'tigre') tiger++;
    }
    expect(done).toBe(n); expect(tiger / n).toBeGreaterThan(0.3); expect(tiger / n).toBeLessThan(0.7);
  }, 240000);
});
