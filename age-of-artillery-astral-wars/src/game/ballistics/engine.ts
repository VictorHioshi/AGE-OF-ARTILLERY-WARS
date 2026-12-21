import type { FieldZone, ProjectileConfig, ProjectileRuntime, Vec2, WindState } from '../types';
import { clamp, degToRad } from '../math';
import { windAccel } from '../weather/wind';
import { WORLD_H, WORLD_W } from '../terrain/terrain';
import { applyField } from '../weather/field';

// ---------- Constantes físicas ----------
// Unidades: píxeles del mundo (1920x1080), segundos.
export const FIXED_DT = 1 / 240;
export const MAX_FLIGHT_STEPS = 240 * 12; // 12 s máximo de vuelo
export const POWER_SPEED = 15; // velocidad por punto de potencia (100 -> 1500 px/s)
export const BOUNCE_RESTITUTION = 0.58;
export const SWEEP_STEP = 3; // submuestreo para evitar atravesar celdas de 4 px
export const MOBILE_RADIUS = 26;
export const MAX_POWER = 100;
export const MIN_POWER = 5;

export interface HitTarget {
  id: string;
  x: number;
  y: number;
}

export interface WorldHooks {
  field?: FieldZone;
  solid(x: number, y: number): boolean;
  windAccel(sensitivity: number): Vec2;
  gravity(): number;
  mobileAt(x: number, y: number, extraRadius: number): HitTarget | null;
}

export type ProjectileEvent =
  | { type: 'field'; kind: FieldZone['kind']; x: number; y: number }
  | { type: 'explosion'; x: number; y: number; config: ProjectileConfig; directTargetId?: string }
  | { type: 'bounce'; x: number; y: number }
  | { type: 'pierce'; x: number; y: number }
  | { type: 'hit'; x: number; y: number; targetId: string }
  | { type: 'stick'; x: number; y: number; config: ProjectileConfig }
  | { type: 'apex'; x: number; y: number }
  | { type: 'cluster'; x: number; y: number; config: ProjectileConfig }
  | { type: 'out'; x: number; y: number };

let runtimeIdCounter = 1;

export function createProjectile(
  x: number,
  y: number,
  vx: number,
  vy: number,
  config: ProjectileConfig,
  ownerId: string,
  ownerTeam: number,
  shotId: string,
  flags?: { isFragment?: boolean; isCluster?: boolean },
): ProjectileRuntime {
  return {
    id: runtimeIdCounter++,
    x,
    y,
    vx,
    vy,
    config,
    ownerId,
    ownerTeam,
    shotId,
    t: 0,
    steps: 0,
    bouncesLeft: config.bounces,
    pierceLeft: config.pierce,
    piercedTargets: [],
    stuck: false,
    fuseLeft: config.fuse ?? 0,
    dead: false,
    trail: [],
    isFragment: flags?.isFragment ?? false,
    isCluster: flags?.isCluster ?? false,
  };
}

export function launchVelocity(angleDeg: number, power: number, facing: 1 | -1, config: Pick<ProjectileConfig, 'speedScale'>): Vec2 {
  const speed = clamp(power, MIN_POWER, MAX_POWER) * POWER_SPEED * config.speedScale;
  const rad = degToRad(angleDeg);
  return { x: Math.cos(rad) * speed * facing, y: -Math.sin(rad) * speed };
}

function bounceNormal(x: number, y: number, hooks: WorldHooks): Vec2 {
  let nx = 0;
  let ny = 0;
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4;
    const sx = x + Math.cos(a) * 6;
    const sy = y + Math.sin(a) * 6;
    if (hooks.solid(sx, sy)) {
      nx -= Math.cos(a);
      ny -= Math.sin(a);
    }
  }
  const len = Math.hypot(nx, ny);
  return len < 0.01 ? { x: 0, y: -1 } : { x: nx / len, y: ny / len };
}

// Avanza un paso fijo (1/240 s). Devuelve los eventos producidos (explosiones,
// rebotes, impactos directos, etc.). La batalla aplica los efectos.
export function stepProjectile(p: ProjectileRuntime, hooks: WorldHooks): ProjectileEvent[] {
  const events: ProjectileEvent[] = [];
  if (p.dead || p.stuck) return events;
  if (p.steps >= MAX_FLIGHT_STEPS) {
    p.dead = true;
    events.push({ type: 'out', x: p.x, y: p.y });
    return events;
  }
  p.t += FIXED_DT;
  p.steps++;
  if (hooks.field && applyField(hooks.field,p)) events.push({type:'field',kind:hooks.field.kind,x:p.x,y:p.y});

  const prevVy = p.vy;
  const wind = hooks.windAccel(p.config.windSensitivity);
  let ax = wind.x;
  let ay = wind.y + hooks.gravity() * p.config.gravityScale;
  if (p.config.curve) {
    const speed = Math.hypot(p.vx, p.vy);
    if (speed > 1) {
      ax += (-p.vy / speed) * p.config.curve;
      ay += (p.vx / speed) * p.config.curve;
    }
  }
  p.vx += ax * FIXED_DT;
  p.vy += ay * FIXED_DT;
  const drag = clamp(1 - p.config.drag * FIXED_DT, 0, 1);
  p.vx *= drag;
  p.vy *= drag;

  const travel = Math.hypot(p.vx, p.vy) * FIXED_DT;
  const subs = Math.max(1, Math.ceil(travel / SWEEP_STEP));
  const dx = (p.vx * FIXED_DT) / subs;
  const dy = (p.vy * FIXED_DT) / subs;

  for (let i = 0; i < subs; i++) {
    p.x += dx;
    p.y += dy;

    if (p.x < -80 || p.x > WORLD_W + 80 || p.y > WORLD_H + 80 || p.y < -500) {
      p.dead = true;
      events.push({ type: 'out', x: p.x, y: p.y });
      return events;
    }

    // Contacto con mobiles (antes que el terreno para golpear cuerpos apoyados).
    const hit = hooks.mobileAt(p.x, p.y, p.config.size / 2);
    if (hit && !p.piercedTargets.includes(hit.id)) {
      if (p.pierceLeft > 0) {
        p.pierceLeft--;
        p.piercedTargets.push(hit.id);
        events.push({ type: 'hit', x: p.x, y: p.y, targetId: hit.id });
      } else {
        p.dead = true;
        events.push({ type: 'explosion', x: p.x, y: p.y, config: p.config, directTargetId: hit.id });
        return events;
      }
    }

    if (hooks.solid(p.x, p.y)) {
      if (p.config.fuse && p.bouncesLeft <= 0) {
        p.stuck = true;
        p.dead = true;
        p.fuseLeft = p.config.fuse;
        events.push({ type: 'stick', x: p.x, y: p.y, config: p.config });
        return events;
      }
      if (p.bouncesLeft > 0) {
        const n = bounceNormal(p.x, p.y, hooks);
        const vn = p.vx * n.x + p.vy * n.y;
        if (vn < 0) {
          p.vx = (p.vx - 2 * vn * n.x) * BOUNCE_RESTITUTION;
          p.vy = (p.vy - 2 * vn * n.y) * BOUNCE_RESTITUTION;
        }
        p.x += n.x * 6;
        p.y += n.y * 6;
        p.bouncesLeft--;
        events.push({ type: 'bounce', x: p.x, y: p.y });
        break;
      }
      if (p.pierceLeft > 0) {
        p.pierceLeft--;
        events.push({ type: 'pierce', x: p.x, y: p.y });
        continue;
      }
      p.dead = true;
      events.push({ type: 'explosion', x: p.x, y: p.y, config: p.config });
      return events;
    }
  }

  // Apice: momento de máxima altura, útil para proyectiles de racimo.
  if (!p.dead && prevVy < 0 && p.vy >= 0) {
    events.push({ type: 'apex', x: p.x, y: p.y });
    if (p.config.cluster && !p.isCluster) {
      p.isCluster = true;
      events.push({ type: 'cluster', x: p.x, y: p.y, config: p.config });
    }
  }
  // Mecha aérea.
  if (!p.dead && p.config.airFuse && p.t >= p.config.airFuse) {
    p.dead = true;
    events.push({ type: 'explosion', x: p.x, y: p.y, config: p.config });
  }
  // Rastro para efectos.
  if (!p.dead && p.steps % 2 === 0) {
    p.trail.push({ x: p.x, y: p.y });
    if (p.trail.length > 40) p.trail.shift();
  }
  return events;
}

// ---------- Simulación de un disparo completo (vista previa, bots, laboratorio) ----------

export interface ShotSpec {
  x: number;
  y: number;
  angle: number;
  power: number;
  facing: 1 | -1;
  config: ProjectileConfig;
  wind: WindState;
  gravity: number;
  solid: (x: number, y: number) => boolean;
  mobileAt?: (x: number, y: number, extraRadius: number) => HitTarget | null;
  collect?: boolean;
  maxSteps?: number;
  field?: FieldZone;
}

export interface ShotSimulation {
  points: Vec2[];
  events: ProjectileEvent[];
  impact: Vec2 | null;
  exploded: boolean;
  flightTime: number;
  apexY: number;
  distance: number;
  bounces: number;
  endReason: 'explosion' | 'stick' | 'out' | 'timeout';
}

export function simulateShot(spec: ShotSpec): ShotSimulation {
  const vel = launchVelocity(spec.angle, spec.power, spec.facing, spec.config);
  const p = createProjectile(spec.x, spec.y, vel.x, vel.y, spec.config, 'preview', 0, 'preview');
  const points: Vec2[] = [];
  const events: ProjectileEvent[] = [];
  let apexY = spec.y;
  let bounces = 0;
  let impact: Vec2 | null = null;
  let endReason: ShotSimulation['endReason'] = 'timeout';
  let exploded = false;
  const collect = spec.collect ?? true;
  const hooks: WorldHooks = {
    solid: spec.solid,
    field: spec.field,
    windAccel: (sensitivity) => windAccel(spec.wind, sensitivity),
    gravity: () => spec.gravity,
    mobileAt: spec.mobileAt ?? (() => null),
  };
  const maxSteps = spec.maxSteps ?? MAX_FLIGHT_STEPS;
  let stepsDone = 0;

  while (!p.dead && stepsDone < maxSteps) {
    if (collect && stepsDone % 2 === 0) points.push({ x: p.x, y: p.y });
    if (p.y < apexY) apexY = p.y;
    const evs = stepProjectile(p, hooks);
    stepsDone++;
    for (const ev of evs) {
      events.push(ev);
      if (ev.type === 'bounce') bounces++;
      if (ev.type === 'explosion') {
        exploded = true;
        impact = { x: ev.x, y: ev.y };
        endReason = 'explosion';
      }
      if (ev.type === 'stick') {
        impact = { x: ev.x, y: ev.y };
        endReason = 'stick';
      }
      if (ev.type === 'out') endReason = 'out';
    }
    if (p.dead) break;
  }

  if (collect) points.push({ x: p.x, y: p.y });

  if (!impact && endReason === 'timeout') impact = { x: p.x, y: p.y };

  return {
    points,
    events,
    impact,
    exploded,
    flightTime: p.t,
    apexY,
    distance: Math.hypot((impact?.x ?? p.x) - spec.x, (impact?.y ?? p.y) - spec.y),
    bounces,
    endReason,
  };
}

// Quick in-game, ideal flat same-height approximation; no terrain or drag.
export function horizontalRange(angle: number, power: number, gravity: number, wind: WindState, sensitivity = 1): number {
  const v = launchVelocity(angle, power, 1, { speedScale: 1 });
  const windForce = windAccel(wind, sensitivity);
  const vertical = gravity + windForce.y;
  if (vertical <= 0 || v.y >= 0) return 0;
  const t = -2 * v.y / vertical;
  return v.x * t + windForce.x * t * t / 2;
}
