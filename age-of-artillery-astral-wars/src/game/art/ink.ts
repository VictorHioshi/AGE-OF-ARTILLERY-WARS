// Herramientas de dibujo cel-shading: color plano, una sombra dura y contorno de tinta.
export const INK = '#1d1838';

export const css = (c: number): string => '#' + c.toString(16).padStart(6, '0');

export function mix(a: number, b: number, t: number): number {
  const ch = (s: number) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t);
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
}
/** Sombra anime: se enfría hacia violeta en lugar de ir a negro. */
export const dark = (c: number, t = 0.36): number => mix(c, 0x2a1a5e, t);
export const lite = (c: number, t = 0.4): number => mix(c, 0xfff6e2, t);
/** Aclara los tonos casi negros de los datos para que se lean sobre el escenario. */
export function vivid(c: number, floor = 92): number {
  const top = Math.max((c >> 16) & 255, (c >> 8) & 255, c & 255);
  if (top >= floor || top === 0) return c || 0x4a4668;
  const k = floor / top;
  const ch = (s: number) => Math.min(255, Math.round(((c >> s) & 255) * k));
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
}

export type Ctx = CanvasRenderingContext2D;
export const P = (d: string): Path2D => new Path2D(d);
export function E(x: number, y: number, rx: number, ry = rx, rot = 0): Path2D {
  const p = new Path2D();
  p.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  return p;
}

export interface CelOptions { dx?: number; dy?: number; lw?: number; shade?: number; ink?: string }

/** Pinta una forma con sombra dura abajo a la derecha y contorno. */
export function cel(ctx: Ctx, path: Path2D, color: number, o: CelOptions = {}): void {
  const { dx = -5, dy = -7, lw = 3.6, shade = dark(color), ink = css(mix(color, 0x1a1330, 0.8)) } = o;
  // Tres tonos, luz desde arriba a la izquierda: brillo, base y sombra.
  ctx.fillStyle = css(lite(color, 0.42));
  ctx.fill(path);
  ctx.save();
  ctx.clip(path);
  const cut = (x: number, y: number, tone: number) => {
    const p = new Path2D();
    p.rect(-900, -900, 1800, 1800);
    p.addPath(path, new DOMMatrix([1, 0, 0, 1, x, y]));
    ctx.fillStyle = css(tone);
    ctx.fill(p, 'evenodd');
  };
  const inner = new Path2D();
  inner.addPath(path, new DOMMatrix([1, 0, 0, 1, -dx * 0.75, -dy * 0.6]));
  ctx.fillStyle = css(color);
  ctx.fill(inner);
  cut(dx, dy, shade);
  // Luz de rebote fría en el borde en sombra, típica del sombreado anime.
  if (lw > 2.5) cut(dx * 0.3, dy * 0.28, mix(shade, 0xa9b8ff, 0.42));
  ctx.restore();
  if (lw > 0) {
    ctx.lineWidth = lw;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = ink;
    ctx.stroke(path);
  }
}

export function line(ctx: Ctx, d: string, color: string = INK, lw = 3): void {
  ctx.lineWidth = lw;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = color;
  ctx.stroke(P(d));
}

export function fill(ctx: Ctx, path: Path2D, color: number | string, alpha = 1): void {
  ctx.globalAlpha = alpha;
  ctx.fillStyle = typeof color === 'number' ? css(color) : color;
  ctx.fill(path);
  ctx.globalAlpha = 1;
}

/** Aleatorio fijo para que el dibujo sea idéntico en cada carga. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
