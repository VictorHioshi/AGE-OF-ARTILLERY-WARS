import { describe, expect, it } from 'vitest';
import { summon, GACHA_RATES } from './gacha';
import { PILOTS } from '../game/data/pilots';
import type { OwnedPilot } from '../game/types';

describe('invocación local', () => {
  it('las probabilidades base suman 100', () => {
    const total = GACHA_RATES.R + GACHA_RATES.SR + GACHA_RATES.SSR + GACHA_RATES.UR;
    expect(total).toBe(100);
  });

  it('el pity de UR garantiza un UR en la invocación 80', () => {
    const outcome = summon(1, [], 79, 0);
    expect(outcome.results[0].rarity).toBe('UR');
    expect(outcome.pityUR).toBe(0);
  });

  it('el pity de SR+ garantiza al menos SR en la décima', () => {
    const outcome = summon(1, [], 0, 9);
    expect(['SR', 'SSR', 'UR']).toContain(outcome.results[0].rarity);
  });

  it('una invocación múltiple devuelve el número correcto de pilotos válidos', () => {
    const owned: OwnedPilot[] = [{ id: PILOTS[0].id, affinity: 1, count: 1 }];
    const outcome = summon(10, owned, 0, 0);
    expect(outcome.results).toHaveLength(10);
    for (const r of outcome.results) {
      expect(PILOTS.some((p) => p.id === r.pilotId)).toBe(true);
      expect(r.isNew).toBe(!owned.some((o) => o.id === r.pilotId));
    }
    expect(outcome.pityUR).toBeLessThan(80);
    expect(outcome.pitySR).toBeLessThan(10);
  });
});
