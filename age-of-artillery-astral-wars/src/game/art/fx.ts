import type { MobileConfig } from '../types';
import { cel, css, E, fill, INK, line, P, seeded, type Ctx } from './ink';

// Origen de auras, alas y efectos: el centro del mobile. Suelo en y=44, cabeza del piloto en (-14,-86).
export const FX = { w: 340, h: 300, x: 170, y: 206, frames: 10 };
/** Luz suave que cada aura proyecta en la escena. */
export const AURA_LIGHT: Record<string, number> = { flame: 0xff7a2e, petals: 0xff9cc8, arcane: 0x5f7dff, storm: 0x8f7bff, ice: 0x7fdcff, royal: 0xffd25e, eclipse: 0xb05cff };
export const PET = { w: 84, h: 84, x: 42, y: 48, frames: 8 };
type Draw = (ctx: Ctx, t: number, f: number) => void;
interface Fx { back?: Draw; front?: Draw }
const TAU = Math.PI * 2;

const star = (x: number, y: number, r: number, k = 0.28): Path2D => {
  let d = '';
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU - Math.PI / 2; const q = i % 2 ? r * k : r; d += `${i ? 'L' : 'M'}${x + Math.cos(a) * q} ${y + Math.sin(a) * q} `; }
  return P(d + 'Z');
};
const tongue = (x: number, y: number, w: number, h: number, sway: number): Path2D =>
  P(`M${x - w} ${y} C${x - w * 1.2} ${y - h * 0.4} ${x - w * 0.2 + sway * 0.4} ${y - h * 0.5} ${x + sway} ${y - h} C${x + w * 0.5 + sway * 0.5} ${y - h * 0.6} ${x + w * 1.3} ${y - h * 0.35} ${x + w} ${y} Q${x} ${y + w * 0.7} ${x - w} ${y} Z`);
/** Partículas en bucle perfecto: cada una recorre su vida una vez por ciclo. */
function loop(n: number, seed: number, t: number, each: (p: number, r: () => number, i: number) => void): void {
  for (let i = 0; i < n; i++) { const r = seeded(seed * 97 + i * 31); each((t + r()) % 1, r, i); }
}
function bolt(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, rng: () => number, c: number, w = 5): void {
  let d = `M${x0} ${y0} `; const n = 6; const len = Math.hypot(x1 - x0, y1 - y0);
  for (let i = 1; i < n; i++) { const k = i / n; d += `L${x0 + (x1 - x0) * k + (rng() - 0.5) * len * 0.3} ${y0 + (y1 - y0) * k + (rng() - 0.5) * len * 0.3} `; }
  d += `L${x1} ${y1}`; line(ctx, d, css(c), w); line(ctx, d, '#ffffff', w * 0.45);
}
const orbit = (n: number, t: number, front: boolean, each: (x: number, y: number, a: number, i: number) => void, rx = 128, ry = 30, cy = -14, tilt = -0.16): void => {
  for (let i = 0; i < n; i++) { const a = (i / n + t / 1) * TAU; if (Math.sin(a) > 0 !== front) continue; const x = Math.cos(a) * rx; each(x, cy + Math.sin(a) * ry + x * tilt, a, i); }
};
const petal = (ctx: Ctx, x: number, y: number, a: number, s: number, c: number) => {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(s, s * (0.55 + 0.45 * Math.abs(Math.cos(a * 1.5))));
  cel(ctx, P('M-9 0 C-6 -9 5 -9 9 -3 L6 0 L9 3 C5 9 -6 9 -9 0 Z'), c, { lw: 1.6, dx: -2, dy: -2 }); ctx.restore();
};
const flame = (ctx: Ctx, x: number, y: number, w: number, h: number, sway: number, c: [number, number, number]) => {
  fill(ctx, tongue(x, y, w, h, sway), c[0]); fill(ctx, tongue(x, y, w * 0.68, h * 0.7, sway * 0.6), c[1]); fill(ctx, tongue(x, y, w * 0.36, h * 0.42, sway * 0.3), c[2]);
};
const FIRE: [number, number, number] = [0xff5a2b, 0xffb52e, 0xfff6c4];

export const AURAS: Record<string, Fx> = {
  flame: {
    back(ctx, t) {
            for (let i = 0; i < 9; i++) { const k = (i / 8 - 0.5) * 2; const pulse = Math.sin((t * 2 + i * 0.37) * TAU); flame(ctx, k * 92, 42 - (1 - k * k) * 6, 21, 70 + (1 - k * k) * 118 + pulse * 20, Math.sin((t + i * 0.21) * TAU) * 15 - k * 26, FIRE); }
    },
    front(ctx, t) {
      loop(14, 3, t, (p, r) => { const x = (r() - 0.5) * 210 + Math.sin((p + r()) * TAU) * 9; fill(ctx, star(x, 40 - p * 190, 8 * (1 - p) + 2, 0.5), p < 0.5 ? 0xffe07a : 0xff7a2e); });
      for (const x of [-94, -62, 74, 104]) flame(ctx, x, 46, 11, 26 + Math.sin((t * 2 + x) * TAU) * 7, 5, FIRE);
    },
  },
  petals: {
    back(ctx, t) { orbit(16, t, false, (x, y, a, i) => petal(ctx, x, y - (i % 3) * 13, a * 2, 1.05, i % 2 ? 0xffa3ca : 0xffd3e6)); },
    front(ctx, t) {
      orbit(16, t, true, (x, y, a, i) => petal(ctx, x, y - (i % 3) * 13, a * 2, 1.5, i % 2 ? 0xff8dbb : 0xffc4dd));
      loop(8, 8, t, (p, r) => petal(ctx, (r() - 0.5) * 240 + Math.sin(p * TAU) * 18, -140 + p * 184, p * 9 + r() * 6, 0.9, 0xffc4dd));
    },
  },
  arcane: {
    back(ctx, t) {
            ctx.save(); ctx.translate(-8, -44); ctx.lineJoin = 'round';
      const ring = (r: number, w: number, c: string) => { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.stroke(E(0, 0, r)); };
      ring(104, 8, '#3f4fe0'); ring(104, 3.4, '#d8f2ff'); ring(84, 3, '#8fd0ff');
      ctx.rotate((t * TAU) / 6); for (let i = 0; i < 2; i++) { let d = ''; for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU + i * Math.PI; d += `${k ? 'L' : 'M'}${Math.cos(a) * 84} ${Math.sin(a) * 84} `; } line(ctx, d + 'Z', '#3f4fe0', 7); line(ctx, d + 'Z', '#b9ecff', 3); }
      for (let k = 0; k < 12; k++) { ctx.save(); ctx.rotate((k / 12) * TAU); fill(ctx, P(k % 2 ? 'M90 -4 h8 v3 h-5 v5 h-3 z' : 'M94 -6 l5 6 -5 6 -5 -6 z'), '#fff2a8'); ctx.restore(); }
      ctx.restore();
    },
    front(ctx, t) {
      for (const [rx, w, c] of [[122, 7, '#3f4fe0'], [122, 3, '#d8f2ff'], [98, 2.6, '#8fd0ff']] as const) { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.beginPath(); ctx.ellipse(0, 40, rx, rx * 0.17, 0, 0, Math.PI); ctx.stroke(); }
      loop(10, 4, t, (p, r) => { const x = (r() - 0.5) * 230; fill(ctx, P(`M${x} ${40 - p * 130} l5 7 -5 7 -5 -7 z`), p < 0.55 ? 0xd8f2ff : 0x7f9bff); });
    },
  },
  storm: {
    back(ctx, t, f) { const r = seeded(f * 71 + 5); for (let i = 0; i < 4; i++) { const a = r() * TAU; bolt(ctx, Math.cos(a) * 34, -30 + Math.sin(a) * 34, Math.cos(a) * 138, -34 + Math.sin(a) * 96, r, 0x8f7bff, 9); } },
    front(ctx, t, f) { const r = seeded(f * 53 + 9); for (let i = 0; i < 2; i++) { const s = r() < 0.5 ? -1 : 1; bolt(ctx, s * (50 + r() * 60), -110 + r() * 40, s * (30 + r() * 90), 42, r, 0xffe14a, 6); } loop(9, 6, t, (p, q) => fill(ctx, star((q() - 0.5) * 240, -120 + q() * 160, 9 * Math.sin(p * Math.PI), 0.2), 0xfff7a8)); },
  },
  ice: {
    back(ctx, t) {
            for (const [i, a] of [-1.25, -0.9, -0.55, -0.2, 0.15, 0.5, 0.85, 1.2].entries()) { ctx.save(); ctx.translate(-4, 6); ctx.rotate(a); const h = 118 + (i % 2) * 34 + Math.sin((t + i / 8) * TAU) * 5; cel(ctx, P(`M-13 -40 L-17 ${-h * 0.72} L0 ${-h} L15 ${-h * 0.66} L11 -40 Z`), i % 2 ? 0x8fdcff : 0xc9f3ff, { lw: 3 }); line(ctx, `M-3 -48 L-5 ${-h * 0.76}`, '#ffffff', 3.4); ctx.restore(); }
    },
    front(ctx, t) { loop(16, 11, t, (p, r) => { const x = (r() - 0.5) * 260 + Math.sin((p + r()) * TAU) * 12; fill(ctx, star(x, -150 + p * 196, 7, 0.3), 0xffffff); }); for (const x of [-106, -86, 92, 112]) cel(ctx, P(`M${x - 9} 48 L${x - 3} ${22 - Math.abs(x) * 0.08} L${x + 9} 48 Z`), 0xb9efff, { lw: 2.6 }); },
  },
  royal: {
    back(ctx, t) {
      ctx.save(); ctx.translate(-8, -48); ctx.rotate((t * TAU) / 12); for (let i = 0; i < 12; i++) { ctx.rotate(TAU / 12); fill(ctx, P(i % 2 ? 'M0 0 L-9 -150 L9 -150 Z' : 'M0 0 L-15 -124 L15 -124 Z'), i % 2 ? 0xffe88a : 0xffc93d); } ctx.restore();
      ctx.lineWidth = 9; ctx.strokeStyle = '#c9791f'; ctx.stroke(E(-8, -48, 82)); ctx.lineWidth = 5; ctx.strokeStyle = '#ffe27a'; ctx.stroke(E(-8, -48, 82));
      for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + (t * TAU) / 8; cel(ctx, P(`M${-8 + Math.cos(a) * 82} ${-48 + Math.sin(a) * 82 - 10} l6 10 -6 10 -6 -10 z`), i % 2 ? 0xff5f6d : 0xfff6c4, { lw: 2.4 }); }
    },
    front(ctx, t) { loop(13, 21, t, (p, r) => { const x = (r() - 0.5) * 250; fill(ctx, star(x, 44 - r() * 180 - p * 26, 13 * Math.sin(p * Math.PI)), r() < 0.5 ? 0xffffff : 0xffe27a); }); },
  },
  eclipse: {
    back(ctx, t) {
      for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; const h = 24 + 15 * Math.sin((t * 2 + i * 0.29) * TAU); ctx.save(); ctx.translate(-8, -46); ctx.rotate(a); fill(ctx, tongue(0, -76, 15, h, 6), 0x9a4dff); fill(ctx, tongue(0, -76, 8, h * 0.6, 3), 0xff9af0); ctx.restore(); }
      fill(ctx, E(-8, -46, 84), 0xffb8f4); fill(ctx, E(-8, -46, 79), 0x1a0f38); fill(ctx, E(-26, -66, 40, 34), 0x2c1a5c);
    },
    front(ctx, t) { orbit(3, t, true, (x, y, _a, i) => { cel(ctx, E(x, y, 9 + i * 2), [0xd0b3ff, 0xff8fe0, 0x7f6bff][i], { lw: 2.6 }); }, 130, 34); loop(9, 2, t, (p, r) => fill(ctx, E((r() - 0.5) * 220, 44 - p * 150, 5 * (1 - p) + 1), p < 0.5 ? 0xff9af0 : 0x8a4dff)); },
  },
};

function wing(ctx: Ctx, kind: string, near: boolean, t: number): void {
  const flap = Math.sin(t * TAU);
  ctx.save(); ctx.translate(-22, -54); ctx.rotate((near ? 0.1 : 0.62) + flap * (near ? 0.2 : 0.26)); ctx.scale(near ? 1 : 0.86, 1 - Math.abs(flap) * 0.08);
  if (kind === 'angel') for (const [i, l] of [106, 100, 86, 68, 50].entries()) {
    ctx.save(); ctx.rotate(0.72 - i * 0.29); cel(ctx, P(`M4 -9 Q${-l * 0.55} -22 ${-l} -2 Q${-l * 0.6} 15 4 9 Z`), near ? (i % 2 ? 0xeaf4ff : 0xffffff) : 0xc4d8f8, { lw: 2.8, dx: 0, dy: -5 }); ctx.restore();
  } else if (kind === 'dragon') {
    cel(ctx, P('M4 4 C-14 -46 -52 -74 -112 -78 C-96 -56 -96 -40 -106 -18 C-86 -26 -74 -18 -72 2 C-56 -10 -42 -4 -38 16 C-26 6 -10 6 4 10 Z'), near ? 0xf0483e : 0xa82a40, { lw: 3 }); line(ctx, 'M2 4 C-16 -44 -54 -72 -108 -76 M-8 -18 Q-50 -34 -102 -20 M-4 -6 Q-36 -12 -70 0', css(near ? 0x6a1730 : 0x4a1028), 4.4); cel(ctx, P('M-60 -72 l-7 -17 13 12 z'), 0xfff1d6, { lw: 2.2 });
  } else if (kind === 'fairy') {
    for (const [d, c] of [['M2 0 C-20 -72 -70 -92 -96 -64 C-104 -34 -56 -6 2 4 Z', 0x8ff0ff], ['M2 4 C-40 2 -78 18 -72 46 C-56 62 -18 34 2 10 Z', 0xffa8ee]] as const) { ctx.globalAlpha = near ? 0.86 : 0.6; cel(ctx, P(d), c, { lw: 2.8 }); ctx.globalAlpha = 1; } line(ctx, 'M0 0 Q-44 -42 -84 -62 M0 2 Q-40 -20 -82 -44 M0 6 Q-36 18 -62 42', '#ffffff', 2.6); fill(ctx, E(-74, -62, 7), 0xffffff); fill(ctx, E(-58, 38, 5), 0xffffff);
  } else {
    for (const [i, l] of [112, 98, 80].entries()) { ctx.save(); ctx.rotate(0.6 - i * 0.44); cel(ctx, P(`M0 -8 L${-l * 0.7} -13 L${-l} 0 L${-l * 0.7} 6 L0 8 Z`), near ? 0xdfe7f7 : 0x8f9cc4, { lw: 2.8, dx: 0, dy: -5 }); line(ctx, `M${-l * 0.2} 0 L${-l * 0.76} -4`, near ? '#3df2e2' : '#2a9fb0', 4); flame(ctx, 0, 0, 0.1, 0.1, 0, FIRE); ctx.restore(); }
    cel(ctx, E(0, 0, 11), 0x4a5588, { lw: 2.8 }); fill(ctx, E(0, 0, 5), 0x3df2e2);
  }
  ctx.restore();
}
export const WINGS: Record<string, Fx> = Object.fromEntries(['angel', 'dragon', 'fairy', 'mecha'].map((k): [string, Fx] => [k, { back(ctx, t) { wing(ctx, k, false, t); wing(ctx, k, true, t); if (k === 'angel' || k === 'fairy') loop(6, 41, t, (p, r) => fill(ctx, star(-40 - r() * 90, -110 + r() * 70 + p * 60, 6 * Math.sin(p * Math.PI), 0.3), 0xffffff)); } }]));

/** Efecto propio de cada mobile, siempre activo. */
export const NATIVE: Record<MobileConfig['silhouette'], Fx> = {
  dragon: { front(ctx, t) { const a = Math.sin(t * TAU) * 0.5 + 0.5; if (a > 0.25) flame(ctx, 104, -10, 6 + a * 4, 15 + a * 22, 14, FIRE); loop(7, 12, t, (p, r) => fill(ctx, E(-92 + r() * 46 - p * 16, -44 - r() * 40 - p * 34, 4.6 * (1 - p) + 1), p < 0.5 ? 0xffd45e : 0xff6a2b)); } },
  angel: {  front(ctx, t) { loop(7, 14, t, (p, r) => fill(ctx, star((r() - 0.5) * 150, 48 - p * 66, 8 * Math.sin(p * Math.PI)), 0xfff3b0)); } },
  spider: { front(ctx, t) { loop(8, 15, t, (p, r) => { const x = -50 + (r() - 0.5) * 50; const y = -92 - p * 46; const q = 3 + r() * 5; cel(ctx, E(x + Math.sin(p * 9) * 5, y, q * (1 - p * 0.4)), 0xb6f24a, { lw: 1.8 }); }); fill(ctx, E(-46, -88 + ((t * 2) % 1) * 30, 3, 5), 0xc7ff5e); } },
  shark: { back(ctx, t) { for (let i = 0; i < 4; i++) { const p = (t + i / 4) % 1; ctx.lineWidth = 5 * (1 - p) + 1; ctx.strokeStyle = css(0x9ff2ff); ctx.stroke(E(-60 - p * 60, 2 + Math.sin(p * 8) * 4, 6 + p * 9, 12 + p * 15)); } }, front(ctx, t) { loop(9, 16, t, (p, r) => { const x = -40 + r() * 130; const q = 3 + r() * 4; ctx.lineWidth = 2; ctx.strokeStyle = '#ffffff'; fill(ctx, E(x, 44 - p * 80, q), 0x8fe9ff); fill(ctx, E(x - 1, 43 - p * 80, q * 0.4), 0xffffff); }); } },
  fox: { back(ctx, t) { for (let i = 0; i < 5; i++) { const a = -2.75 + i * 0.36; flame(ctx, -36 + Math.cos(a) * 92, 2 + Math.sin(a) * 92, 8, 25 + Math.sin((t * 2 + i * 0.3) * TAU) * 6, 4, [0x4a7dff, 0x7fe3ff, 0xffffff]); } } },
  colossus: { back(ctx, t) { loop(6, 18, t, (p, r) => { const x = -54 + (r() - 0.5) * 18 - p * 26; cel(ctx, E(x, -54 - p * 70, 7 + p * 12), p < 0.3 ? 0xffb86b : 0xb9b3cc, { lw: 2.4 }); }); }, front(ctx, t) { } },
  ghost: { back(ctx, t) { for (let i = 0; i < 3; i++) { const a = (t + i / 3) * TAU; flame(ctx, Math.cos(a) * 104, -20 + Math.sin(a) * 26, 9, 32, -Math.cos(a) * 10, [0x6a4fd0, 0x67ffd8, 0xffffff]); } }, front(ctx, t) { loop(7, 19, t, (p, r) => fill(ctx, E((r() - 0.5) * 130, 46 - p * 40, 6 * (1 - p)), 0xb79bff)); } },
  wolf: { front(ctx, t, f) { const r = seeded(f * 37 + 2); if (f % 5 < 3) bolt(ctx, -52 + r() * 40, -26 + r() * 20, 40 + r() * 40, 12 - r() * 40, r, 0xffd21f, 5); for (const x of [-26, 26]) if ((f + x) % 3) bolt(ctx, x, 30, x + (r() - 0.5) * 60, 46, r, 0xffe34d, 4); } },
  flower: { front(ctx, t) { loop(9, 22, t, (p, r) => { const x = (r() - 0.5) * 170 + Math.sin((p + r()) * TAU) * 14; petal(ctx, x, 30 - p * 100, p * 8, 0.7, r() < 0.5 ? 0xff9cc4 : 0xffe27a); }); } },
  orb: { back(ctx, t) { orbit(4, t, false, (x, y, _a, i) => cel(ctx, E(x, y, 6 + i), 0x7ff2ff, { lw: 2.2 }), 108, 34, 0, -0.28); }, front(ctx, t) { orbit(4, t, true, (x, y, _a, i) => cel(ctx, E(x, y, 6 + i), 0x7ff2ff, { lw: 2.2 }), 108, 34, 0, -0.28); } },
  tank: { front(ctx, t) { const k = Math.sin(t * TAU) * 0.5 + 0.5; for (const [x, y] of [[92, -32], [104, -8], [92, 16]]) { const h = P(`M${x - 13} ${y} l7 -12 h13 l7 12 -7 12 h-13 z`); fill(ctx, h, 0x9be8ff, 0.3 + k * 0.4); ctx.lineWidth = 3; ctx.strokeStyle = '#e6fbff'; ctx.stroke(h); } } },
  clock: { back(ctx, t) { ctx.save(); ctx.translate(6, -4); ctx.rotate((-t * TAU) / 12); ctx.lineWidth = 5; ctx.strokeStyle = '#8fa8ff'; ctx.stroke(E(0, 0, 68)); for (let i = 0; i < 12; i++) { ctx.rotate(TAU / 12); fill(ctx, P(i % 3 ? 'M-2 -75 h4 v12 h-4 z' : 'M-4 -80 h8 v20 h-8 z'), 0xffe27a); } ctx.restore(); }, front(ctx, t) { loop(6, 24, t, (p, r) => fill(ctx, P(`M${(r() - 0.5) * 140} ${40 - p * 84} l4 6 -4 6 -4 -6 z`), 0xc9d6ff)); } },
};

/** Partículas propias de cada acabado, por encima del mobile. */
export const SKIN_FX: Record<string, Fx> = {
  gold: { front(ctx, t) { loop(8, 51, t, (p, r) => fill(ctx, star((r() - 0.5) * 130, -30 + r() * 66, 15 * Math.sin(p * Math.PI) ** 2, 0.2), 0xffffff)); } },
  sakura: { front(ctx, t) { loop(5, 52, t, (p, r) => petal(ctx, (r() - 0.5) * 150, -40 + p * 80, p * 7, 0.8, 0xffd3e6)); } },
  neon: { front(ctx, t) { const x = -90 + t * 180; line(ctx, `M${x} -34 L${x - 22} 40`, '#d8fffb', 5); } },
  magma: { front(ctx, t) { loop(8, 53, t, (p, r) => fill(ctx, E((r() - 0.5) * 130, 34 - p * 70, 5 * (1 - p) + 1), p < 0.5 ? 0xffd45e : 0xff5a2b)); } },
  spectre: { front(ctx, t) { loop(6, 54, t, (p, r) => flame(ctx, (r() - 0.5) * 130, 30 - p * 60, 7 * (1 - p) + 1, 24 * (1 - p) + 3, 3, [0x2fc7b5, 0x9dfff0, 0xffffff])); } },
};
export const SKIN_GLOW: Record<string, number> = { gold: 0xffe88a, sakura: 0xffc4e0, neon: 0x3df2e2, magma: 0xff7a2e, spectre: 0x7fffe2 };

type PetMood = 'idle' | 'happy' | 'sad';
const eyes = (ctx: Ctx, x: number, y: number, gap: number, mood: PetMood, blink: boolean, r = 4.6) => {
  for (const s of [-1, 1]) { const q = x + s * gap;
    if (mood === 'happy') line(ctx, `M${q - r} ${y + 1} Q${q} ${y - r * 1.4} ${q + r} ${y + 1}`, INK, 3);
    else if (mood === 'sad') line(ctx, `M${q - s * r} ${y - 3} L${q + s * r * 0.6} ${y} L${q - s * r} ${y + 3}`, INK, 2.8);
    else if (blink) line(ctx, `M${q - r} ${y} h${r * 2}`, INK, 2.8);
    else { fill(ctx, E(q, y, r, r * 1.25), INK); fill(ctx, E(q - r * 0.3, y - r * 0.45, r * 0.42), '#fff'); }
  }
};
/** Mascota mirando a la derecha. Origen: su centro. */
export function drawPet(ctx: Ctx, kind: string, mood: PetMood, t: number, f: number): void {
  const bob = Math.sin(t * TAU); const blink = f === 5; const flap = Math.sin(t * TAU * 2);
  switch (kind) {
    case 'mochi': {
      const s = 1 + bob * 0.09; ctx.save(); ctx.translate(0, 18); ctx.scale(1 / s, s);
      cel(ctx, P('M-23 -30 L-25 -47 L-10 -36 Z M10 -36 L24 -47 L24 -29 Z'), 0xffc9dd, { lw: 2.8 });
      cel(ctx, P('M-27 -8 C-30 -40 -14 -40 0 -40 C14 -40 30 -40 28 -8 Q28 2 0 2 Q-27 2 -27 -8 Z'), 0xfff1f7, { lw: 3, shade: 0xf5b3d0 }); fill(ctx, E(-14, -31, 7, 4), '#fff');
      eyes(ctx, 4, -20, 10, mood, blink); fill(ctx, E(-11, -12, 5, 3), 0xff8fb4); fill(ctx, E(19, -12, 5, 3), 0xff8fb4); line(ctx, 'M1 -13 q3 4 3 0 q0 4 3 0', INK, 2.2); cel(ctx, P('M-6 -40 l6 -8 6 8 z'), 0xffd23f, { lw: 2.2 }); ctx.restore(); break;
    }
    case 'pip':
      line(ctx, 'M0 -24 V-36', INK, 4); ctx.save(); ctx.translate(0, -37); ctx.scale(Math.cos(t * TAU * 3), 1); cel(ctx, E(0, 0, 24, 3.6), 0xffd23f, { lw: 2 }); ctx.restore();
      cel(ctx, P('M-23 -20 Q-23 -26 -16 -26 H18 Q25 -26 25 -20 V6 Q25 13 17 13 H-16 Q-23 13 -23 6 Z'), 0x5fc3f5, { lw: 3 }); cel(ctx, P('M-13 -18 H20 V3 H-13 Z'), 0x1f2450, { lw: 2.4 });
      for (const x of [-3, 11]) if (mood === 'happy') line(ctx, `M${x - 4} -6 l4 -5 4 5`, '#7fffe2', 3); else fill(ctx, P(`M${x - 3} ${blink ? -8 : -13} h6 v${blink ? 2 : 10} h-6 z`), mood === 'sad' ? 0xff7a86 : 0x7fffe2);
      cel(ctx, P(`M-24 -10 l-10 ${8 + bob * 3} 9 4 z M26 -10 l10 ${8 - bob * 3} -9 4 z`), 0xffffff, { lw: 2.2 }); flame(ctx, 0, 16, 6, -(12 + flap * 4), 0, [0x4a7dff, 0x7fe3ff, 0xffffff]); break;
    case 'owl':
      cel(ctx, P(`M-16 -8 Q-42 ${-18 + flap * 15} -37 ${10 + flap * 7} Q-26 12 -14 10 Z`), 0x4a5bc4, { lw: 2.8 }); cel(ctx, P('M-21 -18 L-20 -38 L-7 -29 Q3 -32 11 -29 L24 -38 L25 -16 C27 14 13 24 2 24 C-13 24 -24 12 -21 -18 Z'), 0x6f84ee, { lw: 3 }); cel(ctx, P('M-12 4 Q2 -2 17 4 Q15 21 2 21 Q-10 21 -12 4 Z'), 0xe9efff, { lw: 2 }); for (const x of [-7, 13]) cel(ctx, E(x, -12, 11), 0xfff6c4, { lw: 2.4 }); eyes(ctx, 3, -12, 10, mood, blink, 4.6); cel(ctx, P('M-1 -6 h9 l-4 8 z'), 0xffb02e, { lw: 2 }); fill(ctx, star(3, 12, 7), 0xffd23f); break;
    case 'luma':
      for (const [i, x] of [-15, -5, 5, 15].entries()) line(ctx, `M${x} 2 q${6 * Math.sin((t + i / 4) * TAU)} 12 0 22 q${-6 * Math.sin((t + i / 4) * TAU)} 6 0 11`, i % 2 ? '#ffb0ee' : '#a9c8ff', 5); cel(ctx, P(`M-28 2 C-31 ${-34 - bob * 3} 31 ${-34 - bob * 3} 28 2 Q20 9 13 3 Q6 10 0 3 Q-7 10 -14 3 Q-21 9 -28 2 Z`), 0xc6b0ff, { lw: 3 }); fill(ctx, E(-12, -17, 7, 4), '#fff'); eyes(ctx, 5, -7, 9, mood, blink, 4.4); fill(ctx, P('M3 -34 a6 6 0 1 0 7 7 a5 5 0 1 1 -7 -7 z'), 0xffe27a); break;
    case 'ember':
      cel(ctx, P(`M-10 -2 C-22 ${-28 + flap * 13} -36 ${-26 + flap * 13} -41 ${-15 + flap * 15} Q-31 ${-10 + flap * 6} -29 0 Q-20 -4 -12 8 Z`), 0xffb02e, { lw: 2.8 }); cel(ctx, P('M-14 12 Q-32 20 -36 6 Q-26 10 -18 2 Z'), 0x4fc76a, { lw: 2.8 }); cel(ctx, P('M-17 6 C-18 -8 14 -8 16 8 C16 24 -14 24 -17 6 Z'), 0x5fdc7a, { lw: 3 }); cel(ctx, P('M-10 -24 C-8 -42 26 -42 29 -20 C30 -6 16 -3 8 -4 C-4 -3 -11 -11 -10 -24 Z'), 0x5fdc7a, { lw: 3 }); cel(ctx, P('M-5 -34 L-12 -45 L4 -39 Z M15 -38 L22 -48 L25 -33 Z'), 0xfff1d6, { lw: 2.2 }); eyes(ctx, 13, -21, 8, mood, blink, 4.6); fill(ctx, E(1, 10, 9, 8), 0xfff0b8); if (mood === 'happy' || f < 3) flame(ctx, 36, -8, 5, 15 + f * 2, 9, FIRE); break;
    default: {
      for (const [i, a] of [0.25, 0.55, 0.85].entries()) { ctx.save(); ctx.translate(-10, 6); ctx.rotate(-a + 0.4 + bob * 0.1); flame(ctx, 0, 0, 0.1, 0.1, 0, FIRE); cel(ctx, P('M0 -5 Q-20 -10 -36 2 Q-18 8 0 5 Z'), [0xff5a3d, 0xffa02e, 0xffd45e][i], { lw: 2.2 }); ctx.restore(); }
      cel(ctx, P('M-15 4 C-17 -14 0 -20 13 -14 C23 -9 20 12 6 16 C-6 18 -14 14 -15 4 Z'), 0xff7a3d, { lw: 3 }); cel(ctx, P(`M-4 -4 Q-20 ${-36 + flap * 24} -34 ${-29 + flap * 27} Q-27 ${-9 + flap * 9} 3 8 Z`), 0xffc23d, { lw: 2.8 }); cel(ctx, E(14, -20, 14), 0xff8a46, { lw: 3 }); cel(ctx, P('M8 -31 Q4 -46 15 -45 Q13 -39 20 -44 Q23 -36 18 -32 Z'), 0xffd45e, { lw: 2.2 }); eyes(ctx, 17, -20, 6, mood, blink, 3.8); cel(ctx, P('M26 -20 l12 4 -11 5 z'), 0xffe27a, { lw: 2.2 });
    }
  }
}
