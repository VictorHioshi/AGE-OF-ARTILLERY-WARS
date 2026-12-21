import Phaser from 'phaser';
import type { BattleEvent, BattleMobile, VfxKind } from './types';
import type { BattleSim } from './combat/battle';
import { paintTerrainAll, paintTerrainRegion, WORLD_H, WORLD_W } from './terrain/terrain';
import { bridge } from './bridge';
import { pushBattleMessage } from '../app/bus';
import { degToRad } from './math';
import { assetUrl, assets, type ClipName } from './assets/registry';
import { FIELD_INFO } from './weather/field';
import { AIM_CELL, landingPoint, landingShift } from './combat/aim-grid';
import { shotHandle } from './combat/aim-input';
import { muzzleOf, weaponMount } from './combat/projectile-utils';

interface MobileView {
  container: Phaser.GameObjects.Container;
  body: Phaser.GameObjects.Graphics;
  cannon: Phaser.GameObjects.Graphics;
  art: Phaser.GameObjects.Sprite | null;
  actionUntil: number;
  bar: Phaser.GameObjects.Graphics;
  label: Phaser.GameObjects.Text;
  lastHp: number;
  lastShield: number;
  lastAlive: boolean;
}

interface Spark {
  x: number; y: number; vx: number; vy: number; life: number; maxLife: number; color: number; size: number;
}

interface Ring {
  x: number; y: number; r: number; life: number; maxLife: number; color: number;
}

interface WindDot {
  x: number; y: number; life: number;
}

const VFX_COLORS: Record<VfxKind, number[]> = {
  fire: [0xff7b00, 0xffd166, 0xff5400],
  ice: [0xa5f3fc, 0x74c0fc, 0xdff6ff],
  electric: [0xffe066, 0x74c0fc, 0xfff3bf],
  poison: [0x74b816, 0xa9e34b, 0x69db7c],
  holy: [0xffe08a, 0xffffff, 0xa5d8ff],
  dark: [0x7048a8, 0x241b3a, 0x9775fa],
  gravity: [0x9775fa, 0xb197fc, 0x5f3dc4],
  smoke: [0x868e96, 0x495057, 0xb0b6bd],
  none: [0xffd166],
};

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
  private sparks: Spark[] = [];
  private rings: Ring[] = [];
  private windDots: WindDot[] = [];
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

    this.cameras.main.setBackgroundColor(sim.map.palette.sky1);
    this.drawBackdrop();
    this.drawFieldZone();

    const tex = this.textures.createCanvas('terrain', WORLD_W, WORLD_H);
    this.terrainTex = tex;
    if (tex) {
      paintTerrainAll(tex.context, sim.terrain, sim.map.palette);
      tex.refresh();
      this.add.image(0, 0, 'terrain').setOrigin(0).setDepth(5);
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
      this.windDots.push({
        x: Math.random() * WORLD_W,
        y: Math.random() * WORLD_H * 0.9,
        life: Math.random() * 4,
      });
    }
  }

  private qualityCount(): number {
    if (bridge.quality === 'low') return 12;
    if (bridge.quality === 'medium') return 24;
    if (bridge.quality === 'ultra') return 56;
    return 40;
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
    this.add.text(z.x,z.top+8,info.name.toUpperCase(),{
      color:'#fff2ca',fontSize:'20px',fontFamily:'sans-serif',fontStyle:'bold',stroke:'#141122',strokeThickness:5
    }).setOrigin(.5,0).setDepth(5);
  }

  private drawBackdrop(): void {
    if (!this.sim) return;
    const p = this.sim.map.palette;
    if (this.textures.exists('astral-backdrop')) {
      const bg = this.add.image(WORLD_W/2,WORLD_H/2,'astral-backdrop').setDepth(0);
      bg.setScale(Math.max(WORLD_W/bg.width,WORLD_H/bg.height));
      return;
    }
    const sky = this.add.graphics().setDepth(0);
    sky.fillGradientStyle(p.sky1, p.sky1, p.sky2, p.sky2, 1);
    sky.fillRect(0, 0, WORLD_W, WORLD_H);

    const stars = this.add.graphics().setDepth(1);
    stars.fillStyle(0xffffff, 0.5);
    for (let i = 0; i < 70; i++) {
      const x = (i * 977) % WORLD_W;
      const y = ((i * 613) % 500) + 20;
      const s = 1 + (i % 3);
      stars.fillCircle(x, y, s);
    }

    const far = this.add.graphics().setDepth(2);
    far.fillStyle(p.far, 0.9);
    for (let i = 0; i < 7; i++) {
      const cx = 120 + i * 300;
      far.fillTriangle(cx - 160, 760, cx, 560 + (i % 3) * 40, cx + 160, 760);
    }

    const mid = this.add.graphics().setDepth(3);
    mid.fillStyle(p.mid, 0.65);
    for (let i = 0; i < 5; i++) {
      const cx = 220 + i * 380;
      mid.fillEllipse(cx, 800, 260, 90);
    }

    const glow = this.add.graphics().setDepth(4);
    glow.fillStyle(p.accent, 0.08);
    glow.fillCircle(WORLD_W * 0.72, 260, 180);
  }

  private createMobileView(m: BattleMobile): void {
    const container = this.add.container(m.x, m.y).setDepth(10);
    const body = this.add.graphics();
    const cannon = this.add.graphics();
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
    if (art) art.play(`${artKey}-idle`);
    else this.drawBody(body, m);
    const mount = weaponMount(m);
    // A simple aiming indicator until Hioshi supplies the final weapon layers.
    cannon.setPosition(mount.x,mount.y);
    cannon.lineStyle(5,m.config.colors.secondary,0.9);
    cannon.lineBetween(-4,0,mount.length,0);
    cannon.lineStyle(2,m.config.colors.glow,0.95);
    cannon.lineBetween(1,0,mount.length,0);
    cannon.fillStyle(m.config.colors.glow,1);
    cannon.fillCircle(mount.length,0,2.6);
    container.add([body]);
    if (art) container.add(art);
    container.add(cannon);
    container.setScale(m.facing, 1);

    const bar = this.add.graphics().setDepth(12);
    const label = this.add.text(m.x, m.y - 54, m.config.name, {
      fontFamily: 'Arial, sans-serif',
      fontSize: '13px',
      color: m.isDummy ? '#ffd166' : '#f8f5ec',
      stroke: '#0a0718',
      strokeThickness: 3,
    }).setOrigin(0.5, 1).setDepth(12);

    this.views.set(m.id, {
      container, body, cannon, art, actionUntil: 0, bar, label,
      lastHp: -1, lastShield: -1, lastAlive: true,
    });
  }

  private drawBody(g: Phaser.GameObjects.Graphics, m: BattleMobile): void {
    const c = m.config.colors;
    g.clear();
    // Patas
    g.lineStyle(5, c.secondary, 1);
    g.lineBetween(-9, 8, -14, 22);
    g.lineBetween(9, 8, 14, 22);
    g.lineBetween(-4, 10, -6, 22);
    g.lineBetween(4, 10, 6, 22);

    const s = m.config.silhouette;
    if (s === 'dragon') {
      g.fillStyle(c.primary, 0.85);
      g.fillTriangle(-12, -4, -38, -24, -20, 4);
      g.fillTriangle(12, -4, 38, -24, 20, 4);
      g.fillTriangle(-16, 2, -34, 12, -18, 14);
    } else if (s === 'angel') {
      g.fillStyle(0xffffff, 0.75);
      g.fillTriangle(-10, -2, -34, -20, -22, 8);
      g.fillTriangle(10, -2, 34, -20, 22, 8);
      g.lineStyle(2, c.glow, 0.9);
      g.strokeEllipse(0, -26, 22, 7);
    } else if (s === 'spider') {
      g.lineStyle(3, c.secondary, 1);
      for (const [dx, dy] of [[-26, -14], [-34, 10], [26, -14], [34, 10]]) {
        g.lineBetween(0, 0, dx, dy);
        g.lineBetween(dx, dy, dx * 1.15, 20);
      }
      g.fillStyle(c.glow, 1);
      g.fillCircle(-5, -4, 2);
      g.fillCircle(5, -4, 2);
    } else if (s === 'shark') {
      g.fillStyle(c.primary, 1);
      g.fillTriangle(-4, -14, 6, -32, 12, -14);
      g.fillTriangle(-24, 2, -36, 12, -22, 16);
    } else if (s === 'fox') {
      g.fillStyle(c.primary, 0.8);
      for (let i = 0; i < 3; i++) {
        g.fillTriangle(-14, -6, -34 - i * 4, -22 - i * 4, -24, 4);
      }
      g.fillStyle(c.primary, 1);
      g.fillTriangle(-10, -14, -16, -28, -2, -16);
      g.fillTriangle(10, -14, 16, -28, 2, -16);
    } else if (s === 'colossus') {
      g.fillStyle(c.secondary, 1);
      g.fillRect(-34, -14, 20, 16);
      g.fillRect(14, -14, 20, 16);
      g.fillStyle(c.glow, 0.9);
      g.fillRect(-30, -10, 8, 8);
      g.fillRect(22, -10, 8, 8);
    } else if (s === 'ghost') {
      g.fillStyle(c.primary, 0.55);
      g.fillEllipse(0, -2, 48, 34);
      g.fillStyle(c.glow, 0.7);
      g.fillCircle(0, -4, 6);
    } else if (s === 'wolf') {
      g.fillStyle(c.primary, 1);
      g.fillTriangle(-10, -14, -16, -30, -2, -16);
      g.fillTriangle(10, -14, 16, -30, 2, -16);
      g.fillTriangle(-18, 0, -32, 10, -16, 12);
    } else if (s === 'flower') {
      g.fillStyle(c.accent, 0.9);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        g.fillCircle(Math.cos(a) * 12, -18 + Math.sin(a) * 7, 6);
      }
      g.fillStyle(c.glow, 1);
      g.fillCircle(0, -18, 5);
    } else if (s === 'orb') {
      g.lineStyle(3, c.glow, 0.9);
      g.strokeCircle(0, -2, 26);
      g.strokeCircle(0, -2, 18);
      g.fillStyle(c.glow, 0.35);
      g.fillCircle(0, -2, 16);
    } else if (s === 'tank') {
      g.fillStyle(c.secondary, 1);
      g.fillRect(-32, 12, 64, 10);
      g.fillStyle(0x1a1a1a, 1);
      g.fillCircle(-20, 17, 5);
      g.fillCircle(0, 17, 5);
      g.fillCircle(20, 17, 5);
    } else if (s === 'clock') {
      g.lineStyle(3, c.glow, 0.95);
      g.strokeCircle(0, -2, 24);
      g.lineStyle(2, c.glow, 1);
      g.lineBetween(0, -2, 0, -18);
      g.lineBetween(0, -2, 10, 4);
    }

    // Cuerpo principal
    g.fillStyle(c.primary, 1);
    g.fillEllipse(0, 0, 46, 30);
    g.lineStyle(2, c.glow, 0.8);
    g.strokeEllipse(0, 0, 46, 30);
    // Cabina
    g.fillStyle(c.glow, 1);
    g.fillCircle(0, -5, 7);
    g.fillStyle(c.secondary, 1);
    g.fillCircle(0, -5, 3);
    if (m.isDummy) {
      g.lineStyle(2, 0xffd166, 0.9);
      g.strokeCircle(0, 0, 32);
    }
  }

  update(time: number, delta: number): void {
    this.elapsed = time / 1000;
    const sim = this.sim;
    if (!sim) return;
    const dt = Math.min(delta / 1000, 0.1);

    sim.step(dt);
    for (const ev of sim.drainEvents()) this.handleEvent(ev);

    this.syncMobiles();
    this.drawProjectiles();
    this.gridG.setVisible(bridge.aimGrid && sim.phase === 'aim' && !sim.activeMobile()?.isBot);
    this.lastLandingG.clear();
    const last = sim.lastPlayerLanding;
    if (bridge.aimGrid && last && sim.phase === 'aim' && !sim.activeMobile()?.isBot) {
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

  private syncMobiles(): void {
    const sim = this.sim;
    if (!sim) return;
    const active = sim.activeMobile();
    this.activeG.clear();
    if (active && active.alive) {
      const pulse = 0.35 + Math.sin(this.elapsed * 4) * 0.15;
      this.activeG.lineStyle(3, active.config.colors.glow, pulse + 0.3);
      this.activeG.strokeEllipse(active.x, active.y + 24, 58, 14);
    }
    for (const m of sim.mobiles) {
      const v = this.views.get(m.id);
      if (!v) {
        this.createMobileView(m);
        continue;
      }
      v.container.setVisible(m.alive);
      v.bar.setVisible(m.alive);
      v.label.setVisible(m.alive);
      if (!m.alive) continue;
      v.container.setPosition(m.x, m.y);
      v.container.setScale(m.facing, 1);
      const rad = degToRad(m.angle);
      v.cannon.setRotation(-rad); // left is already mirrored by its container
      if (v.art && this.elapsed >= v.actionUntil) {
        const clip: ClipName = !m.onGround ? 'fall' : m === active && sim.phase === 'aim' ? 'aim' : 'idle';
        this.playArt(m.id,clip,false);
      }
      v.label.setPosition(m.x, m.y - 52);
      if (m.hp !== v.lastHp || m.shield !== v.lastShield || v.lastAlive !== m.alive) {
        v.lastHp = m.hp;
        v.lastShield = m.shield;
        v.lastAlive = m.alive;
        this.drawBar(v, m);
        v.label.setText(m.isDummy ? 'OBJETIVO' : m.config.name);
      }
    }
  }

  private drawBar(v: MobileView, m: BattleMobile): void {
    const g = v.bar;
    g.clear();
    const w = 66;
    const ratio = m.maxHp > 0 ? m.hp / m.maxHp : 0;
    g.fillStyle(0x0a0718, 0.8);
    g.fillRect(-w / 2 - 1, -5, w + 2, 9);
    g.fillStyle(0x2b0f0f, 1);
    g.fillRect(-w / 2, -4, w, 7);
    const color = ratio > 0.55 ? 0x69db7c : ratio > 0.25 ? 0xffd166 : 0xff5400;
    g.fillStyle(color, 1);
    g.fillRect(-w / 2, -4, w * ratio, 7);
    if (m.shield > 0) {
      g.fillStyle(0x74c0fc, 0.85);
      g.fillRect(-w / 2, -4, w * Math.min(1, m.shield / m.maxHp), 3);
    }
    g.lineStyle(1, 0xf8f5ec, 0.35);
    g.strokeRect(-w / 2 - 1, -5, w + 2, 9);
    v.bar.setPosition(m.x, m.y - 40);
    // Estados
    const colors: Record<string, number> = { burn: 0xff5400, poison: 0x74b816, slow: 0xa5f3fc, shock: 0xffe066 };
    m.statuses.forEach((s, i) => {
      g.fillStyle(colors[s.kind] ?? 0xffffff, 1);
      g.fillCircle(-12 + i * 9, 32, 3);
    });
  }

  private drawProjectiles(): void {
    const sim = this.sim;
    if (!sim) return;
    this.projG.clear();
    this.trailG.clear();
    for (const p of sim.projectiles) {
      if (p.trail.length > 1) {
        this.trailG.lineStyle(2, p.config.trail, 0.45);
        this.trailG.beginPath();
        this.trailG.moveTo(p.trail[0].x, p.trail[0].y);
        for (const t of p.trail) this.trailG.lineTo(t.x, t.y);
        this.trailG.strokePath();
      }
      const r = p.config.size / 2;
      this.projG.fillStyle(p.config.color, 0.25);
      this.projG.fillCircle(p.x, p.y, r * 2.2);
      this.projG.fillStyle(p.config.color, 1);
      this.projG.fillCircle(p.x, p.y, r);
      this.projG.fillStyle(0xffffff, 0.85);
      this.projG.fillCircle(p.x - r * 0.3, p.y - r * 0.3, r * 0.35);
    }
  }

  private drawPreview(dt: number): void {
    const sim = this.sim;
    if (!sim) return;
    this.previewTimer -= dt;
    const active = sim.activeMobile();
    this.aimGuideG.clear();
    this.comparisonG.clear();
    if (bridge.touchAim && !bridge.mobileShotGuide && sim.phase === 'aim' && active && !active.isBot) {
      const base = muzzleOf(active);
      const angle = degToRad(active.angle);
      const dir = { x: Math.cos(angle) * active.facing, y: -Math.sin(angle) };
      this.aimGuideG.lineStyle(2,0xffd166,0.82);
      this.aimGuideG.lineBetween(base.x,base.y,base.x+dir.x*118,base.y+dir.y*118);
      this.aimGuideG.strokeCircle(base.x+dir.x*118,base.y+dir.y*118,5);
    }
    const mobileGuide = bridge.mobileShotGuide;
    const live = sim.mode === 'training';
    const compare = bridge.compareWind && live;
    const show = sim.phase === 'aim' && (mobileGuide || sim.previewEnabled || live) && active && !active.isBot;
    if (!show) {
      this.previewG.clear();
      this.previewKey = '';
      this.previewPoints = [];
      this.guideImpact = null;
      this.comparisonImpact = null;
      bridge.windShift = null;
      bridge.liveImpact = null;
      return;
    }
    if (mobileGuide) {
      const mount = weaponMount(active);
      const origin = {x:active.x,y:active.y+mount.y};
      const h = shotHandle(active);
      const x = origin.x+h.x, y = origin.y+h.y;
      const u = 1/this.cameras.main.zoom;
      const g = this.aimGuideG;
      if (bridge.touchAim) {
        g.lineStyle(2*u,0x9eefff,0.42);
        g.lineBetween(origin.x,origin.y,x,y);
      }
      g.fillStyle(0x0c1f37,0.86);
      g.fillCircle(x,y,27*u);
      g.lineStyle(4*u,0x6cdef0,bridge.touchAim ? 1 : 0.9);
      g.strokeCircle(x,y,26*u);
      g.lineStyle(2*u,0xe2fbff,0.95);
      g.strokeCircle(x,y,14*u);
      g.fillStyle(0xd3f9ff,0.98);
      g.fillCircle(x,y,5*u);
    }
    const noWind = !live && mobileGuide && !bridge.realPracticeGuide;
    const windKey = noWind && !compare ? 'no-wind' : `${sim.wind.strength}/${sim.wind.dir}/${sim.wind.gust}`;
    const key = `${active.angle.toFixed(1)}|${active.power.toFixed(0)}|${windKey}|${sim.turnIndex}|${active.id}|${active.facing}|${Math.round(active.x)}|${Math.round(active.y)}|${sim.previewShot}|${compare}|${noWind}|${live}|${active.charge}|${active.windShield}`;
    if (key !== this.previewKey && this.previewTimer <= 0) {
      this.previewTimer = mobileGuide ? 0.016 : 0.035;
      this.previewKey = key;
      const guide = sim.getTrajectoryPreview(live ? 'live' : noWind ? 'noWind' : 'practice');
      this.previewPoints = guide?.points ?? [];
      this.guideImpact = landingPoint(guide);
      const reference = compare ? sim.getTrajectoryPreview('live',{strength:0,dir:0,gust:1}) : null;
      this.comparisonImpact = landingPoint(reference);
      bridge.windShift = compare ? landingShift(reference,guide) : null;
      const impact = this.guideImpact;
      bridge.liveImpact = live && impact ? {
        ...impact,
        cells: Math.round(Math.abs(impact.x-active.x)/AIM_CELL*10)/10,
        direct: !!guide?.events.some(event=>event.type==='explosion' && !!event.directTargetId &&
          sim.mobileById(event.directTargetId)?.team !== active.team),
      } : null;
    }
    this.previewG.clear();
    if (!this.previewPoints.length) return;
    if (mobileGuide || live) {
      if (compare && this.comparisonImpact) {
        const {x,y} = this.comparisonImpact;
        this.comparisonG.lineStyle(4,0xffd884,.97);
        this.comparisonG.strokeCircle(x,y,20);
        if (this.guideImpact && Math.abs(this.guideImpact.x-x)>5) {
          const yLine = Math.min(y,this.guideImpact.y)-20;
          this.comparisonG.lineStyle(2,0xffd884,.65);
          this.comparisonG.lineBetween(this.guideImpact.x,yLine,x,yLine);
          this.comparisonG.lineBetween(x,yLine-6,x,yLine+6);
          this.comparisonG.lineBetween(this.guideImpact.x,yLine-6,this.guideImpact.x,yLine+6);
        }
      }
      let lastDot: { x: number; y: number } | undefined;
      for (const point of this.previewPoints) {
        if (!lastDot || Math.hypot(point.x-lastDot.x,point.y-lastDot.y) >= 30) {
          this.previewG.fillStyle(0x151229,0.86);
          this.previewG.fillCircle(point.x,point.y,5.8);
          this.previewG.fillStyle(live ? 0xc4ffe5 : 0xfff2ca,live ? .67 : .98);
          this.previewG.fillCircle(point.x,point.y,3.7);
          lastDot = point;
        }
      }
      if (this.guideImpact) {
        const {x,y} = this.guideImpact;
        const g = this.previewG;
        if (live) {
          const u = 1/this.cameras.main.zoom;
          const r = 26*u;
          g.fillStyle(0x102f28,.62);
          g.fillCircle(x,y,r);
          g.lineStyle(7*u,0x121d28,.92);
          g.strokeCircle(x,y,r);
          g.lineStyle(4*u,0x85ffc3,1);
          g.strokeCircle(x,y,r);
          g.lineBetween(x-r-8*u,y,x-r+8*u,y);
          g.lineBetween(x+r-8*u,y,x+r+8*u,y);
          g.lineBetween(x,y-r-8*u,x,y-r+8*u);
          g.lineBetween(x,y+r-8*u,x,y+r+8*u);
          g.fillStyle(0xcaffdf,1);
          g.fillCircle(x,y,4*u);
        } else {
          g.lineStyle(5,0x181227,0.84);
          g.strokeCircle(x,y,12);
          g.lineStyle(2.4,0xffd884,0.96);
          g.strokeCircle(x,y,12);
          g.strokeCircle(x,y,4);
        }
      }
      return;
    }
    this.previewG.lineStyle(2, 0xffffff, 0.35);
    for (let i = 1; i < this.previewPoints.length; i += 2) {
      const a = this.previewPoints[i - 1];
      const b = this.previewPoints[i];
      this.previewG.lineBetween(a.x, a.y, b.x, b.y);
    }
    const last = this.previewPoints[this.previewPoints.length - 1];
    this.previewG.lineStyle(2, 0xffd166, 0.8);
    this.previewG.strokeCircle(last.x, last.y, 6);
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
        this.spawnExplosionFx(ev.x, ev.y, ev.radius, ev.config.vfx);
        this.cameras.main.shake(140, Math.min(0.008, 0.002 + ev.radius / 40000));
        if (ev.config.carveRadius > 0 && this.terrainTex) {
          const pad = 24;
          paintTerrainRegion(
            this.terrainTex.context, sim.terrain, sim.map.palette,
            ev.x - ev.config.carveRadius - pad,
            ev.y - ev.config.carveRadius - pad,
            (ev.config.carveRadius + pad) * 2,
            (ev.config.carveRadius + pad) * 2,
          );
          this.terrainTex.refresh();
        }
        break;
      }
      case 'terrainRepair': {
        if (this.terrainTex) {
          const pad=ev.radius+12;
          paintTerrainRegion(this.terrainTex.context, sim.terrain, sim.map.palette, ev.x-pad, ev.y-pad, pad*2, pad*2);
          this.terrainTex.refresh();
        }
        this.spawnRing(ev.x, ev.y, ev.radius, 0x74c0fc);
        break;
      }
      case 'pierce': {
        if (this.terrainTex) {
          paintTerrainRegion(this.terrainTex.context, sim.terrain, sim.map.palette, ev.x - 16, ev.y - 16, 32, 32);
          this.terrainTex.refresh();
        }
        this.spawnExplosionFx(ev.x, ev.y, 22, 'none');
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
        if(t)this.floatText(t.x,t.y-62,`${ev.label} +${ev.percent}%`,'#ffdf8c',18);
        break;
      }
      case 'bounce':
        this.spawnRing(ev.x, ev.y, 22, 0xa5d8ff);
        break;
      case 'hit': {
        this.playArt(ev.targetId,ev.crit ? 'critical' : 'hurt',true);
        const target = sim.mobileById(ev.targetId);
        if (target) this.floatText(target.x, target.y - 30, `-${ev.damage}`, ev.crit ? '#ffd166' : '#ffffff', ev.crit ? 26 : 18);
        if (ev.absorbed > 0) this.floatText(target?.x ?? 0, (target?.y ?? 0) - 10, `-${ev.absorbed}`, '#74c0fc', 14);
        break;
      }
      case 'heal': {
        const t = sim.mobileById(ev.targetId);
        if (t) this.floatText(t.x, t.y - 30, `+${ev.amount}`, '#69db7c', 18);
        break;
      }
      case 'shield': {
        const t = sim.mobileById(ev.targetId);
        if (t) this.floatText(t.x, t.y - 30, `+${ev.amount}`, '#74c0fc', 16);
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
          const shots = shooter.config.shots;
          if (ev.shotId !== shots.ss.id) this.playArt(ev.mobileId,ev.shotId === shots.s2.id ? 'shot2' : 'shot1',true);
        }
        break;
      }
      case 'ss': {
        this.playArt(ev.mobileId,'ss',true);
        this.cameras.main.flash(260, 255, 240, 200);
        this.cameras.main.shake(200, 0.005);
        break;
      }
      case 'message':
        pushBattleMessage(ev.text);
        break;
      default:
        break;
    }
  }

  private spawnExplosionFx(x: number, y: number, radius: number, vfx: VfxKind): void {
    const palette = VFX_COLORS[vfx] ?? VFX_COLORS.none;
    const n = bridge.quality === 'low' ? 8 : bridge.quality === 'medium' ? 14 : bridge.quality === 'ultra' ? 30 : 22;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 80 + Math.random() * 240;
      this.sparks.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 60,
        life: 0.5 + Math.random() * 0.5,
        maxLife: 1,
        color: palette[i % palette.length],
        size: 2 + Math.random() * 3,
      });
    }
    this.rings.push({ x, y, r: radius * 0.5, life: 0.35, maxLife: 0.35, color: palette[0] });
    if (this.sparks.length > 400) this.sparks.splice(0, this.sparks.length - 400);
  }

  private spawnRing(x: number, y: number, r: number, color: number): void {
    this.rings.push({ x, y, r, life: 0.3, maxLife: 0.3, color });
  }

  private floatText(x: number, y: number, text: string, color: string, size: number): void {
    const t = this.add.text(x, y, text, {
      fontFamily: 'Arial, sans-serif',
      fontSize: `${size}px`,
      color,
      stroke: '#0a0718',
      strokeThickness: 4,
    }).setOrigin(0.5).setDepth(40);
    this.tweens.add({
      targets: t,
      y: y - 46,
      alpha: 0,
      duration: 900,
      ease: 'Cubic.out',
      onComplete: () => t.destroy(),
    });
  }

  private updateFx(dt: number): void {
    const sim = this.sim;
    if (!sim) return;
    this.fxG.clear();
    for (const s of this.sparks) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 420 * dt;
      s.life -= dt;
      this.fxG.fillStyle(s.color, Math.max(0, s.life / s.maxLife));
      this.fxG.fillCircle(s.x, s.y, s.size);
    }
    this.sparks = this.sparks.filter((s) => s.life > 0);
    for (const r of this.rings) {
      r.life -= dt;
      const t = 1 - r.life / r.maxLife;
      this.fxG.lineStyle(3, r.color, Math.max(0, 1 - t) * 0.8);
      this.fxG.strokeCircle(r.x, r.y, r.r + t * 50);
    }
    this.rings = this.rings.filter((r) => r.life > 0);
  }

  private updateWind(dt: number): void {
    const sim = this.sim;
    if (!sim) return;
    const strength = sim.wind.strength;
    const rad = degToRad(sim.wind.dir);
    const speed = strength * 5;
    this.windG.clear();
    if (strength === 0) return;
    this.windG.lineStyle(1, 0xffffff, 0.22);
    for (const d of this.windDots) {
      d.x += Math.cos(rad) * speed * dt;
      d.y -= Math.sin(rad) * speed * dt;
      d.life -= dt;
      if (d.x < -20) d.x = WORLD_W + 20;
      if (d.x > WORLD_W + 20) d.x = -20;
      if (d.y < -20) d.y = WORLD_H + 20;
      if (d.y > WORLD_H + 20) d.y = -20;
      if (d.life <= 0) {
        d.life = 2 + Math.random() * 3;
        d.x = Math.random() * WORLD_W;
        d.y = Math.random() * WORLD_H * 0.8;
      }
      const len = 6 + strength * 0.5;
      this.windG.lineBetween(d.x, d.y, d.x - Math.cos(rad) * len, d.y + Math.sin(rad) * len);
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
    const z = this.zoomLevel;
    const halfW = Math.min(WORLD_W / 2, this.cameras.main.width / (2 * z));
    const halfH = Math.min(WORLD_H / 2, this.cameras.main.height / (2 * z));
    if (sim.mode === 'training' && !bridge.followCamera) {
      const targets = sim.mobiles.filter(m=>m.alive && (m.isDummy || m.id===sim.activeId));
      for (const m of targets) ty = Math.max(ty,m.y+76-halfH);
    }
    tx = Phaser.Math.Clamp(tx, halfW, WORLD_W - halfW);
    ty = Phaser.Math.Clamp(ty, halfH, WORLD_H - halfH);
    this.camX += (tx - this.camX) * Math.min(1, dt * 6);
    this.camY += (ty - this.camY) * Math.min(1, dt * 6);
    this.cameras.main.setZoom(z);
    this.cameras.main.centerOn(this.camX, this.camY);
  }

  aimWorldAt(x: number, y: number): { x: number; y: number } {
    const camera = this.cameras.main;
    return camera.getWorldPoint(x*camera.width,y*camera.height);
  }

  setZoom(z: number): void {
    this.zoomLevel = z;
  }
}
