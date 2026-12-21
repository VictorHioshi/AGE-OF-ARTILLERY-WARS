import { describe, expect, it } from 'vitest';
import { BattleSim } from './battle';
import { simulateShot } from '../ballistics/engine';
import { getLesson } from '../data/lessons';
import { effectiveProjectile, muzzleOf } from './projectile-utils';

function makeSim(overrides: Partial<{
  seed: number;
  mode: 'solo' | 'team' | 'training';
  lesson?: ReturnType<typeof getLesson>;
}> = {}): BattleSim {
  const lesson = overrides.lesson ?? undefined;
  return new BattleSim({
    mapId: 'sakura',
    seed: overrides.seed ?? 42,
    mode: overrides.mode ?? (lesson ? 'lesson' : 'solo'),
    friendlyFire: 'none',
    turnSeconds: 30,
    lesson,
    fixedWind: lesson ? { ...lesson.wind, gust: 1 } : undefined,
    players: lesson
      ? [{
          mobileId: lesson.mobileId, team: 0, pilotId: 'raven', isBot: false,
          items: [...(lesson.items ?? [])], spawnIndex: 0,
        }]
      : [
          {
            mobileId: 'drakonyx', team: 0, pilotId: 'raven', isBot: false,
            items: ['heal', 'heal', 'shield', 'double'], spawnIndex: 0,
          },
          {
            mobileId: 'titan', team: 1, pilotId: 'mika', isBot: false,
            items: ['heal'], spawnIndex: 1,
          },
        ],
  });
}

function advance(sim: BattleSim, seconds = 12, dt = 0.05): void {
  let t = 0;
  while (t < seconds && sim.phase !== 'over') {
    sim.step(dt);
    t += dt;
  }
}

describe('combate: turnos y delay', () => {
  it('comienza con el turno del jugador y sin proyectiles', () => {
    const sim = makeSim();
    expect(sim.phase).toBe('aim');
    expect(sim.activeMobile()?.team).toBe(0);
    expect(sim.projectiles.length).toBe(0);
  });

  it('disparar consume el turno y pasa el turno al otro mobile', () => {
    const sim = makeSim();
    const m = sim.activeMobile()!;
    m.angle = 45;
    m.power = 80;
    expect(sim.fire('s1')).toBe(true);
    expect(sim.phase).toBe('flying');
    advance(sim, 15);
    expect(sim.phase).toBe('aim');
    expect(sim.activeMobile()?.team).toBe(1);
    expect(sim.mobiles[0].shotsFired).toBe(1);
    expect(sim.mobiles[0].nextAt).toBeGreaterThan(0);
  });

  it('la SS requiere carga y se consume al usarse', () => {
    const sim = makeSim();
    expect(sim.fire('ss')).toBe(false);
    const m = sim.activeMobile()!;
    m.charge = 3;
    m.angle = 45;
    m.power = 90;
    expect(sim.fire('ss')).toBe(true);
    expect(m.charge).toBe(0);
  });

  it('la carga de potencia crece con el tiempo y se puede cancelar', () => {
    const sim = makeSim();
    const m = sim.activeMobile()!;
    const prev = m.power;
    sim.beginCharge();
    advance(sim, 0.7);
    expect(m.power).toBeGreaterThan(40);
    expect(m.power).toBeLessThan(100);
    sim.cancelCharge();
    expect(m.power).toBe(prev);
  });

  it('los objetos tácticos se consumen', () => {
    const sim = makeSim();
    const m = sim.activeMobile()!;
    const before = m.items.length;
    expect(sim.useItem('heal')).toBe(true);
    expect(m.items.length).toBe(before - 1);
    expect(m.itemUsedThisTurn).toBe(true);
    expect(sim.useItem('heal')).toBe(false);
  });

  it('el viento y el terreno son deterministas con la misma semilla', () => {
    const a = makeSim({ seed: 99 });
    const b = makeSim({ seed: 99 });
    expect(a.wind.strength).toBe(b.wind.strength);
    expect(a.wind.dir).toBe(b.wind.dir);
    expect(Array.from(a.terrain.grid)).toEqual(Array.from(b.terrain.grid));
  });

  it('un mobile que cae del mapa queda eliminado y termina la partida', () => {
    const sim = makeSim();
    const enemy = sim.mobiles.find((m) => m.team === 1)!;
    for (let y = enemy.y - 40; y < 1080; y += 40) sim.terrain.carveCircle(enemy.x, y, 80);
    sim.manualEndTurn();
    advance(sim, 10);
    expect(enemy.alive).toBe(false);
    expect(enemy.eliminatedBy).toBe('fall');
    expect(sim.phase).toBe('over');
    expect(sim.winnerTeam).toBe(0);
  });
});

describe('combate: entrenamiento y academia', () => {
  it('en entrenamiento el objetivo nunca actúa y la trayectoria está habilitada', () => {
    const sim = makeSim({ mode: 'training' });
    advance(sim, 6);
    expect(sim.activeMobile()?.team).toBe(0);
    expect(sim.previewEnabled).toBe(true);
    expect(sim.getTrajectoryPreview()).not.toBeNull();
    const dummy = sim.mobiles.find((m) => m.isDummy);
    expect(dummy?.alive).toBe(true);
    expect(dummy?.shotsFired).toBe(0);
  });

  it('una lección con mal disparo falla tras agotar intentos', () => {
    const lesson = getLesson('dominio');
    const sim = makeSim({ lesson });
    const m = sim.activeMobile()!;
    m.angle = 0;
    m.power = 10;
    expect(sim.fire('s1')).toBe(true);
    advance(sim, 20);
    expect(sim.lessonResult).toBe('fail');
    expect(sim.lessonShots).toBeGreaterThan(0);
  });

  it('una lección acertada se evalúa como superada', () => {
    const lesson = getLesson('movimiento');
    const sim = makeSim({ lesson });
    const m = sim.activeMobile()!;
    const target = sim.mobiles.find((x) => x.team === 1)!;
    const shot = m.config.shots.s1;
    const config = effectiveProjectile(m, shot);
    const muzzle = muzzleOf(m);
    let best = { score: Infinity, angle: 45, power: 70 };
    for (let angle = 10; angle <= 80; angle += 2) {
      for (let power = 50; power <= 100; power += 5) {
        const r = simulateShot({
          x: muzzle.x, y: muzzle.y, angle, power, facing: m.facing, config,
          wind: sim.wind, gravity: sim.map.gravity,
          solid: (x, y) => sim.terrain.solidAt(x, y),
          collect: false, maxSteps: 2000,
        });
        if (!r.impact) continue;
        const d = Math.hypot(r.impact.x - target.x, r.impact.y - target.y);
        if (d < best.score) best = { score: d, angle, power };
      }
    }
    m.angle = best.angle;
    m.power = best.power;
    expect(sim.fire('s1')).toBe(true);
    advance(sim, 20);
    expect(sim.lessonResult).toBe('success');
  }, 30000);
});
