import type { PilotConfig } from '../types';
import { cel, css, dark, E, fill, INK, line, lite, mix, P, vivid, type Ctx } from './ink';

export type Mood = 'idle' | 'happy' | 'hurt' | 'fierce' | 'blink';
type Back = 'long' | 'bob' | 'short' | 'twin' | 'pony' | 'spiky';
type Accessory = 'none' | 'tiara' | 'horns' | 'goggles' | 'circlet' | 'ribbon' | 'patch' | 'moon' | 'dragonhorns' | 'compass' | 'mask';
interface Look { back: Back; bangs: 'sweep' | 'even' | 'part' | 'wild'; crown: boolean; acc: Accessory; male?: boolean; coat: 'coat' | 'dress' | 'armor' }

const LOOKS: Record<string, Look> = {
  solen: { back: 'short', bangs: 'sweep', crown: true, acc: 'compass', male: true, coat: 'coat' },
  nera: { back: 'bob', bangs: 'even', crown: false, acc: 'mask', coat: 'coat' },
  seraphina: { back: 'long', bangs: 'part', crown: false, acc: 'tiara', coat: 'dress' },
  lilith: { back: 'twin', bangs: 'wild', crown: false, acc: 'horns', coat: 'dress' },
  mika: { back: 'pony', bangs: 'sweep', crown: true, acc: 'goggles', coat: 'coat' },
  aster: { back: 'short', bangs: 'part', crown: true, acc: 'circlet', male: true, coat: 'armor' },
  yuki: { back: 'pony', bangs: 'even', crown: false, acc: 'ribbon', coat: 'dress' },
  raven: { back: 'spiky', bangs: 'wild', crown: true, acc: 'patch', male: true, coat: 'coat' },
  luna: { back: 'long', bangs: 'even', crown: false, acc: 'moon', coat: 'dress' },
  kael: { back: 'spiky', bangs: 'sweep', crown: true, acc: 'dragonhorns', male: true, coat: 'armor' },
};
const DEFAULT_LOOK: Look = { back: 'short', bangs: 'sweep', crown: true, acc: 'none', coat: 'coat' };
const DEFAULT_COLORS = { hair: 0x6a6480, eyes: 0x74c0fc, outfit: 0x3a3166, accent: 0xffd166 };

export const lookOf = (p: PilotConfig | null): Look => (p && LOOKS[p.id]) || DEFAULT_LOOK;
export const colorsOf = (p: PilotConfig | null) => {
  const c = p?.colors ?? DEFAULT_COLORS;
  return { hair: vivid(c.hair, 98), eyes: vivid(c.eyes, 170), outfit: vivid(c.outfit, 104), accent: vivid(c.accent, 200) };
};

const BANGS: Record<Look['bangs'], string> = {
  sweep: 'Q48 14 42 30 Q36 8 30 -10 Q26 6 12 14 Q18 -4 12 -18 Q2 2 -16 10 Q-8 -8 -12 -20 Q-24 -2 -34 4 Q-36 18 -42 32 Q-50 14 -48 -8',
  even: 'Q50 16 44 34 Q36 20 34 -4 Q30 6 24 8 Q20 0 18 -8 Q14 6 6 9 Q2 2 0 -8 Q-4 6 -12 9 Q-16 0 -18 -8 Q-22 6 -30 6 Q-34 0 -35 -4 Q-37 20 -44 34 Q-50 16 -48 -8',
  part: 'Q52 18 43 40 Q38 16 30 0 Q18 -12 4 -30 Q-10 -10 -28 0 Q-38 16 -43 40 Q-52 18 -48 -8',
  wild: 'Q54 16 46 34 Q40 14 34 -6 Q32 10 20 20 Q20 2 14 -14 Q6 8 -4 16 Q-4 0 -8 -16 Q-16 6 -30 14 Q-26 0 -30 -8 Q-38 14 -48 30 Q-52 12 -48 -8',
};
const DOME = 'M-48 -8 C-52 -48 -26 -64 0 -64 C26 -64 52 -48 48 -8 ';
const SPIKES = 'M-48 -8 C-54 -22 -52 -34 -60 -44 Q-46 -44 -42 -50 Q-44 -62 -50 -70 Q-32 -66 -24 -64 Q-20 -76 -10 -84 Q-6 -72 4 -68 Q16 -78 30 -78 Q26 -66 32 -58 Q44 -60 56 -54 Q48 -44 50 -34 Q54 -20 48 -8 ';

/** Cabello detrás de la cabeza. Origen: centro de la cara. */
export function drawBackHair(ctx: Ctx, pilot: PilotConfig | null, lw = 3.6): void {
  const look = lookOf(pilot);
  const hair = dark(colorsOf(pilot).hair, 0.2);
  const o = { lw };
  switch (look.back) {
    case 'long':
      cel(ctx, P('M-48 -20 C-66 20 -58 70 -76 128 Q-56 124 -50 112 Q-46 128 -36 138 Q-28 116 -20 104 L20 104 Q28 116 36 138 Q46 128 50 112 Q56 124 76 128 C58 70 66 20 48 -20 Z'), hair, o);
      break;
    case 'bob':
      cel(ctx, P('M-50 -20 C-64 10 -62 40 -52 62 Q-40 62 -30 54 L30 54 Q40 62 52 62 C62 40 64 10 50 -20 Z'), hair, o);
      break;
    case 'twin':
      cel(ctx, P('M-44 -34 C-84 -40 -100 10 -86 58 Q-84 86 -98 104 Q-70 100 -64 74 C-56 44 -56 8 -40 -8 Z'), hair, o);
      cel(ctx, P('M44 -34 C84 -40 100 10 86 58 Q84 86 98 104 Q70 100 64 74 C56 44 56 8 40 -8 Z'), hair, o);
      break;
    case 'pony':
      cel(ctx, P('M-20 -52 C-70 -76 -108 -40 -98 14 Q-96 44 -112 62 Q-80 62 -72 34 C-66 4 -60 -16 -34 -24 Z'), hair, o);
      cel(ctx, P('M-46 -20 C-54 10 -52 28 -44 44 L44 44 C52 28 54 10 46 -20 Z'), hair, o);
      break;
    case 'spiky':
      cel(ctx, P('M-46 -30 Q-66 -6 -74 6 Q-60 6 -56 10 Q-62 30 -66 42 Q-50 38 -44 40 Q-42 52 -36 60 L36 60 Q42 52 44 40 Q50 38 66 42 Q62 30 56 10 Q60 6 74 6 Q66 -6 46 -30 Z'), hair, o);
      break;
    default:
      cel(ctx, P('M-48 -20 C-56 10 -52 30 -40 46 L40 46 C52 30 56 10 48 -20 Z'), hair, o);
  }
}

function eye(ctx: Ctx, x: number, y: number, w: number, h: number, iris: number, mood: Mood, side: number, male: boolean, big: boolean): void {
  if (mood === 'blink' || mood === 'happy') {
    line(ctx, mood === 'happy' ? `M${x - w} ${y + 4} Q${x} ${y - h * 0.8} ${x + w} ${y + 4}` : `M${x - w} ${y + 2} Q${x} ${y + 9} ${x + w} ${y + 2}`, INK, big ? 7 : 4.4);
    return;
  }
  if (mood === 'hurt') {
    line(ctx, `M${x - side * w * 0.8} ${y - 8} L${x + side * w * 0.7} ${y + 1} L${x - side * w * 0.8} ${y + 10}`, INK, big ? 7 : 4.6);
    return;
  }
  const hh = mood === 'fierce' || male ? h * 0.84 : h;
  const ball = E(x, y, w, hh);
  fill(ctx, ball, '#ffffff');
  ctx.save();
  ctx.clip(ball);
  const g = ctx.createLinearGradient(0, y - hh, 0, y + hh);
  g.addColorStop(0, css(dark(iris, 0.72)));
  g.addColorStop(0.5, css(iris));
  g.addColorStop(1, css(lite(iris, 0.55)));
  ctx.fillStyle = g;
  ctx.fill(E(x, y + 1, w * 0.84, hh * 0.98));
  fill(ctx, E(x, y + 1, w * 0.36, hh * 0.46), css(dark(iris, 0.85)));
  fill(ctx, E(x, y + hh * 0.66, w * 0.5, hh * 0.24), css(lite(iris, 0.8)), 0.75);
  // Sombra del párpado
  fill(ctx, P(`M${x - w - 2} ${y - hh - 2} H${x + w + 2} V${y - hh * 0.52} Q${x} ${y - hh * 0.72} ${x - w - 2} ${y - hh * 0.4} Z`), '#241a4a', 0.5);
  ctx.restore();
  fill(ctx, E(x - w * 0.34, y - hh * 0.36, w * 0.34, hh * 0.25), '#ffffff');
  fill(ctx, E(x + w * 0.4, y + hh * 0.3, w * 0.17, hh * 0.13), '#ffffff');
  // Pestaña superior gruesa con remate
  const lid = mood === 'fierce' ? side * 3 : 0;
  line(ctx, `M${x - w - 1} ${y - hh * 0.42 - lid} Q${x} ${y - hh * 1.26} ${x + w + 1} ${y - hh * 0.42 + lid}`, INK, big ? 7 : 5);
  if (!male) line(ctx, `M${x + side * w} ${y - hh * 0.5} l${side * 5} -4`, INK, big ? 5 : 3.4);
  line(ctx, `M${x - w * 0.5} ${y + hh} Q${x} ${y + hh * 1.12} ${x + w * 0.5} ${y + hh}`, INK, 2);
}

/** Cabeza anime. `turn` 0 = de frente; 1 = tres cuartos hacia la derecha. */
export function drawHead(ctx: Ctx, pilot: PilotConfig | null, mood: Mood, turn = 0, big = false): void {
  const look = lookOf(pilot);
  const c = colorsOf(pilot);
  const lw = big ? 3.4 : 5;
  const t = turn * 9;
  const skin = 0xffe3cc;
  const male = !!look.male;
  // Orejas y cara
  cel(ctx, E(-41, 14, 7, 10), skin, { lw });
  if (turn < 0.5) cel(ctx, E(41, 14, 7, 10), skin, { lw });
  const face = P(`M-41 -14 C-43 18 -34 36 ${-12 + t * 0.6} 50 Q${t} 56 ${12 + t * 0.6} 50 C36 36 43 18 41 -14 C38 -44 -38 -44 -41 -14 Z`);
  cel(ctx, face, skin, { lw, shade: 0xf5b9a5, dx: -4, dy: -3 });
  // Sombra del flequillo
  ctx.save();
  ctx.clip(face);
  ctx.translate(0, 9);
  fill(ctx, P(DOME + BANGS[look.bangs] + ' Z'), 0xf0a794, 0.75);
  ctx.restore();
  // Rasgos
  const ew = big ? 11.5 : 13;
  const eh = big ? 14.5 : 17;
  const ey = 13;
  eye(ctx, -19 + t, ey, ew, eh, c.eyes, mood, -1, male, big);
  if (look.acc === 'patch') {
    cel(ctx, P(`M${4 + t} 3 H${36 + t * 0.4} L${32 + t * 0.4} 26 Q${20 + t} 34 ${8 + t} 25 Z`), 0x2c2748, { lw });
    line(ctx, `M${8 + t} 4 L-30 -24`, INK, 4);
  } else eye(ctx, 19 + t * 0.7, ey, ew * (1 - turn * 0.12), eh, c.eyes, mood, 1, male, big);
  const brow = mood === 'fierce' ? 6 : mood === 'hurt' ? -5 : male ? 3 : 0;
  line(ctx, `M${-30 + t} ${-9 - brow * 0.5} Q${-20 + t} -14 ${-9 + t} ${-9 + brow}`, css(dark(c.hair, 0.55)), male ? 4.6 : 3.4);
  if (look.acc !== 'patch') line(ctx, `M${30 + t * 0.6} ${-9 - brow * 0.5} Q${20 + t} -14 ${9 + t} ${-9 + brow}`, css(dark(c.hair, 0.55)), male ? 4.6 : 3.4);
  fill(ctx, E(-28 + t, 31, 7, 3.6), '#ff7d8c', 0.55);
  fill(ctx, E(29 + t * 0.4, 31, 7, 3.6), '#ff7d8c', 0.55);
  if (big) line(ctx, `M${1 + t * 1.3} 28 l2 3`, '#c97f72', 2.4);
  if (mood === 'happy' || mood === 'fierce') {
    const mouth = mood === 'happy' ? P(`M${-9 + t} 36 Q${t} 40 ${9 + t} 36 Q${7 + t} 48 ${t} 48 Q${-7 + t} 48 ${-9 + t} 36 Z`)
      : P(`M${-8 + t} 38 L${9 + t} 36 Q${8 + t} 47 ${t} 47 Q${-6 + t} 47 ${-8 + t} 38 Z`);
    fill(ctx, mouth, '#a8304c');
    ctx.save(); ctx.clip(mouth); fill(ctx, E(t, 48, 6, 4), '#ff8f9c'); fill(ctx, P(`M${-12 + t} 34 h24 v5 h-24 z`), '#fff'); ctx.restore();
    ctx.lineWidth = 2.6; ctx.strokeStyle = INK; ctx.stroke(mouth);
  } else if (mood === 'hurt') {
    line(ctx, `M${-7 + t} 42 q3.5 -5 7 0 t7 0`, INK, 3);
  } else {
    line(ctx, male ? `M${-6 + t} 40 Q${2 + t} 42 ${8 + t} 38` : `M${-6 + t} 39 Q${t} 44 ${6 + t} 39`, INK, 2.8);
  }
  // Cabello frontal
  const front = P((look.crown ? SPIKES : DOME) + BANGS[look.bangs] + ' Z');
  cel(ctx, front, c.hair, { lw, dx: -3, dy: -8, shade: dark(c.hair, 0.3) });
  ctx.save();
  ctx.clip(front);
  const tips = ctx.createLinearGradient(0, -40, 0, 38);
  tips.addColorStop(0.45, css(mix(c.hair, c.accent, 0.5)) + '00'); tips.addColorStop(1, css(mix(c.hair, c.accent, 0.5)) + 'c0');
  ctx.fillStyle = tips; ctx.fillRect(-70, -90, 140, 140);
  line(ctx, 'M-34 -46 Q-44 -24 -41 4 M-6 -62 Q-14 -34 -10 -12 M16 -62 Q24 -34 20 -8 M36 -46 Q46 -22 43 6', css(dark(c.hair, 0.34)), big ? 3 : 4);
  ctx.strokeStyle = css(lite(c.hair, 0.62));
  ctx.lineWidth = big ? 6 : 8;
  ctx.setLineDash([30, 6, 12, 14, 22, 200]);
  ctx.lineCap = 'butt';
  ctx.beginPath();
  ctx.ellipse(-2, 4, 40, 40, 0, Math.PI * 1.13, Math.PI * 1.8);
  ctx.stroke();
  ctx.setLineDash([]);
  if (big) {
    line(ctx, 'M-14 -60 Q-22 -40 -22 -22 M4 -62 Q8 -40 4 -26 M22 -58 Q32 -40 31 -20', css(dark(c.hair, 0.42)), 2.2);
  }
  ctx.restore();
  accessory(ctx, look.acc, c, lw);
}

function accessory(ctx: Ctx, acc: Accessory, c: ReturnType<typeof colorsOf>, lw: number): void {
  const a = c.accent;
  switch (acc) {
    case 'tiara':
      cel(ctx, P('M-30 -46 L-22 -58 L-13 -50 L0 -80 L13 -50 L22 -58 L30 -46 Q0 -56 -30 -46 Z'), 0xeaf8ff, { lw });
      fill(ctx, P('M0 -68 l5 9 -5 7 -5 -7 z'), 0x5c7cfa);
      break;
    case 'horns':
      cel(ctx, P('M-34 -46 C-54 -58 -54 -80 -40 -92 C-42 -76 -32 -68 -18 -58 Z'), 0x4a2342, { lw });
      cel(ctx, P('M34 -46 C54 -58 54 -80 40 -92 C42 -76 32 -68 18 -58 Z'), 0x4a2342, { lw });
      break;
    case 'dragonhorns':
      cel(ctx, P('M-36 -42 C-60 -44 -76 -62 -76 -82 C-64 -68 -46 -66 -24 -58 Z'), 0xffd9a0, { lw });
      cel(ctx, P('M36 -42 C60 -44 76 -62 76 -82 C64 -68 46 -66 24 -58 Z'), 0xffd9a0, { lw });
      break;
    case 'goggles':
      line(ctx, 'M-47 -30 Q0 -50 47 -30', INK, 15);
      line(ctx, 'M-47 -30 Q0 -50 47 -30', '#6b4a3a', 9);
      for (const x of [-17, 17]) { cel(ctx, E(x, -42, 15, 13), 0xffb02e, { lw }); cel(ctx, E(x, -42, 9.5, 8), 0x7fe7ff, { lw: 2.6 }); fill(ctx, E(x - 3, -45, 3, 2), '#fff'); }
      break;
    case 'circlet':
      line(ctx, 'M-46 -26 Q0 -46 46 -26', INK, 9); line(ctx, 'M-46 -26 Q0 -46 46 -26', css(a), 4.6);
      cel(ctx, P('M0 -50 l7 11 -7 11 -7 -11 z'), 0xff5f6d, { lw: 2.8 });
      break;
    case 'ribbon':
      cel(ctx, P('M-34 -46 L-62 -66 L-62 -36 Z'), 0xff5f7a, { lw }); cel(ctx, P('M-34 -46 L-12 -72 L-6 -46 Z'), 0xff5f7a, { lw }); cel(ctx, E(-34, -47, 7), 0xffd166, { lw: 3 });
      break;
    case 'moon':
      cel(ctx, P('M34 -62 A15 15 0 1 0 46 -38 A12 12 0 1 1 34 -62 Z'), 0xffe27a, { lw: 3 });
      break;
    case 'compass':
      cel(ctx, P('M34 -46 l5 -13 5 13 13 5 -13 5 -5 13 -5 -13 -13 -5 z'), 0xffd23f, { lw: 3 });
      break;
    case 'mask':
      cel(ctx, P('M22 -62 Q42 -70 58 -50 Q56 -30 42 -26 Q28 -34 22 -62 Z'), 0xf6f2ff, { lw }); line(ctx, 'M34 -52 l6 5 M46 -46 l5 2', '#ff5f7a', 3.4);
      break;
    default: break;
  }
}

/** Retrato de medio cuerpo en un espacio de 200×260. */
export function drawBust(ctx: Ctx, pilot: PilotConfig | null, mood: Mood = 'idle'): void {
  const look = lookOf(pilot);
  const c = colorsOf(pilot);
  ctx.save();
  ctx.translate(100, 112);
  drawBackHair(ctx, pilot, 3.4);
  // Cuello y torso
  const w = look.male ? 74 : 62;
  cel(ctx, P(`M-13 40 L-14 74 L14 74 L13 40 Z`), 0xffd9bf, { lw: 3, shade: 0xe9a08f, dy: 8, dx: 0 });
  cel(ctx, P(`M-14 66 C-${w * 0.7} 72 -${w} 84 -${w + 8} 152 L${w + 8} 152 C${w} 84 ${w * 0.7} 72 14 66 L0 88 Z`), c.outfit, { lw: 3.4 });
  if (look.coat === 'armor') {
    cel(ctx, P(`M-22 70 C-58 60 -${w + 14} 76 -${w + 16} 112 Q-52 104 -34 112 Z`), 0xdfe5f2, { lw: 3.4 });
    cel(ctx, P(`M22 70 C58 60 ${w + 14} 76 ${w + 16} 112 Q52 104 34 112 Z`), 0xdfe5f2, { lw: 3.4 });
    line(ctx, `M-${w + 8} 104 Q-50 94 -34 102 M${w + 8} 104 Q50 94 34 102`, css(c.accent), 5);
    cel(ctx, P('M-22 96 L0 88 L22 96 L16 152 L-16 152 Z'), 0xf3f5fb, { lw: 3 });
    cel(ctx, P('M0 104 l9 13 -9 14 -9 -14 z'), c.accent, { lw: 2.8 });
  } else if (look.coat === 'dress') {
    cel(ctx, P('M-30 70 Q0 104 30 70 L38 88 Q0 126 -38 88 Z'), 0xfffaf2, { lw: 3 });
    cel(ctx, P('M-6 106 L-28 98 L-26 120 Z M6 106 L28 98 L26 120 Z'), c.accent, { lw: 3 });
    cel(ctx, E(0, 108, 7), lite(c.accent, 0.4), { lw: 3 });
    line(ctx, `M-${w - 12} 96 Q-${w - 6} 126 -${w - 8} 152 M${w - 12} 96 Q${w - 6} 126 ${w - 8} 152`, css(c.accent), 3.4);
  } else {
    cel(ctx, P('M-16 64 L-40 78 L-18 118 L0 92 Z'), lite(c.outfit, 0.24), { lw: 3 });
    cel(ctx, P('M16 64 L40 78 L18 118 L0 92 Z'), lite(c.outfit, 0.24), { lw: 3 });
    cel(ctx, P('M-10 88 L10 88 L7 100 L12 140 L0 152 L-12 140 L-7 100 Z'), c.accent, { lw: 3 });
    fill(ctx, E(-w + 18, 118, 5), c.accent); fill(ctx, E(w - 18, 118, 5), c.accent);
  }
  drawHead(ctx, pilot, mood, 0, true);
  ctx.restore();
}

/** Piloto chibi montado, mirando a la derecha. Origen: el asiento. */
export function drawChibi(ctx: Ctx, pilot: PilotConfig | null, mood: Mood): void {
  const c = colorsOf(pilot);
  const look = lookOf(pilot);
  ctx.save();
  // Capa o bufanda al viento
  cel(ctx, P('M-6 -26 C-24 -30 -34 -14 -50 -18 Q-44 -6 -52 4 C-34 6 -22 0 -4 -8 Z'), c.accent, { lw: 3 });
  ctx.save(); ctx.translate(1, -53); ctx.scale(0.62, 0.6); drawBackHair(ctx, pilot, 6); ctx.restore();
  cel(ctx, P('M-10 -26 Q0 -30 10 -26 L15 2 Q0 8 -15 2 Z'), c.outfit, { lw: 3 });
  cel(ctx, P('M-12 -2 Q8 -8 20 2 Q22 10 14 12 L-10 8 Z'), dark(c.outfit, 0.2), { lw: 3 });
  line(ctx, 'M-1 -24 L1 0', css(look.coat === 'armor' ? 0xf3f5fb : c.accent), 4);
  if (mood === 'happy') { line(ctx, 'M9 -20 L25 -38', INK, 11); line(ctx, 'M9 -20 L25 -38', css(c.outfit), 5.4); cel(ctx, E(26, -40, 5), 0xffe3cc, { lw: 2.6 }); }
  else { line(ctx, 'M8 -19 L24 -10', INK, 11); line(ctx, 'M8 -19 L24 -10', css(c.outfit), 5.4); cel(ctx, E(26, -9, 4.6), 0xffe3cc, { lw: 2.6 }); }
  ctx.translate(2, -54);
  ctx.scale(0.64, 0.61);
  drawHead(ctx, pilot, mood, 1, false);
  ctx.restore();
}

export const hairTint = (p: PilotConfig | null): number => mix(colorsOf(p).hair, 0xffffff, 0.2);
