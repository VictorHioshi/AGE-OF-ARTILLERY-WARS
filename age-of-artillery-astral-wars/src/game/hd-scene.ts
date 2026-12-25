import Phaser from 'phaser';
import type { BattleEvent, BattleMobile, VfxKind } from './types';
import type { BattleSim } from './combat/battle';
import { bridge } from './bridge';
import { ART, scaleOf } from './data/heroes';
import { HERO_ART, RIDER_ART } from './data/hero-art';
import { FRAMES, SLOTS, spotOf } from './data/avatars';
import { RIG, WHEELS, legKind, pose, type RigPart } from './data/hero-rig';
import { hd } from './hd-art';
import { degToRad } from './math';
import { weaponMount } from './combat/projectile-utils';
import { pushBattleMessage, pushCutIn } from '../app/bus';

type Img = Phaser.GameObjects.Image;
type Gfx = Phaser.GameObjects.Graphics;
interface View {
  box: Phaser.GameObjects.Container; body: Img; gun: Img | null; rider: Img | null; core: Img; muzzle: Img; shadow: Phaser.GameObjects.Ellipse;
  plate: Phaser.GameObjects.Container; hp: Gfx; shown: number; mark: Gfx; recoil: number; hurt: number; walk: number; lastX: number; tilt: number; alive: boolean; seed: number;
  parts: Array<{ p: RigPart; img: Img }>; wheel: Gfx | null; step: number; pet: { img: Phaser.GameObjects.Sprite; x: number; y: number } | null;
}
interface Puff { x: number; y: number; vx: number; vy: number; r: number; age: number; life: number; tone: number[] }
interface Chip { x: number; y: number; vx: number; vy: number; rot: number; spin: number; size: number; age: number; life: number; color: number }

const INK = 0x1c1626;
const FONT = 'Nunito, "Trebuchet MS", sans-serif';
/** Píxeles del lienzo del suelo por unidad del mundo. */
const TS = 1.45;
const WORLD_W = 1920;
/** Distancia del tirador por punto de fuerza. */
export const PULL = 3.1;
const TONES: Partial<Record<VfxKind, number[]>> = {
  ice: [0x3f9cf0, 0x9fe6ff, 0xffffff, 0x8fa6d8], gravity: [0x3f6bf0, 0x8fd0ff, 0xf2f6ff, 0x7c86c8], holy: [0xffc95e, 0xfff0b0, 0xffffff, 0xd9c8ea],
  fire: [0xff5a1f, 0xffb52e, 0xfffbe0, 0x7a5a6a], none: [0xffb52e, 0xffe98a, 0xfffdf0, 0xa49cba],
};
const toneOf = (v: VfxKind) => TONES[v] ?? TONES.fire!;
/** Colores del borde de los cráteres y de los trozos que saltan, por mapa. */
const LOOK: Record<string, { rim: string; burn: string; chips: number[]; dust: number[]; sky: string }> = {
  cielo: { rim: '#a8674a', burn: '74,38,38', chips: [0x9a5f48, 0x5a3a3e, 0x9fb83a], dust: [0xb98a68, 0xe2c4a0, 0xf6e6cc, 0x8a6a5c], sky: '#4f63c4' },
  volcan: { rim: '#ff8a2a', burn: '120,26,8', chips: [0x4a3634, 0x2c2024, 0xff7a1c], dust: [0x6a5450, 0x9a807a, 0xc8aca0, 0x4a3a3a], sky: '#5a2a3c' },
  hielo: { rim: '#d8f6ff', burn: '24,62,128', chips: [0x8fd4f5, 0x3f7fc4, 0xf2fbff], dust: [0xa8d8f4, 0xd8f2ff, 0xffffff, 0x86b4dc], sky: '#3c74c8' },
};
/** Animaciones pintadas: 24 cuadros de 320×240. */
const FX = ['explosion', 'ss', 'rayo', 'veneno', 'escudo', 'cura'] as const;
type Fx = (typeof FX)[number];
const SHEET: Partial<Record<VfxKind, Fx>> = { fire: 'explosion', smoke: 'explosion', none: 'explosion', poison: 'veneno', electric: 'rayo' };
const hex = (c: number) => '#' + c.toString(16).padStart(6, '0');

/** Combate con el arte pintado: el suelo es el propio dibujo y se recorta con cada explosión. */
export class HdScene extends Phaser.Scene {
  private sim!: BattleSim;
  private views = new Map<string, View>();
  private ground: Phaser.Textures.CanvasTexture | null = null;
  private trailG!: Gfx; private fxG!: Gfx; private aimG!: Gfx; private petalG!: Gfx;
  private shots = new Map<number, { glow: Img; core: Img }>();
  private puffs: Puff[] = []; private chips: Chip[] = [];
  private fanText!: Phaser.GameObjects.Text;
  private petals: Array<{ x: number; y: number; r: number; s: number; d: number; img?: Img }> = [];
  private look = LOOK.cielo;
  private hold = 0; private clock = 0; private dots: Array<{ x: number; y: number }> = []; private dotKey = ''; private land: { x: number; y: number } | null = null;
  private cam = { x: ART.x + ART.w / 2, y: 0, z: 1 };
  private zoomed = 0; private focus: { x: number; y: number } | null = null;

  constructor() { super({ key: 'hd' }); }

  preload(): void {
    const sim = bridge.sim;
    if (!sim) return;
    const own = sim.map.id === 'cielo';
    this.load.image('fondo', hd(own ? 'cielo' : `${sim.map.id}_cielo`)); this.load.image('suelo', hd(own ? 'suelo' : `${sim.map.id}_suelo`));
    if (own) this.load.image('lado', hd('cielo_lado'));
    const names = new Set<string>();
    for (const m of sim.mobiles) {
      const a = HERO_ART[m.config.id]; const r = bridge.riders[m.id];
      const id = m.config.id;
      if (RIG[id]) { names.add(`${id}_tronco`); for (const p of RIG[id]) names.add(`${id}_${p.k}`); } else names.add(`${id}_cuerpo`);
      if (a.gun) names.add(`${m.config.id}_canon`);
      if (a.saddle) { names.add(`piloto_${r}`); names.add(`cara_${r}`); } else names.add(`cara_${m.config.id}`);
    }
    for (const n of names) this.load.image(n, hd(n));
    for (const id of this.worn()) this.load.spritesheet(id, hd(id), { frameWidth: 240, frameHeight: 240 });
    for (const f of FX) this.load.spritesheet(`fx_${f}`, hd(`fx_${f}`), { frameWidth: 320, frameHeight: 240 });
    const amb = sim.map.id === 'volcan' ? 'amb_brasas' : sim.map.id === 'hielo' ? 'amb_nieve' : null;
    if (amb) this.load.spritesheet('mota', hd(amb), { frameWidth: 64, frameHeight: 64 });
  }

  /** Piezas de avatar que aparecen en esta partida. */
  private worn(): string[] {
    return [...new Set(Object.values(bridge.avatars).flatMap((a) => SLOTS.map((s) => a[s.id])).filter((x): x is string => !!x))];
  }

  create(): void {
    if (!bridge.sim) return;
    this.sim = bridge.sim;
    this.look = LOOK[this.sim.map.id] ?? LOOK.cielo;
    this.cameras.main.setBackgroundColor(this.look.sky);
    for (const f of FX) this.anims.create({ key: f, frames: this.anims.generateFrameNumbers(`fx_${f}`, { start: 0, end: 23 }), duration: f === 'ss' ? 1500 : f === 'escudo' || f === 'cura' ? 1300 : 1050 });
    for (const id of this.worn()) this.anims.create({ key: id, frames: this.anims.generateFrameNumbers(id, { start: 0, end: FRAMES - 1 }), duration: id === 'aura_runas' ? 2400 : 1100, repeat: -1 });
    this.add.image(ART.x, ART.y, 'fondo').setOrigin(0).setDisplaySize(ART.w, ART.h).setDepth(0);
    this.sides(ART.x, WORLD_W - ART.x - ART.w);
    const glow = this.textures.createCanvas('luz', 128, 128)!;
    const g = glow.context.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    glow.context.fillStyle = g; glow.context.fillRect(0, 0, 128, 128); glow.refresh();

    this.ground = this.textures.createCanvas('tierra', Math.round(WORLD_W * TS), Math.round(ART.h * TS));
    if (this.ground) {
      const c = this.ground.context; const img = this.textures.get('suelo').getSourceImage() as HTMLImageElement;
      c.imageSmoothingQuality = 'high';
      const w = ART.w * TS; const h = ART.h * TS; const x = ART.x * TS;
      c.drawImage(img, x, 0, w, h);
      // Los costados son el mismo suelo reflejado, igual que en la colisión.
      c.save(); c.scale(-1, 1); c.drawImage(img, -x - 1, 0, w, h); c.drawImage(img, -(x + 2 * w) + 1, 0, w, h); c.restore();
      c.drawImage(img, x, 0, w, h);
      this.ground.refresh();
      this.add.image(0, ART.y, 'tierra').setOrigin(0).setDisplaySize(WORLD_W, ART.h).setDepth(5);
    }
    this.trailG = this.add.graphics().setDepth(20);
    this.aimG = this.add.graphics().setDepth(14);
    this.fxG = this.add.graphics().setDepth(30);
    this.petalG = this.add.graphics().setDepth(33);
    this.fanText = this.label(0, 0, '45', '#ffffff', 19, 4).setOrigin(0.5).setDepth(17).setVisible(false);
    for (const m of this.sim.mobiles) this.addMobile(m);
    const n = bridge.quality === 'low' ? 10 : 34;
    for (let i = 0; i < n; i++) this.petals.push({ x: Math.random() * WORLD_W, y: ART.y + Math.random() * ART.h, r: Math.random() * 6, s: 2 + Math.random() * 3.6, d: 0.5 + Math.random(), img: this.textures.exists('mota') ? this.mote(i) : undefined });
    this.scale.on('resize', () => this.frame(1));
    this.frame(1);
  }

  private mote(i: number): Img {
    const hot = this.sim.map.id === 'volcan';
    return this.add.image(0, 0, 'mota', i % (hot ? 5 : 6)).setDepth(33).setBlendMode(hot ? Phaser.BlendModes.ADD : Phaser.BlendModes.NORMAL);
  }

  private play(f: Fx, x: number, y: number, w: number, depth = 29): void {
    const s = this.add.sprite(x, y, `fx_${f}`).setDisplaySize(w, w * 0.75).setDepth(depth);
    s.play(f); s.once('animationcomplete', () => s.destroy());
  }

  private light(x: number, y: number, size: number, color: number, alpha: number): Img {
    return this.add.image(x, y, 'luz').setScale(size / 64).setTint(color).setAlpha(alpha).setBlendMode(Phaser.BlendModes.ADD);
  }

  private label(x: number, y: number, text: string, color: string, size: number, stroke = 6): Phaser.GameObjects.Text {
    return this.add.text(x, y, text, { fontFamily: FONT, fontStyle: '900', fontSize: `${size * 2}px`, color, stroke: '#14101f', strokeThickness: stroke * 2, padding: { x: 6, y: 4 } }).setScale(0.5);
  }

  /** Cielo de los costados: el borde del dibujo reflejado. */
  private sides(left: number, right: number): void {
    const t = this.textures.get('fondo').getSourceImage() as HTMLImageElement; const k = t.width / ART.w;
    const tex = this.textures.get('fondo');
    tex.add('izq', 0, 0, 0, Math.round(left * k), t.height); tex.add('der', 0, Math.round(t.width - right * k), 0, Math.round(right * k), t.height);
    this.add.image(left + 1, ART.y, 'fondo', 'izq').setOrigin(0, 0).setFlipX(true).setDisplaySize(left, ART.h).setX(0).setDepth(0);
    const r = this.textures.exists('lado') ? this.add.image(0, ART.y, 'lado') : this.add.image(0, ART.y, 'fondo', 'der').setFlipX(true);
    // El costado preparado aparte trae 70 px de solape con fundido.
    const over = this.textures.exists('lado') ? 70 * ART.k : 0;
    r.setOrigin(0, 0).setDisplaySize(right + over + 2, ART.h).setX(ART.x + ART.w - over - 1).setDepth(0);
  }

  private addMobile(m: BattleMobile): void {
    const a = HERO_ART[m.config.id];
    const who = bridge.riders[m.id]; const rig = RIG[m.config.id];
    const body = this.add.image(a.body[0], a.body[1], `${m.config.id}_${rig ? 'tronco' : 'cuerpo'}`).setOrigin(0).setDisplaySize(a.body[2], a.body[3]);
    const [px, py] = a.pivot;
    const gun = a.gun ? this.add.image(px, py, `${m.config.id}_canon`).setOrigin(a.gun[2], a.gun[3]).setDisplaySize(a.gun[0], a.gun[1]) : null;
    const seat = RIDER_ART[who?.[0] === 'h' ? 'h' : 'm'];
    const rider = a.saddle ? this.add.image(a.saddle[0], a.saddle[1], `piloto_${who}`).setOrigin(seat[0], seat[1]).setDisplaySize(RIDER_ART.size, RIDER_ART.size) : null;
    const [cx, cy] = a.core;
    const core = this.light(cx, cy, 44, m.config.colors.glow, 0.5);
    const muzzle = this.light(px, py, 30, 0xffc04a, 0.6);
    const shadow = this.add.ellipse(m.x, m.y + 24, Math.min(250, a.body[2] * 0.8) * scaleOf(m.config.id), 10, 0x140c20, 0.34).setDepth(7);
    const parts = (rig ?? []).map((p) => ({ p, img: this.add.image(p.pivot[0], p.pivot[1], `${m.config.id}_${p.k}`).setOrigin((p.pivot[0] - p.box[0]) / p.box[2], (p.pivot[1] - p.box[1]) / p.box[3]).setDisplaySize(p.box[2], p.box[3]) }));
    const rear = parts.filter((x) => !x.p.front).map((x) => x.img); const near = parts.filter((x) => x.p.front).map((x) => x.img);
    const w = WHEELS[m.config.id]; let wheel: Gfx | null = null;
    if (w) {
      wheel = this.add.graphics().setPosition(w[0], w[1]);
      for (let i = 0; i < 3; i++) { wheel.lineStyle(2.4, 0xffffff, 0.75); wheel.beginPath(); wheel.arc(0, 0, w[2], i * 2.094, i * 2.094 + 0.85); wheel.strokePath(); }
    }
    // Avatar: aura y bandera al fondo, alas a la espalda del piloto, cabeza y mascota delante.
    const worn = bridge.avatars[m.id] ?? {}; const fx: Partial<Record<string, Phaser.GameObjects.Sprite>> = {};
    for (const { id: slot } of SLOTS) {
      const id = worn[slot]; if (!id) continue;
      const s = spotOf(m.config.id, who ?? '', id);
      fx[slot] = this.add.sprite(s.x, s.y, id).setDisplaySize(s.size, s.size).setFlipX(!!s.flip); fx[slot]!.play({ key: id, startFrame: Math.floor(Math.random() * FRAMES) });
    }
    const ok = <T,>(l: Array<T | null | undefined>) => l.filter((x): x is T => !!x);
    const box = this.add.container(m.x, m.y + 24, ok<Phaser.GameObjects.GameObject>(rider
      ? [fx.aura, fx.bandera, ...rear, body, wheel, core, ...near, gun, muzzle, fx.alas, rider, fx.cabeza, fx.mascota]
      : [fx.aura, fx.bandera, fx.alas, ...rear, gun, ...(gun ? [muzzle] : []), body, wheel, core, ...near, ...(gun ? [] : [muzzle]), fx.cabeza, fx.mascota])).setDepth(10);

    const ally = m.team === 0;
    const name = this.label(-35, -11, bridge.names[m.id] ?? a.pilot, '#ffffff', 12.5, 2.4).setOrigin(0, 0.5);
    if (name.displayWidth > 88) name.setScale(0.5 * 88 / name.displayWidth, 0.5);
    const back = this.add.graphics();
    const slab = (g: Gfx, d: number, c: number, al: number) => { g.fillStyle(c, al); g.fillPoints([[-50 - d, -10], [-39, -21 - d], [60 + d, -21 - d], [49 + d, 5 + d], [-44, 5 + d]].map(([x, y]) => new Phaser.Math.Vector2(x, y)), true); };
    slab(back, 2, ally ? 0x4cc4ff : 0xff5a4a, 1); slab(back, 0, ally ? 0x10245e : 0x5a0f18, 0.96);
    const hp = this.add.graphics();
    const plate = this.add.container(m.x, m.y, [back, name, hp]).setDepth(12);
    const mark = this.add.graphics().setDepth(13);
    this.views.set(m.id, { box, body, gun, rider, core, muzzle, shadow, plate, hp, shown: m.hp, mark, recoil: 0, hurt: 0, walk: 0, lastX: m.x, tilt: 0, alive: true, seed: m.x, parts, wheel, step: 0, pet: fx.mascota ? { img: fx.mascota, x: fx.mascota.x, y: fx.mascota.y } : null });
  }

  /** Recorta el cráter en el dibujo, con tierra quemada y borde de tinta. */
  private crater(x: number, y: number, r: number): void {
    if (!this.ground) return;
    const c = this.ground.context;
    const s = TS;
    const cx = x * s; const cy = (y - ART.y) * s; const R = r * s;
    const path = (rad: number) => { c.beginPath(); for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2; const q = rad * (1 + 0.025 * Math.sin(a * 7 + x)); c.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } };
    c.save();
    c.globalCompositeOperation = 'source-atop';
    const g = c.createRadialGradient(cx, cy, R, cx, cy, R + 17 * s);
    g.addColorStop(0, `rgba(${this.look.burn},.95)`); g.addColorStop(0.45, `rgba(${this.look.burn},.55)`); g.addColorStop(1, `rgba(${this.look.burn},0)`);
    c.fillStyle = g; path(R + 17 * s); c.fill();
    c.fillStyle = this.look.rim; path(R + 4 * s); c.fill();
    c.fillStyle = '#1c1420'; path(R + 1.9 * s); c.fill();
    c.globalCompositeOperation = 'destination-out';
    c.fillStyle = '#000'; path(R); c.fill();
    c.restore();
    this.ground.refresh();
  }

  update(_t: number, delta: number): void {
    if (!this.sim) return;
    const dt = Math.min(delta / 1000, 0.1);
    if (!bridge.paused) {
      this.clock += dt;
      if (this.hold > 0) this.hold -= dt; else this.sim.step(dt);
      for (const ev of this.sim.drainEvents()) this.handle(ev);
      this.updateFx(dt);
      this.updatePetals(dt);
    }
    this.syncMobiles(dt);
    this.drawShots();
    this.drawAim();
    this.frame(dt);
  }

  /** Se ve toda la altura del escenario; en pantallas anchas aparecen también los costados. */
  private frame(dt: number): void {
    const cam = this.cameras.main;
    const z = Math.max(cam.width / WORLD_W, cam.height / ART.h);
    const special = this.hold > 0;
    this.zoomed += ((special ? 1 : 0) - this.zoomed) * Math.min(1, dt * 7);
    const zz = z * (1 + this.zoomed * 0.8);
    const hw = cam.width / zz / 2; const hh = cam.height / zz / 2;
    const f = this.focus ?? { x: WORLD_W / 2, y: 0 }; const mid = ART.x + ART.w / 2;
    const cx = Phaser.Math.Clamp(Phaser.Math.Linear(mid, f.x, this.zoomed), hw, WORLD_W - hw);
    const cy = Phaser.Math.Clamp(Phaser.Math.Linear(ART.y + ART.h / 2, f.y - 40, this.zoomed), ART.y + hh, ART.y + ART.h - hh);
    this.cam = { x: cx, y: cy, z: zz };
    cam.setZoom(zz); cam.centerOn(cx, cy);
  }

  private syncMobiles(dt: number): void {
    const active = this.sim.activeMobile();
    const t = this.clock;
    for (const m of this.sim.mobiles) {
      const v = this.views.get(m.id);
      if (!v) continue;
      if (!m.alive) {
        if (v.alive) {
          v.alive = false;
          this.boom(m.x, m.y - 10, 92, 'fire', true);
          for (const o of [v.box, v.shadow, v.plate, v.mark]) o.setVisible(false);
        }
        continue;
      }
      v.recoil = Math.max(0, v.recoil - dt * 3.2); v.hurt = Math.max(0, v.hurt - dt * 1.4);
      const gone = Math.abs(m.x - v.lastX); const moving = gone > 0.05 && m.onGround; v.lastX = m.x;
      v.walk += ((moving ? 1 : 0) - v.walk) * Math.min(1, dt * 9);
      const S = scaleOf(m.config.id);
      // Un paso completo por cada zancada recorrida; al apoyar levanta polvo.
      const before = Math.floor(v.step * 2); if (moving) v.step += gone / (92 * S);
      if (moving && Math.floor(v.step * 2) !== before) for (let i = 0; i < 4; i++) this.puffs.push({ x: m.x - m.facing * (10 + Math.random() * 34), y: m.y + 21, vx: -m.facing * (20 + Math.random() * 50), vy: -14 - Math.random() * 26, r: 2 + Math.random() * 3.2, age: -Math.random() * 0.06, life: 0.4 + Math.random() * 0.3, tone: this.look.dust });
      for (const { p, img } of v.parts) {
        const q = pose(p, v.step, v.walk, t + v.seed, v.recoil);
        img.setPosition(p.pivot[0], p.pivot[1] - q.lift).setRotation(degToRad(q.a));
      }
      if (v.wheel) v.wheel.setRotation(v.step * 2.6 + t * 0.25);
      if (v.pet) v.pet.img.setPosition(v.pet.x + Math.sin(t * 1.3 + v.seed) * 7 - v.walk * 14, v.pet.y + Math.sin(t * 2.1 + v.seed) * 8);
      const l = this.sim.terrain.groundBelow(m.x - 26, m.y - 20); const r = this.sim.terrain.groundBelow(m.x + 26, m.y - 20);
      const want = l !== null && r !== null && m.onGround ? Phaser.Math.Clamp(Math.atan2(r - l, 52), -0.32, 0.32) : 0;
      v.tilt += (want - v.tilt) * Math.min(1, dt * 7);
      const breath = Math.sin(t * 2.6 + v.seed);
      const shake = v.hurt > 0.5 ? Math.sin(t * 85) * 5 * (v.hurt - 0.4) : 0;
      v.box.setPosition(m.x + shake - m.facing * v.recoil * 9, m.y + 24 - Math.abs(Math.sin(v.step * Math.PI * 2)) * 2.6 * v.walk);
      v.box.setScale(S * m.facing * (1 - breath * 0.006), S * (1 + breath * 0.012 - v.recoil * 0.05));
      v.box.setRotation(v.tilt - m.facing * v.recoil * 0.1 + Math.sin(v.step * Math.PI * 2) * 0.022 * v.walk);
      v.shadow.setPosition(m.x, m.y + 25).setRotation(v.tilt).setVisible(m.onGround);
      const rad = degToRad(m.angle);
      const back = v.recoil * 9;
      const art = HERO_ART[m.config.id];
      const [gx, gy] = art.pivot;
      if (v.gun) { v.gun.setRotation(degToRad(art.rest) - rad); v.gun.setPosition(gx - Math.cos(rad) * back, gy + Math.sin(rad) * back); }
      if (v.rider && art.saddle) { v.rider.setPosition(art.saddle[0] - v.recoil * 5, art.saddle[1] + breath * 1.4); v.rider.setRotation(-v.recoil * 0.09 + breath * 0.008); }
      v.muzzle.setPosition(gx + Math.cos(rad) * (art.len - 6), gy - Math.sin(rad) * (art.len - 6)).setAlpha(0.35 + 0.25 * Math.sin(t * 5) + v.recoil * 0.4);
      const ready = m.charge >= (m.config.shots.ss.ss?.charge ?? 3);
      v.core.setAlpha(0.4 + 0.22 * Math.sin(t * (ready ? 9 : 3))).setScale(ready ? 1.25 : 0.7);
      for (const o of [v.body, v.gun, v.rider, ...v.parts.map((x) => x.img)]) if (!o) continue; else if (v.hurt > 0.88) o.setTintFill(0xffffff); else o.clearTint();
      const tall = bridge.avatars[m.id]; const head = m.y + 24 - art.top * S - (tall?.alas || tall?.bandera || tall?.aura || tall?.cabeza ? 24 : 0);
      // Al apuntar, la placa se corre hacia atrás para dejar libre el arco.
      const aside = m === active && this.sim.phase === 'aim' && !m.isBot ? -m.facing * 52 : 0;
      v.plate.x += (m.x + aside - v.plate.x) * Math.min(1, dt * 12); v.plate.y = head - 14;
      v.shown += (m.hp - v.shown) * Math.min(1, dt * 5);
      this.drawHp(v, m);
      v.mark.clear();
      if (m === active && this.sim.phase === 'aim') {
        const y = head - 50 + Math.sin(t * 5) * 3; const c = m.team === 0 ? 0x2aa4ff : 0xff3040;
        const tri = (k: number, col: number) => { v.mark.fillStyle(col, 1); v.mark.fillTriangle(m.x - 11 * k, y - 7 * k, m.x + 11 * k, y - 7 * k, m.x, y + 9 * k); };
        tri(1.4, INK); tri(1.1, 0xffffff); tri(0.72, c);
      }
    }
  }

  private drawHp(v: View, m: BattleMobile): void {
    const w = 82; const x = -36; const y = -4; const h = 6;
    const ratio = Phaser.Math.Clamp(m.hp / m.maxHp, 0, 1); const seen = Phaser.Math.Clamp(v.shown / m.maxHp, 0, 1);
    const g = v.hp; g.clear();
    g.fillStyle(0x080612, 1); g.fillRect(x - 1, y - 1, w + 2, h + 2);
    g.fillStyle(0xffffff, 0.9); g.fillRect(x, y, w * seen, h);
    const c = ratio > 0.5 ? [0x35c4ff, 0xb4f0ff] : ratio > 0.25 ? [0xffa51f, 0xffe08a] : [0xf0282f, 0xff9a8a];
    if (m.team !== 0 && ratio > 0.5) { c[0] = 0xff6a2a; c[1] = 0xffc08a; }
    g.fillStyle(c[0], 1); g.fillRect(x, y, w * ratio, h); g.fillStyle(c[1], 0.9); g.fillRect(x, y, w * ratio, 2);
    g.fillStyle(0x080612, 0.75); for (let i = 1; i < 6; i++) g.fillRect(x + (w * i) / 6 - 0.6, y, 1.2, h);
    if (m.shield > 0) { g.fillStyle(0xe6fbff, 1); g.fillRect(x, y + h + 1, w * Math.min(1, m.shield / 250), 2.4); }
  }

  private drawShots(): void {
    const g = this.trailG; g.clear();
    const seen = new Set<number>();
    for (const p of this.sim.projectiles) {
      seen.add(p.id);
      const r = Math.max(6.5, p.config.size * 1.1);
      let s = this.shots.get(p.id);
      if (!s) { s = { glow: this.light(p.x, p.y, r * 4.6, p.config.color, 0.95).setDepth(21), core: this.light(p.x, p.y, r * 2, 0xffffff, 1).setDepth(23) }; this.shots.set(p.id, s); }
      s.glow.setPosition(p.x, p.y).setAlpha(0.8 + 0.2 * Math.sin(this.clock * 40)); s.core.setPosition(p.x, p.y);
      // Estela de puntos dorados, como en el diseño.
      let last: { x: number; y: number } | null = null;
      p.trail.forEach((q, i) => {
        if (last && Math.hypot(q.x - last.x, q.y - last.y) < 17) return;
        if (Math.hypot(q.x - p.x, q.y - p.y) < r * 3.2) return;
        last = q; const z = 1.8 + 2.2 * (i / p.trail.length);
        g.fillStyle(p.config.color, 0.95); g.fillCircle(q.x, q.y, z + 1.4); g.fillStyle(0xfff6cf, 1); g.fillCircle(q.x, q.y, z * 0.72);
      });
      const a = Math.atan2(p.vy, p.vx); const ca = Math.cos(a); const sa = Math.sin(a);
      const flame = (len: number, w: number, c: number, wob: number) => {
        g.fillStyle(c, 1); const pts: Phaser.Math.Vector2[] = [];
        for (let i = 0; i <= 10; i++) { const b = -Math.PI / 2 + (i / 10) * Math.PI; const u = Math.cos(b) * w; const v = Math.sin(b) * w; pts.push(new Phaser.Math.Vector2(p.x + u * ca - v * sa, p.y + u * sa + v * ca)); }
        for (const [u, v] of [[-len * 0.45, w * 0.72], [-len * (0.75 + wob * 0.2), w * 0.62], [-len * 0.6, w * 0.24], [-len * (1.08 - wob * 0.12), 0], [-len * 0.6, -w * 0.24], [-len * (0.7 - wob * 0.2), -w * 0.66], [-len * 0.45, -w * 0.72]]) pts.push(new Phaser.Math.Vector2(p.x + u * ca - v * sa, p.y + u * sa + v * ca));
        g.fillPoints(pts, true);
      };
      const wob = Math.sin(this.clock * 36 + p.id);
      flame(r * 3.6, r * 1.34, INK, wob); flame(r * 3.2, r * 1.14, p.config.color, wob); flame(r * 2.2, r * 0.82, p.config.trail, -wob);
      g.fillStyle(0xffffff, 1); g.fillCircle(p.x, p.y, r * 0.55);
      // Fuera de cuadro por arriba: una flecha indica por dónde va y a qué altura.
      if (p.y < ART.y - 4) {
        const up = Math.min(1, (ART.y - p.y) / 700); const y = ART.y + 112; const k = 1.25 - up * 0.5;
        g.fillStyle(INK, 1); g.fillTriangle(p.x - 15 * k, y + 10 * k, p.x + 15 * k, y + 10 * k, p.x, y - 15 * k);
        g.fillStyle(p.config.color, 1); g.fillTriangle(p.x - 10 * k, y + 7 * k, p.x + 10 * k, y + 7 * k, p.x, y - 10 * k);
      }
    }
    for (const [id, s] of this.shots) if (!seen.has(id)) { s.glow.destroy(); s.core.destroy(); this.shots.delete(id); }
  }

  /** Arco de ángulo pegado al Mobile, regla de movimiento y tirador. */
  private drawAim(): void {
    const m = this.sim.activeMobile();
    const on = this.sim.phase === 'aim' && !!m && m.alive && !m.isBot;
    const g = this.aimG; g.clear();
    this.fanText.setVisible(on);
    if (!on || !m) return;
    const dir = m.facing; const mount = weaponMount(m); const ox = m.x + mount.x * dir; const oy = m.y + mount.y;
    const at = (deg: number, r: number) => new Phaser.Math.Vector2(ox + dir * Math.cos(degToRad(deg)) * r, oy - Math.sin(degToRad(deg)) * r);
    const band = (a0: number, a1: number, r0: number, r1: number) => { const pts: Phaser.Math.Vector2[] = []; for (let i = 0; i <= 18; i++) pts.push(at(a0 + ((a1 - a0) * i) / 18, r1)); for (let i = 18; i >= 0; i--) pts.push(at(a0 + ((a1 - a0) * i) / 18, r0)); return pts; };
    const { angleMin: lo, angleMax: hi, trueAngle: best } = m.config;
    const R = 92;
    g.fillStyle(0x0c1a52, 0.28); g.fillPoints(band(lo, hi, 0, R), true);
    g.fillStyle(0x3fe06a, 0.5); g.fillPoints(band(best[0], best[1], R - 26, R), true);
    g.lineStyle(5, 0x0a1030, 0.85); g.strokePoints(band(lo, hi, R, R + 0.1), false); g.lineStyle(2.4, 0x7fd8ff, 1); g.strokePoints(band(lo, hi, R, R + 0.1), false);
    for (let d = 10; d <= 80; d += 5) { const big = d % 10 === 0; const p = at(d, R - 2); const q = at(d, R - (big ? 13 : 7)); g.lineStyle(big ? 2 : 1.2, 0xe8f8ff, big ? 1 : 0.75); g.lineBetween(p.x, p.y, q.x, q.y); }
    if (m.prevAngle !== null && m.prevAngle !== undefined) { const p = at(m.prevAngle, R + 9); g.fillStyle(0xb8c4e8, 0.95); g.fillCircle(p.x, p.y, 3.2); }
    const tip = at(m.angle, R + 5); const l = at(m.angle + 3.4, R - 14); const q = at(m.angle - 3.4, R - 14);
    g.lineStyle(5, 0x2a060a, 0.8); g.lineBetween(ox, oy, tip.x, tip.y); g.lineStyle(2.4, 0xff4a3a, 1); g.lineBetween(ox, oy, tip.x, tip.y);
    g.fillStyle(0xff4a3a, 1); g.fillTriangle(tip.x, tip.y, l.x, l.y, q.x, q.y);
    const num = at(m.angle, R + 25); this.fanText.setText(`${Math.round(m.angle)}`).setPosition(num.x, num.y);

    // Hasta dónde puede caminar este turno.
    const reach = Math.max(0, m.moveLeft); const y = m.y + 34;
    g.lineStyle(4.5, 0x2a1204, 0.6); g.lineBetween(m.x - reach, y, m.x + reach, y); g.lineStyle(2, 0xffa53a, 1); g.lineBetween(m.x - reach, y, m.x + reach, y);
    for (let i = -8; i <= 8; i++) { const h = i === 0 ? 7 : Math.abs(i) === 8 ? 6 : 3; const x = m.x + (reach * i) / 8; g.lineBetween(x, y - h, x, y + h); }

    // Tirador: cuanto más lejos del cañón, más fuerza.
    const h = this.handlePoint()!;
    for (let i = 1; i < 5; i++) { const t = i / 5; const x = Phaser.Math.Linear(tip.x, h.x, t); const yy = Phaser.Math.Linear(tip.y, h.y, t); if (Math.hypot(h.x - ox, h.y - oy) > R + 30) { g.fillStyle(0xffffff, 0.35 + 0.35 * t); g.fillCircle(x, yy, 2 + 2.4 * t); } }
    const pulse = 1 + 0.06 * Math.sin(this.clock * 5);
    g.lineStyle(6, 0x0a1030, 0.5); g.strokeCircle(h.x, h.y, 19 * pulse); g.lineStyle(3, 0xffffff, 0.95); g.strokeCircle(h.x, h.y, 19 * pulse);
    g.fillStyle(0xffd23f, 0.9); g.fillCircle(h.x, h.y, 8); g.fillStyle(0xffffff, 1); g.fillCircle(h.x, h.y, 4);

    if (!this.sim.previewEnabled) return;
    const key = `${m.angle}|${m.power}|${m.x}|${m.y}|${dir}|${this.sim.previewShot}|${this.sim.turnIndex}`;
    if (key !== this.dotKey) {
      this.dotKey = key;
      const shot = this.sim.getManualAimGuide(false, true).reference;
      const path = shot?.points ?? [];
      // Puntos a distancia pareja, desde el cañón hasta donde caería sin viento.
      this.dots = []; let left = 30;
      for (let i = 1; i < path.length; i++) {
        const a = path[i - 1]; const b = path[i]; const d = Math.hypot(b.x - a.x, b.y - a.y); let at = left;
        while (at <= d) { this.dots.push({ x: a.x + ((b.x - a.x) * at) / d, y: a.y + ((b.y - a.y) * at) / d }); at += 17; }
        left = at - d;
      }
      this.land = shot && shot.endReason !== 'out' ? shot.impact : null;
    }
    for (const p of this.dots) { g.fillStyle(0x141024, 0.75); g.fillCircle(p.x, p.y, 4.4); g.fillStyle(0xffffff, 1); g.fillCircle(p.x, p.y, 3); }
    if (this.land) {
      const { x, y } = this.land; const r = 11 + Math.sin(this.clock * 6) * 1.2;
      for (const [w, c] of [[5, 0x141024], [2.2, 0xffd23f]] as const) {
        g.lineStyle(w, c, w > 3 ? 0.7 : 1); g.strokeCircle(x, y, r);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) g.lineBetween(x + dx * (r - 4), y + dy * (r - 4), x + dx * (r + 5), y + dy * (r + 5));
      }
    }
  }

  /** Posición del tirador para la fuerza y el ángulo actuales. */
  handlePoint(): { x: number; y: number } | null {
    const m = this.sim?.activeMobile(); if (!m) return null;
    const mount = weaponMount(m); const rad = degToRad(m.angle); const d = 60 + m.power * PULL;
    return { x: m.x + mount.x * m.facing + Math.cos(rad) * d * m.facing, y: m.y + mount.y - Math.sin(rad) * d };
  }

  /** Lleva el tirador a un punto del mundo: cambia dirección, ángulo y fuerza a la vez. */
  aimTo(x: number, y: number): void {
    const m = this.sim?.activeMobile(); if (!m || m.isBot || this.sim.phase !== 'aim') return;
    const mount = weaponMount(m); const side = Math.abs(x - m.x) < 14 ? m.facing : x > m.x ? 1 : -1;
    if (side !== m.facing) this.sim.setFacing(side);
    const dx = (x - m.x - mount.x * side) * side; const dy = m.y + mount.y - y;
    this.sim.setAngle(Math.round((Math.atan2(dy, Math.max(1, dx)) * 180) / Math.PI));
    this.sim.setPower(Math.round(Phaser.Math.Clamp((Math.hypot(dx, dy) - 60) / PULL, 5, 100)));
  }
  /** Unidades del mundo por píxel del lienzo. */
  worldPerPixel(): number { return 1 / this.cam.z; }

  private float(x: number, y: number, text: string, color: string, size: number): void {
    const t = this.label(x, y, text, color, size * 0.72, 3.6).setOrigin(0.5).setDepth(40).setScale(0.2);
    this.tweens.add({ targets: t, scale: 0.5, duration: 190, ease: 'Back.out' });
    this.tweens.add({ targets: t, y: y - 40, duration: 1200, ease: 'Cubic.out' });
    this.tweens.add({ targets: t, alpha: 0, delay: 950, duration: 280, onComplete: () => t.destroy() });
  }

  private handle(ev: BattleEvent): void {
    const name = (id: string) => bridge.names[id] ?? '';
    switch (ev.type) {
      case 'explosion':
        this.boom(ev.x, ev.y, ev.radius, ev.config.vfx, ev.radius > 60);
        if (ev.config.carveRadius > 0) { this.crater(ev.x, ev.y, ev.config.carveRadius); this.dirt(ev.x, ev.y, ev.config.carveRadius); }
        this.cameras.main.shake(200, Math.min(0.012, 0.0015 + ev.radius / 18000));
        break;
      case 'pierce': this.crater(ev.x, ev.y, 16); break;
      case 'hit': {
        const m = this.sim.mobileById(ev.targetId); const v = this.views.get(ev.targetId);
        if (!m || !v) break;
        v.hurt = 1;
        const top = HERO_ART[m.config.id].top * scaleOf(m.config.id);
        if (ev.weak) this.float(m.x, m.y - top - 44, '¡PUNTO DÉBIL!', '#7df0ff', 26);
        this.float(m.x, m.y - top * 0.7, `-${ev.damage}`, ev.crit ? '#ffd23f' : '#ff3b30', ev.crit ? 46 : 38);
        if (ev.crit) this.float(m.x, m.y - top * 0.7 - 30, '¡CRÍTICO!', '#ffd23f', 22);
        pushBattleMessage(`${name(m.id)}|${m.team}|Recibió ${ev.damage} de daño`);
        break;
      }
      case 'heal': { const m = this.sim.mobileById(ev.targetId); if (m) { this.play('cura', m.x, m.y - 24, 240); this.float(m.x, m.y - 80, `+${ev.amount}`, '#7dff8a', 32); this.ring(m.x, m.y - 20, 0x7dff8a); } break; }
      case 'shield': { const m = this.sim.mobileById(ev.targetId); if (m) { this.play('escudo', m.x, m.y - 24, 250); this.float(m.x, m.y - 80, `Escudo +${ev.amount}`, '#8fe3ff', 24); this.ring(m.x, m.y - 20, 0x6fd3ff); } break; }
      case 'item': { const m = this.sim.mobileById(ev.mobileId); if (m) { if (ev.itemId === 'double') this.float(m.x, m.y - 90, '¡Doble tiro!', '#8fc8ff', 24); if (ev.itemId === 'windscreen') this.float(m.x, m.y - 90, 'Viento reducido', '#8fe9ff', 24); } break; }
      case 'shot': {
        const m = this.sim.mobileById(ev.mobileId); const v = this.views.get(ev.mobileId);
        if (!m || !v) break;
        v.recoil = 1;
        const mount = weaponMount(m); const rad = degToRad(ev.angle);
        this.boom(m.x + (mount.x + Math.cos(rad) * mount.length) * m.facing, m.y + mount.y - Math.sin(rad) * mount.length, 15, 'none', false);
        const s = Object.values(m.config.shots).find((q) => q.id === ev.shotId);
        pushBattleMessage(`${name(m.id)}|${m.team}|¡${s?.name ?? 'Disparo'}!`);
        break;
      }
      case 'ss': {
        const m = this.sim.mobileById(ev.mobileId);
        if (m) { this.hold = 1.35; this.focus = { x: m.x, y: m.y }; pushCutIn({ mobileId: m.config.id, pilotId: HERO_ART[m.config.id].saddle ? bridge.riders[m.id] : null, shotName: m.config.shots.ss.name, ally: m.team === 0 }); }
        break;
      }
      case 'fall': { const m = this.sim.mobileById(ev.mobileId); if (m) pushBattleMessage(`${name(m.id)}|${m.team}|¡Cayó al vacío!`); break; }
      default: break;
    }
  }

  private ring(x: number, y: number, color: number): void {
    const l = this.light(x, y, 80, color, 0.9).setDepth(28);
    this.tweens.add({ targets: l, alpha: 0, scale: 2, duration: 520, onComplete: () => l.destroy() });
  }

  private boom(x: number, y: number, radius: number, vfx: VfxKind, loud: boolean): void {
    const tone = toneOf(vfx);
    const big = radius > 90;
    const sheet = big ? (vfx === 'poison' ? 'veneno' : vfx === 'electric' ? 'rayo' : 'ss') : SHEET[vfx];
    // Las explosiones grandes usan la animación pintada; las pequeñas, nubes dibujadas al vuelo.
    if (sheet && radius >= 32) {
      this.play(sheet, x, y - (sheet === 'ss' ? radius * 0.35 : 0), radius * (sheet === 'ss' ? 4.4 : 5));
      const l = this.light(x, y, radius * 2.6, tone[0], 0.9).setDepth(28);
      this.tweens.add({ targets: l, alpha: 0, duration: 420, onComplete: () => l.destroy() });
      if (loud) this.float(x, y - radius * 1.25, big ? '¡KABOOM!' : '¡BOOM!', hex(tone[1]), big ? 50 : 32);
      return;
    }
    const n = Math.round((radius < 20 ? 5 : 10 + radius / 7) * (bridge.quality === 'low' ? 0.5 : 1));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.5; const sp = radius * (1.1 + Math.random() * 1.9);
      this.puffs.push({ x: x + Math.cos(a) * radius * 0.14, y: y + Math.sin(a) * radius * 0.14, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - radius * 0.5, r: radius * (0.18 + Math.random() * 0.17), age: -Math.random() * 0.05, life: 0.55 + Math.random() * 0.5, tone });
    }
    if (this.puffs.length > 170) this.puffs.splice(0, this.puffs.length - 170);
    for (const [size, color, ms] of [[radius * 3.2, tone[0], 460], [radius * 1.7, 0xffffff, 230]] as const) {
      const l = this.light(x, y, size, color, 1).setDepth(size > radius * 2 ? 28 : 32);
      this.tweens.add({ targets: l, alpha: 0, scale: l.scale * 1.3, duration: ms, ease: 'Quad.out', onComplete: () => l.destroy() });
    }
    if (loud) this.float(x, y - radius * 0.9, big ? '¡KABOOM!' : '¡BOOM!', hex(tone[1]), big ? 50 : 32);
  }

  private dirt(x: number, y: number, r: number): void {
    for (let i = 0; i < 16; i++) {
      const a = -Math.PI * (0.1 + Math.random() * 0.8); const sp = 190 + Math.random() * 300;
      this.chips.push({ x: x + (Math.random() - 0.5) * r, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, rot: Math.random() * 6, spin: (Math.random() - 0.5) * 16, size: 2.5 + Math.random() * 4.5, age: 0, life: 0.8 + Math.random() * 0.5, color: this.look.chips[i % 3] });
    }
  }

  private poly(g: Gfx, x: number, y: number, a: number, k: number, pts: number[][]): void {
    const c = Math.cos(a) * k; const s = Math.sin(a) * k;
    g.fillPoints(pts.map(([px, py]) => new Phaser.Math.Vector2(x + px * c - py * s, y + px * s + py * c)), true);
  }

  private updateFx(dt: number): void {
    const g = this.fxG; g.clear();
    const live: Array<{ p: Puff; r: number; t: number }> = [];
    for (const p of this.puffs) {
      p.age += dt; if (p.age < 0 || p.age >= p.life) continue;
      const t = p.age / p.life; const drag = Math.exp(-dt * 5.2);
      p.vx *= drag; p.vy = p.vy * drag - 30 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      live.push({ p, t, r: p.r * Math.min(1, 0.45 + t * 5) * (t > 0.55 ? 1 - ((t - 0.55) / 0.45) ** 2 : 1) });
    }
    g.fillStyle(INK, 1); for (const { p, r } of live) if (r > 1) g.fillCircle(p.x, p.y, r + 2.4);
    for (const { p, r, t } of live) { g.fillStyle(t < 0.45 ? p.tone[0] : p.tone[3], 1); g.fillCircle(p.x, p.y, r); }
    for (const { p, r, t } of live) { g.fillStyle(t < 0.45 ? p.tone[1] : 0xd6cfe6, 1); g.fillCircle(p.x - r * 0.16, p.y - r * 0.22, r * 0.68); }
    for (const { p, r, t } of live) if (t < 0.3) { g.fillStyle(p.tone[2], 1); g.fillCircle(p.x - r * 0.14, p.y - r * 0.18, r * 0.42); }
    this.puffs = this.puffs.filter((p) => p.age < p.life);
    const rock = [[-1, -0.5], [0.2, -1], [1, -0.1], [0.5, 0.9], [-0.7, 0.8]];
    for (const c of this.chips) {
      c.age += dt; c.vy += 1150 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.rot += c.spin * dt;
      const k = c.size * Math.min(1, (c.life - c.age) * 5); if (k <= 0) continue;
      g.fillStyle(INK, 1); this.poly(g, c.x, c.y, c.rot, k + 2, rock); g.fillStyle(c.color, 1); this.poly(g, c.x, c.y, c.rot, k, rock);
    }
    this.chips = this.chips.filter((c) => c.age < c.life);
  }

  /** Los pétalos se mueven con el viento real del turno. */
  private updatePetals(dt: number): void {
    const w = this.sim.wind; const rad = degToRad(w.dir); const g = this.petalG; g.clear(); const hot = this.sim.map.id === 'volcan';
    const wx = Math.cos(rad) * w.strength * 17; const wy = -Math.sin(rad) * w.strength * 17;
    for (const p of this.petals) {
      p.r += dt * 2 * p.d; p.x += (wx + 14 + Math.sin(this.clock + p.r) * 14) * p.d * dt; p.y += (wy + (hot ? -58 : p.img ? 46 : 24)) * p.d * dt;
      if (p.x < -20) p.x += WORLD_W + 40; else if (p.x > WORLD_W + 20) p.x -= WORLD_W + 40;
      if (p.y < ART.y - 20) p.y += ART.h + 40; else if (p.y > ART.y + ART.h + 20) p.y -= ART.h + 40;
      if (p.img) { p.img.setPosition(p.x, p.y).setRotation(p.r * 0.5).setScale((hot ? 0.05 : 0.07) * p.s).setAlpha(hot ? 0.6 + 0.4 * Math.sin(p.r * 3) : 0.95); continue; }
      g.fillStyle(p.d > 1 ? 0xff9fd4 : 0xffd0ea, 0.92);
      this.poly(g, p.x, p.y, p.r, p.s * p.d, [[-1.3, 0], [-0.2, -0.75 * Math.abs(Math.cos(p.r))], [1.1, -0.25], [0.8, 0], [1.1, 0.3], [-0.2, 0.75]]);
    }
  }
}
