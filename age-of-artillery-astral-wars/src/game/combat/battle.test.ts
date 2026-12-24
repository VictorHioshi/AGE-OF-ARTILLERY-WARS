import { describe, expect, it } from 'vitest';
import { BattleSim, SHOCK_DELAY } from './battle';
import { dragShotAim, shotHandle, touchAimAt } from './aim-input';
import { AIM_CELL, formatShift, landingShift } from './aim-grid';
import { MOBILE_RADIUS, simulateShot } from '../ballistics/engine';
import { getLesson } from '../data/lessons';
import { effectiveProjectile, muzzleOf, PILOT_HIT, touchesMobile, weaponMount } from './projectile-utils';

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

describe('controles y calibración del corte vertical', () => {
  it('un contacto cancelado o ajeno al botón no dispara ni consume el turno',()=>{
    const sim=makeSim();
    expect(sim.release('s1')).toBe(false);
    expect(sim.beginCharge()).toBe(true);
    expect(sim.beginCharge()).toBe(false);
    advance(sim,0.25);
    sim.cancelCharge();
    expect(sim.release('s1')).toBe(false);
    expect(sim.activeMobile()!.shotsFired).toBe(0);
    expect(sim.beginCharge()).toBe(true);
    advance(sim,0.32);
    expect(sim.release('s1')).toBe(true);
    expect(sim.release('s1')).toBe(false);
    expect(sim.activeMobile()!.shotsFired).toBe(1);
  });

  it('el viento fijo de laboratorio y la gravedad propia de la lección no se sobrescriben',()=>{
    const wind={strength:21,dir:37,gust:1.25};
    const one=new BattleSim({
      seed:22,mapId:'sakura',friendlyFire:'none',mode:'training',turnSeconds:30,
      fixedWind:wind,players:[{mobileId:'drakonyx',team:0,pilotId:null,isBot:false,spawnIndex:0}],
    });
    expect(one.wind).toEqual(wind);
    one.manualEndTurn();
    expect(one.wind).toEqual(wind);
    const lesson={...getLesson('potencia')!,gravity:820};
    expect(makeSim({lesson}).gravity).toBe(820);
  });

  it('el mobile consume la distancia recorrida y respeta el límite del turno',()=>{
    const sim=makeSim();
    const m=sim.activeMobile()!;
    const at=m.x;
    m.moveLeft=0.15;
    sim.setMoveDir(1);
    sim.step(1/240);
    expect(m.x-at).toBeCloseTo(.15,6);
    expect(m.moveLeft).toBeCloseTo(0,8);
    sim.step(1/240);
    expect(m.x-at).toBeCloseTo(.15,6);
  });

  it('preview y disparo comparten salida, viento y contacto en una arena quieta',()=>{
    const sim=makeSim({mode:'training'});
    sim.step(.05);
    sim.setAngle(35);
    sim.setPower(76);
    const preview=sim.getTrajectoryPreview();
    expect(preview?.impact).not.toBeNull();
    expect(sim.fire('s1')).toBe(true);
    for(let i=0;i<320 && sim.lastImpact===null;i++) sim.step(1/60);
    expect(sim.lastImpact?.x).toBeCloseTo(preview!.impact!.x,1);
    expect(sim.lastImpact?.y).toBeCloseTo(preview!.impact!.y,1);
  });
});

describe('apuntar sobre el campo', () => {
  it('refleja el tiro a ambos lados, respeta el ángulo del Mobile y no dispara', () => {
    const sim = makeSim();
    const mobile = sim.playerMobile()!;
    const y = mobile.y - 100;
    const right = touchAimAt(mobile,{ x:mobile.x+100,y })!;
    const left = touchAimAt(mobile,{ x:mobile.x-100,y })!;
    expect(right.facing).toBe(1);
    expect(left.facing).toBe(-1);
    expect(right.angle).toBe(left.angle);
    expect(touchAimAt(mobile,{ x:mobile.x-100,y:mobile.y+60 })?.angle).toBe(mobile.config.angleMin);
    expect(touchAimAt(mobile,{ x:mobile.x,y:mobile.y-300 })?.angle).toBe(mobile.config.angleMax);
    expect(touchAimAt(mobile,{ x:mobile.x,y:mobile.y+weaponMount(mobile).y })).toBeNull();
    sim.setFacing(left.facing);
    sim.setAngle(left.angle);
    expect(mobile.shotsFired).toBe(0);
    expect(mobile.prevPower).toBeNull();
    sim.setPower(68);
    expect(sim.fire('s2')).toBe(true);
    expect(mobile.prevAngle).toBe(left.angle);
    expect(mobile.prevPower).toBe(68);
  });
});

describe('guía táctil sin viento y potencia elegida', () => {
  it('conserva la diferencia entre la guía sin viento y el tiro real', () => {
    const sim = makeSim();
    const player = sim.playerMobile()!;
    sim.previewEnabled = false;
    sim.setAngle(48);
    sim.setPower(72);
    sim.wind = { strength: 25, dir: 0, gust: 1 };
    expect(sim.getTrajectoryPreview()).toBeNull();
    const a = sim.getTrajectoryPreview('noWind');
    sim.wind = { strength: 25, dir: 180, gust: 1 };
    const b = sim.getTrajectoryPreview('noWind');
    expect(a?.points.length).toBeGreaterThan(5);
    expect(b?.points).toEqual(a?.points);
    expect(player.shotsFired).toBe(0);
    sim.fire('s1');
    expect(player.prevPower).toBe(72);
    expect(player.prevAngle).toBe(48);
  });
  it('elige potencia por distancia y acota el gesto a 5–100%', () => {
    const player = makeSim().playerMobile()!;
    const near = touchAimAt(player,{ x:player.x+30,y:player.y })!;
    const far = touchAimAt(player,{ x:player.x+150,y:player.y-140 })!;
    expect(near.power).toBeGreaterThanOrEqual(5);
    expect(far.power).toBeGreaterThan(near.power);
    expect(touchAimAt(player,{ x:player.x+900,y:player.y-600 })?.power).toBe(100);
  });
});

describe('mira táctil libre', () => {
  const initial = { angle:40,power:60,facing:1 as const };
  const limits = { angleMin:10,angleMax:85 };
  it('el mando visible gira o cambia de alcance siguiendo el mismo gesto', () => {
    const a = shotHandle(initial);
    expect(dragShotAim(initial,{x:0,y:0},limits,1)).toEqual(initial);
    const stronger = dragShotAim(initial,{x:a.x*.36,y:a.y*.36},limits,1);
    expect(stronger.angle).toBe(40);
    expect(stronger.power).toBeGreaterThan(85);
    const high = shotHandle({...initial,angle:65});
    expect(dragShotAim(initial,{x:high.x-a.x,y:high.y-a.y},limits,1))
      .toEqual({angle:65,power:60,facing:1});
  });
  it('apunta a ambos lados y no titubea cerca de la vertical', () => {
    const a = shotHandle(initial);
    expect(dragShotAim(initial,{x:-2*a.x,y:0},limits,1)).toEqual({...initial,facing:-1});
    expect(dragShotAim(initial,{x:-a.x-5,y:0},limits,1).facing).toBe(1);
    expect(dragShotAim(initial,{x:-a.x+5,y:0},limits,-1).facing).toBe(-1);
  });
  it('respeta ángulos, potencia mínima y máxima', () => {
    const a = shotHandle(initial);
    expect(dragShotAim(initial,{x:2000,y:600},limits,1)).toEqual({angle:10,power:100,facing:1});
    expect(dragShotAim(initial,{x:-a.x,y:-2000},limits,1)).toEqual({angle:85,power:100,facing:1});
    expect(dragShotAim(initial,{x:-a.x+3,y:-a.y},limits,1).power).toBe(5);
  });
});

describe('reglas de duelo de las nuevas arenas', () => {
  it('mantiene el viento en cero en ambos turnos e integra un piloto equipado', () => {
    const sim = new BattleSim({
      mapId:'moonwake',seed:7,mode:'solo',friendlyFire:'none',turnSeconds:30,
      fixedWind:{strength:0,dir:0,gust:1},fields:true,
      players:[{mobileId:'celestia',team:0,pilotId:'nera',isBot:false,spawnIndex:0},
        {mobileId:'drakonyx',team:1,pilotId:null,isBot:true,spawnIndex:2}],
    });
    expect(sim.playerMobile()?.pilotId).toBe('nera');
    expect(sim.playerMobile()?.charge).toBe(2);
    expect(sim.field?.kind).toBe('lunar');
    expect(sim.wind).toEqual({strength:0,dir:0,gust:1});
    sim.manualEndTurn();
    let ticks=0;
    while(ticks++ < 320 && !sim.mobiles.some(m=>m.isBot && m.shotsFired>0))sim.step(.04);
    expect(sim.mobiles.some(m=>m.isBot && m.shotsFired>0)).toBe(true);
    expect(sim.wind).toEqual({strength:0,dir:0,gust:1});
  });

  it('aplica y anuncia un Súper tiro solo cuando un disparo alto toca al rival',()=>{
    const sim = makeSim({mode:'solo'});
    const player=sim.playerMobile()!;
    const target=sim.mobiles.find(m=>m.team!==player.team)!;
    sim.setAngle(82);
    sim.setPower(60);
    const pos=muzzleOf(player);
    target.x=pos.x + player.facing*9;
    target.y=pos.y-23;
    target.onGround=false;
    expect(sim.lastPlayerBonus).toBeNull();
    expect(sim.fire('s1')).toBe(true);
    expect(sim.lastPlayerBonus).toBeNull();
    for(let i=0;i<20;i++)sim.step(1/240);
    expect(sim.lastPlayerBonus).toEqual({label:'Súper tiro',percent:15});
    expect(sim.drainEvents().some(e=>e.type==='shotBonus'&&e.label==='Súper tiro')).toBe(true);
  });
});

describe('regla del campo y calibración de viento', () => {
  it('mide en diámetros de Mobile y separa cero, izquierda y derecha', () => {
    expect(AIM_CELL).toBe(MOBILE_RADIUS*2);
    const sim = makeSim({mode:'training'});
    const a = sim.getTrajectoryPreview('noWind')!;
    const mark = {...a,endReason:'explosion' as const,impact:{x:600,y:600}};
    expect(landingShift(mark,mark)).toBe(0);
    expect(landingShift(mark,{...mark,impact:{x:600+2*AIM_CELL,y:580}})).toBe(2);
    expect(landingShift(mark,{...mark,impact:{x:600-AIM_CELL,y:620}})).toBe(-1);
    expect(formatShift(-1)).toBe('1 ancho a la izquierda');
    expect(landingShift(mark,{...mark,endReason:'out'})).toBeNull();
  });
  it('compara con la física real, conserva el viento elegido y no dispara al medir', () => {
    const sim = makeSim({mode:'training'});
    sim.setAngle(35);
    sim.setPower(60);
    const base = sim.getTrajectoryPreview('noWind');
    sim.previewEnabled = false;
    expect(sim.setPracticeWind(4,0)).toBe(true);
    const blown = sim.getTrajectoryPreview('compare');
    expect(blown?.points).not.toEqual(base?.points);
    expect(sim.getTrajectoryPreview('compare',{strength:0,dir:180,gust:1})?.points).toEqual(base?.points);
    expect(sim.playerMobile()?.shotsFired).toBe(0);
    expect(sim.fire('s1')).toBe(true);
    advance(sim,8);
    expect(sim.wind.strength).toBe(4);
    expect(sim.lastPlayerLanding?.x).toBeCloseTo(blown!.impact!.x,1);
    const duel = makeSim();
    expect(duel.setPracticeWind(4,0)).toBe(false);
    expect(duel.getTrajectoryPreview('compare')).toBeNull();
  });
});

describe('impacto previsto al apuntar a mano', () => {
  it('se mueve al cambiar el ángulo, no altera el tiro y coincide al disparar con viento', () => {
    const sim = makeSim({mode:'training'});
    const mobile = sim.activeMobile()!;
    sim.setPower(60);
    sim.setAngle(35);
    sim.setPracticeWind(4,0);
    const a = sim.getTrajectoryPreview('live')!;
    sim.setAngle(44);
    const b = sim.getTrajectoryPreview('live')!;
    expect(a.impact).not.toEqual(b.impact);
    expect(mobile.angle).toBe(44);
    expect(mobile.power).toBe(60);
    expect(mobile.shotsFired).toBe(0);
    sim.setAngle(35);
    expect(sim.fire('s1')).toBe(true);
    expect(sim.getTrajectoryPreview('live')).toBeNull();
    advance(sim,8);
    expect(sim.lastPlayerLanding?.x).toBeCloseTo(a.impact!.x,1);
    expect(sim.lastPlayerLanding?.y).toBeCloseTo(a.impact!.y,1);
  });
  it('se oculta con SS sin carga', () => {
    const sim = makeSim({mode:'training'});
    sim.setPreviewShot('ss');
    expect(sim.getTrajectoryPreview('live')).toBeNull();
    sim.activeMobile()!.charge = 30;
    expect(sim.getTrajectoryPreview('live')).not.toBeNull();

  });
  it.each(['solo','team'] as const)('predice y confirma el primer impacto en modo %s, sin cambiar la potencia', (mode) => {
    const sim = makeSim({mode});
    sim.setAngle(35);
    sim.setPower(60);
    const m = sim.activeMobile()!;
    const base = sim.getTrajectoryPreview('live',{strength:0,dir:0,gust:1})!;
    const forecast = sim.getTrajectoryPreview('live')!;
    expect(forecast.impact).toBeTruthy();
    expect(forecast.impact).not.toEqual(base.impact);
    expect(m.power).toBe(60);
    expect(m.shotsFired).toBe(0);
    expect(sim.fire('s1')).toBe(true);
    expect(sim.getTrajectoryPreview('live')).toBeNull();
    advance(sim,8);
    expect(sim.lastPlayerLanding?.x).toBeCloseTo(forecast.impact!.x,1);
    expect(sim.lastPlayerLanding?.y).toBeCloseTo(forecast.impact!.y,1);
  });
  it('mantiene la guía en las lecciones y no mueve la mira', () => {
    const sim = makeSim({lesson:getLesson('potencia')});
    const m = sim.activeMobile()!;
    const original = [m.angle,m.power,m.shotsFired];
    expect(sim.getTrajectoryPreview('live')).not.toBeNull();
    expect([m.angle,m.power,m.shotsFired]).toEqual(original);
  });

  it.each(['solo','team','training'] as const)('mantiene la referencia al variar el viento en %s y limita la comparación', (mode) => {
    const sim = makeSim({mode});
    sim.setAngle(35);
    sim.setPower(60);
    sim.wind = { strength:0, dir:0, gust:1 };
    const calm = sim.getManualAimGuide(false);
    sim.wind = { strength:4, dir:0, gust:1 };
    const blown = sim.getManualAimGuide(false);
    expect(calm.reference?.impact).toBeTruthy();
    expect(blown.reference).toEqual(calm.reference);
    expect(blown.withWind).toBeNull();
    const compare = sim.getManualAimGuide(true);
    if (mode === 'training') {
      expect(landingShift(compare.reference,compare.withWind)!).toBeGreaterThan(0);
    } else {
      expect(compare.withWind).toBeNull();
    }
  });

});

describe('objetos y estados que afectan al turno', () => {
  // Coste de delay que deja el turno, leído en la ventaja del rival.
  const turnCost = (prepare: (sim: BattleSim) => void): number => {
    const sim = makeSim();
    const m = sim.activeMobile()!;
    const rival = sim.mobiles.find((o) => o.id !== m.id)!;
    rival.nextAt = 0;
    prepare(sim);
    sim.manualEndTurn();
    return m.nextAt - rival.nextAt;
  };
  it('el Acelerador de Iniciativa adelanta el próximo turno', () => {
    const long = (sim: BattleSim) => { sim.turnTime -= 15; };
    const plain = turnCost(long);
    const boosted = turnCost((sim) => { long(sim); sim.activeMobile()!.items = ['delay']; expect(sim.useItem('delay')).toBe(true); });
    expect(boosted).toBe(plain - 70 + 40);
  });
  it('el aturdimiento retrasa un turno y luego expira', () => {
    const plain = turnCost(() => {});
    const sim = makeSim();
    const m = sim.activeMobile()!;
    m.statuses.push({ kind: 'shock', turns: 1, dps: 0 });
    const rival = sim.mobiles.find((o) => o.id !== m.id)!;
    rival.nextAt = 0;
    sim.manualEndTurn();
    expect(m.nextAt - rival.nextAt).toBe(plain + SHOCK_DELAY);
    expect(m.statuses).toHaveLength(0);
  });
  it('la ralentización de un turno sigue activa al moverse', () => {
    const sim = makeSim();
    const rival = sim.mobiles.find((o) => o.id !== sim.activeId)!;
    rival.nextAt = 0;
    rival.statuses.push({ kind: 'slow', turns: 1, dps: 0 });
    sim.manualEndTurn();
    expect(sim.activeId).toBe(rival.id);
    expect(rival.statuses.some((s) => s.kind === 'slow')).toBe(true);
  });
  it('el piloto visible también recibe impactos', () => {
    const m = makeSim().activeMobile()!;
    expect(touchesMobile(m, m.x + PILOT_HIT.x * m.facing, m.y + PILOT_HIT.y, 0)).toBe(true);
    expect(touchesMobile(m, m.x + 90, m.y + PILOT_HIT.y, 0)).toBe(false);
  });
});
