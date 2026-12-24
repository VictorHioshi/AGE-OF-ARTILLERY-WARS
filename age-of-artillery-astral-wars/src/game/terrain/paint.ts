import { PX } from '../art/pixel';
import { dark, lite } from '../art/ink';
import { CELL, GRID_H, GRID_W, WORLD_H, WORLD_W, type Terrain } from './terrain';

type Rgb = readonly [number, number, number];
export interface GroundArt { grass: [number, number]; dirt: [number, number, number] }
const rgb = (c: number): Rgb => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
const W = WORLD_W / PX;
const H = WORLD_H / PX;
const K = 2 / PX; // las medidas del dibujo se pensaron a 2 px de mundo por píxel
const TOP = Math.round(11 * K); // grosor de la cara superior, en píxeles de arte

/**
 * Dibuja la rejilla de colisión como suelo 2.5D en píxel: cara superior, flecos de césped
 * y pared de roca con volumen. La rejilla sigue siendo la única fuente de verdad.
 */
export class TerrainPainter {
  private readonly soft = new Float32Array(GRID_W * GRID_H);
  private readonly deep = new Float32Array(GRID_W * GRID_H);
  /** Profundidad bajo la superficie original: los cráteres muestran tierra, no césped nuevo. */
  private readonly turf = new Float32Array(GRID_W * GRID_H);
  private readonly mask = new Uint8Array(W * H);
  private readonly tones: { grass: Rgb[]; dirt: Rgb[]; lip: Rgb };

  constructor(private readonly terrain: Terrain, art: GroundArt) {
    const [g1, g2] = art.grass;
    const [d1, d2, d3] = art.dirt;
    this.tones = {
      grass: [lite(g1, 0.4), g1, g2, dark(g2, 0.42)].map(rgb),
      dirt: [d1, d2, d3, dark(d3, 0.4), dark(d3, 0.68)].map(rgb),
      lip: rgb(lite(d1, 0.34)),
    };
    for (let x = 0; x < GRID_W; x++) {
      let run = 0;
      for (let y = 0; y < GRID_H; y++) {
        run = terrain.grid[y * GRID_W + x] ? run + 1 : 0;
        this.turf[y * GRID_W + x] = run;
      }
    }
  }

  /** El césped colocado por un objeto reparador se trata como tierra. */
  private refresh(): void {
    const { grid } = this.terrain;
    for (let y = 0; y < GRID_H; y++) {
      for (let x = 0; x < GRID_W; x++) {
        let sum = 0;
        let weight = 0;
        for (let j = -1; j <= 1; j++) {
          const yy = Math.min(GRID_H - 1, y + j);
          if (yy < 0) { weight += 4; continue; }
          for (let i = -1; i <= 1; i++) {
            const xx = x + i < 0 ? 0 : x + i >= GRID_W ? GRID_W - 1 : x + i;
            const w = (i ? 1 : 2) * (j ? 1 : 2);
            sum += grid[yy * GRID_W + xx] * w;
            weight += w;
          }
        }
        this.soft[y * GRID_W + x] = sum / weight;
      }
    }
    const d = this.deep;
    for (let y = 0; y < GRID_H; y++) for (let x = 0; x < GRID_W; x++) {
      const i = y * GRID_W + x;
      if (!grid[i]) { d[i] = 0; continue; }
      let v = 60;
      if (x) v = Math.min(v, d[i - 1] + 1);
      if (y) v = Math.min(v, d[i - GRID_W] + 1);
      if (x && y) v = Math.min(v, d[i - GRID_W - 1] + 1.414);
      if (x < GRID_W - 1 && y) v = Math.min(v, d[i - GRID_W + 1] + 1.414);
      d[i] = v;
    }
    for (let y = GRID_H - 1; y >= 0; y--) for (let x = GRID_W - 1; x >= 0; x--) {
      const i = y * GRID_W + x;
      if (!d[i]) continue;
      let v = d[i];
      if (x < GRID_W - 1) v = Math.min(v, d[i + 1] + 1);
      if (y < GRID_H - 1) v = Math.min(v, d[i + GRID_W] + 1);
      if (x < GRID_W - 1 && y < GRID_H - 1) v = Math.min(v, d[i + GRID_W + 1] + 1.414);
      if (x && y < GRID_H - 1) v = Math.min(v, d[i + GRID_W - 1] + 1.414);
      d[i] = v;
    }
  }

  paintAll(ctx: CanvasRenderingContext2D): void { this.paint(ctx, 0, 0, WORLD_W, WORLD_H); }

  /** Repinta una zona dada en px de mundo sobre un lienzo de WORLD/PX. */
  paint(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
    this.refresh();
    const x0 = Math.max(0, Math.floor(x / PX) - 20);
    const x1 = Math.min(W, Math.ceil((x + w) / PX) + 20);
    const y0 = Math.max(0, Math.floor(y / PX) - 28);
    const y1 = Math.min(H, Math.ceil((y + h) / PX) + 28);
    if (x1 <= x0 || y1 <= y0) return;
    const { soft, deep, turf, mask } = this;
    const at = (f: Float32Array, ax: number, ay: number): number => {
      const gx = Math.max(0, Math.min(GRID_W - 1.001, ((ax + 0.5) * PX) / CELL - 0.5));
      const gy = Math.max(0, Math.min(GRID_H - 1.001, ((ay + 0.5) * PX) / CELL - 0.5));
      const ix = gx | 0; const iy = gy | 0; const fx = gx - ix; const fy = gy - iy; const i = iy * GRID_W + ix;
      return (f[i] * (1 - fx) + f[i + 1] * fx) * (1 - fy) + (f[i + GRID_W] * (1 - fx) + f[i + GRID_W + 1] * fx) * fy;
    };
    const yb = Math.min(H, y1 + TOP + 1);
    for (let ay = y0; ay < yb; ay++) for (let ax = x0; ax < x1; ax++) mask[ay * W + ax] = at(soft, ax, ay) >= 0.5 ? 1 : 0;

    const img = ctx.createImageData(x1 - x0, y1 - y0);
    const out = img.data;
    const { grass, dirt, lip } = this.tones;
    let o = 0;
    for (let ay = y0; ay < y1; ay++) for (let ax = x0; ax < x1; ax++, o += 4) {
      let col: Rgb | null = null;
      const odd = (ax + ay) & 1;
      const cell = ((ay * PX) / CELL | 0) * GRID_W + ((ax * PX) / CELL | 0);
      if (!mask[ay * W + ax]) {
        // Cara superior: el suelo visto un poco desde arriba, detrás del borde de colisión.
        let k = 1;
        while (k <= TOP && ay + k < H && !mask[(ay + k) * W + ax]) k++;
        if (k > TOP || ay + k >= H) continue;
        const surface = Math.min(GRID_H - 1, (((ay + k) * PX) / CELL | 0) + 1);
        const green = turf[surface * GRID_W + ((ax * PX) / CELL | 0)] <= 3;
        const back = k === TOP;
        if (green) col = back ? grass[3] : k <= 2 ? grass[0] : ((ax * 7 + (ay + k) * 13 + k * 5) % 11 === 0) ? grass[0] : (k === TOP - 1 && odd) ? grass[2] : grass[1];
        else col = back ? dirt[3] : k <= 2 ? lip : (k === TOP - 1 && odd) ? dirt[1] : dirt[0];
      } else {
        // El suavizado asoma medio píxel sobre celdas vacías: se pintan como la celda de abajo.
        const under = turf[cell] || cell + GRID_W >= turf.length ? cell : cell + GRID_W;
        const depth = at(deep, ax, ay) * (CELL / 2);
        const run = under === cell ? (turf[cell] - 1) * (CELL / 2) + ((ay * PX) % CELL) / 2 : 0;
        const open = turf[under] > 0;
        // Flecos del césped: grupos irregulares de 3 px de ancho.
        const h1 = Math.imul((ax / 3 | 0) * 374761393 + 11, 668265263) >>> 0;
        const cap = 6 + (h1 % 5) + ((ax % 3) === 1 ? 2 : 0);
        if (open && run < cap && turf[under] < 14) {
          const left = cap - run;
          col = run < 1 ? grass[0] : left <= 1 ? grass[3] : left <= 3 ? grass[2] : run < 4 ? grass[1] : ((ax + (h1 & 3)) % 4 === 0 ? grass[2] : grass[1]);
        } else if (open && run < cap + 2 && turf[under] < 14) col = dirt[3];
        else if (depth < 1.6) col = dirt[4];
        else {
          // Volumen de la pared: luz a la izquierda y arriba, sombra a la derecha y abajo.
          const nx = at(soft, ax - 2, ay) - at(soft, ax + 2, ay);
          const ny = at(soft, ax, ay - 2) - at(soft, ax, ay + 2);
          const lit = -nx * 0.8 - ny;
          if (depth < 5 && lit > 0.12) col = depth < 3 || odd ? lip : dirt[0];
          else if (depth < 7 && lit < -0.12) col = depth < 4 || odd ? dirt[3] : dirt[2];
          else {
            const level = depth + Math.sin(ax * 0.05 + Math.sin(ay * 0.06) * 1.6) * 4 + (odd ? 1.4 : -1.4);
            const base = level < 26 ? 0 : level < 58 ? 1 : 2;
            col = dirt[base];
            // Bloques de roca redondeados, en hiladas alternas.
            const qx = ax / K; const qy = ay / K;
            const row = Math.floor(qy / 17);
            const sx = qx + (row & 1) * 13;
            const cx = Math.floor(sx / 26);
            const hash = Math.imul((cx * 73856093) ^ (row * 19349663), 2654435761) >>> 0;
            if (hash % 10 < 4 && depth > 9) {
              const rx = 6 + ((hash >> 5) & 3); const ry = 4 + ((hash >> 8) & 1);
              const px = (sx - cx * 26 - 13 - ((hash >> 11) & 3)) / rx; const py = (qy - row * 17 - 8 + ((hash >> 13) & 3)) / ry;
              const m = Math.abs(px) ** 2.6 + Math.abs(py) ** 2.6;
              if (m < 1) col = m > 0.62 ? (px + py > 0.1 ? dirt[3] : base ? dirt[base - 1] : lip) : py < -0.25 ? (base ? dirt[base - 1] : lip) : dirt[Math.max(0, base - 1)];
            } else if ((hash >> 16) % 10 < 3 && ((ax * 3 + ay * 7 + hash) % 29 === 0)) col = dirt[3];
          }
        }
      }
      out[o] = col[0]; out[o + 1] = col[1]; out[o + 2] = col[2]; out[o + 3] = 255;
    }
    ctx.putImageData(img, x0, y0);
  }

  /** ¿Sigue intacto el césped original en esta columna? Devuelve su altura en px de mundo. */
  turfTop(x: number): number | null {
    const cx = Math.floor(x / CELL);
    for (let y = 1; y < GRID_H; y++) {
      if (!this.terrain.grid[y * GRID_W + cx]) continue;
      return this.turf[y * GRID_W + cx] === 1 ? y * CELL : null;
    }
    return null;
  }
}
