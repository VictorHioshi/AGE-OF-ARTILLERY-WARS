import { describe, expect, it } from 'vitest';
import { BattleSim } from '../combat/battle';

function botSim(difficulty: 'normal' | 'master' = 'master'): BattleSim {
  return new BattleSim({
    mapId: 'sakura',
    seed: 7,
    mode: 'solo',
    friendlyFire: 'none',
    turnSeconds: 30,
    players: [
      {
        mobileId: 'drakonyx', team: 0, pilotId: 'raven', isBot: true,
        difficulty, items: ['heal', 'heal'], spawnIndex: 0,
      },
      {
        mobileId: 'titan', team: 1, pilotId: 'mika', isBot: true,
        difficulty, items: ['heal'], spawnIndex: 1,
      },
    ],
  });
}

describe('bots', () => {
  it('un bot dispara usando el motor balístico real', () => {
    const sim = botSim('normal');
    sim.manualEndTurn(); // turno del jugador simulado vacío
    let t = 0;
    while (t < 25 && !sim.mobiles.some((m) => m.shotsFired > 0)) {
      sim.step(0.05);
      t += 0.05;
    }
    expect(sim.mobiles.some((m) => m.shotsFired > 0)).toBe(true);
    expect(sim.turnIndex).toBeGreaterThan(1);
  }, 60000);

  it('una partida completa entre bots termina con daño y victoria', () => {
    const sim = botSim('master');
    let t = 0;
    while (t < 240 && sim.phase !== 'over') {
      sim.step(0.05);
      t += 0.05;
    }
    expect(sim.phase).toBe('over');
    expect(sim.winnerTeam === 0 || sim.winnerTeam === 1).toBe(true);
    expect(sim.turnIndex).toBeGreaterThan(4);
    const damaged = sim.mobiles.some((m) => !m.alive || m.hp < m.maxHp);
    expect(damaged).toBe(true);
  }, 120000);
});
