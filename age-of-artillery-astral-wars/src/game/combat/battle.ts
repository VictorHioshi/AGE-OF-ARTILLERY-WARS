import type {
  BattleEvent, BattleMobile, BattleOptions, BattlePhase, Element, LessonConfig,
  MapConfig, ProjectileConfig, ShotConfig, StatusInstance, Vec2, WindState,
} from '../types';
import { buildTerrain, Terrain, WORLD_H, WORLD_W } from '../terrain/terrain';
import {
  createProjectile, launchVelocity, stepProjectile, simulateShot, ShotSimulation,
  FIXED_DT, MOBILE_RADIUS, MIN_POWER, MAX_POWER,
} from '../ballistics/engine';
import { rollWind, windAccel } from '../weather/wind';
import { getMap } from '../data/maps';
import { getMobile } from '../data/mobiles';
import { getProjectile } from '../data/projectiles';
import { getItem } from '../data/items';
import { getPilot } from '../data/pilots';
import { clamp, dist, makeRng, Rng } from '../math';
import { blastDistance, effectiveProjectile, inTrueAngle, muzzleOf, slowFactor, touchesMobile } from './projectile-utils';
import { runBotTurn } from '../ai/bot';
import { shotRank } from './shot-rank';

const CHARGE_SECONDS = 1.4;
export const SHOCK_DELAY = 45;

interface PendingShot {
  angle: number;
  power: number;
  config: ProjectileConfig;
  ownerId: string;
  ownerTeam: number;
  shotId: string;
  left: number;
}

interface Fuse {
  x: number;
  y: number;
  config: ProjectileConfig;
  ownerId: string;
  ownerTeam: number;
  left: number;
}

export class BattleSim {
  readonly map: MapConfig;
  readonly terrain: Terrain;
  readonly gravity: number;
  readonly field: MapConfig['zone'];
  lastPlayerBonus: {label: string; percent: number} | null = null;
  private readonly fixedWind: WindState | null;
  readonly spawnPoints: Vec2[];
  readonly seed: number;
  readonly rng: Rng;
  readonly mode: BattleOptions['mode'];
  readonly friendlyFire: BattleOptions['friendlyFire'];
  readonly lesson: LessonConfig | null;
  readonly turnSeconds: number;
  previewEnabled: boolean;

  mobiles: BattleMobile[] = [];
  wind: WindState;
  prevWind: WindState | null = null;
  gustTurn = false;
  winnerTeam: number | null = null;
  phase: BattlePhase = 'idle';
  activeId: string | null = null;
  turnTime = 30;
  turnIndex = 0;
  projectiles = [] as import('../types').ProjectileRuntime[];
  events: BattleEvent[] = [];
  lessonShots = 0;
  lessonResult: 'success' | 'fail' | null = null;
  lastImpact: Vec2 | null = null;
  lastPlayerLanding: Vec2 | null = null;
  private practiceWind: WindState | null = null;
  lastShotAngle: number | null = null;
  lastShotOrigin: Vec2 | null = null;

  private pendingShots: PendingShot[] = [];
  private fuses: Fuse[] = [];
  private accumulator = 0;
  private charging = false;
  private chargeTime = 0;
  private shotsLeft = 1;
  private pendingShotCost = 0;
  private pendingItemCost = 0;
  private pendingExtraCost = 0;
  private pendingDiscount = 0;
  private moveDir: -1 | 0 | 1 = 0;
  private postShotTimer = 0;
  private previewShotId: 's1' | 's2' | 'ss' = 's1';
  private botState: { phase: 'wait' | 'move' | 'aim'; timer: number; targetX: number | null } | null = null;
  private lessonHit = false;
  private lessonCarved = 0;
  private lessonUsedItems: string[] = [];
  private allyDamageTaken = 0;
  private respawnTimer = 0;
  private respawnTarget: { id: string; x: number; y: number } | null = null;

  constructor(opts: BattleOptions) {
    this.mode = opts.mode;
    this.friendlyFire = opts.friendlyFire;
    this.lesson = opts.lesson ?? null;
    this.turnSeconds = opts.turnSeconds;
    this.turnTime = opts.turnSeconds;
    this.seed = opts.seed;
    this.rng = makeRng(opts.seed);
    this.map = getMap(opts.mapId);
    this.gravity = this.lesson?.gravity ?? this.map.gravity;
    this.field = this.lesson || opts.fields === false ? undefined : this.map.zone;
    this.fixedWind = opts.fixedWind ? { ...opts.fixedWind } :
      this.lesson ? { ...this.lesson.wind, gust: 1 } : null;
    const built = buildTerrain(this.map, opts.seed);
    this.terrain = built.terrain;
    this.spawnPoints = built.spawnPoints;
    this.previewEnabled = this.mode === 'training' || this.mode === 'lesson';

    // Plataformas de objetivos para la Academia.
    if (this.lesson) {
      this.terrain.fillEllipse(this.lesson.targetX, this.lesson.targetY + 30, 92, 42);
      for (const extra of this.lesson.extraTargets ?? []) {
        this.terrain.fillEllipse(extra.x, extra.y + 30, 78, 36);
      }
    }

    // Mobiles de los jugadores.
    for (const p of opts.players) {
      const spawn = this.spawnPoints[clamp(p.spawnIndex, 0, this.spawnPoints.length - 1)];
      let x = spawn.x;
      let y = spawn.y;
      if (this.lesson && this.lesson.playerX !== undefined && p.team === 0) {
        x = this.lesson.playerX;
        y = (this.terrain.topYAt(x) ?? spawn.y) - 24;
      }
      this.addMobile({
        id: `p${this.mobiles.length}-${p.mobileId}`,
        team: p.team,
        mobileId: p.mobileId,
        pilotId: p.pilotId ?? null,
        x,
        y,
        isBot: p.isBot,
        difficulty: p.difficulty ?? null,
        items: p.items,
      });
    }

    // Objetivo de entrenamiento / lección (dummy inmortal).
    if (this.mode === 'training') {
      const x = this.map.compact?.trainingX ?? 1500;
      const y = (this.terrain.topYAt(x) ?? 760) - 24;
      this.addMobile({
        id: 'training-target', team: 1, mobileId: 'titan', pilotId: null,
        x, y, isBot: true, difficulty: null, items: [], dummy: true,
      });
    }
    if (this.lesson) {
      const ty = (this.terrain.topYAt(this.lesson.targetX) ?? this.lesson.targetY) - 24;
      this.addMobile({
        id: 'lesson-target', team: 1, mobileId: 'titan', pilotId: null,
        x: this.lesson.targetX, y: ty, isBot: true, difficulty: null, items: [], dummy: true,
      });
      for (const [i, extra] of (this.lesson.extraTargets ?? []).entries()) {
        const ey = (this.terrain.topYAt(extra.x) ?? extra.y) - 24;
        this.addMobile({
          id: `lesson-target-${i}`, team: 1, mobileId: 'titan', pilotId: null,
          x: extra.x, y: ey, isBot: true, difficulty: null, items: [], dummy: true,
        });
      }
      if (this.lesson.ally) {
        const allyX = (this.lesson.playerX ?? 300) + 150;
        const ay = (this.terrain.topYAt(allyX) ?? 740) - 24;
        this.addMobile({
          id: 'lesson-ally', team: 0, mobileId: 'bastion', pilotId: null,
          x: allyX, y: ay, isBot: true, difficulty: null, items: [], dummy: true,
        });
      }
    }

    // Viento inicial.
    this.wind = this.fixedWind ? { ...this.fixedWind } : { strength: 0, dir: 0, gust: 1 };
    this.startTurn();
  }

  private addMobile(init: {
    id: string; team: number; mobileId: string; pilotId: string | null;
    x: number; y: number; isBot: boolean; difficulty: BattleOptions['players'][0]['difficulty'] | null;
    items?: string[]; dummy?: boolean;
  }): BattleMobile {
    const config = getMobile(init.mobileId);
    const dummy = init.dummy ?? false;
    const items = this.buildInventory(init.items, dummy);
    const m: BattleMobile = {
      id: init.id,
      team: init.team,
      config,
      pilotId: init.pilotId,
      x: init.x,
      y: init.y,
      facing: !dummy && init.x > WORLD_W / 2 ? -1 : 1,
      angle: 45,
      power: 60,
      hp: dummy ? 9999 : config.hp,
      maxHp: dummy ? 9999 : config.hp,
      shield: 0,
      charge: 0,
      nextAt: dummy ? Infinity : 0,
      statuses: [],
      alive: true,
      eliminatedBy: null,
      items,
      itemUsedThisTurn: false,
      prevAngle: null,
      prevPower: null,
      vx: 0,
      vy: 0,
      onGround: true,
      moveLeft: config.moveRange,
      isBot: init.isBot,
      botDifficulty: init.difficulty ?? null,
      shotsFired: 0,
      isDummy: dummy,
    };
    if (this.lesson?.ssReady && dummy === false) m.charge = config.shots.ss.ss?.charge ?? 3;
    this.mobiles.push(m);
    return m;
  }

  private buildInventory(items: string[] | undefined, dummy: boolean): string[] {
    if (dummy) return [];
    const source = items && items.length ? items : ['heal', 'heal', 'shield', 'double', 'windscreen'];
    const counts: Record<string, number> = {};
    const out: string[] = [];
    for (const id of source) {
      const item = getItem(id);
      counts[id] = (counts[id] ?? 0) + 1;
      if (counts[id] <= item.maxPerBattle) out.push(id);
    }
    return out;
  }

  // ---------- Consultas ----------

  activeMobile(): BattleMobile | null {
    return this.mobiles.find((m) => m.id === this.activeId) ?? null;
  }

  mobileById(id: string): BattleMobile | null {
    return this.mobiles.find((m) => m.id === id) ?? null;
  }

  playerMobile(): BattleMobile | null {
    return this.mobiles.find((m) => !m.isBot && !m.isDummy && m.alive)
      ?? this.mobiles.find((m) => !m.isBot && !m.isDummy)
      ?? null;
  }

  turnQueue(): Array<{ id: string; name: string; team: number; nextAt: number; isBot: boolean }> {
    return this.mobiles
      .filter((m) => m.alive && m.nextAt !== Infinity)
      .sort((a, b) => a.nextAt - b.nextAt)
      .map((m) => ({ id: m.id, name: m.config.name, team: m.team, nextAt: m.nextAt, isBot: m.isBot }));
  }

  isBotTurn(): boolean {
    const m = this.activeMobile();
    return !!m && m.isBot && !m.isDummy;
  }

  get shotsRemaining(): number {
    return this.shotsLeft;
  }

  drainEvents(): BattleEvent[] {
    const out = this.events;
    this.events = [];
    return out;
  }

  private emit(ev: BattleEvent): void {
    this.events.push(ev);
  }

  message(text: string): void {
    this.emit({ type: 'message', text });
  }

  // ---------- Controles del jugador ----------

  adjustAngle(delta: number): void {
    const m = this.activeMobile();
    if (!m || this.phase !== 'aim') return;
    m.angle = clamp(m.angle + delta, m.config.angleMin, m.config.angleMax);
  }

  setAngle(angle: number): void {
    const m = this.activeMobile();
    if (!m || this.phase !== 'aim') return;
    m.angle = clamp(angle, m.config.angleMin, m.config.angleMax);
  }

  setFacing(facing?: 1 | -1): void {
    const m = this.activeMobile();
    if (!m || this.phase !== 'aim' || this.charging) return;
    m.facing = facing ?? (m.facing === 1 ? -1 : 1);
  }

  setPower(power: number): void {
    const m = this.activeMobile();
    if (!m || this.phase !== 'aim') return;
    m.power = clamp(power, 0, MAX_POWER);
  }

  beginCharge(): boolean {
    const m = this.activeMobile();
    if (!m || m.isBot || !m.alive || this.phase !== 'aim' || this.charging || this.shotsLeft <= 0) return false;
    this.charging = true;
    this.chargeTime = 0;
    return true;
  }

  cancelCharge(): void {
    if (!this.charging) return;
    this.charging = false;
    this.chargeTime = 0;
    const m = this.activeMobile();
    if (m) m.power = m.prevPower ?? 60;
  }

  release(shotId: 's1' | 's2' | 'ss'): boolean {
    if (!this.charging) return false;
    this.charging = false;
    this.chargeTime = 0;
    return this.fire(shotId);
  }

  setMoveDir(dir: -1 | 0 | 1): void {
    if (this.phase !== 'aim') {
      this.moveDir = 0;
      return;
    }
    this.moveDir = dir;
  }

  setPreviewShot(id: 's1' | 's2' | 'ss'): void {
    this.previewShotId = id;
  }

  finishBotTurn(): void {
    this.endTurn('bot');
  }

  manualEndTurn(): void {
    if (this.phase === 'aim') this.endTurn('manual');
  }

  fire(shotId: 's1' | 's2' | 'ss'): boolean {
    const m = this.activeMobile();
    if (!m || !m.alive || this.phase !== 'aim') return false;
    const shot = m.config.shots[shotId];
    if (!shot) return false;
    if (shotId === 'ss') {
      const need = shot.ss?.charge ?? 3;
      if (m.charge < need) {
        this.message('La habilidad especial aún no está cargada.');
        return false;
      }
      m.charge = 0;
      this.emit({ type: 'ss', mobileId: m.id });
    }
    if (this.shotsLeft <= 0) return false;
    const angle = clamp(m.angle, m.config.angleMin, m.config.angleMax);
    const power = clamp(m.power, MIN_POWER, MAX_POWER);
    m.prevAngle = angle;
    m.prevPower = power;
    if (!m.isBot) {
      this.lastPlayerBonus = null;
      this.lastPlayerLanding = null;
    }
    this.lastShotAngle = angle;
    this.lastShotOrigin = muzzleOf(m);
    const config = effectiveProjectile(m, shot);
    const count = shot.count ?? 1;
    const spread = shot.spreadDeg ?? 0;
    for (let i = 0; i < count; i++) {
      const shotAngle = angle + (i - (count - 1) / 2) * spread;
      if (i > 0 && shot.intervalSec) {
        this.pendingShots.push({
          angle: shotAngle, power, config, ownerId: m.id, ownerTeam: m.team,
          shotId: shot.id, left: shot.intervalSec * i,
        });
      } else {
        this.spawnBullet(m, shotAngle, power, config, shot.id);
      }
    }
    this.shotsLeft--;
    m.shotsFired++;
    m.windShield = false;
    this.pendingShotCost += shot.delayCost;
    this.phase = 'flying';
    this.charging = false;
    this.chargeTime = 0;
    this.moveDir = 0;
    this.emit({ type: 'shot', mobileId: m.id, shotId: shot.id, angle, power });
    if (shot.self?.heal) {
      const healed = Math.min(shot.self.heal, m.maxHp - m.hp);
      m.hp += healed;
      if (healed > 0) this.emit({ type: 'heal', targetId: m.id, amount: Math.round(healed) });
    }
    if (shot.self?.shield) {
      const before = m.shield;
      m.shield = Math.min(m.config.shieldMax > 0 ? m.config.shieldMax : 250, m.shield + shot.self.shield);
      if (m.shield > before) this.emit({ type: 'shield', targetId: m.id, amount: Math.round(m.shield - before) });
    }
    return true;
  }

  private spawnBullet(
    m: BattleMobile, angle: number, power: number,
    config: ProjectileConfig, shotId: string,
  ): void {
    const muzzle = muzzleOf(m, angle);
    const vel = launchVelocity(angle, power, m.facing, config);
    this.projectiles.push(
      createProjectile(muzzle.x, muzzle.y, vel.x, vel.y, config, m.id, m.team, shotId),
    );
  }

  useItem(itemId: string): boolean {
    const m = this.activeMobile();
    if (!m || this.phase !== 'aim' || m.itemUsedThisTurn) return false;
    const idx = m.items.indexOf(itemId);
    if (idx < 0) return false;
    const item = getItem(itemId);
    if (itemId === 'double' && this.shotsLeft > 1) return false;
    switch (itemId) {
      case 'heal': {
        const amount = Math.min(190, m.maxHp - m.hp);
        m.hp += amount;
        this.emit({ type: 'heal', targetId: m.id, amount: Math.round(amount) });
        break;
      }
      case 'shield': {
        const cap = m.config.shieldMax > 0 ? m.config.shieldMax : 250;
        m.shield = Math.min(cap, m.shield + 130);
        this.emit({ type: 'shield', targetId: m.id, amount: 130 });
        break;
      }
      case 'double':
        this.shotsLeft = 2;
        break;
      case 'windscreen':
        m.windShield = true;
        break;
      case 'repair': {
        this.terrain.fillCircle(m.x, m.y + 40, 34);
        this.emit({ type: 'terrainRepair', x:m.x, y:m.y+40, radius:34 });
        this.settle(m);
        break;
      }
      case 'delay':
        // El mobile activo siempre tiene nextAt 0: el descuento se cobra al cerrar el turno.
        this.pendingDiscount += 70;
        break;
      default:
        return false;
    }
    m.items.splice(idx, 1);
    m.itemUsedThisTurn = true;
    this.pendingItemCost += item.delayCost;
    this.lessonUsedItems.push(itemId);
    this.emit({ type: 'item', mobileId: m.id, itemId });
    this.message(`${item.name} utilizado.`);
    return true;
  }

  // ---------- Ciclo de simulación ----------

  step(dt: number): void {
    if (this.phase === 'over' || this.phase === 'idle' || !Number.isFinite(dt) || dt <= 0) return;
    this.accumulator += Math.min(dt, 0.1);
    let guard = 0;
    while (this.accumulator >= FIXED_DT && guard < 24) {
      this.accumulator -= FIXED_DT;
      this.update(FIXED_DT);
      guard++;
      if ((this.phase as BattlePhase) === 'over') break;
    }
  }

  private update(dt: number): void {
    if (this.charging && this.phase === 'aim') {
      this.chargeTime += dt;
      const m = this.activeMobile();
      if (m) m.power = clamp((this.chargeTime / CHARGE_SECONDS) * 100, 0, MAX_POWER);
    }

    if (this.phase === 'aim') {
      this.turnTime -= dt;
      if (this.turnTime <= 0) {
        this.turnTime = 0;
        this.pendingExtraCost += 40;
        this.message('Tiempo agotado: se aplica penalización de delay.');
        this.endTurn('timeout');
        return;
      }
      this.updateMovement(dt);
      this.updateBot(dt);
    }

    this.updateMobiles(dt);
    this.updateProjectiles(dt);
    this.updateFuses(dt);
    this.updatePendingShots(dt);
    this.updateRespawn(dt);
    this.checkVictory();

    if (this.phase === 'flying') {
      if (this.projectiles.length === 0 && this.fuses.length === 0 && this.pendingShots.length === 0) {
        this.postShotTimer += dt;
        if (this.postShotTimer >= 0.45) {
          this.postShotTimer = 0;
          if (this.shotsLeft > 0) {
            this.phase = 'aim';
            this.moveDir = 0;
            this.message('Disparo adicional disponible.');
          } else {
            this.endTurn('resuelto');
          }
        }
      } else {
        this.postShotTimer = 0;
      }
    }
  }

  private updateMovement(dt: number): void {
    const m = this.activeMobile();
    if (!m || this.moveDir === 0 || m.moveLeft <= 0) return;
    const speed = m.config.moveSpeed * slowFactor(m);
    const moved = this.moveMobile(m, this.moveDir, Math.min(m.moveLeft, speed * dt));
    m.moveLeft = Math.max(0, m.moveLeft - moved);
    if (m.moveLeft <= 0) this.moveDir = 0;
  }

  private moveMobile(m: BattleMobile, dir: number, distance: number): number {
    let moved = 0;
    const stepPx = 2;
    let guard = 0;
    while (moved < distance && guard++ < 30) {
      const step = Math.min(stepPx, distance - moved);
      const nx = clamp(m.x + dir * step, 20, WORLD_W - 20);
      if (Math.abs(nx-m.x) < 1e-6) break;
      if (this.terrain.solidAt(nx, m.y + 22)) {
        if (!this.terrain.solidAt(nx, m.y + 14) && !this.terrain.solidAt(nx, m.y - 8)) {
          m.y -= 8;
        } else {
          break;
        }
      }
      moved += Math.abs(nx-m.x);
      m.x = nx;
      this.settle(m);
      if (!this.terrain.hasSupport(m.x, m.y + 22)) break;
    }
    return moved;
  }

  private settle(m: BattleMobile): void {
    let guard = 0;
    while (this.terrain.solidAt(m.x, m.y + 20) && guard++ < 12) m.y -= 4;
    let drop = 0;
    while (!this.terrain.hasSupport(m.x, m.y + 22) && drop < 16) {
      m.y += 2;
      drop += 2;
    }
    m.onGround = this.terrain.hasSupport(m.x, m.y + 22);
  }

  private updateMobiles(dt: number): void {
    for (const m of this.mobiles) {
      if (!m.alive) continue;
      const supported = this.terrain.hasSupport(m.x, m.y + 22);
      const airborne = !supported || m.vy < -1;
      if (airborne) {
        m.vy += this.gravity * dt;
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        if (m.y > WORLD_H + 80) {
          this.eliminate(m, 'fall');
          continue;
        }
        if (m.vy >= 0) {
          const ground = this.terrain.groundBelow(m.x, m.y - 4);
          if (ground !== null && m.y + 22 >= ground) {
            m.y = ground - 22;
            if (m.vy > 700) {
              const dmg = (m.vy - 700) * 0.18;
              this.applyDamage(m, dmg, {
                element: 'physical', sourceX: m.x, sourceY: m.y,
                team: m.team, ownerId: m.id, crit: false,
              });
              this.message(`${m.config.name} sufrió daño por caída.`);
            }
            m.vy = 0;
            m.vx = 0;
            this.settle(m);
          }
        }
      } else {
        m.vy = 0;
        if (Math.abs(m.vx) > 1) {
          const nx = m.x + m.vx * dt;
          if (!this.terrain.solidAt(nx, m.y + 10) && !this.terrain.solidAt(nx, m.y + 20)) m.x = nx;
          else m.vx = 0;
          m.vx *= 0.86;
        } else {
          m.vx = 0;
        }
        this.settle(m);
      }
    }
  }

  private updateProjectiles(dt: number): void {
    if (!this.projectiles.length) return;
    for (const p of this.projectiles) {
      if (p.dead || p.stuck) continue;
      const hooks = this.makeHooks(p.ownerId);
      const evs = stepProjectile(p, hooks);
      for (const ev of evs) this.handleProjectileEvent(ev, p);
      if (this.phase === 'over') return;
    }
    this.projectiles = this.projectiles.filter((p) => !p.dead && !p.stuck);
    void dt;
  }

  private makeHooks(excludeId: string | null) {
    return {
      solid: (x: number, y: number) => this.terrain.solidAt(x, y),
      windAccel: (sensitivity: number) => windAccel(this.wind, sensitivity),
      gravity: () => this.gravity,
      field: this.field,
      mobileAt: (x: number, y: number, extra: number) => this.mobileAt(x, y, extra, excludeId),
    };
  }

  private mobileAt(
    x: number, y: number, extra: number, excludeId: string | null,
  ): { id: string; x: number; y: number } | null {
    for (const m of this.mobiles) {
      if (!m.alive || m.id === excludeId) continue;
      if (touchesMobile(m, x, y, extra)) return { id: m.id, x: m.x, y: m.y };
    }
    return null;
  }

  private handleProjectileEvent(ev: import('../ballistics/engine').ProjectileEvent, p: import('../types').ProjectileRuntime): void {
    switch (ev.type) {
      case 'field':
        this.emit(ev);
        break;
      case 'explosion': {
        this.explode(ev.x, ev.y, ev.config, p.ownerId, p.ownerTeam,ev.directTargetId);
        this.lastImpact = { x: ev.x, y: ev.y };
        if (ev.config.fragments) this.spawnSubmunitions(ev.x, ev.y, ev.config, p, 'fragment');
        break;
      }
      case 'bounce':
        this.emit({ type: 'bounce', x: ev.x, y: ev.y });
        break;
      case 'pierce':
        this.terrain.carveCircle(ev.x, ev.y, 9);
        this.emit({ type: 'pierce', x: ev.x, y: ev.y });
        break;
      case 'hit': {
        const target = this.mobileById(ev.targetId);
        if (target) {
          const allied = target.team === p.ownerTeam;
          if (allied && this.friendlyFire === 'none') break;
          const multiplier = allied && this.friendlyFire === 'half' ? 0.5 : 1;
          const bonus = this.impactBonus(p.ownerId,target,!allied && p.config.damage > 0,true);
          this.applyDamage(target, p.config.damage * 0.6 * multiplier * (1+bonus), {
            element: p.config.element, sourceX: ev.x, sourceY: ev.y,
            team: p.ownerTeam, ownerId: p.ownerId, crit: false,
          });
        }
        break;
      }
      case 'stick':
        this.fuses.push({
          x: ev.x, y: ev.y, config: ev.config,
          ownerId: p.ownerId, ownerTeam: p.ownerTeam, left: ev.config.fuse ?? 1,
        });
        break;
      case 'cluster':
        this.spawnSubmunitions(ev.x, ev.y, ev.config, p, 'cluster');
        break;
      case 'apex':
      case 'out':
        break;
    }
  }

  private spawnSubmunitions(
    x: number, y: number, config: ProjectileConfig,
    parent: { ownerId: string; ownerTeam: number; shotId: string }, kind: 'fragment' | 'cluster',
  ): void {
    const spec = kind === 'fragment' ? config.fragments : config.cluster;
    if (!spec) return;
    const childConfig = { ...getProjectile(spec.config), damage: spec.damage };
    for (let i = 0; i < spec.count; i++) {
      const spread = spec.spreadDeg;
      if (kind === 'fragment') {
        const angle = 90 - spread / 2 + (spread * (i + 0.5)) / spec.count;
        const rad = (angle * Math.PI) / 180;
        const vel = { x: Math.cos(rad) * spec.speed, y: -Math.sin(rad) * spec.speed };
        this.projectiles.push(createProjectile(
          x, y, vel.x, vel.y, childConfig, parent.ownerId, parent.ownerTeam, parent.shotId,
          { isFragment: true },
        ));
      } else {
        const angle = ((-spread / 2 + (spread * (i + 0.5)) / spec.count) * Math.PI) / 180;
        const vel = { x: Math.sin(angle) * spec.speed, y: spec.speed * 0.1 };
        this.projectiles.push(createProjectile(
          x, y, vel.x, vel.y, childConfig, parent.ownerId, parent.ownerTeam, parent.shotId,
          { isCluster: true },
        ));
      }
    }
  }

  private updateFuses(dt: number): void {
    if (!this.fuses.length) return;
    for (const f of this.fuses) {
      f.left -= dt;
      if (f.left <= 0) {
        this.explode(f.x, f.y, f.config, f.ownerId, f.ownerTeam);
        this.lastImpact = { x: f.x, y: f.y };
        if (f.config.fragments) {
          this.spawnSubmunitions(
            f.x, f.y, f.config,
            { ownerId: f.ownerId, ownerTeam: f.ownerTeam, shotId: 'fuse' },
            'fragment',
          );
        }
      }
    }
    this.fuses = this.fuses.filter((f) => f.left > 0);
    void dt;
  }

  private updatePendingShots(dt: number): void {
    if (!this.pendingShots.length) return;
    for (const s of this.pendingShots) {
      s.left -= dt;
      if (s.left <= 0) {
        const owner = this.mobileById(s.ownerId);
        const muzzle = owner ? muzzleOf(owner, s.angle) : { x: s.angle, y: 0 };
        const vel = launchVelocity(s.angle, s.power, owner?.facing ?? 1, s.config);
        this.projectiles.push(createProjectile(muzzle.x, muzzle.y, vel.x, vel.y, s.config, s.ownerId, s.ownerTeam, s.shotId));
      }
    }
    this.pendingShots = this.pendingShots.filter((s) => s.left > 0);
  }

  private updateRespawn(dt: number): void {
    if (this.mode !== 'training' || !this.respawnTarget) return;
    this.respawnTimer -= dt;
    if (this.respawnTimer <= 0) {
      const target = this.mobileById(this.respawnTarget.id);
      if (target) {
        target.hp = target.maxHp;
        target.alive = true;
        target.eliminatedBy = null;
        target.x = this.respawnTarget.x;
        target.y = this.respawnTarget.y;
        target.shield = 0;
        target.statuses = [];
        this.message('Objetivo de entrenamiento restaurado.');
      }
      this.respawnTarget = null;
    }
  }

  // ---------- Daño y estados ----------

  private elementResist(m: BattleMobile, element: Element): number {
    const p = m.config.passive;
    switch (element) {
      case 'fire': return p.type === 'fireResist' ? p.value : 0;
      case 'electric': return p.type === 'electricResist' ? p.value : 0;
      case 'dark': return p.type === 'darkResist' ? p.value : 0;
      case 'gravity': return p.type === 'gravityResist' ? p.value : 0;
      case 'poison': return p.type === 'poisonResist' ? p.value : 0;
      default: return 0;
    }
  }

  private statusResist(m: BattleMobile, element: Element): number {
    const p = m.config.passive;
    switch (element) {
      case 'fire': return p.type === 'fireResist' ? p.value : 0;
      case 'poison': return p.type === 'poisonResist' ? p.value : 0;
      case 'ice': return p.type === 'slowResist' ? p.value : 0;
      case 'electric': return p.type === 'electricResist' ? p.value : 0;
      default: return 0;
    }
  }

  private applyDamage(
    m: BattleMobile, raw: number,
    opts: { element: Element; sourceX: number; sourceY: number; team: number; ownerId: string; crit: boolean; weak?: boolean },
  ): number {
    if (!m.alive) return 0;
    let dmg = raw;
    if (opts.crit) dmg *= 1.5;
    dmg *= 1 - this.elementResist(m, opts.element);
    if (m.config.passive.type === 'frontalGuard') {
      const fromFront = (opts.sourceX - m.x) * m.facing;
      if (fromFront > 0) dmg *= 1 - m.config.passive.value;
    }
    const armor = m.config.armor + (m.config.passive.type === 'armor' ? m.config.passive.value : 0);
    dmg *= 1 - Math.min(0.45, armor / 200);
    let remaining = dmg;
    let absorbed = 0;
    if (m.shield > 0) {
      absorbed = Math.min(m.shield, remaining);
      m.shield -= absorbed;
      remaining -= absorbed;
    }
    remaining = Math.max(0, remaining);
    m.hp = Math.max(0, m.hp - remaining);
    this.emit({
      type: 'hit', targetId: m.id, damage: Math.round(remaining),
      crit: opts.crit, absorbed: Math.round(absorbed), weak: opts.weak,
    });
    if (m.team !== opts.team) this.lessonHit = true;
    if (m.team === opts.team && m.id !== opts.ownerId) this.allyDamageTaken += remaining + absorbed;
    if (m.hp <= 0 && m.alive) this.eliminate(m, 'destroyed');
    return remaining;
  }

  private applyStatus(
    m: BattleMobile,
    status: NonNullable<ProjectileConfig['status']>,
    element: Element,
  ): void {
    if (!m.alive || status.turns <= 0) return;
    const chance = (status.chance ?? 1) * (1 - this.statusResist(m, element));
    if (this.rng() >= chance) return;
    const existing = m.statuses.find((s) => s.kind === status.kind);
    if (existing) {
      existing.turns = Math.max(existing.turns, status.turns);
      existing.dps = Math.max(existing.dps, status.dps);
    } else {
      m.statuses.push({ kind: status.kind, turns: status.turns, dps: status.dps });
    }
    this.emit({ type: 'status', targetId: m.id, kind: status.kind });
  }

  private impactBonus(ownerId: string,target: BattleMobile,eligible: boolean,direct: boolean): number {
    const owner = this.mobileById(ownerId);
    if (!eligible || this.mode === 'lesson' || !owner || owner.prevAngle === null) return 0;
    const rank = shotRank(owner.prevAngle,direct);
    const data = {label:rank.label,percent:Math.round(rank.damage*100)};
    if (!owner.isBot && (!this.lastPlayerBonus || data.percent > this.lastPlayerBonus.percent)) this.lastPlayerBonus = data;
    this.emit({type:'shotBonus',targetId:target.id,...data});
    return rank.damage;
  }

  private explode(x: number, y: number, config: ProjectileConfig, ownerId: string, ownerTeam: number,directTargetId?: string): void {
    const owner = this.mobileById(ownerId);
    if (owner && !owner.isBot && !this.lastPlayerLanding) this.lastPlayerLanding = {x,y};
    if (config.carveRadius > 0) {
      const removed = this.terrain.carveCircle(x, y, config.carveRadius);
      this.lessonCarved += removed;
    }
    this.emit({ type: 'explosion', x, y, radius: config.explosionRadius, config });
    const trueBand = owner ? inTrueAngle(owner, owner.prevAngle ?? 0) : false;
    const critChance = 0.08 + (trueBand && owner ? owner.config.trueBonus.crit : 0);
    const damageBonus = trueBand && owner ? owner.config.trueBonus.damage : 0;

    for (const m of this.mobiles) {
      if (!m.alive) continue;
      const d = blastDistance(m, x, y);
      if (d > config.explosionRadius + MOBILE_RADIUS) continue;
      const factor = clamp(1 - (0.6 * Math.max(0, d - MOBILE_RADIUS)) / config.explosionRadius, 0.35, 1);
      if (config.damage > 0) {
        let raw = config.damage * factor * (1 + damageBonus);
        if (m.id !== ownerId) {
          if (m.team === ownerTeam) {
            if (this.friendlyFire === 'none') continue;
            if (this.friendlyFire === 'half') raw *= 0.5;
          }
        } else {
          raw *= 0.55;
        }
        const bonus = this.impactBonus(ownerId,m,m.team !== ownerTeam,directTargetId === m.id);
        const crit = this.rng() < critChance;
        const w = m.config.weak;
        const weak = !!w && m.team !== ownerTeam && Math.hypot(m.x + w.x * m.facing - x, m.y + w.y - y) <= w.r + config.explosionRadius * 0.3;
        this.applyDamage(m, raw*(1+bonus)*(weak ? 1.5 : 1), {
          element: config.element, sourceX: x, sourceY: y,
          team: ownerTeam, ownerId, crit, weak,
        });
        if (config.knockback !== 0 && m.alive) {
          const pull = config.knockback < 0;
          const dx = pull ? x - m.x : m.x - x;
          const dy = pull ? y - m.y : m.y - y;
          const len = Math.hypot(dx, dy) || 1;
          const imp = Math.abs(config.knockback) * factor;
          m.vx += (dx / len) * imp * 0.8;
          m.vy += (dy / len) * imp * 0.35;
          m.onGround = false;
        }
        if (config.status && m.alive) {
          this.applyStatus(m, config.status, config.element);
        }
      }
      if ((config.heal ?? 0) > 0 && m.team === ownerTeam) {
        const amount = Math.round((config.heal ?? 0) * factor);
        if (amount > 0 && m.hp < m.maxHp) {
          const healed = Math.min(amount, m.maxHp - m.hp);
          m.hp += healed;
          this.emit({ type: 'heal', targetId: m.id, amount: Math.round(healed) });
        }
      }
      if ((config.shield ?? 0) > 0 && m.team === ownerTeam) {
        const cap = m.config.shieldMax > 0 ? m.config.shieldMax : 250;
        const amount = Math.round((config.shield ?? 0) * factor);
        m.shield = Math.min(cap, m.shield + amount);
        this.emit({ type: 'shield', targetId: m.id, amount });
      }
    }

    if (config.chain) {
      const chain = config.chain;
      const enemies = this.mobiles
        .filter((m) => m.alive && m.team !== ownerTeam)
        .map((m) => ({ m, d: dist(m.x, m.y, x, y) }))
        .filter((e) => e.d <= chain.radius)
        .sort((a, b) => a.d - b.d)
        .slice(0, chain.count);
      for (const e of enemies) {
        this.applyDamage(e.m, chain.damage, {
          element: config.element, sourceX: x, sourceY: y,
          team: ownerTeam, ownerId, crit: false,
        });
      }
    }

    if (config.teleport && owner && owner.alive) {
      owner.x = x;
      owner.y = y;
      this.settle(owner);
      this.emit({ type: 'teleport', mobileId: owner.id, x, y });
    }
  }

  private checkVictory(): void {
    if (this.phase === 'over') return;
    if (this.mode === 'lesson' || this.mode === 'training') return;
    const teams = new Set(this.mobiles.filter((x) => x.alive).map((x) => x.team));
    if (teams.size <= 1) this.gameOver([...teams][0] ?? null);
  }

  private eliminate(m: BattleMobile, cause: 'destroyed' | 'fall'): void {
    if (!m.alive) return;
    m.alive = false;
    m.hp = 0;
    m.eliminatedBy = cause;
    if (cause === 'fall') {
      this.emit({ type: 'fall', mobileId: m.id });
      this.message(`${m.config.name} cayó fuera del mapa.`);
    } else {
      this.message(`${m.config.name} fue destruido.`);
    }
    if (m.isDummy && this.mode === 'training') {
      this.respawnTarget = { id: m.id, x: m.x, y: m.y };
      this.respawnTimer = 2.5;
    }
  }

  // ---------- Turnos y delay ----------

  private startTurn(): void {
    if (this.phase === 'over') return;
    if (this.mode !== 'lesson' && this.mode !== 'training') {
      const teams = new Set(this.mobiles.filter((m) => m.alive).map((m) => m.team));
      if (teams.size <= 1) {
        this.gameOver([...teams][0] ?? null);
        return;
      }
    }
    const alive = this.mobiles.filter((m) => m.alive && m.nextAt !== Infinity);
    if (!alive.length) {
      this.gameOver(null);
      return;
    }
    let next = alive[0];
    for (const m of alive) {
      if (m.nextAt < next.nextAt) next = m;
    }
    this.activeId = next.id;
    this.turnIndex++;
    this.phase = 'aim';
    this.turnTime = this.turnSeconds;
    this.moveDir = 0;
    this.charging = false;
    this.chargeTime = 0;
    this.shotsLeft = 1;
    next.itemUsedThisTurn = false;
    next.moveLeft = next.config.moveRange;
    next.power = next.prevPower ?? 60;
    this.botState = null;

    // Viento: cambia entre turnos (fijo en lecciones).
    if (this.practiceWind) {
      this.wind = { ...this.practiceWind };
    } else if (!this.fixedWind) {
      this.prevWind = this.turnIndex > 1 ? { ...this.wind } : null;
      this.wind = rollWind(this.map.windMax, this.rng);
      this.wind.gust = 1;
      this.gustTurn = false;
      if (this.mode !== 'training' && this.rng() < 0.08) {
        this.wind.gust = 1.4;
        this.gustTurn = true;
        this.emit({ type: 'windGust', factor: 1.4 });
        this.message('Ráfaga anunciada: el viento se intensifica este turno.');
      }
    }

    // Carga de SS y pasivas de inicio de turno.
    const pilot = getPilot(next.pilotId);
    const chargeBonus = pilot?.passive.type === 'chargeBonus' ? pilot.passive.value : 0;
    next.charge = Math.min(4, next.charge + 1 + chargeBonus);
    if (next.config.passive.type === 'shieldRegen') {
      const cap = next.config.shieldMax > 0 ? next.config.shieldMax : 250;
      next.shield = Math.min(cap, next.shield + next.config.passive.value);
    }
    if (next.config.passive.type === 'coopHeal') {
      const allies = this.mobiles.filter(
        (a) => a.alive && a.id !== next.id && a.team === next.team && !a.isDummy,
      );
      const wounded = allies
        .map((a) => ({ a, missing: a.maxHp - a.hp }))
        .filter((e) => e.missing > 0 && e.missing > 0)
        .sort((a, b) => b.missing - a.missing)[0];
      if (wounded) {
        const amount = Math.min(next.config.passive.value, wounded.missing);
        wounded.a.hp += amount;
        this.emit({ type: 'heal', targetId: wounded.a.id, amount: Math.round(amount) });
      }
    }
    this.tickStatuses(next);
    if (!next.alive) {
      this.endTurn('estado');
      return;
    }
    this.emit({ type: 'turnStart', mobileId: next.id, wind: { ...this.wind } });
    if (next.isBot && !next.isDummy && this.mode !== 'training') {
      this.botState = { phase: 'wait', timer: 1.0, targetX: null };
    }
  }

  private tickStatuses(m: BattleMobile): void {
    if (!m.statuses.length) return;
    for (const s of m.statuses) {
      if (s.dps > 0) {
        m.hp = Math.max(0, m.hp - s.dps);
        this.emit({ type: 'status', targetId: m.id, kind: s.kind });
      }
      if (s.kind !== 'slow' && s.kind !== 'shock') s.turns--;
    }
    m.statuses = m.statuses.filter((s) => s.turns > 0);
    if (m.hp <= 0 && m.alive) this.eliminate(m, 'destroyed');
  }

  private updateBot(dt: number): void {
    const m = this.activeMobile();
    if (!m || !m.isBot || m.isDummy || this.phase !== 'aim') return;
    if (!this.botState) this.botState = { phase: 'wait', timer: 1.0, targetX: null };
    const st = this.botState;
    if (st.phase === 'wait') {
      st.timer -= dt;
      if (st.timer <= 0) {
        const move = chooseBotMove(this, m);
        if (move !== null) {
          st.phase = 'move';
          st.targetX = move;
        } else {
          st.phase = 'aim';
          st.timer = 0.45;
        }
      }
      return;
    }
    if (st.phase === 'move' && st.targetX !== null) {
      this.setMoveDir(st.targetX > m.x ? 1 : -1);
      if (Math.abs(st.targetX - m.x) < 8 || m.moveLeft <= 0) {
        this.setMoveDir(0);
        st.phase = 'aim';
        st.timer = 0.5;
      }
      return;
    }
    if (st.phase === 'aim') {
      st.timer -= dt;
      if (st.timer <= 0) {
        this.setMoveDir(0);
        runBotTurn(this);
        this.botState = null;
      }
    }
  }

  private endTurn(reason: string): void {
    if (this.phase === 'over') return;
    const m = this.activeMobile();
    this.charging = false;
    this.moveDir = 0;
    this.botState = null;
    if (m) {
      const elapsed = Math.max(0, this.turnSeconds - this.turnTime);
      let cost = 20 + elapsed * 6 + this.pendingShotCost + this.pendingItemCost + this.pendingExtraCost;
      if (m.config.passive.type === 'delayReduce') cost *= 1 - m.config.passive.value;
      if (m.statuses.some((s) => s.kind === 'shock')) cost += SHOCK_DELAY;
      m.nextAt += Math.max(0, Math.round(cost - this.pendingDiscount));
      // Ralentización y aturdimiento duran todo el turno propio y expiran al cerrarlo.
      for (const s of m.statuses) if (s.kind === 'slow' || s.kind === 'shock') s.turns--;
      m.statuses = m.statuses.filter((s) => s.turns > 0);
      this.emit({ type: 'turnEnd', mobileId: m.id, reason });
    }
    this.pendingShotCost = 0;
    this.pendingItemCost = 0;
    this.pendingExtraCost = 0;
    this.pendingDiscount = 0;
    const alive = this.mobiles.filter((x) => x.alive && x.nextAt !== Infinity);
    if (alive.length) {
      let min = Infinity;
      for (const x of alive) min = Math.min(min, x.nextAt);
      for (const x of this.mobiles) {
        if (x.nextAt !== Infinity) x.nextAt -= min;
      }
    }
    this.shotsLeft = 1;
    if (this.lesson) {
      this.evaluateLesson();
      if ((this.phase as BattlePhase) === 'over') return;
    }
    this.startTurn();
  }

  private gameOver(winnerTeam: number | null): void {
    if (this.phase === 'over') return;
    this.phase = 'over';
    this.winnerTeam = winnerTeam;
    this.emit({ type: 'gameOver', winnerTeam });
    this.message(
      winnerTeam === null
        ? 'Empate: no quedan mobiles en pie.'
        : `Victoria del equipo ${winnerTeam + 1}.`,
    );
  }

  private evaluateLesson(): void {
    if (!this.lesson || this.lessonResult) return;
    const goal = this.lesson.goal;
    let success = false;
    const last = this.lastImpact;
    switch (goal.type) {
      case 'hitTarget': success = this.lessonHit; break;
      case 'hitZone':
        success = !!last && dist(last.x, last.y, goal.zone.x, goal.zone.y) <= goal.radius;
        break;
      case 'minDistance':
        success = !!last && !!this.lastShotOrigin
          && dist(last.x, last.y, this.lastShotOrigin.x, this.lastShotOrigin.y) >= goal.minPx;
        break;
      case 'angleBand':
        success = this.lastShotAngle !== null
          && this.lastShotAngle >= goal.band[0] && this.lastShotAngle <= goal.band[1]
          && !!last && dist(last.x, last.y, this.lesson.targetX, this.lesson.targetY) <= 180;
        break;
      case 'carve':
        success = this.lessonCarved >= goal.minCells;
        break;
      case 'fallTarget': {
        const target = this.mobileById('lesson-target');
        success = !!target && target.eliminatedBy === 'fall';
        break;
      }
      case 'itemAndHit':
        success = this.lessonUsedItems.includes(goal.itemId) && this.lessonHit;
        break;
      case 'protectAlly':
        success = this.lessonHit && this.allyDamageTaken <= 0;
        break;
    }
    this.lessonShots++;
    if (success) {
      this.lessonResult = 'success';
      this.phase = 'over';
      this.message('Lección superada. Puedes repetirla o continuar.');
    } else if (this.lessonShots >= goal.maxShots) {
      this.lessonResult = 'fail';
      this.phase = 'over';
      this.message('Lección no superada. Repite el ejercicio para avanzar.');
    }
    this.lessonHit = false;
    this.lessonCarved = 0;
    this.lastImpact = null;
    this.lastShotAngle = null;
    this.lastShotOrigin = null;
    this.allyDamageTaken = 0;
    this.lessonUsedItems = [];
  }

  // ---------- Vista previa ----------

  setPracticeWind(strength: number, dir: number): boolean {
    if (this.mode !== 'training' || this.phase !== 'aim' || this.charging ||
        !Number.isFinite(strength) || !Number.isFinite(dir)) return false;
    this.prevWind = { ...this.wind };
    this.practiceWind = {strength:clamp(Math.round(strength),0,this.map.windMax),dir:((dir%360)+360)%360,gust:1};
    this.wind = { ...this.practiceWind };
    return true;
  }

  get previewShot(): 's1' | 's2' | 'ss' { return this.previewShotId; }

  /** `center`: en armas de varios tiros sigue el centro del abanico, no el primer proyectil. */
  getManualAimGuide(compareWind: boolean, center = false) {
    return {
      reference: this.getTrajectoryPreview('live', {strength:0,dir:0,gust:1}, center),
      withWind: compareWind && this.mode === 'training' ? this.getTrajectoryPreview('live') : null,
    };
  }

  getTrajectoryPreview(mode: 'practice' | 'noWind' | 'compare' | 'live' = 'practice', practiceWind?: WindState, center = false): ShotSimulation | null {
    const m = this.activeMobile();
    if (!m || m.isBot || !m.alive || this.phase !== 'aim' ||
        (mode === 'practice' && !this.previewEnabled) || (mode === 'compare' && this.mode !== 'training')) return null;
    const shot = m.config.shots[this.previewShotId];
    const config = effectiveProjectile(m, shot);
    if (mode === 'live' && this.previewShotId === 'ss' && m.charge < (shot.ss?.charge ?? 3)) return null;
    const angle = clamp(m.angle, m.config.angleMin, m.config.angleMax) -
      (mode === 'live' && !center ? ((shot.count ?? 1)-1)/2*(shot.spreadDeg ?? 0) : 0);
    const muzzle = muzzleOf(m,angle);
    return simulateShot({
      x: muzzle.x,
      y: muzzle.y,
      angle,
      power: clamp(m.power, MIN_POWER, MAX_POWER),
      facing: m.facing,
      config,
      wind: mode === 'noWind' ? { strength: 0, dir: 0, gust: 1 } : ((mode === 'compare' || mode === 'live') && practiceWind ? practiceWind : this.wind),
      field: this.field,
      gravity: this.gravity,
      solid: (x, y) => this.terrain.solidAt(x, y),
      mobileAt: (x, y, extra) => this.mobileAt(x, y, extra, m.id),
      collect: true,
      maxSteps: mode === 'live' ? undefined : 1400,
    });
  }

  statusLabel(m: BattleMobile): string {
    if (!m.statuses.length) return 'Sin estados';
    const names: Record<string, string> = { burn: 'Quemadura', poison: 'Veneno', slow: 'Ralentización', shock: 'Aturdimiento' };
    return m.statuses.map((s) => `${names[s.kind]} (${s.turns})`).join(' · ');
  }
}

function chooseBotMove(sim: BattleSim, m: BattleMobile): number | null {
  if (sim.rng() > 0.3) return null;
  const range = m.config.moveRange * 0.7;
  const target = clamp(m.x + (sim.rng() - 0.5) * 2 * range, 60, WORLD_W - 60);
  if (sim.terrain.topYAt(target) === null) return null;
  return target;
}

export { chooseBotMove };
