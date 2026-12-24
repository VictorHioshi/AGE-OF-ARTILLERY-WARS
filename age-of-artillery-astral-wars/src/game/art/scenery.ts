import type { MapConfig } from '../types';
import { css, dark, E, fill, lite, mix, P, seeded, type Ctx } from './ink';

export type Ambient = 'petal' | 'ember' | 'snow' | 'mote' | 'leaf' | 'spark' | 'sand';
type Feature = 'gate' | 'pagoda' | 'volcano' | 'city' | 'crystal' | 'ice' | 'ruins' | 'mills' | 'spires' | 'dome' | 'temple' | 'garden';
export interface SceneArt {
  sky: [number, number, number];
  cloud: [number, number];
  sun: { x: number; y: number; r: number; color: number; moon?: boolean };
  far: number; mid: number;
  grass: [number, number]; dirt: [number, number, number];
  ambient: Ambient; ambientColors: number[]; feature: Feature; stars?: boolean;
}

export const SCENES: Record<string, SceneArt> = {
  'puerta-amanecer': { sky: [0x3f7fe8, 0x8fd0ff, 0xffe3b0], cloud: [0xffffff, 0xb9c8f2], sun: { x: 1370, y: 420, r: 74, color: 0xfff0b8 }, far: 0x8fb4ea, mid: 0x6d9adf, grass: [0x8ade57, 0x3fae5a], dirt: [0xd99a62, 0xb4714f, 0x8a4f4d], ambient: 'leaf', ambientColors: [0xffffff, 0xd9ff9e, 0x9df08a], feature: 'gate' },
  sakura: { sky: [0x6fa8f5, 0xffc4dd, 0xfff0e2], cloud: [0xffffff, 0xf0b6d6], sun: { x: 1420, y: 400, r: 80, color: 0xfff6d8 }, far: 0xd9a9e0, mid: 0xb683cf, grass: [0xffb3d0, 0xf0719f], dirt: [0xb98298, 0x8d5c80, 0x653f6c], ambient: 'petal', ambientColors: [0xffb7d3, 0xff8fb8, 0xffe0ec], feature: 'pagoda' },
  inferno: { sky: [0x4a1746, 0xd8433f, 0xffb04a], cloud: [0x8a3050, 0x55193f], sun: { x: 1380, y: 520, r: 120, color: 0xffdf7a }, far: 0x8c2c49, mid: 0x5b1c40, grass: [0xffb23e, 0xf2582f], dirt: [0x7d4050, 0x592a45, 0x3d1b38], ambient: 'ember', ambientColors: [0xffd45e, 0xff7b2e, 0xff4a2e], feature: 'volcano' },
  neotokyo: { sky: [0x1a1650, 0x6a3bb8, 0xff7ab0], cloud: [0xa06bdc, 0x5d3aa6], sun: { x: 1400, y: 440, r: 92, color: 0xffd3e2, moon: true }, far: 0x4a3aa0, mid: 0x2f2674, grass: [0x3df2e2, 0x18a9c9], dirt: [0x5b5f9c, 0x40427a, 0x2b2b5a], ambient: 'spark', ambientColors: [0x63f7ff, 0xff7bd2, 0xffffff], feature: 'city', stars: true },
  astral: { sky: [0x141a5e, 0x2c6fb8, 0x7fe9dc], cloud: [0x9ff2ee, 0x4d9fcf], sun: { x: 1330, y: 430, r: 130, color: 0xffb7ea, moon: true }, far: 0x3f7fc0, mid: 0x2c5fa4, grass: [0x8dffd8, 0x2fc7b5], dirt: [0x5d7fc4, 0x435a9e, 0x2f3d7a], ambient: 'mote', ambientColors: [0x9dfff0, 0xffd1f6, 0xffffff], feature: 'crystal', stars: true },
  glacial: { sky: [0x2e6fd6, 0x86d4ff, 0xe9fbff], cloud: [0xffffff, 0xaacdf0], sun: { x: 1430, y: 400, r: 62, color: 0xffffff }, far: 0x9ccbf2, mid: 0x6ea6e0, grass: [0xffffff, 0xaee4ff], dirt: [0x7fb4e6, 0x5a8bcb, 0x4467a8], ambient: 'snow', ambientColors: [0xffffff, 0xdff4ff], feature: 'ice' },
  solaris: { sky: [0x3f9ee6, 0xffd98a, 0xfff1c4], cloud: [0xfffaf0, 0xf0c894], sun: { x: 1380, y: 410, r: 110, color: 0xfffbe0 }, far: 0xe8b476, mid: 0xcf8d58, grass: [0xffe27a, 0xf0a93c], dirt: [0xe0a05a, 0xba7446, 0x8f5140], ambient: 'sand', ambientColors: [0xfff0b8, 0xffd98a], feature: 'ruins' },
  vortex: { sky: [0x2b8fb0, 0x8fe6d2, 0xf4ffd9], cloud: [0xffffff, 0x9fd8cf], sun: { x: 1450, y: 410, r: 66, color: 0xfffbd0 }, far: 0x79c3b8, mid: 0x4f9f9d, grass: [0xb9f25c, 0x4fb85e], dirt: [0xa39a6b, 0x7b7560, 0x565650], ambient: 'leaf', ambientColors: [0xd9ff7a, 0x7be08a, 0xffffff], feature: 'mills' },
  stormspire: { sky: [0x1b1c56, 0x5a56b8, 0xc7a8f0], cloud: [0x8f86d8, 0x4d489c], sun: { x: 1400, y: 430, r: 70, color: 0xefe0ff, moon: true }, far: 0x4b479c, mid: 0x343276, grass: [0xc7b4ff, 0x7f6be0], dirt: [0x6a66a4, 0x4c4882, 0x343160], ambient: 'spark', ambientColors: [0xfff27a, 0xc9b8ff], feature: 'spires' },
  prism: { sky: [0x5a4fd0, 0xff9ac8, 0xffe6c4], cloud: [0xfff0f8, 0xe59ad0], sun: { x: 1420, y: 420, r: 84, color: 0xfff3d0 }, far: 0xb77bd0, mid: 0x8c56b4, grass: [0xff9fdc, 0xc858c0], dirt: [0x9a6bb4, 0x714c94, 0x503673], ambient: 'mote', ambientColors: [0xffffff, 0xffb1da, 0xa9f0ff], feature: 'dome' },
  sunwell: { sky: [0x7a3f9e, 0xff8a5c, 0xffe08a], cloud: [0xffd9b0, 0xe58a7a], sun: { x: 1000, y: 470, r: 140, color: 0xfff6c0 }, far: 0xb75c6c, mid: 0x8a3f60, grass: [0xffd45e, 0xf0873c], dirt: [0x8d5566, 0x673b58, 0x482845], ambient: 'mote', ambientColors: [0xffe9a0, 0xffc45e], feature: 'temple' },
  moonwake: { sky: [0x111a56, 0x3458b4, 0x9cc7ff], cloud: [0xb5d2ff, 0x5f82cf], sun: { x: 1340, y: 420, r: 128, color: 0xfdf7d8, moon: true }, far: 0x4a6cc0, mid: 0x31509f, grass: [0xb9f0ff, 0x5aa8ec], dirt: [0x5a74b8, 0x415594, 0x2d3a70], ambient: 'mote', ambientColors: [0xfff2a8, 0xc8f0ff], feature: 'garden', stars: true },
};
export const sceneOf = (map: MapConfig): SceneArt => SCENES[map.id] ?? SCENES['puerta-amanecer'];

const W = 1920;
const H = 1080;

/** Cúmulo de verano: base plana, copas redondas y una sola sombra dura. */
export function cumulus(ctx: Ctx, x: number, y: number, w: number, h: number, light: number, shade: number, seed: number): void {
  const rng = seeded(seed);
  const puffs: [number, number, number][] = [];
  const n = 9;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const top = Math.sin(t * Math.PI) ** 0.75;
    const r = h * (0.17 + 0.2 * top) * (0.8 + rng() * 0.45);
    puffs.push([x + (t - 0.5) * w * 0.86, y - top * h * (0.38 + rng() * 0.28) - r * 0.2, r]);
    if (top > 0.6) puffs.push([x + (t - 0.5) * w * 0.7 + rng() * 20, y - h * 0.24, r * 1.1]);
  }
  const body = new Path2D();
  for (const [px, py, r] of puffs) { body.moveTo(px + r, py); body.arc(px, py, r, 0, Math.PI * 2); }
  ctx.save();
  ctx.beginPath(); ctx.rect(x - w, y - h * 2, w * 2, h * 2); ctx.clip();
  fill(ctx, body, shade);
  ctx.clip(body);
  for (const [px, py, r] of puffs) fill(ctx, E(px - r * 0.06, py - r * 0.1, r * 0.95), mix(light, shade, 0.5));
  for (const [px, py, r] of puffs) fill(ctx, E(px - r * 0.18, py - r * 0.28, r * 0.86), light);
  for (const [px, py, r] of puffs) fill(ctx, E(px + r * 0.34, py + r * 0.34, r * 0.3, r * 0.2), mix(light, shade, 0.28), 0.5);
  const g = ctx.createLinearGradient(0, y - h * 0.34, 0, y);
  g.addColorStop(0, css(shade) + '00'); g.addColorStop(1, css(shade));
  ctx.fillStyle = g; ctx.fillRect(x - w, y - h * 0.34, w * 2, h * 0.34);
  ctx.restore();
}

function hills(ctx: Ctx, y: number, amp: number, color: number, seed: number): void {
  const rng = seeded(seed);
  const a = rng() * 6; const b = rng() * 6;
  const p = new Path2D(); p.moveTo(0, H);
  for (let x = 0; x <= W; x += 16) p.lineTo(x, y + Math.sin(x * 0.0042 + a) * amp + Math.sin(x * 0.011 + b) * amp * 0.35);
  p.lineTo(W, H); p.closePath();
  const g = ctx.createLinearGradient(0, y - amp, 0, y + 240);
  g.addColorStop(0, css(color)); g.addColorStop(1, css(lite(color, 0.42)));
  ctx.fillStyle = g; ctx.fill(p);
}
function tree(ctx: Ctx, x: number, y: number, s: number, leaf: number, trunk: number): void {
  fill(ctx, P(`M${x - 5 * s} ${y} Q${x} ${y - 26 * s} ${x - 9 * s} ${y - 50 * s} L${x + 7 * s} ${y - 50 * s} Q${x + 3 * s} ${y - 22 * s} ${x + 7 * s} ${y} Z`), trunk);
  const puffs = [[-24, -58, 20], [22, -60, 21], [0, -78, 26], [-10, -52, 18], [12, -48, 17]];
  for (const [a, b, r] of puffs) fill(ctx, E(x + a * s, y + b * s, r * s), dark(leaf, 0.26));
  for (const [a, b, r] of puffs) fill(ctx, E(x + (a - 3) * s, y + (b - 5) * s, r * s * 0.82), leaf);
  fill(ctx, E(x - 8 * s, y - 88 * s, 8 * s, 5 * s), lite(leaf, 0.5));
}
function islet(ctx: Ctx, x: number, y: number, w: number, grass: number, rock: number, seed: number): void {
  const rng = seeded(seed);
  let d = `M${x - w} ${y} `;
  for (let i = 1; i < 7; i++) d += `L${x - w + (i * w * 2) / 7} ${y + Math.sin((i / 7) * Math.PI) * w * (0.62 + rng() * 0.5)} `;
  const p = P(d + `L${x + w} ${y} Z`);
  fill(ctx, p, dark(rock, 0.2)); ctx.save(); ctx.clip(p); ctx.translate(-w * 0.3, -w * 0.1); fill(ctx, p, rock); ctx.restore();
  fill(ctx, P(`M${x - w - 5} ${y + 2} Q${x} ${y - w * 0.3} ${x + w + 5} ${y + 2} Q${x + w * 0.5} ${y + 17} ${x} ${y + 10} Q${x - w * 0.5} ${y + 19} ${x - w - 5} ${y + 2} Z`), grass);
}
function pagoda(ctx: Ctx, x: number, y: number, s: number, wall: number, roof: number): void {
  for (let i = 0; i < 4; i++) {
    const w = (64 - i * 11) * s; const yy = y - i * 46 * s;
    fill(ctx, P(`M${x - w * 0.62} ${yy} h${w * 1.24} v${-34 * s} h${-w * 1.24} z`), wall); fill(ctx, P(`M${x + w * 0.2} ${yy} h${w * 0.42} v${-34 * s} h${-w * 0.42} z`), dark(wall, 0.22));
    fill(ctx, P(`M${x - 5 * s} ${yy} h${10 * s} v${-16 * s} h${-10 * s} z`), 0xffe08a);
    fill(ctx, P(`M${x - w * 1.2} ${yy - 26 * s} Q${x - w * 0.6} ${yy - 34 * s} ${x - w * 0.42} ${yy - 52 * s} H${x + w * 0.42} Q${x + w * 0.6} ${yy - 34 * s} ${x + w * 1.2} ${yy - 26 * s} Q${x} ${yy - 18 * s} ${x - w * 1.2} ${yy - 26 * s} Z`), roof);
    fill(ctx, P(`M${x + w * 0.1} ${yy - 52 * s} H${x + w * 0.42} Q${x + w * 0.6} ${yy - 34 * s} ${x + w * 1.2} ${yy - 26 * s} Q${x + w * 0.6} ${yy - 21 * s} ${x + w * 0.24} ${yy - 21 * s} Z`), dark(roof, 0.28));
  }
  fill(ctx, P(`M${x - 3 * s} ${y - 186 * s} h${6 * s} l${-3 * s} ${-44 * s} z`), roof);
}
function peak(ctx: Ctx, x: number, y: number, w: number, h: number, c: number, cap?: number): void {
  fill(ctx, P(`M${x - w} ${y} L${x} ${y - h} L${x + w} ${y} Z`), c); fill(ctx, P(`M${x} ${y - h} L${x + w} ${y} L${x + w * 0.16} ${y} L${x - w * 0.06} ${y - h * 0.55} Z`), dark(c, 0.24));
  if (cap !== undefined) { fill(ctx, P(`M${x - w * 0.34} ${y - h * 0.66} L${x} ${y - h} L${x + w * 0.34} ${y - h * 0.66} L${x + w * 0.17} ${y - h * 0.72} L${x + w * 0.05} ${y - h * 0.58} L${x - w * 0.09} ${y - h * 0.72} L${x - w * 0.2} ${y - h * 0.6} Z`), cap); fill(ctx, P(`M${x} ${y - h} L${x + w * 0.34} ${y - h * 0.66} L${x + w * 0.17} ${y - h * 0.72} L${x + w * 0.05} ${y - h * 0.6} Z`), dark(cap, 0.18)); }
}
function shard(ctx: Ctx, x: number, y: number, w: number, h: number, c: number, lean = 0): void {
  fill(ctx, P(`M${x - w} ${y} L${x - w * 0.8 + lean} ${y - h * 0.7} L${x + lean * 1.5} ${y - h} L${x + w * 0.8 + lean} ${y - h * 0.62} L${x + w} ${y} Z`), c);
  fill(ctx, P(`M${x + lean * 1.5} ${y - h} L${x + w * 0.8 + lean} ${y - h * 0.62} L${x + w} ${y} L${x + w * 0.1} ${y} Z`), dark(c, 0.25)); fill(ctx, P(`M${x - w * 0.62} ${y - 8} L${x - w * 0.5 + lean} ${y - h * 0.62} L${x - w * 0.24 + lean} ${y - h * 0.7} L${x - w * 0.36} ${y - 8} Z`), lite(c, 0.55), 0.7);
}

function feature(ctx: Ctx, s: SceneArt): void {
  const rng = seeded(77);
  switch (s.feature) {
    case 'gate': {
      const st = 0xcfd8f4;
      fill(ctx, P('M770 820 L782 560 H842 L850 820 Z M1070 820 L1078 560 H1138 L1150 820 Z'), st); fill(ctx, P('M820 820 L816 560 H842 L850 820 Z M1118 820 L1112 560 H1138 L1150 820 Z'), dark(st, 0.24));
      fill(ctx, P('M690 566 Q960 500 1230 566 L1246 514 Q960 440 674 514 Z'), st); fill(ctx, P('M690 566 Q960 500 1230 566 L1236 546 Q960 480 684 546 Z'), dark(st, 0.26)); fill(ctx, P('M800 640 h320 v26 h-320 z'), dark(st, 0.12));
      fill(ctx, E(960, 556, 34), 0xffd75e); fill(ctx, E(960, 556, 20), 0xfff4c2);
      for (const [x, y, w] of [[300, 500, 104], [1610, 560, 120], [540, 640, 54], [1370, 690, 46]] as const) { islet(ctx, x, y, w, 0x7cd86a, 0xa9a0d0, x); tree(ctx, x - w * 0.3, y - 6, w / 95, 0x6fd06a, 0x8a6a78); if (w > 90) { fill(ctx, P(`M${x + w * 0.4} ${y + 4} h13 l-3 230 h-7 z`), 0xffffff, 0.7); tree(ctx, x + w * 0.2, y - 8, w / 150, 0x8de07a, 0x8a6a78); } }
      break;
    }
    case 'pagoda':
      pagoda(ctx, 960, 800, 1.7, 0xfff1ea, 0xd2557f); pagoda(ctx, 420, 780, 0.95, 0xf7dbe6, 0xb7609a);
      for (const [x, y, k] of [[180, 800, 1.7], [660, 815, 1.25], [1240, 812, 1.5], [1500, 800, 1.9], [1780, 810, 1.5]]) tree(ctx, x, y, k, 0xff9dc4, 0x7a4a6a);
      break;
    case 'volcano':
      peak(ctx, 1010, 860, 560, 420, 0x6d2347); fill(ctx, P('M930 500 L1010 440 L1090 500 Q1010 530 930 500 Z'), 0xffd45e); fill(ctx, P('M990 505 q-20 90 -70 150 q-14 80 -60 160 h40 q30 -90 50 -150 q50 -60 56 -160 z M1040 508 q30 100 90 170 l40 130 h-34 q-20 -80 -50 -116 q-50 -70 -64 -184 z'), 0xff7a2e);
for (const [k, c] of [[0, 0x4a1640], [1, 0x7a2a4e]] as const) for (let i = 0; i < 13; i++) fill(ctx, E(1010 + i * 27 - k * 7 + Math.sin(i * 2.1) * 16, 432 - i * 21 - k * 9, (30 + i * 8) * (k ? 0.84 : 1)), c);
      for (let i = 0; i < 12; i++) shard(ctx, i * 175 + rng() * 60, 880, 30 + rng() * 26, 110 + rng() * 130, 0x4a183c, rng() * 40 - 20);
      break;
    case 'city':
      for (let row = 0; row < 2; row++) for (let x = -20; x < W; ) {
        const w = 60 + rng() * 80; const h = (row ? 150 : 250) + rng() * (row ? 170 : 230); const c = row ? 0x2b2270 : 0x4d3aa8; const y = 900 - h;
        fill(ctx, P(`M${x} 900 V${y} h${w} V900 z`), c); fill(ctx, P(`M${x + w * 0.7} 900 V${y} h${w * 0.3} V900 z`), dark(c, 0.3)); if (rng() < 0.4) fill(ctx, P(`M${x + w * 0.4} ${y} l4 -46 4 46 z`), c);
        for (let wy = y + 14; wy < 880; wy += 20) for (let wx = x + 9; wx < x + w - 12; wx += 17) if (rng() < 0.42) fill(ctx, P(`M${wx} ${wy} h8 v9 h-8 z`), [0xffe27a, 0x7ff6ff, 0xff9ad8][Math.floor(rng() * 3)], row ? 0.95 : 0.6);
        if (row && rng() < 0.55) { const n = rng() < 0.5 ? 0xff4fa8 : 0x3df2e2; fill(ctx, P(`M${x + 8} ${y + 26} h20 v88 h-20 z`), n); fill(ctx, P(`M${x + 13} ${y + 34} h10 v12 h-10 z M${x + 13} ${y + 54} h10 v12 h-10 z M${x + 13} ${y + 74} h10 v12 h-10 z`), '#fff'); }
        x += w + (row ? 14 : 4);
      }
      break;
    case 'crystal':
      ctx.save(); ctx.translate(s.sun.x, s.sun.y); ctx.rotate(-0.3); ctx.lineWidth = 20; ctx.strokeStyle = '#ffe9a8'; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.ellipse(0, 0, 226, 48, 0, -0.12, Math.PI + 0.12); ctx.stroke(); ctx.restore();
      for (let i = 0; i < 15; i++) shard(ctx, i * 140 + rng() * 60, 900, 26 + rng() * 30, 150 + rng() * 250, mix(0x63d9f0, 0xc58af5, rng()), rng() * 60 - 30);
      break;
    case 'ice':
      ctx.save(); ctx.globalAlpha = 0.35; for (const [y, c] of [[330, '#8effd8'], [380, '#b3a4ff']] as const) { ctx.strokeStyle = c; ctx.lineWidth = 46; ctx.beginPath(); ctx.moveTo(-40, y); ctx.bezierCurveTo(500, y - 150, 900, y + 140, 1960, y - 90); ctx.stroke(); } ctx.restore();
      for (const [x, w, h] of [[260, 330, 390], [760, 380, 470], [1230, 330, 360], [1660, 390, 440]]) peak(ctx, x, 880, w, h, 0x7fb2ec, 0xffffff); for (let i = 0; i < 9; i++) shard(ctx, i * 230 + 60, 890, 24, 90 + rng() * 80, 0xbfeaff, rng() * 30 - 15);
      break;
    case 'ruins':
      peak(ctx, 620, 830, 330, 300, 0xe6ad68); peak(ctx, 1120, 840, 250, 220, 0xdca060); peak(ctx, 1590, 830, 300, 260, 0xe6ad68);
      for (const x of [180, 300, 880, 960, 1390]) { const h = 130 + rng() * 120; fill(ctx, P(`M${x} 850 v${-h} h34 v${h} z`), 0xf7d9a0); fill(ctx, P(`M${x + 22} 850 v${-h} h12 v${h} z`), 0xc98d5c); fill(ctx, P(`M${x - 8} ${850 - h} h50 v-16 h-50 z`), 0xffe9bc); }
      break;
    case 'mills':
      for (const [x, y, k] of [[380, 800, 1.2], [960, 780, 1.7], [1520, 800, 1.35]]) {
        fill(ctx, P(`M${x - 34 * k} ${y} L${x - 20 * k} ${y - 150 * k} H${x + 20 * k} L${x + 34 * k} ${y} Z`), 0xfff6e2); fill(ctx, P(`M${x + 6 * k} ${y} L${x + 4 * k} ${y - 150 * k} H${x + 20 * k} L${x + 34 * k} ${y} Z`), 0xc9cbd8); fill(ctx, P(`M${x - 27 * k} ${y - 146 * k} L${x} ${y - 190 * k} L${x + 27 * k} ${y - 146 * k} Z`), 0xe8635a);
        for (let i = 0; i < 4; i++) { ctx.save(); ctx.translate(x, y - 150 * k); ctx.rotate(0.4 + (i * Math.PI) / 2); fill(ctx, P(`M-3 0 h6 v${-112 * k} h-6 z M3 ${-22 * k} h${24 * k} v${-88 * k} h${-24 * k} z`), 0xffffff); fill(ctx, P(`M3 ${-46 * k} h${24 * k} v-5 h${-24 * k} z M3 ${-78 * k} h${24 * k} v-5 h${-24 * k} z`), 0x9fc4c4); ctx.restore(); } fill(ctx, E(x, y - 150 * k, 8 * k), 0xffc93d);
      }
      for (const x of [140, 660, 1250, 1790]) tree(ctx, x, 815, 1.2, 0x6cc66a, 0x7a6a58);
      break;
    case 'spires':
      for (const [x, h, w] of [[230, 330, 40], [520, 250, 30], [860, 440, 54], [1240, 300, 38], [1560, 390, 46], [1810, 260, 32]]) {
        fill(ctx, P(`M${x - w} 880 L${x - w * 0.7} ${880 - h} H${x + w * 0.7} L${x + w} 880 Z`), 0x443f92); fill(ctx, P(`M${x + w * 0.2} 880 L${x + w * 0.2} ${880 - h} H${x + w * 0.7} L${x + w} 880 Z`), 0x2c2968); fill(ctx, P(`M${x - w} ${880 - h} L${x} ${880 - h - w * 2.6} L${x + w} ${880 - h} Z`), 0x7a62e0);
        fill(ctx, E(x, 880 - h - w * 2.6, 13), 0xfff27a); for (let i = 0; i < 3; i++) fill(ctx, P(`M${x - 7} ${880 - h + 40 + i * 62} h14 v26 h-14 z`), 0xffe27a);
      }
      fill(ctx, P('M1060 170 l-46 118 30 -6 -40 116 96 -148 -34 6 32 -86 z'), 0xfff7b0, 0.9);
      break;
    case 'dome':
      for (const [x, y, k] of [[960, 830, 1.9], [420, 820, 1], [1560, 820, 1.2]]) {
        fill(ctx, P(`M${x - 90 * k} ${y} v${-70 * k} h${180 * k} v${70 * k} z`), 0xe5c6f2); fill(ctx, P(`M${x + 30 * k} ${y} v${-70 * k} h${60 * k} v${70 * k} z`), 0xb18ad0); fill(ctx, P(`M${x - 84 * k} ${y - 70 * k} A${84 * k} ${84 * k} 0 0 1 ${x + 84 * k} ${y - 70 * k} Z`), 0xa8e6ff); fill(ctx, P(`M${x + 14 * k} ${y - 153 * k} A${84 * k} ${84 * k} 0 0 1 ${x + 84 * k} ${y - 70 * k} H${x + 30 * k} Z`), 0x7fb2ea);
        fill(ctx, P(`M${x - 13 * k} ${y - 110 * k} l${74 * k} ${-92 * k} l${20 * k} ${16 * k} l${-70 * k} ${96 * k} z`), 0xfff4fb); fill(ctx, E(x + 72 * k, y - 196 * k, 15 * k), 0xff8fd0);
      } break;
    case 'temple':
      fill(ctx, P('M560 860 h800 l-60 -60 h-680 z M640 800 h640 l-40 -44 h-560 z'), 0xc77a66); for (let i = 0; i < 7; i++) { const x = 690 + i * 82; fill(ctx, P(`M${x} 756 v-190 h38 v190 z`), 0xffd9a0); fill(ctx, P(`M${x + 24} 756 v-190 h14 v190 z`), 0xd98f6a); }
      fill(ctx, P('M640 566 h640 l-320 -150 z'), 0xffe6b0); fill(ctx, P('M960 416 l320 150 h-250 z'), 0xe0a074); fill(ctx, E(960, 516, 28), 0xff8a4a); fill(ctx, E(960, 516, 14), 0xfff6c0);
      break;
    case 'garden':
      pagoda(ctx, 700, 810, 1.35, 0xcfdcff, 0x4668c4); pagoda(ctx, 1600, 800, 0.9, 0xb9c9f5, 0x3a58ae); for (const [x, k] of [[220, 1.7], [470, 1.1], [1080, 1.4], [1360, 1.1], [1810, 1.5]]) tree(ctx, x, 815, k, 0x86b9ff, 0x3a3f7a);
      for (let i = 0; i < 9; i++) { const x = 160 + i * 205; const y = 560 + rng() * 170; fill(ctx, E(x, y, 26), 0xffe9a0, 0.3); fill(ctx, E(x, y, 10, 13), 0xffd45e); fill(ctx, E(x, y, 5, 7), 0xfffbe0); }
      break;
  }
}

function paintSky(ctx: Ctx, s: SceneArt): void {
  const g = ctx.createLinearGradient(0, 120, 0, 860);
  g.addColorStop(0, css(s.sky[0])); g.addColorStop(0.52, css(s.sky[1])); g.addColorStop(1, css(s.sky[2]));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const rng = seeded(9);
  if (s.stars) for (let i = 0; i < 170; i++) { const x = rng() * W; const y = rng() * 620; const r = 0.8 + rng() * 2; fill(ctx, i % 9 ? E(x, y, r) : P(`M${x} ${y - 9} l2 7 7 2 -7 2 -2 7 -2 -7 -7 -2 7 -2 z`), '#ffffff', 0.35 + rng() * 0.6); }
  const { x, y, r, color, moon } = s.sun;
  if (!moon) { ctx.save(); ctx.translate(x, y); for (let i = 0; i < 14; i++) { ctx.rotate((Math.PI * 2) / 14); fill(ctx, P(`M0 0 L-46 -1500 L46 -1500 Z`), color, 0.09); } ctx.restore(); }
  fill(ctx, E(x, y, r * 1.9), color, 0.16); fill(ctx, E(x, y, r * 1.4), color, 0.24); fill(ctx, E(x, y, r), color);
  if (moon) for (const [a, b, c] of [[-0.35, -0.2, 0.22], [0.25, 0.3, 0.28], [0.38, -0.35, 0.13], [-0.2, 0.5, 0.12]]) fill(ctx, E(x + a * r, y + b * r, c * r), dark(color, 0.12));
}

function paintFar(ctx: Ctx, s: SceneArt): void {
  const [cl, cs] = s.cloud;
  for (const [cx, cy, w, h, k] of [[180, 700, 620, 300, 1], [760, 730, 560, 210, 2], [1300, 740, 640, 250, 3], [1810, 700, 560, 330, 4]]) cumulus(ctx, cx, cy, w, h, mix(cl, s.sky[1], 0.16), mix(cs, s.sky[1], 0.2), k * 31);
  hills(ctx, 760, 34, s.far, 5);
  feature(ctx, s);
}

function paintNear(ctx: Ctx, s: SceneArt): void {
  const [cl, cs] = s.cloud;
  // Bosque de copas redondas que separa el plano medio del cercano.
  const leaf = mix(s.grass[1], s.mid, 0.45);
  const rng = seeded(61);
  for (let row = 0; row < 2; row++) {
    const tone = row ? leaf : mix(leaf, s.far, 0.45);
    const crowns: [number, number, number][] = [];
    for (let x = -20; x < W + 40; x += 30 + rng() * 34) crowns.push([x, 838 + row * 34 - rng() * 26, 25 + rng() * 23]);
    for (const [x, y, r] of crowns) { fill(ctx, E(x, y, r), dark(tone, 0.34)); fill(ctx, P(`M${x - r} ${y} h${r * 2} v90 h${-r * 2} z`), dark(tone, 0.34)); }
    for (const [x, y, r] of crowns) { fill(ctx, E(x - r * 0.14, y - r * 0.18, r * 0.8), tone); fill(ctx, E(x - r * 0.34, y - r * 0.42, r * 0.36, r * 0.26), lite(tone, 0.4)); }
  }
  hills(ctx, 890, 20, s.mid, 8);
  // Mar de nubes bajo la arena
  for (let i = 0; i < 8; i++) cumulus(ctx, i * 280 + 20, 1090, 520, 250 + (i % 3) * 34, cl, mix(cs, s.mid, 0.2), 200 + i);
}

export type SceneLayer = 'sky' | 'far' | 'near';
/** Capas del fondo, de atrás hacia delante, para el desplazamiento con profundidad. */
export function paintLayer(ctx: Ctx, s: SceneArt, layer: SceneLayer): void {
  if (layer === 'sky') paintSky(ctx, s);
  else if (layer === 'far') paintFar(ctx, s);
  else paintNear(ctx, s);
}
export function paintBackdrop(ctx: Ctx, s: SceneArt): void {
  paintSky(ctx, s); paintFar(ctx, s); paintNear(ctx, s);
}

/** Nube suelta para las capas que derivan con el viento. */
export function paintLooseCloud(ctx: Ctx, s: SceneArt, seed: number, w: number, h: number): void {
  cumulus(ctx, w / 2, h - 6, w * 0.86, h * 0.8, s.cloud[0], s.cloud[1], seed);
}
