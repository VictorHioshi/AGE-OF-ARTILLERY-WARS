import Phaser from 'phaser';
import type { BattleEvent, BattleMobile, VfxKind } from './types';
import type { BattleSim } from './combat/battle';
import { WORLD_H, WORLD_W } from './terrain/terrain';
import { TerrainPainter } from './terrain/paint';
import { ART_CX, ART_CY, ART_H, ART_LIFT, ART_UNIT, ART_W, designOf, drawTarget, hovers } from './art/mobile-art';
import type { Mood } from './art/pilot-art';
import { paintLayer, paintLooseCloud, sceneOf, type SceneArt } from './art/scenery';
import { pixelate, pixelScene, PX } from './art/pixel';
import { cel, css, E as oval, P as shape, lite } from './art/ink';
import { getPilot } from './data/pilots';
import { NO_EQUIP, type Equip } from './data/cosmetics';
import { AURA_LIGHT, FX, PET, SKIN_GLOW } from './art/fx';
import { CHIBI, fxSheets, gunSprite, mobileKey, mobileOutline, mobileSprite, petSheet, pilotKey, pilotSprite, SPRITE, type FxLayer, type Sheet } from './art/avatar';
import { bridge } from './bridge';
import { pushBattleMessage, pushCutIn } from '../app/bus';
import { degToRad } from './math';
import { assetUrl, assets, type ClipName } from './assets/registry';
import { FIELD_INFO } from './weather/field';
import { AIM_CELL, landingPoint, landingShift } from './combat/aim-grid';
import { shotHandle } from './combat/aim-input';
import { weaponMount } from './combat/projectile-utils';

type Img = Phaser.GameObjects.Image;

interface MobileView {
  container: Phaser.GameObjects.Container;
  shadow: Phaser.GameObjects.Ellipse;
  back: Img | null;
  body: Img | null;
  pilot: Img | null;
  gun: Img;
  art: Phaser.GameObjects.Sprite | null;
  actionUntil: number;
  bar: Phaser.GameObjects.Graphics;
  label: Phaser.GameObjects.Text;
  lastHp: number;
  lastShield: number;
  lastAlive: boolean;
  shownHp: number;
  lastX: number;
  seed: number;
  recoil: number;
  hurt: number;
  cheer: number;
  walk: number;
  mood: Mood;
  look: Equip;
  fx: Array<{ img: Img; frames: number }>;
  lines: Img[];
  light: Img | null;
  pet: Img | null;
  petX: number;
  petY: number;
  petMood: 'idle' | 'happy' | 'sad';
  ready: boolean;
}

/** Bola de humo anime: contorno, color plano y luz. */
interface Puff { x: number; y: number; vx: number; vy: number; r: number; age: number; life: number; tone: Tone }
interface Chip { x: number; y: number; vx: number; vy: number; rot: number; spin: number; size: number; age: number; life: number; color: number }
interface Ring { x: number; y: number; r: number; life: number; maxLife: number; color: number }
interface Flash { x: number; y: number; r: number; age: number; seed: number; color: number }
interface Drift { x: number; y: number; rot: number; spin: number; size: number; depth: number; color: number }

type Tone = readonly [base: number, light: number, core: number, smoke: number];
const INK_N = 0x1d1838;
const TONES: Record<VfxKind, Tone> = {
  fire: [0xff6a2b, 0xffc23d, 0xfffbe0, 0x8d6a86],
  ice: [0x59bdf5, 0xc6f3ff, 0xffffff, 0x9fc9ea],
  electric: [0xffc928, 0xfff27a, 0xffffff, 0x8f8ad8],
  poison: [0x4fb84a, 0xb6ee5a, 0xfaffd8, 0x6b8f7a],
  holy: [0xffc95e, 0xfff0b0, 0xffffff, 0xd9c8ea],
  dark: [0x6a3fd0, 0xb98bff, 0xf6e8ff, 0x5b4a86],
  gravity: [0x4a5ff0, 0x8fdcff, 0xf2ecff, 0x6a68ae],
  smoke: [0xff9a3d, 0xffdc6e, 0xfffbe6, 0x9a92b4],
  none: [0xffb52e, 0xffe98a, 0xfffdf0, 0xa49cba],
};
const DISPLAY = '"Press Start 2P", monospace';
/** Ajusta a la rejilla de píxeles de arte. */
const snap = (v: number) => Math.round(v / PX) * PX;
const SS_HOLD = 1.45;

export class BattleScene extends Phaser.Scene {
  private sim: BattleSim | null = null;
  private views = new Map<string, MobileView>();
  private terrainTex: Phaser.Textures.CanvasTexture | null = null;
  private projG!: Phaser.GameObjects.Graphics;
  private trailG!: Phaser.GameObjects.Graphics;
  private fxG!: Phaser.GameObjects.Graphics;
  private activeG!: Phaser.GameObjects.Graphics;
  private previewG!: Phaser.GameObjects.Graphics;
  private gridG!: Phaser.GameObjects.Graphics;
  private lastLandingG!: Phaser.GameObjects.Graphics;
  private comparisonG!: Phaser.GameObjects.Graphics;
  private comparisonImpact: {x:number;y:number} | null = null;
  private aimGuideG!: Phaser.GameObjects.Graphics;
  private fixedViewY = WORLD_H / 2;
  private windG!: Phaser.GameObjects.Graphics;
  private puffs: Puff[] = [];
  private chips: Chip[] = [];
  private rings: Ring[] = [];
  private flashes: Flash[] = [];
  private drift: Drift[] = [];
  private clouds: Array<{ img: Img; speed: number }> = [];
  private planes: Array<{ img: Img; pull: number }> = [];
  private props: Img[] = [];
  private art!: SceneArt;
  private painter: TerrainPainter | null = null;
  private calm = false;
  /** Pausa de la simulación durante la cinemática del especial. */
  private hold = 0;
  private slow = 0;
  private slowUsed = false;
  private focus = 0;
  private focusAt: { x: number; y: number } | null = null;
  private zoomLevel = 1;
  private camX = WORLD_W / 2;
  private camY = WORLD_H / 2;
  private previewKey = '';
  private previewPoints: Array<{ x: number; y: number }> = [];
  private previewTimer = 0;
  private guideImpact: {x:number;y:number} | null = null;
  private elapsed = 0;

  constructor() {
    super({ key: 'battle' });
  }

  preload(): void {
    const sim = bridge.sim;
    if (!sim) return;
    const ids = new Set(sim.mobiles.map(m => m.config.id));
    for (const id of ids) {
      const sheet = assets.mobiles[id]?.sheet;
      if (!sheet) continue;
      this.load.spritesheet(`mobile-art-${id}`,assetUrl(sheet.file),{
        frameWidth: sheet.frameWidth, frameHeight: sheet.frameHeight, endFrame: sheet.frameCount-1,
      });
    }
    const backdrop = assets.maps[sim.map.id];
    if (backdrop) this.load.image('astral-backdrop',assetUrl(backdrop.background));
  }

  create(): void {
    const sim = bridge.sim;
    if (!sim) return;
    this.sim = sim;
    bridge.scene = this;

    this.art = sceneOf(sim.map);
    this.calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.cameras.main.setBackgroundColor(this.art.sky[0]);
    this.drawBackdrop();
    this.drawFieldZone();

    const tex = this.textures.createCanvas('terrain', WORLD_W / PX, WORLD_H / PX);
    this.terrainTex = tex;
    if (tex) {
      this.painter = new TerrainPainter(sim.terrain, this.art);
      this.painter.paintAll(tex.context);
      tex.refresh();
      this.add.image(0, 0, 'terrain').setOrigin(0).setScale(PX).setDepth(5);
      this.plantProps();
    }

    if (bridge.quality !== 'low') {
      const { x, y, r: sun, color } = this.art.sun;
      this.lamp(x, y, sun * 3.4, color, 0.2).setDepth(0.8);
      this.lamp(x, y + 60, 620, this.art.sky[2], 0.1).setDepth(29);
    }
    this.activeG = this.add.graphics().setDepth(6);
    this.trailG = this.add.graphics().setDepth(15);
    this.projG = this.add.graphics().setDepth(20);
    this.fxG = this.add.graphics().setDepth(30);
    this.previewG = this.add.graphics().setDepth(14);
    this.aimGuideG = this.add.graphics().setDepth(15);
    this.gridG = this.add.graphics().setDepth(7).setVisible(false);
    for (let x = AIM_CELL; x < WORLD_W; x += AIM_CELL) {
      const major = (x/AIM_CELL)%5 === 0;
      this.gridG.lineStyle(major ? 2.5 : 1.5,0xbac8ff,major ? .28 : .14);
      this.gridG.lineBetween(x,0,x,WORLD_H);
    }
    for (let y = AIM_CELL; y < WORLD_H; y += AIM_CELL) {
      const major = (y/AIM_CELL)%5 === 0;
      this.gridG.lineStyle(major ? 2.5 : 1.5,0xbac8ff,major ? .28 : .14);
      this.gridG.lineBetween(0,y,WORLD_W,y);
    }
    this.lastLandingG = this.add.graphics().setDepth(13);
    this.comparisonG = this.add.graphics().setDepth(14);
    const occupied = sim.mobiles.filter(m => m.alive && (!m.isDummy || sim.mode === 'training')).map(m => m.y);
    if (occupied.length) this.fixedViewY = (Math.min(...occupied) + Math.max(...occupied)) / 2 - 108;
    this.camX = WORLD_W / 2;
    this.camY = this.fixedViewY;
    this.windG = this.add.graphics().setDepth(25);

    for (const m of sim.mobiles) this.createMobileView(m);

    const count = this.qualityCount();
    for (let i = 0; i < count; i++) {
      this.drift.push({
        x: Math.random() * WORLD_W, y: Math.random() * WORLD_H, rot: Math.random() * 6.3,
        spin: (Math.random() - 0.5) * 3, size: 3.5 + Math.random() * 4.5, depth: 0.5 + Math.random() * 0.7,
        color: this.art.ambientColors[i % this.art.ambientColors.length],
      });
    }
  }

  private qualityCount(): number {
    if (bridge.quality === 'low') return 14;
    if (bridge.quality === 'medium') return 32;
    if (bridge.quality === 'ultra') return 90;
    return 60;
  }

  private drawFieldZone(): void {
    const z = this.sim?.field;
    if (!z) return;
    const info = FIELD_INFO[z.kind];
    const g = this.add.graphics().setDepth(4);
    const left=z.x-z.width/2, height=z.bottom-z.top;
    g.fillGradientStyle(info.color,info.color,info.color,info.color,.06,.06,.13,.13);
    g.fillRect(left,z.top,z.width,height);
    g.lineStyle(2,info.color,.48);
    for(let y=z.top;y<z.bottom;y+=27) {
      g.lineBetween(left,y,left,Math.min(y+10,z.bottom));
      g.lineBetween(left+z.width,y,left+z.width,Math.min(y+10,z.bottom));
    }
    g.lineStyle(2,info.color,.36);
    if(z.kind==='tornado'){
      for(let n=1;n<8;n++)g.strokeEllipse(z.x,z.bottom-n*height/9,z.width*(0.25+n*.085),24);
    } else if(z.kind==='thunder') {
      g.beginPath();
      g.moveTo(z.x+16,z.top+14);
      g.lineTo(z.x-19,z.top+height*.34);
      g.lineTo(z.x+18,z.top+height*.31);
      g.lineTo(z.x-15,z.top+height*.64);
      g.lineTo(z.x+12,z.top+height*.6);
      g.lineTo(z.x-12,z.bottom-22);
      g.strokePath();
    } else if(z.kind==='laser') {
      for(const dx of [-16,0,16])g.lineBetween(z.x+dx,z.top,z.x+dx,z.bottom);
    } else {
      g.strokeCircle(z.x,z.top+55,25);
      if(z.kind==='lunar')g.strokeCircle(z.x+15,z.top+46,19);
      for(let n=2;n<=6;n++)g.strokeEllipse(z.x,z.top+n*height/7,z.width*.66,16);
    }
this.pixelText(z.x, z.top + 26, info.name.toUpperCase(), '#fff2ca', 16).setDepth(5);
  }

  /** Texto en la rejilla de 8 px de la fuente, para que nunca salga borroso. */
  private pixelText(x: number, y: number, text: string, color: string, size: number): Phaser.GameObjects.Text {
    const px = Math.max(1, Math.round(size / PX / 8)) * 8;
    return this.add.text(x, y, text, {
      fontFamily: DISPLAY, fontSize: `${px}px`, color, stroke: '#1d1838', strokeThickness: px > 8 ? 6 : 4, padding: { x: 4, y: 4 },
    }).setOrigin(0.5).setScale(PX);
  }

  private canvasArt(key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void): string {
    if (this.textures.exists(key)) return key;
    this.textures.addCanvas(key, pixelate(w * SPRITE, h * SPRITE, draw, SPRITE));
    return key;
  }

  private drawBackdrop(): void {
    if (this.textures.exists('astral-backdrop')) {
      const bg = this.add.image(WORLD_W/2,WORLD_H/2,'astral-backdrop').setDepth(0);
      bg.setScale(Math.max(WORLD_W/bg.width,WORLD_H/bg.height));
      return;
    }
    // Tres planos con distinta velocidad: el margen extra evita ver sus bordes.
    (['sky', 'far', 'near'] as const).forEach((layer, i) => {
      const key = `scene-${layer}`;
      if (!this.textures.exists(key)) this.textures.addCanvas(key, pixelScene(WORLD_W / PX, WORLD_H / PX, (ctx) => paintLayer(ctx, this.art, layer), 1 / PX));
      const img = this.add.image(WORLD_W / 2, WORLD_H / 2, key).setDepth(i * 0.5).setScale(PX * (1 + i * 0.03));
      this.planes.push({ img, pull: [0.3, 0.2, 0.09][i] });
    });
    for (let i = 0; i < 5; i++) {
      const key = `cloud-${i % 3}`;
      const k = 0.8 + (i % 3) * 0.3;
      if (!this.textures.exists(key)) this.textures.addCanvas(key, pixelate((320 * k) / PX, (130 * k) / PX, (ctx) => paintLooseCloud(ctx, this.art, 900 + i, 320, 130), k / PX));
      const img = this.add.image(i * 430 + 90, 250 + ((i * 137) % 260), key).setDepth(0.7).setScale(PX);
      this.clouds.push({ img, speed: 5 + (i % 3) * 4 });
    }
  }

  /** Matas y flores sobre el césped: unas detrás y otras delante de los mobiles. */
  private plantProps(): void {
    if (!this.painter) return;
    const [g1, g2] = this.art.grass;
    const bloom = this.art.ambientColors[0] === 0xffffff ? 0xff9ac2 : this.art.ambientColors[0];
    const kinds: Array<(ctx: CanvasRenderingContext2D) => void> = [
      (c) => { for (const [x, h] of [[8, 16], [16, 26], [24, 20], [32, 13]]) cel(c, shape(`M${x - 5} 40 Q${x - 2} ${40 - h * 0.6} ${x + (x - 20) * 0.35} ${40 - h} Q${x + 5} ${40 - h * 0.5} ${x + 5} 40 Z`), x % 16 ? g1 : g2, { lw: 1.4, ink: css(g2) }); },
      (c) => { c.strokeStyle = css(g2); c.lineWidth = 4; c.stroke(shape('M20 40 V20')); for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283 - 1.57; cel(c, oval(20 + Math.cos(a) * 8, 15 + Math.sin(a) * 8, 6), bloom, { lw: 2 }); } cel(c, oval(20, 15, 5), 0xffd23f, { lw: 0 }); },
      (c) => { cel(c, shape('M5 40 L8 26 L18 18 L30 22 L36 40 Z'), lite(this.art.dirt[0], 0.3), { lw: 2.4 }); },
      (c) => { cel(c, shape('M15 40 Q17 30 15 24 H26 Q24 30 26 40 Z'), 0xfff1dc, { lw: 2.2 }); cel(c, shape('M4 26 Q6 8 20 8 Q35 8 37 26 Q20 30 4 26 Z'), 0xff6b78, { lw: 2.4 }); for (const [x, y] of [[13, 17], [25, 14], [30, 22]]) { c.fillStyle = '#fff'; c.fill(oval(x, y, 3.2)); } },
    ];
    const blocked = this.sim?.spawnPoints ?? [];
    for (let i = 0; i < 26; i++) {
      const x = snap(40 + ((i * 0.6180339 + (this.art.dirt[0] % 97) / 97) % 1) * (WORLD_W - 80));
      const y = this.painter.turfTop(x);
      if (y === null || blocked.some((b) => Math.abs(b.x - x) < 70)) continue;
      const n = [0, 0, 1, 0, 2, 1, 3, 0][i % 8];
      const key = `prop-${n}`;
      if (!this.textures.exists(key)) this.textures.addCanvas(key, pixelate(40 / PX, 42 / PX, kinds[n], 1 / PX));
      const front = i % 3 === 0 && n < 2;
      this.props.push(this.add.image(x, y + (front ? 6 : -4), key).setOrigin(0.5, 1).setScale(PX).setDepth(front ? 11 : 7).setFlipX(i % 2 === 0));
    }
  }

  private tex(key: string, canvas: HTMLCanvasElement): string {
    if (!this.textures.exists(key)) this.textures.addCanvas(key, canvas);
    return key;
  }
  private sheetTex(key: string, sheet: Sheet): string {
    if (this.textures.exists(key)) return key;
    const tex = this.textures.addCanvas(key, sheet.canvas);
    for (let i = 0; i < sheet.frames; i++) tex?.add(i, 0, i * sheet.w, 0, sheet.w, sheet.h);
    return key;
  }
  private pilotTexture(pilotId: string | null, mood: Mood): string {
    return this.tex(pilotKey(pilotId, mood), pilotSprite(getPilot(pilotId), mood));
  }
  /** Luz difusa aditiva: contrasta con el píxel nítido y da el volumen 2.5D. */
  private lamp(x: number, y: number, size: number, color: number, alpha: number): Img {
    if (!this.textures.exists('lamp')) {
      const tex = this.textures.createCanvas('lamp', 128, 128);
      if (tex) {
        const g = tex.context.createRadialGradient(64, 64, 0, 64, 64, 64);
        g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.42)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        tex.context.fillStyle = g; tex.context.fillRect(0, 0, 128, 128); tex.refresh();
        tex.setFilter(Phaser.Textures.FilterMode.LINEAR);
      }
    }
    return this.add.image(x, y, 'lamp').setScale(size / 64).setTint(color).setAlpha(alpha).setBlendMode(Phaser.BlendModes.ADD);
  }

  private createMobileView(m: BattleMobile): void {
    const shadow = this.add.ellipse(m.x, m.y + 21, 122, 19, INK_N, 0.32).setDepth(8);
    const container = this.add.container(m.x, m.y).setDepth(10);
    const sheet = assets.mobiles[m.config.id]?.sheet;
    const artKey = `mobile-art-${m.config.id}`;
    let art: Phaser.GameObjects.Sprite | null = null;
    if (sheet && this.textures.exists(artKey)) {
      art = this.add.sprite(0,22,artKey).setOrigin(sheet.pivotX,sheet.pivotY).setScale(sheet.worldHeight/sheet.frameHeight);
      for (const [name,clip] of Object.entries(sheet.clips)) {
        if (!clip) continue;
        const key = `${artKey}-${name}`;
        if (!this.anims.exists(key)) {
          const frames = this.anims.generateFrameNumbers(artKey,{start:clip.start,end:clip.end});
          if (frames.length === clip.end-clip.start+1) this.anims.create({key,frames,frameRate:clip.fps,repeat:clip.loop ? -1 : 0});
        }
      }
      if (!this.anims.exists(`${artKey}-idle`)) { art.destroy(); art = null; }
    }
    let back: Img | null = null;
    let body: Img | null = null;
    let pilot: Img | null = null;
    let light: Img | null = null;
    let pet: Img | null = null;
    let front: Img[] = [];
    const lines: Img[] = [];
    const fx: MobileView['fx'] = [];
    const look = bridge.looks[m.id] ?? NO_EQUIP;
    if (art) {
      art.play(`${artKey}-idle`);
      container.add(art);
    } else if (m.isDummy) {
      this.canvasArt('target', ART_W, ART_H, drawTarget);
      body = this.add.image(0, 22, 'target').setOrigin(0.5, 190 / ART_H).setScale(PX);
      container.add(body);
    } else {
      const skin = look.skin;
      const add = (which: 'back' | 'body', key: string, canvas: HTMLCanvasElement): Img => which === 'back'
        // Cada capa gira o respira desde su propio punto de apoyo.
        ? this.add.image((78 - ART_CX) * ART_UNIT, (140 - ART_CY) * ART_UNIT + ART_LIFT, this.tex(key, canvas)).setOrigin(78 / ART_W, 140 / ART_H).setScale(PX)
        : this.add.image(0, 22, this.tex(key, canvas)).setOrigin(ART_CX / ART_W, 190 / ART_H).setScale(PX);
      const sheets = bridge.quality === 'low' ? {} : fxSheets(m.config, look);
      const layer = (k: FxLayer): Img[] => {
        const s = sheets[k];
        if (!s) return [];
        const img = this.add.image(0, ART_LIFT, this.sheetTex(s.key, s.sheet), 0).setOrigin(FX.x / FX.w, FX.y / FX.h).setScale(PX);
        fx.push({ img, frames: s.sheet.frames });
        return [img];
      };
      for (const w of ['back', 'body'] as const) lines.push(add(w, mobileKey(m.config, `${w}-line`, skin), mobileOutline(m.config, w, skin)).setVisible(false));
      back = add('back', mobileKey(m.config, 'back', skin), mobileSprite(m.config, 'back', skin));
      body = add('body', mobileKey(m.config, 'body', skin), mobileSprite(m.config, 'body', skin));
      for (const mood of ['idle', 'blink', 'hurt', 'happy', 'fierce'] as const) this.pilotTexture(m.pilotId, mood);
      pilot = this.add.image(0, 0, this.pilotTexture(m.pilotId, 'idle')).setOrigin(CHIBI.x / CHIBI.w, CHIBI.y / CHIBI.h).setScale(PX);
      container.add([...layer('auraBack'), ...layer('nativeBack'), ...lines, back, body, ...layer('wings'), pilot]);
      front = [...layer('nativeFront'), ...layer('skin'), ...layer('auraFront')];
      const color = AURA_LIGHT[look.aura] ?? SKIN_GLOW[skin];
      if (color !== undefined) light = this.lamp(m.x, m.y - 34, 190, color, 0.5).setDepth(9);
      if (look.pet !== 'none') {
        for (const mood of ['idle', 'happy', 'sad'] as const) { const p = petSheet(look.pet, mood); this.sheetTex(p.key, p.sheet); }
        pet = this.add.image(m.x, m.y, petSheet(look.pet, 'idle').key, 0).setOrigin(PET.x / PET.w, PET.y / PET.h).setScale(PX).setDepth(10.5);
      }
    }
    const mount = weaponMount(m);
    const len = (m.config.weaponMount?.length ?? 20) * 2;
    const gunKey = this.tex(mobileKey(m.config, 'gun', look.skin), gunSprite(m.config, look.skin));
    const gun = this.add.image(mount.x, mount.y, gunKey).setOrigin(24 / (len + 44), 0.5).setScale(PX).setVisible(!m.isDummy);
    container.add([gun, ...front]);
    container.setScale(m.facing, 1);

    const bar = this.add.graphics().setDepth(12);
    const ally = m.team === (this.sim?.playerMobile()?.team ?? 0);
    const label = this.pixelText(m.x, m.y - 110, m.isDummy ? 'DIANA' : (getPilot(m.pilotId)?.name ?? m.config.name).toUpperCase(),
      m.isDummy ? '#ffe27a' : ally ? '#c9f6ff' : '#ffc4ca', 16).setOrigin(0.5, 1).setDepth(12);

    this.views.set(m.id, {
      container, shadow, back, body, pilot, gun, art, actionUntil: 0, bar, label,
      lastHp: -1, lastShield: -1, lastAlive: true, shownHp: m.hp, lastX: m.x, seed: m.x * 0.013,
      recoil: 0, hurt: 0, cheer: 0, walk: 0, mood: 'idle',
      look, fx, lines, light, pet, petX: m.x - m.facing * 132, petY: m.y - 40, petMood: 'idle', ready: false,
    });
  }

  private repaint(x: number, y: number, r: number): void {
    if (!this.terrainTex || !this.painter) return;
    this.painter.paint(this.terrainTex.context, x - r, y - r, r * 2, r * 2);
    this.props = this.props.filter((p) => {
      if (Math.abs(p.x - x) > r + 12 || this.painter?.turfTop(p.x) !== null) return true;
      p.destroy();
      return false;
    });
    this.terrainTex.refresh();
  }

  /** Cámara lenta cuando el proyectil está a punto de decidir el turno. */
  private watchDecisive(sim: BattleSim): void {
    if (this.calm || this.slowUsed || sim.phase !== 'flying') return;
    for (const p of sim.projectiles) {
      if (p.t < 0.45 || p.isFragment || p.config.damage <= 0) continue;
      for (const m of sim.mobiles) {
        if (!m.alive || m.team === p.ownerTeam) continue;
        const dx = m.x - p.x; const dy = m.y - 14 - p.y;
        const speed = Math.hypot(p.vx, p.vy);
        const closing = (dx * p.vx + dy * p.vy) / Math.max(1, speed);
        const d = Math.hypot(dx, dy);
        if (d < 230 && closing > d * 0.72 && d / Math.max(1, speed) < 0.24) {
          this.slowUsed = true;
          this.slow = 0.62;
          this.focusAt = { x: m.x, y: m.y - 30 };
          return;
        }
      }
    }
  }

  update(time: number, delta: number): void {
    this.elapsed = time / 1000;
    const sim = this.sim;
    if (!sim) return;
    const dt = Math.min(delta / 1000, 0.1);

    this.slow = Math.max(0, this.slow - dt);
    if (this.hold > 0) this.hold -= dt;
    else {
      this.watchDecisive(sim);
      sim.step(this.slow > 0 ? dt * 0.26 : dt);
    }
    for (const ev of sim.drainEvents()) this.handleEvent(ev);

    this.syncMobiles(dt);
    this.drawProjectiles();
    this.gridG.setVisible(bridge.aimGrid && sim.phase === 'aim' && !sim.activeMobile()?.isBot);
    this.lastLandingG.clear();
    const last = sim.lastPlayerLanding;
    if (last && sim.phase === 'aim' && !sim.activeMobile()?.isBot) {
      const {x,y} = last;
      this.lastLandingG.fillStyle(0x21112f,.72);
      this.lastLandingG.fillCircle(x,y,19);
      this.lastLandingG.lineStyle(3,0xf4a9fe,.92);
      this.lastLandingG.lineBetween(x-14,y-14,x+14,y+14);
      this.lastLandingG.lineBetween(x+14,y-14,x-14,y+14);
    }
    this.drawPreview(dt);
    this.updateFx(dt);
    this.updateWind(dt);
    this.updateCamera(dt);
  }

  private syncMobiles(dt: number): void {
    const sim = this.sim;
    if (!sim) return;
    const active = sim.activeMobile();
    this.activeG.clear();
    if (active && active.alive && sim.phase === 'aim') {
      // Flecha de turno sobre la cabeza
      const y = active.y - 180 + snap(Math.sin(this.elapsed * 5) * 6);
      const color = active.isBot ? 0xff5f6d : 0xffd23f;
      this.activeG.fillStyle(INK_N, 1);
      this.activeG.fillTriangle(active.x - 17, y - 11, active.x + 17, y - 11, active.x, y + 14);
      this.activeG.fillStyle(color, 1);
      this.activeG.fillTriangle(active.x - 11, y - 7.5, active.x + 11, y - 7.5, active.x, y + 8.5);
      this.activeG.lineStyle(3, color, 0.85);
      this.activeG.strokeEllipse(active.x, active.y + 21, 136 + Math.sin(this.elapsed * 5) * 6, 21);
    }
    for (const m of sim.mobiles) {
      const v = this.views.get(m.id);
      if (!v) {
        this.createMobileView(m);
        continue;
      }
      for (const o of [v.container, v.bar, v.label, v.shadow, v.light]) o?.setVisible(m.alive);
      this.syncPet(v, m, dt);
      if (!m.alive) {
        if (v.lastAlive) this.knockout(m);
        v.lastAlive = false;
        continue;
      }
      if (!v.lastAlive) v.lastHp = -1;
      v.lastAlive = true;
      // Animación por pasos, a 10 cuadros por segundo, como un sprite clásico.
      const t = Math.floor((this.elapsed + v.seed) * 10) / 10;
      const decay = (value: number, rate: number) => Math.max(0, value - dt * rate);
      v.recoil = decay(v.recoil, 3.4);
      v.hurt = decay(v.hurt, 1.15);
      v.cheer = decay(v.cheer, 0.7);
      const moved = Math.abs(m.x - v.lastX) > 0.05 && m.onGround;
      v.walk = moved ? Math.min(1, v.walk + dt * 8) : decay(v.walk, 6);
      v.lastX = m.x;

      const float = hovers(m.config) && !m.isDummy ? Math.sin(t * 2.2) * 3 - 3 : 0;
      const hop = Math.abs(Math.sin(t * 13)) * 5 * v.walk + (v.cheer > 0.25 ? Math.abs(Math.sin(t * 9)) * 9 : 0);
      const shakeX = v.hurt > 0.55 ? Math.sin(this.elapsed * 80) * 5 * (v.hurt - 0.4) : 0;
      v.container.setPosition(snap(m.x + shakeX - m.facing * v.recoil * 10), snap(m.y + float - hop));
      v.container.setScale(m.facing, 1);
      v.container.setRotation(-m.facing * v.recoil * 0.13 + m.facing * Math.sin(t * 13) * 0.04 * v.walk - m.facing * (v.hurt > 0.5 ? 0.1 : 0));
      v.shadow.setPosition(m.x, m.y + 21).setScale(1 - (hop + Math.abs(float)) * 0.02, 1).setVisible(m.onGround);
      const breath = Math.sin(t * 3.2) > 0.1 ? PX : 0;
      const squash = snap(v.recoil * 5);
      v.back?.setRotation(Math.round(Math.sin(t * (hovers(m.config) ? 4 : 2.4)) * 2) * 0.04 - v.recoil * 0.2);
      const frame = this.calm ? 2 : Math.floor((this.elapsed + v.seed) * 10);
      for (const { img, frames } of v.fx) img.setFrame(frame % frames);
      // Con el especial listo, el contorno late aunque no haya acabado equipado.
      const ready = !m.isDummy && m.charge >= (m.config.shots.ss.ss?.charge ?? 3);
      if (ready && !v.ready) { this.spawnRing(m.x, m.y - 20, 70, 0xffe27a); if (m === active) this.floatText(m.x, m.y - 196, '¡ESPECIAL LISTO!', '#ffe27a', 16); }
      v.ready = ready;
      const glow = ready ? 0xffe27a : SKIN_GLOW[v.look.skin];
      const beat = 0.5 + 0.5 * Math.sin(this.elapsed * (ready ? 9 : 4));
      v.lines.forEach((l, i) => {
        l.setVisible(glow !== undefined);
        if (glow !== undefined) l.setTintFill(glow).setAlpha(0.45 + beat * 0.55);
        const base = i ? v.body : v.back;
        if (base) l.setRotation(base.rotation);
      });
      v.light?.setPosition(m.x, m.y - 34).setAlpha(0.36 + beat * 0.2);
      if (v.pilot) {
        const seat = designOf(m.config).seat;
        v.pilot.setPosition(snap((seat[0] - ART_CX) * ART_UNIT), snap((seat[1] - ART_CY) * ART_UNIT + ART_LIFT + breath + squash));
        v.pilot.setRotation(-v.recoil * 0.12);
        const mood: Mood = v.hurt > 0.12 ? 'hurt' : v.cheer > 0 ? 'happy' : (t * 0.31) % 1 < 0.035 ? 'blink' : m === active && sim.phase === 'aim' ? 'fierce' : 'idle';
        if (mood !== v.mood) { v.mood = mood; v.pilot.setTexture(this.pilotTexture(m.pilotId, mood)); }
      }
      const rad = degToRad(m.angle);
      const mount = weaponMount(m);
      v.gun.setPosition(mount.x - Math.cos(rad) * v.recoil * 7, mount.y + Math.sin(rad) * v.recoil * 7);
      v.gun.setRotation(-rad); // hacia la izquierda ya lo refleja el contenedor
      const flash = v.hurt > 0.9;
      for (const o of [v.back, v.body, v.pilot, v.gun]) if (flash) o?.setTintFill(0xffffff); else o?.clearTint();
      if (v.art && this.elapsed >= v.actionUntil) {
        const clip: ClipName = !m.onGround ? 'fall' : m === active && sim.phase === 'aim' ? 'aim' : 'idle';
        this.playArt(m.id,clip,false);
      }
      const top = snap(m.isDummy ? m.y - 86 : m.y - 134);
      v.label.setPosition(m.x, top - 2);
      v.bar.setPosition(m.x, top);
      const chasing = Math.abs(v.shownHp - m.hp) > 0.5;
      if (m.hp !== v.lastHp || m.shield !== v.lastShield || chasing) {
        v.shownHp = m.hp > v.shownHp ? m.hp : v.shownHp + (m.hp - v.shownHp) * Math.min(1, dt * 4);
        v.lastHp = m.hp;
        v.lastShield = m.shield;
        this.drawBar(v, m);
      }
    }
  }

  /** La mascota flota detrás, se adelanta para celebrar y se encoge si golpean a su dueño. */
  private syncPet(v: MobileView, m: BattleMobile, dt: number): void {
    if (!v.pet) return;
    const mood = !m.alive || v.hurt > 0.1 ? 'sad' : v.cheer > 0 ? 'happy' : 'idle';
    if (mood !== v.petMood) { v.petMood = mood; v.pet.setTexture(petSheet(v.look.pet, mood).key, 0); }
    const t = this.elapsed + v.seed * 3;
    const jump = mood === 'happy' ? Math.abs(Math.sin(t * 8)) * 34 : 0;
    const tx = m.x - m.facing * (mood === 'happy' ? 108 : mood === 'sad' ? 146 : 132);
    const ty = m.y - (mood === 'sad' ? 12 : 58);
    const k = Math.min(1, dt * 3.2);
    v.petX += (tx - v.petX) * k;
    if (m.alive || m.eliminatedBy !== 'fall') v.petY += (ty - v.petY) * k;
    v.pet.setPosition(snap(v.petX), snap(v.petY + Math.sin(t * 2.4) * 6 - jump));
    v.pet.setFlipX(m.facing < 0).setFrame(this.calm ? 0 : Math.floor(t * 10) % PET.frames);
  }

  /** El piloto sale despedido al perder su mobile. */
  private knockout(m: BattleMobile): void {
    const v = this.views.get(m.id);
    if (!v || m.isDummy) return;
    this.boom(m.x, m.y, 120, 'fire', true);
    if (m.eliminatedBy === 'fall') return;
    const fly = this.add.image(m.x, m.y - 30, this.pilotTexture(m.pilotId, 'hurt')).setScale(PX).setDepth(32);
    this.tweens.add({ targets: fly, x: m.x - m.facing * 190, angle: -m.facing * 720, duration: 1500, ease: 'Linear' });
    this.tweens.add({ targets: fly, y: m.y - 300, duration: 620, ease: 'Quad.out', onComplete: () => {
      this.tweens.add({ targets: fly, y: WORLD_H + 120, duration: 880, ease: 'Quad.in', onComplete: () => fly.destroy() });
    } });
  }

  private drawBar(v: MobileView, m: BattleMobile): void {
    const g = v.bar;
    g.clear();
    const w = 96;
    const h = 10;
    const ratio = m.maxHp > 0 ? m.hp / m.maxHp : 0;
    const ghost = m.maxHp > 0 ? v.shownHp / m.maxHp : 0;
    g.fillStyle(INK_N, 1);
    g.fillRect(-w / 2 - 4, -2, w + 8, h + 2);
    g.fillRect(-w / 2 - 2, -4, w + 4, h + 6);
    g.fillStyle(0x4c4378, 1);
    g.fillRect(-w / 2, -2, w, h);
    g.fillStyle(0xffffff, 0.9);
    g.fillRect(-w / 2, -2, w * ghost, h);
    const color = ratio > 0.55 ? 0x5fe07a : ratio > 0.25 ? 0xffc93d : 0xff5f6d;
    g.fillStyle(color, 1);
    g.fillRect(-w / 2, -2, w * ratio, h);
    g.fillStyle(0xffffff, 0.4);
    g.fillRect(-w / 2, -2, w * ratio, 3);
    if (m.shield > 0) {
      g.fillStyle(0x6fd3ff, 1);
      g.fillRect(-w / 2, h - 6, w * Math.min(1, m.shield / m.maxHp), 4);
    }
    const colors: Record<string, number> = { burn: 0xff6a2b, poison: 0x8fdc4a, slow: 0xa5f3fc, shock: 0xffe14a };
    m.statuses.forEach((s, i) => {
      g.fillStyle(INK_N, 1);
      g.fillCircle(w / 2 + 11 + i * 14, 3.5, 7);
      g.fillStyle(colors[s.kind] ?? 0xffffff, 1);
      g.fillCircle(w / 2 + 11 + i * 14, 3.5, 4.4);
    });
  }

  private poly(g: Phaser.GameObjects.Graphics, x: number, y: number, a: number, k: number, pts: number[][]): void {
    const c = Math.cos(a) * k;
    const s = Math.sin(a) * k;
    g.fillPoints(pts.map(([px, py]) => new Phaser.Math.Vector2(x + px * c - py * s, y + px * s + py * c)), true);
  }

  private drawTrail(style: string, trail: Array<{ x: number; y: number }>, r: number): void {
    const g = this.trailG;
    const n = trail.length;
    if (style === 'rainbow' || style === 'comet') {
      const bands = style === 'rainbow' ? [0xff5f6d, 0xffa53d, 0xffe14a, 0x5fe07a, 0x59b8ff] : [0x3f6bff, 0x7fdcff, 0xffffff, 0x7fdcff, 0x3f6bff];
      const w = style === 'rainbow' ? r * 0.62 : r * 0.72;
      for (let i = 1; i < n; i++) {
        const a = trail[i - 1]; const b = trail[i]; const k = i / n;
        const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        const nx = -(b.y - a.y) / len; const ny = (b.x - a.x) / len;
        bands.forEach((c, j) => { const o = (j - 2) * w * (style === 'comet' ? k : 1); g.lineStyle(w + 1, c, Math.min(1, k * 1.8)); g.lineBetween(a.x + nx * o, a.y + ny * o, b.x + nx * o, b.y + ny * o); });
      }
      return;
    }
    const heart = [[0, 1.1], [-1.1, 0], [-1, -0.75], [-0.45, -0.95], [0, -0.45], [0.45, -0.95], [1, -0.75], [1.1, 0]];
    const spark = [[0, -1.5], [0.35, -0.35], [1.5, 0], [0.35, 0.35], [0, 1.5], [-0.35, 0.35], [-1.5, 0], [-0.35, -0.35]];
    for (let i = 0; i < n; i += 3) {
      const k = (i + 1) / n; const p = trail[i];
      const drop = (1 - k) * 26; const s = r * (0.35 + k * 0.75); const side = Math.sin(i * 2.4) * r * (1 - k) * 1.6;
      g.fillStyle(INK_N, 1); this.poly(g, p.x + side, p.y + drop, 0, s + 2.5, style === 'hearts' ? heart : spark);
      g.fillStyle(style === 'hearts' ? (i % 2 ? 0xff6f9f : 0xffa8c8) : i % 2 ? 0xffe27a : 0xffffff, 1); this.poly(g, p.x + side, p.y + drop, 0, s, style === 'hearts' ? heart : spark);
    }
  }

  private drawProjectiles(): void {
    const sim = this.sim;
    if (!sim) return;
    this.projG.clear();
    this.trailG.clear();
    for (const p of sim.projectiles) {
      const r = Math.max(6, p.config.size * 0.95);
      const trail = p.trail;
      const style = this.views.get(p.ownerId)?.look.trail ?? 'none';
      if (style !== 'none') this.drawTrail(style, trail, r);
      if (style === 'none') for (let i = 1; i < trail.length; i++) {
        const k = i / trail.length;
        this.trailG.lineStyle(r * 1.9 * k, p.config.trail, 0.2 + k * 0.5);
        this.trailG.lineBetween(trail[i - 1].x, trail[i - 1].y, trail[i].x, trail[i].y);
        if (k > 0.45) {
          this.trailG.lineStyle(r * 0.75 * k, 0xffffff, 0.85 * k);
          this.trailG.lineBetween(trail[i - 1].x, trail[i - 1].y, trail[i].x, trail[i].y);
        }
      }
      const g = this.projG;
      const a = Math.atan2(p.vy, p.vx);
      g.fillStyle(p.config.trail, 0.34);
      g.fillCircle(p.x, p.y, r * 1.9 + Math.sin(this.elapsed * 30) * 2);
      const shapes: Record<string, number[][]> = {
        shell: [[-1.2, -0.8], [0.4, -0.8], [1.1, -0.45], [1.5, 0], [1.1, 0.45], [0.4, 0.8], [-1.2, 0.8]],
        crystal: [[-1.3, 0], [0, -0.85], [1.6, 0], [0, 0.85]],
        bolt: [[-1.6, -0.2], [0.1, -0.9], [-0.1, -0.2], [1.7, 0.1], [-0.1, 0.9], [0.2, 0.15]],
        seed: [[-1.7, 0], [-0.4, -0.75], [0.6, -0.8], [1.15, 0], [0.6, 0.8], [-0.4, 0.75]],
        star: [[1.5, 0], [0.4, 0.4], [0, 1.5], [-0.4, 0.4], [-1.5, 0], [-0.4, -0.4], [0, -1.5], [0.4, -0.4]],
      };
      const shape = shapes[p.config.shape];
      const spin = p.config.shape === 'star' ? this.elapsed * 12 : a;
      g.fillStyle(INK_N, 1);
      if (shape) this.poly(g, p.x, p.y, spin, r * 1.42, shape); else g.fillCircle(p.x, p.y, r * 1.36);
      g.fillStyle(p.config.color, 1);
      if (shape) this.poly(g, p.x, p.y, spin, r, shape); else g.fillCircle(p.x, p.y, r);
      g.fillStyle(0xffffff, 0.9);
      g.fillCircle(p.x - r * 0.25, p.y - r * 0.32, r * 0.32);
    }
  }

  private drawPreview(dt: number): void {
    const sim = this.sim;
    if (!sim) return;
    this.previewTimer -= dt;
    const active = sim.activeMobile();
    this.aimGuideG.clear();
    this.comparisonG.clear();
    const compare = bridge.compareWind && sim.mode === 'training';
    const show = sim.phase === 'aim' && active && !active.isBot;
    if (!show) {
      this.previewG.clear();
      this.previewKey = '';
      this.previewPoints = [];
      this.guideImpact = null;
      this.comparisonImpact = null;
      bridge.windShift = null;
      bridge.referenceImpact = null;
      bridge.practiceImpact = null;
      return;
    }
    {
      const mount = weaponMount(active);
      const origin = {x:active.x,y:active.y+mount.y};
      const h = shotHandle(active);
      const x = origin.x+h.x, y = origin.y+h.y;
      const u = 0.8*this.zoomLevel/(PX*this.cameras.main.zoom);
      const g = this.aimGuideG;
      if (bridge.touchAim) {
        g.lineStyle(3*u,0xffffff,0.6);
        g.lineBetween(origin.x,origin.y,x,y);
      }
      const k = bridge.touchAim ? 1.14 : 1;
      g.fillStyle(INK_N,1);
      g.fillCircle(x,y,31*u*k);
      g.fillStyle(0xff5f6d,1);
      g.fillCircle(x,y,26*u*k);
      g.fillStyle(0xffffff,1);
      g.fillCircle(x,y,17*u*k);
      g.fillStyle(0xff5f6d,1);
      g.fillCircle(x,y,8*u*k);
      g.lineStyle(4*u,INK_N,1);
      for (const [dx,dy] of [[0,1],[0,-1],[1,0],[-1,0]]) g.lineBetween(x+dx*20*u*k,y+dy*20*u*k,x+dx*37*u*k,y+dy*37*u*k);
    }
    const wind = sim.wind;
    const key = `${active.angle}|${active.power}|${wind.strength}/${wind.dir}/${wind.gust}|${sim.turnIndex}|${active.id}|${active.facing}|${active.x}|${active.y}|${sim.previewShot}|${compare}|${active.charge}|${active.windShield}`;
    if (key !== this.previewKey && this.previewTimer <= 0) {
      this.previewTimer = 0.025;
      this.previewKey = key;
      const {reference, withWind} = sim.getManualAimGuide(compare);
      this.previewPoints = reference?.points ?? [];
      this.guideImpact = landingPoint(reference);
      this.comparisonImpact = landingPoint(withWind);
      bridge.referenceImpact = this.guideImpact;
      bridge.practiceImpact = this.comparisonImpact;
      bridge.windShift = compare ? landingShift(reference,withWind) : null;
    }
    this.previewG.clear();
    const u = 0.8*this.zoomLevel/(PX*this.cameras.main.zoom);
    let lastDot: { x: number; y: number } | undefined;
    if (sim.previewEnabled) {
      for (const point of this.previewPoints) {
        if (lastDot && Math.hypot(point.x-lastDot.x,point.y-lastDot.y) < 27*u) continue;
        this.previewG.fillStyle(0x12172c,.88);
        this.previewG.fillCircle(point.x,point.y,5.3*u);
        this.previewG.fillStyle(0xffefcf,.84);
        this.previewG.fillCircle(point.x,point.y,2.8*u);
        lastDot = point;
      }
    }
    if (this.guideImpact) this.drawImpactRuler(this.guideImpact.x,this.guideImpact.y,u);
    if (compare && this.comparisonImpact) {
      const {x,y} = this.comparisonImpact;
      const g = this.comparisonG;
      // A dot inside the ring keeps both guides readable at wind zero.
      g.lineStyle(5*u,0x101c2c,.96);
      g.strokeCircle(x,y,11*u);
      g.lineStyle(2.5*u,0x99ffc8,1);
      g.strokeCircle(x,y,11*u);
      g.fillStyle(0x99ffc8,1);
      g.fillCircle(x,y,3*u);
    }
  }

  private drawImpactRuler(x: number, y: number, u: number): void {
    const g = this.previewG;
    // Stick to the current first collision, not the target or the base of the map.
    const draw = () => {
      const r = 17*u;
      for (const sx of [-1,1]) for (const sy of [-1,1]) {
        g.lineBetween(x+sx*r,y+sy*r,x+sx*7*u,y+sy*r);
        g.lineBetween(x+sx*r,y+sy*r,x+sx*r,y+sy*7*u);
      }
      g.lineBetween(x-7*u,y,x+7*u,y);
      g.lineBetween(x,y-7*u,x,y+7*u);
      const rulerY = y-27*u;
      g.lineBetween(x-2*AIM_CELL,rulerY,x+2*AIM_CELL,rulerY);
      for (let i=-4; i<=4; i++) {
        const tickX = x+i*AIM_CELL/2;
        const tick = (i%2 === 0 ? 7 : 3)*u;
        g.lineBetween(tickX,rulerY,tickX,rulerY-tick);
      }
    };
    g.lineStyle(5*u,0x09182b,.96);
    draw();
    g.lineStyle(2.3*u,0xffd37e,1);
    draw();
  }

  private playArt(id: string, clip: ClipName, oneShot: boolean): void {
    const v = this.views.get(id);
    if (!v?.art) return;
    const mobile = this.sim?.mobileById(id);
    if (!mobile) return;
    const prefix = `mobile-art-${mobile.config.id}`;
    const key = this.anims.exists(`${prefix}-${clip}`) ? `${prefix}-${clip}` : `${prefix}-idle`;
    if (oneShot && key !== `${prefix}-idle`) {
      const spec = assets.mobiles[mobile.config.id]?.sheet?.clips[clip];
      v.actionUntil = this.elapsed + (spec ? (spec.end-spec.start+1)/spec.fps : 0.35);
      v.art.play(key);
    } else if (v.art.anims.currentAnim?.key !== key || !v.art.anims.isPlaying && key === `${prefix}-idle`) {
      v.art.play(key);
    }
  }

  private handleEvent(ev: BattleEvent): void {
    const sim = this.sim;
    if (!sim) return;
    switch (ev.type) {
      case 'explosion': {
        this.boom(ev.x, ev.y, ev.radius, ev.config.vfx, ev.radius >= 56 && ev.config.damage > 0);
        if (!this.calm) this.cameras.main.shake(190, Math.min(0.011, 0.002 + ev.radius / 26000));
        if (ev.config.carveRadius > 0) {
          this.repaint(ev.x, ev.y, ev.config.carveRadius);
          this.throwDirt(ev.x, ev.y, ev.config.carveRadius);
        }
        break;
      }
      case 'terrainRepair': {
        this.repaint(ev.x, ev.y, ev.radius);
        this.spawnRing(ev.x, ev.y, ev.radius, 0x74c0fc);
        break;
      }
      case 'pierce': {
        this.repaint(ev.x, ev.y, 16);
        this.boom(ev.x, ev.y, 22, 'none', false);
        break;
      }
      case 'field': {
        const info=FIELD_INFO[ev.kind];
        this.spawnRing(ev.x,ev.y,52,info.color);
        this.floatText(ev.x,ev.y-22,info.name,'#fff6cb',17);
        break;
      }
      case 'shotBonus': {
        const t=sim.mobileById(ev.targetId);
        if(t)this.floatText(t.x,t.y-190,`${ev.label} +${ev.percent}%`,'#ffe27a',19);
        break;
      }
      case 'bounce':
        this.spawnRing(ev.x, ev.y, 22, 0xa5d8ff);
        break;
      case 'hit': {
        this.playArt(ev.targetId,ev.crit ? 'critical' : 'hurt',true);
        const target = sim.mobileById(ev.targetId);
        if (target) {
          const v = this.views.get(target.id);
          if (v) v.hurt = 1;
          const shooter = sim.activeMobile();
          const own = shooter && shooter.team !== target.team ? this.views.get(shooter.id) : null;
          if (own && shooter?.alive) own.cheer = 1;
          this.floatText(target.x, target.y - 112, `${ev.damage}`, ev.crit ? '#ffd23f' : '#ffffff', ev.crit ? 50 : 38);
          if (ev.crit) this.floatText(target.x, target.y - 164, '¡CRÍTICO!', '#ff7a5c', 24);
          if (ev.absorbed > 0) this.floatText(target.x + 52, target.y - 50, `${ev.absorbed}`, '#8fe3ff', 24);
        }
        break;
      }
      case 'heal': {
        const t = sim.mobileById(ev.targetId);
        if (t) { this.floatText(t.x, t.y - 66, `+${ev.amount}`, '#8dff9a', 32); this.spawnRing(t.x, t.y, 34, 0x8dff9a); }
        break;
      }
      case 'shield': {
        const t = sim.mobileById(ev.targetId);
        if (t) { this.floatText(t.x + 34, t.y - 50, `+${ev.amount}`, '#8fe3ff', 26); this.spawnRing(t.x, t.y, 40, 0x6fd3ff); }
        break;
      }
      case 'teleport': {
        this.spawnRing(ev.x, ev.y, 40, 0xb197fc);
        break;
      }
      case 'fall': {
        this.cameras.main.shake(220, 0.006);
        break;
      }
      case 'shot': {
        const shooter = sim.mobileById(ev.mobileId);
        if (shooter) {
          const v = this.views.get(shooter.id);
          if (v) v.recoil = 1;
          this.slowUsed = false;
          const mount = weaponMount(shooter);
          const rad = degToRad(shooter.angle);
          this.boom(shooter.x + (mount.x + Math.cos(rad) * (mount.length + 6)) * shooter.facing, shooter.y + mount.y - Math.sin(rad) * (mount.length + 6), 20, 'none', false);
          const shots = shooter.config.shots;
          if (ev.shotId !== shots.ss.id) this.playArt(ev.mobileId,ev.shotId === shots.s2.id ? 'shot2' : 'shot1',true);
        }
        break;
      }
      case 'ss': {
        this.playArt(ev.mobileId,'ss',true);
        const caster = sim.mobileById(ev.mobileId);
        if (caster) {
          this.hold = this.calm ? 0.9 : SS_HOLD;
          pushCutIn({ mobileId: caster.config.id, pilotId: caster.pilotId, shotName: caster.config.shots.ss.name, ally: caster.team === sim.playerMobile()?.team });
        }
        break;
      }
      case 'message':
        pushBattleMessage(ev.text);
        break;
      default:
        break;
    }
  }

  private boom(x: number, y: number, radius: number, vfx: VfxKind, loud: boolean): void {
    const tone = TONES[vfx] ?? TONES.none;
    const scale = bridge.quality === 'low' ? 0.5 : bridge.quality === 'medium' ? 0.75 : bridge.quality === 'ultra' ? 1.4 : 1;
    const n = Math.round((radius < 30 ? 5 : 9 + radius / 11) * scale);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.5;
      const sp = radius * (1.1 + Math.random() * 1.7);
      this.puffs.push({
        x: x + Math.cos(a) * radius * 0.14, y: y + Math.sin(a) * radius * 0.14,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - radius * 0.5,
        r: radius * (0.2 + Math.random() * 0.17), age: -Math.random() * 0.05, life: 0.5 + Math.random() * 0.45, tone,
      });
    }
    if (this.puffs.length > 160) this.puffs.splice(0, this.puffs.length - 160);
    this.flashes.push({ x, y, r: radius * 1.25, age: 0, seed: Math.random() * 6, color: tone[1] });
    this.rings.push({ x, y, r: radius * 0.7, life: 0.36, maxLife: 0.36, color: 0xffffff });
    if (radius > 30 && bridge.quality !== 'low') {
      const l = this.lamp(x, y, radius * 3, tone[1], 0.95).setDepth(28);
      this.tweens.add({ targets: l, alpha: 0, scale: l.scale * 1.25, duration: 420, ease: 'Quad.out', onComplete: () => l.destroy() });
    }
    if (!loud) return;
    const word = vfx === 'electric' ? '¡ZAAP!' : vfx === 'ice' ? '¡CRASH!' : vfx === 'gravity' ? '¡VUUM!' : radius >= 115 ? '¡KABOOM!' : radius >= 85 ? '¡BOOM!' : '¡PUM!';
    const color = css(tone[1]);
    const side = x > WORLD_W / 2 ? -1 : 1;
    const t = this.pixelText(x + side * radius * 0.9, y - radius * 0.9, word, color, radius >= 85 ? 48 : 32).setDepth(39).setAngle(side * -7).setScale(PX * 0.4);
    this.tweens.add({ targets: t, scale: PX, duration: 170, ease: 'Back.out' });
    this.tweens.add({ targets: t, alpha: 0, delay: 560, duration: 260, onComplete: () => t.destroy() });
  }

  private throwDirt(x: number, y: number, r: number): void {
    const n = bridge.quality === 'low' ? 5 : 13;
    for (let i = 0; i < n; i++) {
      const a = -Math.PI * (0.12 + Math.random() * 0.76);
      const sp = 240 + Math.random() * 380;
      this.chips.push({
        x: x + (Math.random() - 0.5) * r, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, rot: Math.random() * 6, spin: (Math.random() - 0.5) * 16,
        size: 5 + Math.random() * 8, age: 0, life: 0.8 + Math.random() * 0.5, color: this.art.dirt[i % 2],
      });
    }
  }

  private spawnRing(x: number, y: number, r: number, color: number): void {
    this.rings.push({ x, y, r, life: 0.3, maxLife: 0.3, color });
  }

  private floatText(x: number, y: number, text: string, color: string, size: number): void {
    const t = this.pixelText(x + (Math.random() - 0.5) * 16, y, text, color, size).setDepth(40).setScale(PX * 0.4);
    this.tweens.add({ targets: t, scale: PX, duration: 190, ease: 'Back.out' });
    this.tweens.add({ targets: t, y: y - 54, duration: 1150, ease: 'Cubic.out' });
    this.tweens.add({ targets: t, alpha: 0, delay: 850, duration: 300, onComplete: () => t.destroy() });
  }

  private updateFx(dt: number): void {
    const g = this.fxG;
    g.clear();
    const step = this.slow > 0 ? dt * 0.4 : dt;
    for (const f of this.flashes) {
      f.age += step;
      const t = f.age / 0.15;
      if (t >= 1) continue;
      const star = (r: number) => Array.from({ length: 20 }, (_, i) => {
        const k = i % 2 ? 0.36 : 0.78 + 0.35 * Math.abs(Math.sin(i * 2.4 + f.seed));
        return [Math.cos((i / 20) * Math.PI * 2) * r * k, Math.sin((i / 20) * Math.PI * 2) * r * k];
      });
      g.fillStyle(f.color, 1);
      this.poly(g, f.x, f.y, f.seed, 1, star(f.r * (0.7 + t * 0.6)));
      g.fillStyle(0xffffff, 1);
      this.poly(g, f.x, f.y, f.seed + 0.15, 1, star(f.r * (0.55 + t * 0.35)));
    }
    this.flashes = this.flashes.filter((f) => f.age < 0.15);

    const live: Array<{ p: Puff; r: number; t: number }> = [];
    for (const p of this.puffs) {
      p.age += step;
      if (p.age < 0) continue;
      const t = p.age / p.life;
      if (t >= 1) continue;
      const drag = Math.exp(-step * 5.5);
      p.vx *= drag; p.vy = p.vy * drag - 26 * step;
      p.x += p.vx * step; p.y += p.vy * step;
      live.push({ p, t, r: p.r * Math.min(1, 0.45 + t * 5) * (t > 0.6 ? 1 - ((t - 0.6) / 0.4) ** 2 : 1) });
    }
    // Primero todos los contornos: el humo se lee como una sola nube.
    g.fillStyle(INK_N, 1);
    for (const { p, r } of live) if (r > 1) g.fillCircle(p.x, p.y, r + 3);
    for (const { p, r, t } of live) { g.fillStyle(t < 0.42 ? p.tone[0] : p.tone[3], 1); g.fillCircle(p.x, p.y, r); }
    for (const { p, r, t } of live) { g.fillStyle(t < 0.42 ? p.tone[1] : 0xd8d0e6, 1); g.fillCircle(p.x - r * 0.18, p.y - r * 0.24, r * 0.66); }
    for (const { p, r, t } of live) if (t < 0.26) { g.fillStyle(p.tone[2], 1); g.fillCircle(p.x - r * 0.16, p.y - r * 0.2, r * 0.42); }
    this.puffs = this.puffs.filter((p) => p.age < p.life);

    for (const c of this.chips) {
      c.age += step; c.vy += 1150 * step; c.x += c.vx * step; c.y += c.vy * step; c.rot += c.spin * step;
      const k = c.size * Math.min(1, (c.life - c.age) * 5);
      if (k <= 0) continue;
      const rock = [[-1, -0.5], [0.2, -1], [1, -0.1], [0.5, 0.9], [-0.7, 0.8]];
      g.fillStyle(INK_N, 1); this.poly(g, c.x, c.y, c.rot, k + 2.4, rock);
      g.fillStyle(c.color, 1); this.poly(g, c.x, c.y, c.rot, k, rock);
    }
    this.chips = this.chips.filter((c) => c.age < c.life);
    for (const r of this.rings) {
      r.life -= step;
      const t = 1 - r.life / r.maxLife;
      g.lineStyle(9 * (1 - t) + 2, r.color, Math.max(0, 1 - t));
      g.strokeCircle(r.x, r.y, r.r * (0.7 + t * 1.1));
    }
    this.rings = this.rings.filter((r) => r.life > 0);
  }

  /** Pétalos, brasas o nieve: el ambiente del mapa se mueve con el viento real del turno. */
  private updateWind(dt: number): void {
    const sim = this.sim;
    if (!sim) return;
    const rad = degToRad(sim.wind.dir);
    const speed = sim.wind.strength * 15 * (sim.wind.gust || 1);
    const wx = Math.cos(rad) * speed;
    const wy = -Math.sin(rad) * speed;
    for (const c of this.clouds) {
      c.img.x += (c.speed + wx * 0.12) * dt;
      if (c.img.x > WORLD_W + 200) c.img.x = -200;
      if (c.img.x < -200) c.img.x = WORLD_W + 200;
    }
    const g = this.windG;
    g.clear();
    const kind = this.art.ambient;
    const rise = kind === 'ember' || kind === 'spark' ? -26 : kind === 'mote' ? -7 : 24;
    for (const d of this.drift) {
      d.rot += d.spin * dt;
      const sway = Math.sin(this.elapsed * 1.3 + d.rot) * 16;
      const vx = (wx + sway + 9) * d.depth;
      const vy = (wy + rise) * d.depth;
      d.x += vx * dt; d.y += vy * dt;
      if (d.x < -30) d.x = WORLD_W + 30; else if (d.x > WORLD_W + 30) d.x = -30;
      if (d.y < -30) d.y = WORLD_H + 30; else if (d.y > WORLD_H + 30) d.y = -30;
      const s = d.size * d.depth;
      if (sim.wind.strength >= 4) {
        const len = 0.05 + sim.wind.strength * 0.006;
        g.lineStyle(2, 0xffffff, 0.3);
        g.lineBetween(d.x, d.y, d.x - vx * len * 3, d.y - vy * len * 3);
      }
      g.fillStyle(d.color, 0.95);
      if (kind === 'petal') this.poly(g, d.x, d.y, d.rot, s, [[-1.3, 0], [-0.2, -0.75 * Math.abs(Math.cos(d.rot))], [1.1, -0.25], [0.8, 0], [1.1, 0.3], [-0.2, 0.75]]);
      else if (kind === 'leaf') this.poly(g, d.x, d.y, d.rot, s, [[-1.4, 0], [0, -0.6], [1.4, 0], [0, 0.6]]);
      else if (kind === 'spark') this.poly(g, d.x, d.y, 0, s * (0.7 + 0.4 * Math.sin(d.rot * 4)), [[0, -1.5], [0.3, -0.3], [1.5, 0], [0.3, 0.3], [0, 1.5], [-0.3, 0.3], [-1.5, 0], [-0.3, -0.3]]);
      else g.fillCircle(d.x, d.y, s * (kind === 'sand' ? 0.4 : 0.6));
    }
  }

  private updateCamera(dt: number): void {
    const sim = this.sim;
    if (!sim) return;
    let tx = WORLD_W / 2;
    let ty = this.fixedViewY;
    if (bridge.followCamera && sim.projectiles.length) {
      const p = sim.projectiles[sim.projectiles.length - 1];
      tx = p.x;
      ty = p.y;
    } else if (bridge.followCamera) {
      const active = sim.activeMobile();
      if (active && active.alive) {
        tx = active.x;
        ty = active.y - 40;
      }
    }
    const compact = sim.map.compact;
    // Zoom 1 = un píxel de arte por píxel del lienzo; el navegador amplía sin suavizar.
    const z = this.zoomLevel / PX;
    if (compact && !bridge.followCamera) ty = Math.max(ty, 560);
    const halfW = Math.min(WORLD_W / 2, this.cameras.main.width / (2 * z));
    const halfH = Math.min(WORLD_H / 2, this.cameras.main.height / (2 * z));
    if (sim.mode === 'training' && !bridge.followCamera) {
      const targets = sim.mobiles.filter(m=>m.alive && (m.isDummy || m.id===sim.activeId));
      for (const m of targets) ty = Math.max(ty,m.y+76-halfH);
    }
    tx = Phaser.Math.Clamp(tx, halfW, WORLD_W - halfW);
    ty = Phaser.Math.Clamp(ty, halfH, WORLD_H - halfH);
    // Acercamiento del momento decisivo; con foco 0 la cámara queda exactamente donde estaba.
    this.focus += ((this.slow > 0 ? 1 : 0) - this.focus) * Math.min(1, dt * (this.slow > 0 ? 13 : 5));
    if (this.focus < 0.004) this.focus = 0;
    this.camX += (tx - this.camX) * Math.min(1, dt * 6);
    this.camY += (ty - this.camY) * Math.min(1, dt * 6);
    const cam = this.cameras.main;
    const fz = z * (1 + this.focus * 0.55);
    let cx = this.camX;
    let cy = this.camY;
    if (this.focus > 0 && this.focusAt) {
      cx = Phaser.Math.Linear(cx, this.focusAt.x, this.focus);
      cy = Phaser.Math.Linear(cy, this.focusAt.y, this.focus);
      const w = cam.width / (2 * fz);
      const h = cam.height / (2 * fz);
      cx = Phaser.Math.Clamp(cx, Math.min(w, WORLD_W / 2), Math.max(WORLD_W - w, WORLD_W / 2));
      cy = Phaser.Math.Clamp(cy, Math.min(h, WORLD_H / 2), Math.max(WORLD_H - h, WORLD_H / 2));
    }
    cam.setZoom(fz);
    cam.centerOn(snap(cx), snap(cy));
    for (const p of this.planes) p.img.setPosition(snap(WORLD_W / 2 + (cx - WORLD_W / 2) * p.pull), snap(WORLD_H / 2 + (cy - WORLD_H / 2) * p.pull * 0.4));
  }

  aimWorldAt(x: number, y: number): { x: number; y: number } {
    const camera = this.cameras.main;
    return camera.getWorldPoint(x*camera.width,y*camera.height);
  }

  setZoom(z: number): void {
    this.zoomLevel = z;
  }
}
