import type { OwnedPilot } from '../game/types';
import { PILOTS } from '../game/data/pilots';

export type Rarity = 'R' | 'SR' | 'SSR' | 'UR';

export const GACHA_RATES: Record<Rarity, number> = { R: 55, SR: 30, SSR: 12, UR: 3 };
export const SINGLE_COST = 100;
export const MULTI_COST = 900;

export interface PullResult {
  pilotId: string;
  rarity: Rarity;
  isNew: boolean;
  coinsBack: number;
}

export interface SummonOutcome {
  results: PullResult[];
  pityUR: number;
  pitySR: number;
}

// Invocación local con pity visible. Las probabilidades mostradas son las que
// realmente se aplican; el backend definitivo decidirá los resultados en servidor.
export function summon(
  times: number,
  owned: OwnedPilot[],
  pityUR0: number,
  pitySR0: number,
): SummonOutcome {
  let pityUR = pityUR0;
  let pitySR = pitySR0;
  const results: PullResult[] = [];

  for (let i = 0; i < times; i++) {
    const roll = Math.random() * 100;
    let rarity: Rarity = roll < 55 ? 'R' : roll < 85 ? 'SR' : roll < 97 ? 'SSR' : 'UR';
    if (pityUR >= 79) rarity = 'UR';
    else if (pitySR >= 9 && rarity === 'R') rarity = 'SR';

    pityUR = rarity === 'UR' ? 0 : pityUR + 1;
    pitySR = rarity === 'R' ? pitySR + 1 : 0;

    let pool = PILOTS.filter((p) => p.rarity === rarity);
    if (!pool.length) pool = PILOTS.filter((p) => p.rarity === 'R');
    const pilot = pool[Math.floor(Math.random() * pool.length)];
    const isNew = !owned.some((o) => o.id === pilot.id);
    results.push({ pilotId: pilot.id, rarity, isNew, coinsBack: isNew ? 0 : 40 });
  }

  return { results, pityUR, pitySR };
}
