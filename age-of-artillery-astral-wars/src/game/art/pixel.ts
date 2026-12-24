import type { Ctx } from './ink';

/** Px de mundo por píxel de arte, igual en sprites, suelo, fondo y efectos. */
export const PX = 1.5;

function board(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return [c, c.getContext('2d', { willReadFrequently: true }) as Ctx];
}

/**
 * Convierte un dibujo en sprite de píxel. Cada píxel toma el color dominante de su bloque
 * (no la media), así no hay bordes borrosos; la tinta pesa más para que el contorno no se corte.
 */
export function pixelate(w: number, h: number, draw: (ctx: Ctx) => void, unit: number): HTMLCanvasElement {
  const S = 4;
  const [, big] = board(w * S, h * S);
  big.scale(unit * S, unit * S);
  draw(big);
  const [out, ctx] = board(w, h);
  const W = out.width;
  const H = out.height;
  const src = big.getImageData(0, 0, W * S, H * S).data;
  const img = ctx.createImageData(W, H);
  const votes = new Map<number, number>();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    votes.clear();
    let solid = 0;
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const k = ((y * S + j) * W * S + x * S + i) * 4;
      if (src[k + 3] < 128) continue;
      solid++;
      const dark = src[k] + src[k + 1] + src[k + 2] < 190;
      const key = (src[k] << 16) | (src[k + 1] << 8) | src[k + 2];
      votes.set(key, (votes.get(key) ?? 0) + (dark ? 1.45 : 1));
    }
    if (solid < 7) continue;
    let best = 0;
    let score = -1;
    for (const [key, n] of votes) if (n > score) { best = key; score = n; }
    const o = (y * W + x) * 4;
    img.data[o] = best >> 16; img.data[o + 1] = (best >> 8) & 255; img.data[o + 2] = best & 255; img.data[o + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return out;
}

/** Tira de cuadros para efectos: los bordes suaves se vuelven tramado, no transparencia borrosa. */
export function pixelSheet(w: number, h: number, frames: number, unit: number, draw: (ctx: Ctx, frame: number) => void): { canvas: HTMLCanvasElement; w: number; h: number; frames: number } {
  const fw = Math.round(w * unit);
  const fh = Math.round(h * unit);
  const [canvas, ctx] = board(fw * frames, fh);
  for (let f = 0; f < frames; f++) {
    ctx.save();
    ctx.beginPath(); ctx.rect(f * fw, 0, fw, fh); ctx.clip();
    ctx.translate(f * fw, 0); ctx.scale(unit, unit);
    draw(ctx, f);
    ctx.restore();
  }
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = img.data;
  for (let y = 0, o = 0; y < canvas.height; y++) for (let x = 0; x < canvas.width; x++, o += 4) {
    if (!d[o + 3]) continue;
    const a = d[o + 3] / 255;
    d[o + 3] = a > 0.72 || a > 0.1 + ((BAYER[(y & 3) * 4 + (x % fw & 3)] + 0.5) / 16) * 0.8 ? 255 : 0;
  }
  ctx.putImageData(img, 0, 0);
  return { canvas, w: fw, h: fh, frames };
}

/** Silueta blanca un píxel más ancha que el sprite, para tintarla como contorno luminoso. */
export function outline(src: HTMLCanvasElement): HTMLCanvasElement {
  const [out, ctx] = board(src.width, src.height);
  for (const [x, y] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-1, -1], [1, -1], [-1, 1], [1, 1]]) ctx.drawImage(src, x, y);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, out.width, out.height);
  return out;
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** Fondo en baja resolución con paleta reducida y tramado ordenado en los degradados. */
export function pixelScene(w: number, h: number, draw: (ctx: Ctx) => void, unit: number, step = 14): HTMLCanvasElement {
  const [c, ctx] = board(w, h);
  ctx.scale(unit, unit);
  draw(ctx);
  const img = ctx.getImageData(0, 0, c.width, c.height);
  const d = img.data;
  for (let y = 0, o = 0; y < c.height; y++) for (let x = 0; x < c.width; x++, o += 4) {
    if (d[o + 3] < 128) { d[o + 3] = 0; continue; }
    d[o + 3] = 255;
    const t = (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
    for (let k = 0; k < 3; k++) d[o + k] = Math.min(255, Math.floor(d[o + k] / step + t) * step);
  }
  ctx.putImageData(img, 0, 0);
  return c;
}
