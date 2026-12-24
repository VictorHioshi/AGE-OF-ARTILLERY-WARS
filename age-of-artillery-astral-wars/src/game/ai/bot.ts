import type { BattleMobile, BotDifficulty, ShotConfig } from '../types';
import type { BattleSim } from '../combat/battle';
import { simulateShot, MOBILE_RADIUS, MIN_POWER, MAX_POWER } from '../ballistics/engine';
import { clamp, dist, gaussian } from '../math';
import { blastDistance, effectiveProjectile, muzzleOf, touchesMobile } from '../combat/projectile-utils';

// Perfiles de dificultad: el error de puntería y la evalución estratégica cambian,
// pero la física que usan los bots es exactamente la misma del motor.
const BOT_PROFILES: Record<
  BotDifficulty,
  { errAngle: number; errPower: number; itemChance: number; ssChance: number; s2Chance: number }
> = {
  beginner: { errAngle: 7, errPower: 14, itemChance: 0.2, ssChance: 0.25, s2Chance: 0.25 },
  normal: { errAngle: 3.5, errPower: 8, itemChance: 0.45, ssChance: 0.45, s2Chance: 0.4 },
  hard: { errAngle: 1.8, errPower: 5, itemChance: 0.65, ssChance: 0.65, s2Chance: 0.5 },
  expert: { errAngle: 0.9, errPower: 3, itemChance: 0.8, ssChance: 0.8, s2Chance: 0.55 },
  master: { errAngle: 0.4, errPower: 1.5, itemChance: 0.95, ssChance: 0.9, s2Chance: 0.6 },
};

// Busca ángulo/potencia simulando el disparo real contra el terreno y el viento
// actuales. No teletransporta proyectiles ni modifica la física.
function solveShot(
  sim: BattleSim, m: BattleMobile, shot: ShotConfig,
): { angle: number; power: number } | null {
  const enemies = sim.mobiles.filter((o) => o.alive && o.team !== m.team);
  if (!enemies.length) return null;
  const config = effectiveProjectile(m, shot);
  const powers = [30, 45, 60, 70, 80, 90, 100];
  let bestScore = Infinity;
  let bestAngle = 45;
  let bestPower = 70;

  for (let angle = m.config.angleMin; angle <= m.config.angleMax; angle += 3) {
    const muzzle = muzzleOf(m, angle);
    for (const power of powers) {
      const res = simulateShot({
        x: muzzle.x,
        y: muzzle.y,
        angle,
        power,
        facing: m.facing,
        config,
        wind: sim.wind,
        gravity: sim.gravity,
        field: sim.field,
        solid: (x, y) => sim.terrain.solidAt(x, y),
        mobileAt: (x, y, extra) => sim.mobiles.find((o) =>
          o.alive && o.id !== m.id && touchesMobile(o,x,y,extra)) ?? null,
        collect: false,
        maxSteps: 1500,
      });
      if (!res.impact) continue;
      let score = Infinity;
      for (const enemy of enemies) {
        const d = blastDistance(enemy, res.impact.x, res.impact.y);
        const s = d - (d < MOBILE_RADIUS + 12 ? 160 : 0);
        score = Math.min(score, s);
      }
      // Evita aliados y el propio mobile si el modo permite fuego aliado.
      if (sim.friendlyFire !== 'none') {
        for (const ally of sim.mobiles) {
          if (!ally.alive || ally.team !== m.team) continue;
          const d = dist(res.impact.x, res.impact.y, ally.x, ally.y);
          if (ally.id !== m.id && d < 120) score += 350;
          if (ally.id === m.id && d < 110) score += 450;
        }
      }
      score += res.bounces * 12;
      if (score < bestScore) {
        bestScore = score;
        bestAngle = angle;
        bestPower = power;
      }
    }
  }
  if (bestScore === Infinity) return null;
  return { angle: bestAngle, power: bestPower };
}

export function runBotTurn(sim: BattleSim): void {
  const m = sim.activeMobile();
  if (!m || !m.alive || sim.phase !== 'aim') return;
  const profile = BOT_PROFILES[m.botDifficulty ?? 'normal'];
  const enemies = sim.mobiles.filter((o) => o.alive && o.team !== m.team);
  if (!enemies.length) {
    sim.finishBotTurn();
    return;
  }

  // Objeto táctico en situación crítica.
  if (m.hp < m.maxHp * 0.4 && sim.rng() < profile.itemChance) {
    const id = m.items.includes('heal')
      ? 'heal'
      : m.items.includes('shield')
        ? 'shield'
        : m.items.includes('double')
          ? 'double'
          : null;
    if (id) sim.useItem(id);
  }

  const target = enemies.reduce((a,b) => Math.abs(b.x-m.x) < Math.abs(a.x-m.x) ? b : a);
  if (Math.abs(target.x-m.x) > 12) m.facing = target.x < m.x ? -1 : 1;

  // Selección de disparo.
  let shot: ShotConfig = m.config.shots.s1;
  let key: 's1' | 's2' | 'ss' = 's1';
  const ssReady = m.charge >= (m.config.shots.ss.ss?.charge ?? 3);
  if (ssReady && sim.rng() < profile.ssChance) {
    shot = m.config.shots.ss;
    key = 'ss';
  } else if (sim.rng() < profile.s2Chance) {
    shot = m.config.shots.s2;
    key = 's2';
  }

  let plan = solveShot(sim, m, shot);
  if (!plan && key !== 's1') {
    key = 's1';
    plan = solveShot(sim,m,m.config.shots.s1);
  }
  if (!plan) {
    sim.finishBotTurn();
    return;
  }
  m.angle = clamp(
    plan.angle + gaussian(sim.rng) * profile.errAngle,
    m.config.angleMin,
    m.config.angleMax,
  );
  m.power = clamp(plan.power + gaussian(sim.rng) * profile.errPower, MIN_POWER, MAX_POWER);
  if (!sim.fire(key)) sim.finishBotTurn();
}
