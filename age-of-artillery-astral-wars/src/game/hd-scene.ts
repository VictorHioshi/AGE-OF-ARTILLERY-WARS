import Phaser from 'phaser';
import type { BattleEvent, BattleMobile, VfxKind } from './types';
import type { BattleSim } from './combat/battle';
import { bridge } from './bridge';
import { ART } from './data/heroes';
import { HERO_ART, RIDER_ART } from './data/hero-art';
import { hd } from './hd-art';
import { degToRad } from './math';
import { weaponMount } from './combat/projectile-utils';
import { pushBattleMessage, pushCutIn } from '../app/bus';

type Img = Phaser.GameObjects.Image;
type Gfx = Phaser.GameObjects.Graphics;
interface View {
  box: Phaser.GameObjects.Container; body: Img; gun: Img | null; rider: Img | null; core: Img; muzzle: Img; shadow: Phaser.GameObjects.Ellipse;
  plate: Phaser.GameObjects.Container; hp: Gfx; shown: number; mark: Gfx; recoil: number; hurt: number; walk: number; lastX: number; tilt: number; alive: boolean; seed: number;
}
interface Puff { x: number; y: number; vx: number; vy: number; r: number; age: number; life: number; tone: number[] }
interface Chip { x: number; y: number; vx: number; vy: number; rot: number; spin: number; size: number; age: number; life: number; color: number }

const INK = 0x1c1626;
const FONT = 'Nunito, "Trebuchet MS", sans-serif';
const TERRAIN_SCALE = 1.25;
const TONES: Partial<Record<VfxKind, number[]>> = {
  ice: [0x3f9cf0, 0x9fe6ff, 0xffffff, 0x8fa6d8], gravity: [0x3f6bf0, 0x8fd0ff, 0xf2f6ff, 0x7c86c8], holy: [0xffc95e, 0xfff0b0, 0xffffff, 0xd9c8ea],
  fire: [0xff5a1f, 0xffb52e, 0xfffbe0, 0x7a5a6a], none: [0xffb52e, 0xffe98a, 0xfffdf0, 0xa49cba],
};
const toneOf = (v: VfxKind) => TONES[v] ?? TONES.fire!;
/** Colores del borde de los cráteres y de los trozos que saltan, por mapa. */
const LOOK: Record<string, { rim: string; burn: string; chips: number[]; sky: string }> = {
  cielo: { rim: '#a8674a', burn: '74,38,38', chips: [0x9a5f48, 0x5a3a3e, 0x9fb83a], sky: '#4f63c4' },
  volcan: { rim: '#ff8a2a', burn: '120,26,8', chips: [0x4a3634, 0x2c2024, 0xff7a1c], sky: '#5a2a3c' },
  hielo: { rim: '#d8f6ff', burn: '24,62,128', chips: [0x8fd4f5, 0x3f7fc4, 0xf2fbff], sky: '#3c74c8' },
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
  private trailG!: Gfx; private fxG!: Gfx; private aimG!: Gfx; private petalG!: Gfx; private fan!: Phaser.GameObjects.Container; private fanG!: Gfx;
  private fanPower!: Phaser.GameObjects.Text; private fanAngle!: Phaser.GameObjects.Text;
  private shots = new Map<number, { glow: Img; core: Img }>();
  private puffs: Puff[] = []; private chips: Chip[] = [];
  private petals: Array<{ x: number; y: number; r: number; s: number; d: number; img?: Img }> = [];
  private look = LOOK.cielo;
  private hold = 0; private clock = 0; private dots: Array<{ x: number; y: number }> = []; private dotKey = '';
  private cam = { x: ART.x + ART.w / 2, y: 0, z: 1 };
  private zoomed = 0; private focus: { x: number; y: number } | null = null;

  constructor() { super({ key: 'hd' }); }

  preload(): void {
    const sim = bridge.sim;
    if (!sim) return;
    const own = sim.map.id === 'cielo';
    this.load.image('fondo', hd(own ? 'cielo' : `${sim.map.id}_cielo`)); this.load.image('suelo', hd(own ? 'suelo' : `${sim.map.id}_suelo`));
    const names = new Set(['placa']);
    for (const m of sim.mobiles) {
      const a = HERO_ART[m.config.id]; const r = bridge.riders[m.id];
      names.add(`${m.config.id}_cuerpo`); if (a.gun) names.add(`${m.config.id}_canon`);
      if (a.saddle) { names.add(`piloto_${r}`); names.add(`cara_${r}`); } else names.add(`cara_${m.config.id}`);
    }
    for (const n of names) this.load.image(n, hd(n));
    for (const f of FX) this.load.spritesheet(`fx_${f}`, hd(`fx_${f}`), { frameWidth: 320, frameHeight: 240 });
    const amb = sim.map.id === 'volcan' ? 'amb_brasas' : sim.map.id === 'hielo' ? 'amb_nieve' : null;
    if (amb) this.load.spritesheet('mota', hd(amb), { frameWidth: 64, frameHeight: 64 });
  }

  create(): void {
    if (!bridge.sim) return;
    this.sim = bridge.sim;
    this.look = LOOK[this.sim.map.id] ?? LOOK.cielo;
    this.cameras.main.setBackgroundColor(this.look.sky);
    for (const f of FX) this.anims.create({ key: f, frames: this.anims.generateFrameNumbers(`fx_${f}`, { start: 0, end: 23 }), duration: f === 'ss' ? 1500 : f === 'escudo' || f === 'cura' ? 1300 : 1050 });
    this.add.image(ART.x, ART.y, 'fondo').setOrigin(0).setDisplaySize(ART.w, ART.h).setDepth(0);
    const glow = this.textures.createCanvas('luz', 128, 128)!;
    const g = glow.context.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    glow.context.fillStyle = g; glow.context.fillRect(0, 0, 128, 128); glow.refresh();

    this.ground = this.textures.createCanvas('tierra', ART.iw * TERRAIN_SCALE, Math.round(ART.ih * TERRAIN_SCALE));
    if (this.ground) {
      const c = this.ground.context;
      c.imageSmoothingQuality = 'high';
      c.drawImage(this.textures.get('suelo').getSourceImage() as HTMLImageElement, 0, 0, c.canvas.width, c.canvas.height);
      this.ground.refresh();
      this.add.image(ART.x, ART.y, 'tierra').setOrigin(0).setDisplaySize(ART.w, ART.h).setDepth(5);
    }
    this.trailG = this.add.graphics().setDepth(20);
    this.aimG = this.add.graphics().setDepth(14);
    this.fxG = this.add.graphics().setDepth(30);
    this.petalG = this.add.graphics().setDepth(33);
    this.makeFan();
    for (const m of this.sim.mobiles) this.addMobile(m);
    const n = bridge.quality === 'low' ? 10 : 34;
    for (let i = 0; i < n; i++) this.petals.push({ x: ART.x + Math.random() * ART.w, y: ART.y + Math.random() * ART.h, r: Math.random() * 6, s: 3 + Math.random() * 5, d: 0.5 + Math.random(), img: this.textures.exists('mota') ? this.mote(i) : undefined });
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

  /** Abanico de fuerza y ángulo junto al Mobile activo. */
  private makeFan(): void {
    this.fanG = this.add.graphics();
    const t = (y: number, s: string, c: string, z: number) => this.label(12, y, s, c, z, 0);
    this.fanPower = t(-92, '62', '#ffbe1a', 27); this.fanAngle = t(-42, '60°', '#ffffff', 21);
    this.fan = this.add.container(0, 0, [this.fanG, t(-108, 'POWER', '#ffffff', 13), this.fanPower, t(-58, 'ANGLE', '#ffffff', 13), this.fanAngle]).setDepth(16).setVisible(false);
  }

  private addMobile(m: BattleMobile): void {
    const a = HERO_ART[m.config.id];
    const k = ART.k;
    const who = bridge.riders[m.id];
    const body = this.add.image(a.body[0], a.body[1], `${m.config.id}_cuerpo`).setOrigin(0).setDisplaySize(a.body[2], a.body[3]);
    const [px, py] = a.pivot;
    const gun = a.gun ? this.add.image(px, py, `${m.config.id}_canon`).setOrigin(a.gun[2], a.gun[3]).setDisplaySize(a.gun[0], a.gun[1]) : null;
    const seat = RIDER_ART[who?.[0] === 'h' ? 'h' : 'm'];
    const rider = a.saddle ? this.add.image(a.saddle[0], a.saddle[1], `piloto_${who}`).setOrigin(seat[0], seat[1]).setDisplaySize(RIDER_ART.size, RIDER_ART.size) : null;
    const [cx, cy] = a.core;
    const core = this.light(cx, cy, 44, m.config.colors.glow, 0.5);
    const muzzle = this.light(px, py, 30, 0xffc04a, 0.6);
    const shadow = this.add.ellipse(m.x, m.y + 24, Math.min(250, a.body[2] * 0.8), 18, 0x140c20, 0.34).setDepth(7);
    const box = this.add.container(m.x, m.y + 24, (rider ? [body, core, gun!, muzzle, rider] : gun ? [gun, muzzle, body, core] : [body, core, muzzle])).setDepth(10);

    const ally = m.team === 0;
    const pw = 232 * k; const ph = 62 * k;
    const face = this.add.image(-pw / 2 + 31 * k, ph / 2 + 1, `cara_${a.saddle ? who : m.config.id}`).setDisplaySize(49 * k, 47 * k);
    const name = this.label(-pw / 2 + 66 * k, 6 * k, bridge.names[m.id] ?? a.pilot, ally ? '#35b4ff' : '#ff4048', 20, 2);
    if (name.displayWidth > 138) name.setScale(0.5 * 138 / name.displayWidth, 0.5);
    const hp = this.add.graphics();
    const plate = this.add.container(m.x, m.y + 30, [this.add.image(0, 0, 'placa').setOrigin(0.5, 0).setDisplaySize(pw, ph), face, name, hp]).setDepth(12);
    const mark = this.add.graphics().setDepth(13);
    this.views.set(m.id, { box, body, gun, rider, core, muzzle, shadow, plate, hp, shown: m.hp, mark, recoil: 0, hurt: 0, walk: 0, lastX: m.x, tilt: 0, alive: true, seed: m.x });
  }

  /** Recorta el cráter en el dibujo, con tierra quemada y borde de tinta. */
  private crater(x: number, y: number, r: number): void {
    if (!this.ground) return;
    const c = this.ground.context;
    const s = TERRAIN_SCALE / ART.k;
    const cx = (x - ART.x) * s; const cy = (y - ART.y) * s; const R = r * s;
    const path = (rad: number) => { c.beginPath(); for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2; const q = rad * (1 + 0.025 * Math.sin(a * 7 + x)); c.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } };
    c.save();
    c.globalCompositeOperation = 'source-atop';
    const g = c.createRadialGradient(cx, cy, R, cx, cy, R + 26 * s);
    g.addColorStop(0, `rgba(${this.look.burn},.95)`); g.addColorStop(0.45, `rgba(${this.look.burn},.55)`); g.addColorStop(1, `rgba(${this.look.burn},0)`);
    c.fillStyle = g; path(R + 26 * s); c.fill();
    c.fillStyle = this.look.rim; path(R + 6 * s); c.fill();
    c.fillStyle = '#1c1420'; path(R + 2.6 * s); c.fill();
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

  private frame(dt: number): void {
    const cam = this.cameras.main;
    const z = Math.max(cam.width / ART.w, cam.height / ART.h);
    const vh = cam.height / z;
    // En pantallas anchas se recorta más cielo que suelo.
    const y = ART.y + (ART.h - vh) * 0.62 + vh / 2;
    this.zoomed += ((this.hold > 0 ? 1 : 0) - this.zoomed) * Math.min(1, dt * 7);
    const zz = z * (1 + this.zoomed * 0.32);
    let cx = ART.x + ART.w / 2; let cy = y;
    if (this.focus && this.zoomed > 0.01) {
      const hw = cam.width / zz / 2; const hh = cam.height / zz / 2;
      cx = Phaser.Math.Clamp(Phaser.Math.Linear(cx, this.focus.x, this.zoomed), ART.x + hw, ART.x + ART.w - hw);
      cy = Phaser.Math.Clamp(Phaser.Math.Linear(cy, this.focus.y - 70, this.zoomed), ART.y + hh, ART.y + ART.h - hh);
    }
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
          this.boom(m.x, m.y - 20, 130, 'fire', true);
          for (const o of [v.box, v.shadow, v.plate, v.mark]) o.setVisible(false);
        }
        continue;
      }
      v.recoil = Math.max(0, v.recoil - dt * 3.2); v.hurt = Math.max(0, v.hurt - dt * 1.4);
      const moving = Math.abs(m.x - v.lastX) > 0.05 && m.onGround; v.lastX = m.x;
      v.walk += ((moving ? 1 : 0) - v.walk) * Math.min(1, dt * 9);
      const l = this.sim.terrain.groundBelow(m.x - 44, m.y - 30); const r = this.sim.terrain.groundBelow(m.x + 44, m.y - 30);
      const want = l !== null && r !== null && m.onGround ? Phaser.Math.Clamp(Math.atan2(r - l, 88), -0.24, 0.24) : 0;
      v.tilt += (want - v.tilt) * Math.min(1, dt * 7);
      const breath = Math.sin(t * 2.6 + v.seed);
      const shake = v.hurt > 0.5 ? Math.sin(t * 85) * 7 * (v.hurt - 0.4) : 0;
      v.box.setPosition(m.x + shake - m.facing * v.recoil * 14, m.y + 24 - Math.abs(Math.sin(t * 11)) * 7 * v.walk);
      v.box.setScale(m.facing * (1 - breath * 0.006), 1 + breath * 0.012 - v.recoil * 0.05);
      v.box.setRotation(v.tilt - m.facing * v.recoil * 0.1 + Math.sin(t * 11) * 0.03 * v.walk);
      v.shadow.setPosition(m.x, m.y + 25).setRotation(v.tilt).setVisible(m.onGround);
      const rad = degToRad(m.angle);
      const mount = weaponMount(m);
      const back = v.recoil * 9;
      const art = HERO_ART[m.config.id];
      if (v.gun) { v.gun.setRotation(degToRad(art.rest) - rad); v.gun.setPosition(mount.x - Math.cos(rad) * back, mount.y - 24 + Math.sin(rad) * back); }
      if (v.rider && art.saddle) { v.rider.setPosition(art.saddle[0] - v.recoil * 5, art.saddle[1] + breath * 1.4); v.rider.setRotation(-v.recoil * 0.09 + breath * 0.008); }
      v.muzzle.setPosition(mount.x + Math.cos(rad) * (mount.length - 6), mount.y - 24 - Math.sin(rad) * (mount.length - 6)).setAlpha(0.35 + 0.25 * Math.sin(t * 5) + v.recoil * 0.4);
      const ready = m.charge >= (m.config.shots.ss.ss?.charge ?? 3);
      v.core.setAlpha(0.4 + 0.22 * Math.sin(t * (ready ? 9 : 3))).setScale(ready ? 1.25 : 0.7);
      for (const o of [v.body, v.gun, v.rider]) if (!o) continue; else if (v.hurt > 0.88) o.setTintFill(0xffffff); else o.clearTint();
      v.plate.setPosition(Phaser.Math.Clamp(m.x, ART.x + 105, ART.x + ART.w - 105), m.y + 31);
      v.shown += (m.hp - v.shown) * Math.min(1, dt * 5);
      this.drawHp(v, m);
      v.mark.clear();
      if (m === active && this.sim.phase === 'aim') {
        const y = m.y + 24 - art.top - 20 + Math.sin(t * 5) * 5; const c = m.team === 0 ? 0x1e8fff : 0xff1f38;
        const tri = (s: number, col: number, dy = 0) => { v.mark.fillStyle(col, 1); v.mark.fillTriangle(m.x - 19 * s, y - 13 * s + dy, m.x + 19 * s, y - 13 * s + dy, m.x, y + 15 * s + dy); };
        tri(1.22, 0xffffff); tri(1.06, INK); tri(0.74, 0xffffff, -0.6); tri(0.54, c, -1);
      }
    }
  }

  private drawHp(v: View, m: BattleMobile): void {
    const k = ART.k; const w = 157 * k; const x = -116 * k + 66 * k; const y = 41.5 * k; const h = 12 * k;
    const ratio = Phaser.Math.Clamp(m.hp / m.maxHp, 0, 1);
    const g = v.hp; g.clear();
    g.fillStyle(0x0c0a14, 1); g.fillRoundedRect(x, y, w, h, 3);
    g.fillStyle(0xffffff, 0.85); g.fillRect(x + 1, y + 1, (w - 2) * Phaser.Math.Clamp(v.shown / m.maxHp, 0, 1), h - 2);
    const c = ratio > 0.5 ? [0x3fe03a, 0xa2ff8a] : ratio > 0.25 ? [0xffb01f, 0xffe08a] : [0xf0282f, 0xff9a8a];
    g.fillStyle(c[0], 1); g.fillRect(x + 1, y + 1, (w - 2) * ratio, h - 2);
    g.fillStyle(c[1], 0.85); g.fillRect(x + 1, y + 1, (w - 2) * ratio, 2.6);
    if (m.shield > 0) { g.fillStyle(0x66d2ff, 1); g.fillRect(x + 1, y + h - 3, (w - 2) * Math.min(1, m.shield / 250), 3); }
  }

  private drawShots(): void {
    const g = this.trailG; g.clear();
    const seen = new Set<number>();
    for (const p of this.sim.projectiles) {
      seen.add(p.id);
      const r = Math.max(9, p.config.size * 1.15);
      let s = this.shots.get(p.id);
      if (!s) { s = { glow: this.light(p.x, p.y, r * 4.6, p.config.color, 0.95).setDepth(21), core: this.light(p.x, p.y, r * 2, 0xffffff, 1).setDepth(23) }; this.shots.set(p.id, s); }
      s.glow.setPosition(p.x, p.y).setAlpha(0.8 + 0.2 * Math.sin(this.clock * 40)); s.core.setPosition(p.x, p.y);
      // Estela de puntos dorados, como en el diseño.
      let last: { x: number; y: number } | null = null;
      p.trail.forEach((q, i) => {
        if (last && Math.hypot(q.x - last.x, q.y - last.y) < 20) return;
        if (Math.hypot(q.x - p.x, q.y - p.y) < r * 3.2) return;
        last = q; const z = 3 + 3.4 * (i / p.trail.length);
        g.fillStyle(p.config.color, 0.95); g.fillCircle(q.x, q.y, z + 2); g.fillStyle(0xfff6cf, 1); g.fillCircle(q.x, q.y, z * 0.72);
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
    }
    for (const [id, s] of this.shots) if (!seen.has(id)) { s.glow.destroy(); s.core.destroy(); this.shots.delete(id); }
  }

  private drawAim(): void {
    const m = this.sim.activeMobile();
    const on = this.sim.phase === 'aim' && !!m && m.alive && !m.isBot;
    this.aimG.clear();
    this.fan.setVisible(on);
    if (!on || !m) return;
    const dir = m.facing;
    // El abanico se dibuja hacia el frente; el texto nunca se refleja.
    this.fan.setPosition(m.x + dir * (HERO_ART[m.config.id].body[0] + HERO_ART[m.config.id].body[2] + 8) - (dir < 0 ? 92 : 0), m.y - 84);
    const g = this.fanG; g.clear();
    const R = 128; const a0 = -Math.PI / 2; const a1 = -0.42;
    const ox = dir < 0 ? 92 : 0;
    const P = (r: number, a: number) => new Phaser.Math.Vector2(ox + dir * Math.cos(a) * r, Math.sin(a) * r);
    const slice = (r0: number, r1: number, b0: number, b1: number) => { const pts: Phaser.Math.Vector2[] = []; for (let i = 0; i <= 14; i++) pts.push(P(r1, b0 + ((b1 - b0) * i) / 14)); for (let i = 14; i >= 0; i--) pts.push(P(r0, b0 + ((b1 - b0) * i) / 14)); return pts; };
    g.fillStyle(0x1b2350, 0.86); g.fillPoints(slice(0, R, a0, a1), true);
    const colors = [0x5bea6a, 0xffe22a, 0xffa51c, 0xf0202f];
    for (let i = 0; i < 4; i++) {
      const r0 = 74 + i * 12; const lit = m.power > i * 25;
      g.fillStyle(lit ? colors[i] : 0x33407c, lit ? 1 : 0.9); g.fillPoints(slice(r0, r0 + 11, -0.92, a1 - 0.03), true);
    }
    g.lineStyle(3.4, 0xffffff, 1); g.strokePoints(slice(0, R, a0, a1), true, true);
    this.fanPower.setText(`${Math.round(m.power)}`); this.fanAngle.setText(`${Math.round(m.angle)}°`);

    if (!this.sim.previewEnabled) return;
    const key = `${m.angle}|${m.power}|${m.x}|${m.y}|${dir}|${this.sim.previewShot}|${this.sim.turnIndex}`;
    if (key !== this.dotKey) {
      this.dotKey = key;
      const all = this.sim.getManualAimGuide(false).reference?.points ?? [];
      this.dots = []; let last: { x: number; y: number } | null = null;
      for (const p of all) { if (last && Math.hypot(p.x - last.x, p.y - last.y) < 24) continue; this.dots.push(p); last = p; }
      // Solo el comienzo del arco: acertar sigue dependiendo del jugador.
      this.dots = this.dots.slice(3, 3 + Math.ceil(this.dots.length * 0.42));
    }
    this.dots.forEach((p, i) => {
      const s = 4.6 * (1 - (i / this.dots.length) * 0.45); const alpha = 1 - (i / this.dots.length) * 0.6;
      this.aimG.fillStyle(0xff9a14, alpha); this.aimG.fillCircle(p.x, p.y, s + 2.2); this.aimG.fillStyle(0xfff3c4, alpha); this.aimG.fillCircle(p.x, p.y, s);
    });
  }

  private float(x: number, y: number, text: string, color: string, size: number): void {
    const t = this.label(x, y, text, color, size, 5).setOrigin(0.5).setDepth(40).setScale(0.2);
    this.tweens.add({ targets: t, scale: 0.5, duration: 190, ease: 'Back.out' });
    this.tweens.add({ targets: t, y: y - 58, duration: 1200, ease: 'Cubic.out' });
    this.tweens.add({ targets: t, alpha: 0, delay: 950, duration: 280, onComplete: () => t.destroy() });
  }

  private handle(ev: BattleEvent): void {
    const name = (id: string) => bridge.names[id] ?? '';
    switch (ev.type) {
      case 'explosion':
        this.boom(ev.x, ev.y, ev.radius, ev.config.vfx, ev.radius > 90);
        if (ev.config.carveRadius > 0) { this.crater(ev.x, ev.y, ev.config.carveRadius); this.dirt(ev.x, ev.y, ev.config.carveRadius); }
        this.cameras.main.shake(200, Math.min(0.012, 0.002 + ev.radius / 24000));
        break;
      case 'pierce': this.crater(ev.x, ev.y, 16); break;
      case 'hit': {
        const m = this.sim.mobileById(ev.targetId); const v = this.views.get(ev.targetId);
        if (!m || !v) break;
        v.hurt = 1;
        const top = HERO_ART[m.config.id].top;
        if (ev.weak) this.float(m.x, m.y - top - 26, '¡PUNTO DÉBIL!', '#7df0ff', 26);
        this.float(m.x, m.y - Math.min(190, top - 20), `-${ev.damage}`, ev.crit ? '#ffd23f' : '#ff3b30', ev.crit ? 46 : 38);
        if (ev.crit) this.float(m.x, m.y - 196, '¡CRÍTICO!', '#ffd23f', 22);
        pushBattleMessage(`${name(m.id)}|${m.team}|Recibió ${ev.damage} de daño`);
        break;
      }
      case 'heal': { const m = this.sim.mobileById(ev.targetId); if (m) { this.play('cura', m.x, m.y - 50, 420); this.float(m.x, m.y - 130, `+${ev.amount}`, '#7dff8a', 32); this.ring(m.x, m.y - 40, 0x7dff8a); } break; }
      case 'shield': { const m = this.sim.mobileById(ev.targetId); if (m) { this.play('escudo', m.x, m.y - 50, 430); this.float(m.x, m.y - 130, `Escudo +${ev.amount}`, '#8fe3ff', 24); this.ring(m.x, m.y - 40, 0x6fd3ff); } break; }
      case 'item': { const m = this.sim.mobileById(ev.mobileId); if (m) { if (ev.itemId === 'double') this.float(m.x, m.y - 150, '¡Doble tiro!', '#8fc8ff', 24); if (ev.itemId === 'windscreen') this.float(m.x, m.y - 150, 'Viento reducido', '#8fe9ff', 24); } break; }
      case 'shot': {
        const m = this.sim.mobileById(ev.mobileId); const v = this.views.get(ev.mobileId);
        if (!m || !v) break;
        v.recoil = 1;
        const mount = weaponMount(m); const rad = degToRad(ev.angle);
        this.boom(m.x + (mount.x + Math.cos(rad) * mount.length) * m.facing, m.y + mount.y - Math.sin(rad) * mount.length, 24, 'none', false);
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
    const l = this.light(x, y, 150, color, 0.9).setDepth(28);
    this.tweens.add({ targets: l, alpha: 0, scale: 3.6, duration: 520, onComplete: () => l.destroy() });
  }

  private boom(x: number, y: number, radius: number, vfx: VfxKind, loud: boolean): void {
    const tone = toneOf(vfx);
    const sheet = radius > 140 ? (vfx === 'poison' ? 'veneno' : vfx === 'electric' ? 'rayo' : 'ss') : SHEET[vfx];
    // Las explosiones grandes usan la animación pintada; las pequeñas, nubes dibujadas al vuelo.
    if (sheet && radius >= 50) {
      this.play(sheet, x, y - (sheet === 'ss' ? radius * 0.35 : 0), radius * (sheet === 'ss' ? 4.4 : 5));
      const l = this.light(x, y, radius * 2.6, tone[0], 0.9).setDepth(28);
      this.tweens.add({ targets: l, alpha: 0, duration: 420, onComplete: () => l.destroy() });
      if (loud) this.float(x, y - radius * 1.25, radius > 140 ? '¡KABOOM!' : '¡BOOM!', hex(tone[1]), radius > 140 ? 52 : 34);
      return;
    }
    const n = Math.round((radius < 30 ? 5 : 10 + radius / 9) * (bridge.quality === 'low' ? 0.5 : 1));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.5; const sp = radius * (1.1 + Math.random() * 1.9);
      this.puffs.push({ x: x + Math.cos(a) * radius * 0.14, y: y + Math.sin(a) * radius * 0.14, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - radius * 0.5, r: radius * (0.18 + Math.random() * 0.17), age: -Math.random() * 0.05, life: 0.55 + Math.random() * 0.5, tone });
    }
    if (this.puffs.length > 170) this.puffs.splice(0, this.puffs.length - 170);
    for (const [size, color, ms] of [[radius * 3.2, tone[0], 460], [radius * 1.7, 0xffffff, 230]] as const) {
      const l = this.light(x, y, size, color, 1).setDepth(size > radius * 2 ? 28 : 32);
      this.tweens.add({ targets: l, alpha: 0, scale: l.scale * 1.3, duration: ms, ease: 'Quad.out', onComplete: () => l.destroy() });
    }
    if (loud) this.float(x, y - radius * 0.9, radius > 140 ? '¡KABOOM!' : '¡BOOM!', hex(tone[1]), radius > 140 ? 52 : 38);
  }

  private dirt(x: number, y: number, r: number): void {
    for (let i = 0; i < 16; i++) {
      const a = -Math.PI * (0.1 + Math.random() * 0.8); const sp = 240 + Math.random() * 400;
      this.chips.push({ x: x + (Math.random() - 0.5) * r, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, rot: Math.random() * 6, spin: (Math.random() - 0.5) * 16, size: 4 + Math.random() * 8, age: 0, life: 0.8 + Math.random() * 0.5, color: this.look.chips[i % 3] });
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
      if (p.x < ART.x - 20) p.x += ART.w + 40; else if (p.x > ART.x + ART.w + 20) p.x -= ART.w + 40;
      if (p.y < ART.y - 20) p.y += ART.h + 40; else if (p.y > ART.y + ART.h + 20) p.y -= ART.h + 40;
      if (p.img) { p.img.setPosition(p.x, p.y).setRotation(p.r * 0.5).setScale((hot ? 0.05 : 0.07) * p.s).setAlpha(hot ? 0.6 + 0.4 * Math.sin(p.r * 3) : 0.95); continue; }
      g.fillStyle(p.d > 1 ? 0xff9fd4 : 0xffd0ea, 0.92);
      this.poly(g, p.x, p.y, p.r, p.s * p.d, [[-1.3, 0], [-0.2, -0.75 * Math.abs(Math.cos(p.r))], [1.1, -0.25], [0.8, 0], [1.1, 0.3], [-0.2, 0.75]]);
    }
  }

  setZoom(): void { /* La cámara siempre muestra toda la arena. */ }
  aimWorldAt(x: number, y: number): { x: number; y: number } {
    const c = this.cameras.main; return { x: this.cam.x + ((x - 0.5) * c.width) / this.cam.z, y: this.cam.y + ((y - 0.5) * c.height) / this.cam.z };
  }
}
