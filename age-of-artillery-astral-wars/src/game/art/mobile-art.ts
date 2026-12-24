import type { MobileConfig, PilotConfig } from '../types';
import { cel, css, dark, E, fill, INK, line, lite, P, vivid, type Ctx } from './ink';
import { drawChibi, type Mood } from './pilot-art';

// Espacio de diseño: el centro de la máquina está en (110,146) y el suelo en y=190.
export const ART_W = 220;
export const ART_H = 200;
export const ART_CX = 110;
export const ART_CY = 146;
export const ART_UNIT = 0.8; // px de mundo por unidad de diseño
export const ART_LIFT = -13; // baja los pies del dibujo hasta el apoyo físico (y+22)

interface Tones { p: number; s: number; g: number; a: number }
interface Design {
  seat: [number, number];
  hover?: boolean;
  tones?: Partial<Tones>;
  back(ctx: Ctx, t: Tones): void;
  body(ctx: Ctx, t: Tones): void;
  gun: 'cannon' | 'crystal' | 'stinger' | 'siege';
}

const beastEye = (ctx: Ctx, x: number, y: number, color: number, r = 5.4) => {
  const ball = P(`M${x - r * 1.5} ${y - r * 0.5} Q${x} ${y - r * 1.5} ${x + r * 1.4} ${y + r * 0.3} Q${x} ${y + r * 1.3} ${x - r * 1.5} ${y - r * 0.5} Z`);
  fill(ctx, ball, '#fffdf2');
  ctx.save(); ctx.clip(ball); fill(ctx, E(x + 1, y, r * 0.72), color); fill(ctx, E(x + 1.6, y, r * 0.3, r * 0.6), INK); ctx.restore();
  ctx.lineWidth = 2.6; ctx.strokeStyle = INK; ctx.stroke(ball);
  fill(ctx, E(x - 1, y - 2, 1.5), '#fff');
};
const leg = (ctx: Ctx, x: number, c: number, claw = 0xfff1d6, y = 160) => {
  cel(ctx, P(`M${x - 13} ${y} Q${x - 17} ${y + 16} ${x - 11} 183 Q${x - 12} 190 ${x - 4} 190 H${x + 18} Q${x + 20} 181 ${x + 10} 179 Q${x + 9} ${y + 12} ${x + 13} ${y} Z`), c);
  for (const d of [2, 9, 16]) fill(ctx, P(`M${x + d - 3} 190 L${x + d + 4} 189 L${x + d - 1} 183 Z`), claw);
  line(ctx, `M${x - 4} 190 H${x + 18}`, INK, 3);
};
const saddle = (ctx: Ctx, x: number, y: number, c: number) => {
  cel(ctx, P(`M${x - 24} ${y - 8} Q${x - 26} ${y + 14} ${x} ${y + 15} Q${x + 26} ${y + 14} ${x + 24} ${y - 2} Q${x} ${y + 8} ${x - 24} ${y - 8} Z`), c, { lw: 3.2 });
};
const feather = (ctx: Ctx, x: number, y: number, len: number, rot: number, w: number, c: number) => {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  cel(ctx, P(`M0 ${-w * 0.4} Q${-len * 0.6} ${-w} ${-len} 0 Q${-len * 0.6} ${w * 0.8} 0 ${w * 0.5} Z`), c, { lw: 3, dy: -4, dx: 0 });
  ctx.restore();
};

const DESIGNS: Record<MobileConfig['silhouette'], Design> = {
  dragon: {
    seat: [90, 116], gun: 'cannon', tones: { p: 0xe23b3b, s: 0x7a2036 },
    back(ctx, t) {
      cel(ctx, P('M70 160 C42 172 18 160 6 122 L-2 116 L10 108 L22 114 C28 140 50 144 78 134 Z'), t.p);
      cel(ctx, P('M80 122 C62 74 36 52 6 54 C16 66 18 76 14 90 C28 86 38 94 38 108 C50 102 60 110 64 128 Z'), t.g, { shade: dark(t.g, 0.3) });
      line(ctx, 'M78 120 C60 78 36 56 8 55 M72 112 C54 88 36 82 15 90 M72 116 C60 102 50 100 38 107', INK, 3);
    },
    body(ctx, t) {
      leg(ctx, 126, dark(t.p, 0.3));
      cel(ctx, P('M56 146 C54 118 84 108 112 112 C146 112 158 130 152 152 C146 176 116 180 98 178 C72 178 58 168 56 146 Z'), t.p);
      cel(ctx, P('M148 138 C150 156 132 174 104 176 C120 164 126 150 124 134 Z'), t.a, { lw: 3, dx: -3 });
      line(ctx, 'M130 146 L149 148 M126 158 L141 163', css(dark(t.a, 0.4)), 3);
      leg(ctx, 82, t.p);
      cel(ctx, P('M134 118 C136 104 152 98 168 102 C186 102 206 114 210 128 C210 138 196 142 178 140 C168 146 150 148 140 142 Z'), t.p);
      cel(ctx, P('M150 104 C146 90 132 82 118 86 C130 90 134 98 136 110 Z'), 0xfff1d6, { lw: 3 });
      cel(ctx, P('M160 102 C160 92 152 84 142 82 C148 90 148 98 150 105 Z'), 0xfff1d6, { lw: 3 });
      line(ctx, 'M178 140 Q190 131 209 130', INK, 3);
      fill(ctx, P('M192 133 l4 8 4 -9 z M181 137 l3 7 5 -9 z'), '#fff');
      beastEye(ctx, 174, 117, 0xffc52e); fill(ctx, E(203, 120, 2.2), INK);
      saddle(ctx, 90, 116, t.s);
      fill(ctx, P('M66 134 q6 -5 10 0 q-4 6 -10 0 M84 144 q6 -5 10 0 q-4 6 -10 0 M66 152 q6 -5 10 0 q-4 6 -10 0'), dark(t.p, 0.42));
    },
  },
  angel: {
    seat: [100, 118], gun: 'crystal', hover: true, tones: { p: 0xffffff, s: 0xe7b84a, g: 0xffdf6b, a: 0x8fd0ff },
    back(ctx, t) {
      for (const [i, l] of [66, 76, 72, 56].entries()) feather(ctx, 78, 128 + i * 6, l, 0.72 - i * 0.36, 17, i % 2 ? 0xe4f2ff : 0xffffff);
      line(ctx, 'M60 176 Q110 196 160 176', css(t.g), 5);
    },
    body(ctx, t) {
      cel(ctx, P('M96 166 L110 192 L124 166 Z'), t.a, { lw: 3 });
      cel(ctx, P('M54 138 C54 114 84 106 112 108 C146 108 166 122 164 142 C160 166 134 176 108 176 C78 176 56 162 54 138 Z'), t.p, { shade: 0xb9c2ea });
      cel(ctx, P('M54 138 Q108 166 164 140 Q164 152 156 158 Q108 180 62 158 Q54 148 54 138 Z'), t.s, { lw: 3, dy: -4, dx: 0 });
      cel(ctx, P('M126 118 Q156 114 160 134 Q144 146 128 140 Q120 130 126 118 Z'), 0x39407e, { lw: 3 });
      fill(ctx, E(139, 129, 4, 7), '#8ff3ff'); fill(ctx, E(151, 129, 3.4, 6), '#8ff3ff');
      for (const x of [78, 108, 138]) fill(ctx, P(`M${x} 156 l5 6 -5 6 -5 -6 z`), '#fff7d6');
      feather(ctx, 86, 134, 44, 0.5, 13, 0xffffff); feather(ctx, 88, 142, 38, 0.1, 12, 0xe4f2ff);
    },
  },
  spider: {
    seat: [96, 122], gun: 'stinger', tones: { p: 0x59b04a, s: 0x2f5a3a, g: 0xc7ff5e, a: 0xff5f8a },
    back(ctx, t) {
      const seg: [number, number, number][] = [[60, 146, 16], [40, 132, 15], [26, 112, 14], [22, 90, 13], [30, 70, 12]];
      for (const [x, y, r] of seg) { cel(ctx, E(x, y, r), t.p); line(ctx, `M${x - r * 0.6} ${y + 3} q${r * 0.6} 6 ${r * 1.2} 0`, css(t.s), 3); }
      cel(ctx, P('M26 60 C30 44 50 38 66 50 C54 50 50 58 44 68 Q34 72 26 60 Z'), t.a);
      for (const [x, k] of [[70, -1], [96, -0.3], [128, 0.5]]) line(ctx, `M${x} 158 L${x + k * 34 - 6} 140 L${x + k * 46 - 10} 188`, INK, 11), line(ctx, `M${x} 158 L${x + k * 34 - 6} 140 L${x + k * 46 - 10} 188`, css(t.s), 5.4);
    },
    body(ctx, t) {
      cel(ctx, P('M50 152 C52 126 84 118 114 120 C146 120 170 134 172 150 C168 168 142 174 110 174 C78 174 52 168 50 152 Z'), t.p);
      line(ctx, 'M72 126 Q66 148 76 170 M98 122 Q92 148 100 172', css(dark(t.p, 0.5)), 3.4);
      for (const [x, k] of [[74, -30], [104, -8], [132, 20]]) { line(ctx, `M${x} 164 L${x + k} 148 L${x + k * 1.4 + 2} 189`, INK, 12); line(ctx, `M${x} 164 L${x + k} 148 L${x + k * 1.4 + 2} 189`, css(t.p), 6); }
      cel(ctx, P('M160 158 C176 150 190 154 196 164 L210 156 C212 172 200 182 186 178 C176 178 166 172 160 158 Z'), t.a);
      line(ctx, 'M196 164 L188 168', INK, 3);
      for (const [x, y, r] of [[150, 138, 6], [162, 143, 4.4], [140, 132, 3.6]]) { cel(ctx, E(x, y, r), t.g, { lw: 2.6 }); fill(ctx, E(x - 1.5, y - 1.6, 1.5), '#fff'); }
      saddle(ctx, 96, 122, t.s);
    },
  },
  shark: {
    seat: [92, 116], gun: 'cannon', hover: true, tones: { p: 0x2f8fe0, s: 0x1c4c90, g: 0x7ff2ff, a: 0xffc53d },
    back(ctx, t) {
      cel(ctx, P('M66 146 C44 142 34 128 10 106 C18 128 20 142 12 176 C36 168 48 158 72 158 Z'), t.p);
      cel(ctx, P('M60 122 C54 104 44 94 30 90 C38 104 40 116 44 132 Z'), t.s);
    },
    body(ctx, t) {
      cel(ctx, P('M48 146 C54 118 92 106 130 112 C168 112 198 126 212 142 C200 152 186 152 176 156 C156 178 120 182 92 176 C66 172 50 162 48 146 Z'), t.p);
      cel(ctx, P('M62 160 C90 164 120 152 142 156 C158 162 178 158 190 153 C168 176 120 184 92 176 C78 174 68 168 62 160 Z'), 0xf4fbff, { lw: 3, shade: 0xaecbea, dx: 0 });
      line(ctx, 'M148 156 Q170 164 200 149', INK, 3.4);
      for (const x of [154, 164, 174, 184]) { const y = 160 - (x - 154) * 0.16; ctx.lineWidth = 2; const p = P(`M${x} ${y} l4 7 5 -8 z`); fill(ctx, p, '#fff'); ctx.strokeStyle = INK; ctx.stroke(p); }
      beastEye(ctx, 172, 132, 0xff4d6a);
      line(ctx, 'M132 128 q-6 9 0 19 M140 129 q-6 9 0 18', css(dark(t.p, 0.55)), 3.4);
      cel(ctx, P('M104 160 C96 178 82 188 66 190 C74 178 76 168 82 158 Z'), t.s);
      cel(ctx, E(60, 146, 9, 13), t.a, { lw: 3 }); fill(ctx, E(60, 147, 4, 8), css(t.g));
      saddle(ctx, 92, 114, t.a);
    },
  },
  fox: {
    seat: [92, 122], gun: 'crystal', tones: { p: 0xff7f3a, s: 0xb03a3a, g: 0xffc46b, a: 0xfff4df },
    back(ctx, t) {
      const rot = [-1.15, -0.78, -0.42, -0.06, 0.28];
      for (const [i, r] of rot.entries()) {
        ctx.save(); ctx.translate(74, 148); ctx.rotate(-r * 0.9 + 0.1);
        const l = 78 - Math.abs(i - 2) * 7;
        const tail = P(`M0 8 C${-l * 0.4} 24 ${-l * 0.9} 18 ${-l} -10 C${-l * 0.8} -4 ${-l * 0.4} -22 0 -8 Z`);
        cel(ctx, tail, i % 2 ? t.g : t.p, { lw: 3.2 });
        ctx.save(); ctx.clip(tail); fill(ctx, E(-l, -4, l * 0.36, 26), t.a); ctx.restore();
        ctx.lineWidth = 3.2; ctx.strokeStyle = INK; ctx.stroke(tail);
        ctx.restore();
      }
    },
    body(ctx, t) {
      leg(ctx, 132, dark(t.p, 0.3), 0xffffff, 158);
      cel(ctx, P('M60 150 C60 126 88 118 114 122 C140 122 152 136 148 154 C142 172 116 174 98 174 C76 174 62 166 60 150 Z'), t.p);
      leg(ctx, 82, t.p, 0xffffff, 158);
      cel(ctx, P('M140 116 L136 86 L158 104 Z'), t.p, { lw: 3.2 }); cel(ctx, P('M160 106 L170 80 L180 110 Z'), t.p, { lw: 3.2 });
      cel(ctx, P('M134 128 C134 108 152 100 168 104 C182 106 188 116 192 126 L212 136 C204 146 188 150 174 150 C152 152 136 144 134 128 Z'), t.p);
      cel(ctx, P('M160 142 Q178 128 196 129 L212 136 C204 146 188 150 174 150 Q164 148 160 142 Z'), t.a, { lw: 2.8 });
      fill(ctx, E(210, 136, 4, 3.2), INK); beastEye(ctx, 174, 122, 0x4fd1c5);
      cel(ctx, P('M124 140 Q138 152 146 168 Q128 170 116 158 Z'), t.a, { lw: 3 });
      line(ctx, 'M150 118 l7 4 M148 126 l7 1', css(t.s), 3.6);
      saddle(ctx, 92, 122, t.s);
    },
  },
  colossus: {
    seat: [96, 108], gun: 'siege', tones: { p: 0x7f8cab, s: 0x46506f, g: 0xffb52e, a: 0xff6b3d },
    back(ctx, t) {
      cel(ctx, P('M38 112 h34 v44 h-34 z'), t.s); cel(ctx, P('M44 98 h9 v18 h-9 z M58 94 h9 v22 h-9 z'), t.a, { lw: 3 });
    },
    body(ctx, t) {
      cel(ctx, P('M120 158 h30 l6 32 h-42 z'), t.s); cel(ctx, P('M66 158 h30 l6 32 h-42 z'), t.p);
      cel(ctx, P('M54 114 Q56 102 70 102 L136 102 Q156 104 158 122 L150 162 Q148 170 138 170 L74 170 Q62 170 60 160 Z'), t.p);
      cel(ctx, P('M112 122 h40 l-5 26 h-32 z'), 0x2c2f55, { lw: 3 }); fill(ctx, P('M120 130 h26 l-1 7 h-24 z'), css(t.g)); fill(ctx, P('M124 131 h8 v3 h-8 z'), '#fff');
      line(ctx, 'M118 156 h28 M66 118 v40', css(dark(t.p, 0.5)), 3.4);
      cel(ctx, P('M36 118 Q40 98 64 100 Q88 102 88 122 L82 138 Q58 146 40 136 Z'), t.a); line(ctx, 'M46 122 Q62 114 80 122', css(t.g), 5);
      cel(ctx, P('M46 138 h30 l5 24 q0 14 -18 14 q-20 0 -20 -14 z'), t.s); line(ctx, 'M54 164 v9 M63 166 v9 M72 164 v9', INK, 3);
      cel(ctx, P('M150 118 Q170 108 184 122 L186 142 Q172 150 154 140 Z'), t.a); cel(ctx, P('M160 142 h24 l5 20 q-2 12 -16 12 q-14 0 -15 -12 z'), t.s);
      for (const [x, y] of [[70, 110], [130, 110], [72, 162], [136, 162]]) fill(ctx, E(x, y, 2.4), INK);
    },
  },
  ghost: {
    seat: [96, 116], gun: 'crystal', hover: true, tones: { p: 0x6a4fd0, s: 0x35277a, g: 0xc9a8ff, a: 0x67ffd8 },
    back(ctx, t) {
      cel(ctx, P('M80 124 C48 112 34 128 10 118 C22 136 14 148 2 160 C24 160 26 172 22 188 C46 176 62 172 84 164 Z'), t.s);
      line(ctx, 'M24 132 Q44 134 62 140 M26 160 Q44 156 60 156', css(t.g), 3.4);
    },
    body(ctx, t) {
      cel(ctx, P('M58 140 C58 114 88 108 118 110 C152 112 168 132 164 154 C168 170 160 180 152 190 C148 178 140 174 132 176 C130 186 122 190 116 192 C112 180 102 176 94 176 C88 184 78 186 68 186 C74 172 58 160 58 140 Z'), t.p);
      cel(ctx, P('M122 118 C140 110 164 118 170 136 C172 152 158 162 146 164 C130 160 118 142 122 118 Z'), 0xf7f2ff, { lw: 3.4, shade: 0xb8a5e6 });
      fill(ctx, P('M132 130 q10 -4 13 7 q-10 5 -13 -7 M154 133 q9 -2 9 8 q-8 2 -9 -8'), '#35277a'); fill(ctx, E(139, 134, 2.6), css(t.a)); fill(ctx, E(158, 137, 2.4), css(t.a));
      line(ctx, 'M136 120 L142 128 M144 152 l3 -4 3 4 3 -4 3 4', '#35277a', 3);
      line(ctx, 'M76 134 Q88 150 80 168 M100 146 Q108 158 102 170', css(t.g), 3.6);
      saddle(ctx, 96, 116, t.s);
    },
  },
  wolf: {
    seat: [90, 120], gun: 'cannon', tones: { p: 0x3f74c9, s: 0x25407e, g: 0xffe34d, a: 0xeaf5ff },
    back(ctx, t) {
      cel(ctx, P('M74 150 L40 158 L46 144 L14 142 L30 128 L4 108 L42 112 L46 98 L78 130 Z'), t.g, { shade: 0xf09a2a });
    },
    body(ctx, t) {
      leg(ctx, 134, dark(t.p, 0.3), 0xffffff, 156);
      cel(ctx, P('M56 148 C56 124 86 114 114 118 C142 118 156 132 150 152 C144 172 116 176 98 174 C74 174 58 166 56 148 Z'), t.p);
      leg(ctx, 80, t.p, 0xffffff, 156);
      cel(ctx, P('M112 122 L126 102 L132 114 L146 96 L150 112 L166 104 L160 150 L146 170 L138 156 L126 164 L124 146 L108 146 Z'), t.a, { shade: 0x9db9e8 });
      cel(ctx, P('M140 112 L140 82 L160 104 Z'), t.p, { lw: 3.2 }); cel(ctx, P('M160 106 L174 80 L180 110 Z'), t.p, { lw: 3.2 });
      cel(ctx, P('M136 126 C138 108 154 102 170 106 C182 108 188 116 192 124 L212 130 L212 140 C198 152 182 150 172 150 C152 152 138 142 136 126 Z'), t.p);
      cel(ctx, P('M168 144 Q184 130 212 131 L212 140 C198 152 182 150 172 150 Z'), t.a, { lw: 2.8 }); fill(ctx, E(210, 131, 4.4, 3.4), INK);
      fill(ctx, P('M190 146 l3 7 4 -9 z'), '#fff'); beastEye(ctx, 174, 121, 0xffd21f);
      line(ctx, 'M66 132 L82 140 L76 146 L94 156', css(t.g), 5); saddle(ctx, 90, 120, t.s);
    },
  },
  flower: {
    seat: [104, 112], gun: 'stinger', tones: { p: 0x59c46a, s: 0x2f8a55, g: 0xff9cc4, a: 0xffe27a },
    back(ctx, t) {
      for (const r of [-0.2, 0.35, 0.9]) feather(ctx, 82, 146, 74, r, 21, t.s);
      for (const [x, r] of [[74, 0.75], [92, 1.15], [128, 2.0], [146, 2.4]] as const) feather(ctx, x, 138, 52, r, 20, dark(t.g, 0.14));
    },
    body(ctx, t) {
      line(ctx, 'M80 168 Q70 180 58 188 M104 172 Q104 184 98 190 M134 168 Q146 180 160 188', INK, 13); line(ctx, 'M80 168 Q70 180 58 188 M104 172 Q104 184 98 190 M134 168 Q146 180 160 188', css(t.s), 7);
      cel(ctx, P('M58 142 C56 122 84 114 110 114 C142 114 164 124 162 144 C158 168 134 178 110 178 C82 178 60 166 58 142 Z'), t.p);
      for (const [x, r] of [[66, 0.35], [84, 0.95], [112, 1.55], [138, 2.1], [156, 2.75]] as const) feather(ctx, x, 134, 34, r, 17, t.g);
      cel(ctx, P('M62 138 Q110 160 158 138 Q160 148 154 154 Q110 172 66 154 Q60 148 62 138 Z'), t.a, { lw: 3, dx: 0, dy: -4 });
      for (const x of [130, 150]) { fill(ctx, E(x, 157, 4.6, 6.4), INK); fill(ctx, E(x - 1.4, 154.6, 1.8), '#fff'); }
      line(ctx, 'M137 165 q4 4 8 0', INK, 2.8); fill(ctx, E(122, 164, 5, 3), '#ff7d8c', 0.7); fill(ctx, E(156, 164, 4, 3), '#ff7d8c', 0.7);
    },
  },
  orb: {
    seat: [104, 112], gun: 'crystal', hover: true, tones: { p: 0x7a5cf0, s: 0x3a2a86, g: 0x7ff2ff, a: 0xff8fe0 },
    back(ctx, t) {
      ctx.save(); ctx.translate(110, 146); ctx.rotate(-0.28); line(ctx, 'M-84 0 A84 26 0 0 1 84 0', INK, 14); line(ctx, 'M-84 0 A84 26 0 0 1 84 0', css(t.a), 8); ctx.restore();
      for (const [x, y, r] of [[22, 108, 8], [12, 150, 6], [36, 180, 7]]) cel(ctx, E(x, y, r), t.g, { lw: 3 });
    },
    body(ctx, t) {
      cel(ctx, E(110, 146, 47, 40), t.p);
      const core = E(134, 144, 19, 18); cel(ctx, core, 0x241a5c, { lw: 3.4 }); cel(ctx, E(136, 144, 11, 11), t.g, { lw: 2.6 }); fill(ctx, E(132, 139, 4), '#fff');
      line(ctx, 'M70 134 Q80 114 102 108', css(lite(t.p, 0.6)), 6);
      ctx.save(); ctx.translate(110, 146); ctx.rotate(-0.28); line(ctx, 'M-84 0 A84 26 0 0 0 84 0', INK, 14); line(ctx, 'M-84 0 A84 26 0 0 0 84 0', css(t.a), 8); line(ctx, 'M-60 16 A84 26 0 0 0 -10 25', '#fff', 3); ctx.restore();
      saddle(ctx, 104, 112, t.s);
    },
  },
  tank: {
    seat: [90, 112], gun: 'siege', tones: { p: 0x3fa39a, s: 0x2a5d6e, g: 0x9be8ff, a: 0xffd166 },
    back(ctx, t) { cel(ctx, P('M34 124 L62 114 L62 164 L34 158 Z'), t.s); line(ctx, 'M42 128 v26', css(t.a), 5); },
    body(ctx, t) {
      cel(ctx, P('M56 126 Q58 108 78 108 L130 108 Q150 110 156 130 L158 162 L54 162 Z'), t.p);
      cel(ctx, P('M46 156 H164 Q178 160 176 174 Q172 190 158 190 H58 Q42 190 40 174 Q38 158 46 156 Z'), 0x3a3f5e);
      for (const x of [60, 84, 108, 132, 156]) { cel(ctx, E(x, 174, 10), 0xaab6cf, { lw: 3 }); fill(ctx, E(x, 174, 3), INK); }
      cel(ctx, P('M150 104 Q186 110 194 146 Q188 174 158 182 Q146 146 150 104 Z'), t.g, { lw: 4 });
      cel(ctx, P('M158 116 Q178 122 183 146 Q178 164 163 170 Q156 144 158 116 Z'), 0xf4fcff, { lw: 3 }); cel(ctx, P('M168 132 l8 13 -8 14 -7 -14 z'), t.a, { lw: 3 });
      line(ctx, 'M68 122 h36 M70 134 h20', css(lite(t.p, 0.55)), 5); fill(ctx, E(118, 134, 4), css(t.a)); fill(ctx, E(132, 134, 4), css(t.a));
      saddle(ctx, 90, 112, t.s);
    },
  },
  clock: {
    seat: [104, 108], gun: 'cannon', tones: { p: 0x4a68e0, s: 0x2a3580, g: 0xffd55c, a: 0xfffaf0 },
    back(ctx, t) {
      ctx.save(); ctx.translate(66, 134);
      for (let i = 0; i < 9; i++) { ctx.save(); ctx.rotate((i * Math.PI * 2) / 9); cel(ctx, P('M-6 -40 h12 l3 14 h-18 z'), t.g, { lw: 3 }); ctx.restore(); }
      cel(ctx, E(0, 0, 30), t.g); fill(ctx, E(0, 0, 13), INK); ctx.restore();
    },
    body(ctx, t) {
      cel(ctx, P('M78 172 l-14 18 h26 l8 -14 z M130 172 l14 18 h-26 l-6 -14 z'), t.s);
      cel(ctx, E(112, 144, 44, 38), t.p); cel(ctx, E(118, 144, 32, 29), t.a, { shade: 0xd5cbe8 });
      for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; fill(ctx, E(118 + Math.cos(a) * 25, 144 + Math.sin(a) * 22, i % 3 ? 1.6 : 3), INK); }
      line(ctx, 'M118 144 L118 126', INK, 5); line(ctx, 'M118 144 L133 151', '#ff5f6d', 5); fill(ctx, E(118, 144, 4.4), css(t.g));
      line(ctx, 'M74 134 Q80 116 98 110', css(lite(t.p, 0.6)), 6); saddle(ctx, 104, 108, t.g);
    },
  },
};

export const designOf = (m: MobileConfig): Design => DESIGNS[m.silhouette];
export const hovers = (m: MobileConfig): boolean => !!designOf(m).hover;
const SKINS: Record<string, Tones> = {
  gold: { p: 0xffcb3a, s: 0xb56a22, g: 0xfff3a0, a: 0xfff8e0 }, sakura: { p: 0xff9cc4, s: 0xb8477f, g: 0xfff0f6, a: 0xffe9a8 },
  neon: { p: 0x3a3f8c, s: 0x20245c, g: 0x3df2e2, a: 0xff4fa8 }, magma: { p: 0x5a3040, s: 0x35192a, g: 0xff7a2e, a: 0xffd45e }, spectre: { p: 0x4fd9c0, s: 0x1f6f80, g: 0xd8fff4, a: 0xb79bff },
};
function tonesOf(m: MobileConfig, skin = 'none'): Tones {
  if (SKINS[skin]) return SKINS[skin];
  const c = m.colors;
  return { p: vivid(c.primary, 170), s: vivid(c.secondary, 90), g: c.glow, a: c.accent, ...designOf(m).tones };
}

export type Layer = 'back' | 'body' | 'pilot';
export function drawMobileLayer(ctx: Ctx, m: MobileConfig, layer: Layer, pilot: PilotConfig | null = null, mood: Mood = 'idle', skin = 'none'): void {
  const d = designOf(m);
  ctx.save();
  if (layer === 'back') d.back(ctx, tonesOf(m, skin));
  else if (layer === 'body') d.body(ctx, tonesOf(m, skin));
  else { ctx.translate(d.seat[0], d.seat[1]); drawChibi(ctx, pilot, mood); }
  ctx.restore();
}

/** Diana de práctica: reemplaza al mobile del objetivo inmóvil. */
export function drawTarget(ctx: Ctx): void {
  cel(ctx, P('M84 176 L72 190 H148 L136 176 Z'), 0x9a6a45); cel(ctx, P('M102 150 h16 v32 h-16 z'), 0xc08a5a);
  cel(ctx, E(110, 122, 50), 0xff5f6d); cel(ctx, E(110, 122, 36), 0xfff7e8, { lw: 3 }); cel(ctx, E(110, 122, 23), 0xff5f6d, { lw: 3 }); cel(ctx, E(110, 122, 10), 0xffd23f, { lw: 3 });
}

/** Cañón apuntando a la derecha. Origen: el eje de giro; `len` en unidades de diseño. */
export function drawGun(ctx: Ctx, m: MobileConfig, len: number, skin = 'none'): void {
  const t = tonesOf(m, skin);
  const metal = 0xe9edf8;
  switch (designOf(m).gun) {
    case 'crystal':
      cel(ctx, P(`M-10 -7 L${len * 0.45} -8 L${len} -5 V5 L${len * 0.45} 8 L-10 7 Z`), t.s, { lw: 3.4, dx: 0, dy: -5 });
      cel(ctx, P(`M${len * 0.5} -12 L${len + 8} 0 L${len * 0.5} 12 L${len * 0.36} 0 Z`), t.g, { lw: 3.4, dx: 0, dy: -8 });
      break;
    case 'stinger':
      cel(ctx, P(`M-10 -9 Q${len * 0.5} -12 ${len + 3} -7 V7 Q${len * 0.5} 12 -10 9 Z`), t.p, { lw: 3.4, dx: 0, dy: -7 });
      line(ctx, `M${len * 0.3} -9 V9 M${len * 0.58} -9 V9`, INK, 3); cel(ctx, E(len + 2, 0, 5, 11), t.a, { lw: 3.4 });
      break;
    case 'siege':
      cel(ctx, P(`M-12 -13 H${len * 0.5} V13 H-12 Z`), t.a, { lw: 3.6, dx: 0, dy: -9 }); cel(ctx, P(`M${len * 0.4} -9 H${len - 4} V9 H${len * 0.4} Z`), metal, { lw: 3.6, dx: 0, dy: -7 });
      cel(ctx, P(`M${len - 9} -14 H${len + 4} V14 H${len - 9} Z`), t.s, { lw: 3.6, dx: 0, dy: -8 });
      break;
    default:
      cel(ctx, P(`M-8 -8 L${len - 4} -7 V7 L-8 8 Z`), metal, { lw: 3.4, dx: 0, dy: -6 });
      cel(ctx, P(`M${len * 0.34} -9 h10 V9 h-10 Z`), t.s, { lw: 3 }); cel(ctx, P(`M${len - 8} -11 H${len + 4} V11 H${len - 8} Z`), t.a, { lw: 3.4, dx: 0, dy: -7 });
  }
  cel(ctx, E(0, 0, 10), t.s, { lw: 3.4 }); fill(ctx, E(-2, -2, 3), css(lite(t.s, 0.7)));
}

export const mountOf = (m: MobileConfig) => m.weaponMount ?? { x: 10, y: -10, length: 20 };

/** Mobile completo con piloto, para retratos de la interfaz. */
export function drawMobileWhole(ctx: Ctx, m: MobileConfig, pilot: PilotConfig | null | undefined, angle = 32, mood: Mood = 'idle'): void {
  drawMobileLayer(ctx, m, 'back');
  drawMobileLayer(ctx, m, 'body');
  if (pilot !== undefined) drawMobileLayer(ctx, m, 'pilot', pilot, mood);
  const w = mountOf(m);
  ctx.save();
  ctx.translate(ART_CX + w.x * 2, ART_CY + w.y * 2);
  ctx.rotate((-angle * Math.PI) / 180);
  drawGun(ctx, m, w.length * 2);
  ctx.restore();
}
