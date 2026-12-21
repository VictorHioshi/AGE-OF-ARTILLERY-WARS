import { MAX_POWER, MIN_POWER, MOBILE_RADIUS, simulateShot, type ShotSimulation, type ShotSpec } from '../ballistics/engine';
import type { Vec2 } from '../types';
import { effectiveProjectile, muzzleOf } from './projectile-utils';
import type { BattleMobile, ShotConfig } from '../types';

export interface PracticePlan {
  angle: number;
  power: number;
  facing: 1 | -1;
  targetId: string;
  kind: 'direct' | 'splash';
  point: Vec2;
  points: Vec2[];
}

type World = Pick<ShotSpec,'wind'|'gravity'|'field'|'solid'|'mobileAt'>;

export function findPracticePlan(player: BattleMobile, target: BattleMobile, shot: ShotConfig, world: World): PracticePlan | null {
  const config = effectiveProjectile(player,shot);
  if (config.damage <= 0 || !target.alive) return null;
  // The first projectile uses this offset in the real fire() sequence, including on multi-shot weapons.
  const firstOffset = -((shot.count ?? 1)-1)/2*(shot.spreadDeg ?? 0);
  const towards = target.x < player.x ? -1 : 1;
  const directions = [towards,-towards] as const;
  const seen = new Set<string>();
  let best: {angle:number;power:number;facing:1|-1;kind:'direct'|'splash';point:Vec2;score:number} | null = null;
  const shotAt = (angle:number,power:number,facing:1|-1,collect:boolean):ShotSimulation => simulateShot({
    ...world,...muzzleOf(player,angle+firstOffset,facing),angle:angle+firstOffset,power,facing,config,collect,
  });
  const tryShot = (angle:number,power:number,facing:1|-1) => {
    if (angle < player.config.angleMin || angle > player.config.angleMax || power < MIN_POWER || power > MAX_POWER) return false;
    const key = `${angle},${power},${facing}`;
    if (seen.has(key)) return false;
    seen.add(key);
    const result = shotAt(angle,power,facing,false);
    for (const event of result.events) {
      const d = Math.hypot(event.x-target.x,event.y-target.y);
      const direct = (event.type === 'hit' && event.targetId === target.id) ||
        (event.type === 'explosion' && event.directTargetId === target.id && event.config.damage > 0);
      const splash = (event.type === 'explosion' || event.type === 'stick') &&
        event.config.damage > 0 && d <= event.config.explosionRadius+MOBILE_RADIUS;
      if (!direct && !splash) continue;
      const score = (direct ? 0 : 1000) + d + result.flightTime*8;
      if (!best || score < best.score) best = {angle,power,facing,kind:direct?'direct':'splash',point:{x:event.x,y:event.y},score};
      if (direct) return true;
    }
    return false;
  };
  const powers = [65,75,85,95,100,55,45,35,25,15,5];
  const min = player.config.angleMin, max = player.config.angleMax;
  outer: for (const facingValue of directions) {
    const facing = facingValue as 1|-1;
    for (let angle=min;angle<=max+4;angle+=4) {
      for (const power of powers) if (tryShot(Math.min(max,angle),power,facing)) break outer;
    }
  }
  const coarse = best as {angle:number;power:number;facing:1|-1;kind:'direct'|'splash'} | null;
  if (coarse?.kind === 'splash') {
    refine: for (let a=coarse.angle-3;a<=coarse.angle+3;a++) {
      for (let p=coarse.power-8;p<=coarse.power+8;p+=2) if (tryShot(a,p,coarse.facing)) break refine;
    }
  }
  const plan = best as (Omit<PracticePlan,'points'|'targetId'> & {score:number}) | null;
  if (!plan) return null;
  const {angle,power,facing,kind,point} = plan;
  const points = shotAt(angle,power,facing,true).points;
  return {angle,power,facing,kind,point,targetId:target.id,points};
}
