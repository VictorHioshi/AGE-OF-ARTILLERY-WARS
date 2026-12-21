import type { MapConfig, Vec2 } from '../types';
import { hashString, makeRng, clamp } from '../math';

export const CELL = 4;
export const GRID_W = 480;
export const GRID_H = 270;
export const WORLD_W = GRID_W * CELL; // 1920
export const WORLD_H = GRID_H * CELL; // 1080

// Terreno destructible basado en una rejilla de celdas sólidas. La simulación
// (colisiones) y el render (lienzo) consumen la misma fuente de verdad.
export class Terrain {
  grid = new Uint8Array(GRID_W * GRID_H);

  index(cx: number, cy: number): number {
    return cy * GRID_W + cx;
  }

  inBounds(cx: number, cy: number): boolean {
    return cx >= 0 && cy >= 0 && cx < GRID_W && cy < GRID_H;
  }

  solidCell(cx: number, cy: number): boolean {
    if (!this.inBounds(cx, cy)) return false;
    return this.grid[this.index(cx, cy)] === 1;
  }

  solidAt(x: number, y: number): boolean {
    return this.solidCell(Math.floor(x / CELL), Math.floor(y / CELL));
  }

  setCell(cx: number, cy: number, value: 0 | 1): void {
    if (!this.inBounds(cx, cy)) return;
    this.grid[this.index(cx, cy)] = value;
  }

  // Elimina celdas dentro de un círculo. Devuelve cuántas celdas retiró.
  carveCircle(x: number, y: number, radius: number): number {
    const cx = x / CELL;
    const cy = y / CELL;
    const r = radius / CELL;
    let removed = 0;
    const minX = Math.max(0, Math.floor(cx - r));
    const maxX = Math.min(GRID_W - 1, Math.ceil(cx + r));
    const minY = Math.max(0, Math.floor(cy - r));
    const maxY = Math.min(GRID_H - 1, Math.ceil(cy + r));
    for (let gy = minY; gy <= maxY; gy++) {
      for (let gx = minX; gx <= maxX; gx++) {
        const dx = gx + 0.5 - cx;
        const dy = gy + 0.5 - cy;
        if (dx * dx + dy * dy <= r * r && this.grid[this.index(gx, gy)] === 1) {
          this.grid[this.index(gx, gy)] = 0;
          removed++;
        }
      }
    }
    return removed;
  }

  carveEllipse(x: number, y: number, rx: number, ry: number): number {
    const cx = x / CELL;
    const cy = y / CELL;
    const erx = rx / CELL;
    const ery = ry / CELL;
    let removed = 0;
    for (let gy = Math.max(0, Math.floor(cy - ery)); gy <= Math.min(GRID_H - 1, Math.ceil(cy + ery)); gy++) {
      for (let gx = Math.max(0, Math.floor(cx - erx)); gx <= Math.min(GRID_W - 1, Math.ceil(cx + erx)); gx++) {
        const dx = (gx + 0.5 - cx) / erx;
        const dy = (gy + 0.5 - cy) / ery;
        if (dx * dx + dy * dy <= 1 && this.grid[this.index(gx, gy)] === 1) {
          this.grid[this.index(gx, gy)] = 0;
          removed++;
        }
      }
    }
    return removed;
  }

  fillEllipse(x: number, y: number, rx: number, ry: number): void {
    const cx = x / CELL;
    const cy = y / CELL;
    const erx = rx / CELL;
    const ery = ry / CELL;
    for (let gy = Math.max(0, Math.floor(cy - ery)); gy <= Math.min(GRID_H - 1, Math.ceil(cy + ery)); gy++) {
      for (let gx = Math.max(0, Math.floor(cx - erx)); gx <= Math.min(GRID_W - 1, Math.ceil(cx + erx)); gx++) {
        const dx = (gx + 0.5 - cx) / erx;
        const dy = (gy + 0.5 - cy) / ery;
        if (dx * dx + dy * dy <= 1) this.grid[this.index(gx, gy)] = 1;
      }
    }
  }

  fillCircle(x: number, y: number, radius: number): number {
    const cx = x / CELL;
    const cy = y / CELL;
    const r = radius / CELL;
    let added = 0;
    for (let gy = Math.max(0, Math.floor(cy - r)); gy <= Math.min(GRID_H - 1, Math.ceil(cy + r)); gy++) {
      for (let gx = Math.max(0, Math.floor(cx - r)); gx <= Math.min(GRID_W - 1, Math.ceil(cx + r)); gx++) {
        const dx = gx + 0.5 - cx;
        const dy = gy + 0.5 - cy;
        if (dx * dx + dy * dy <= r * r && this.grid[this.index(gx, gy)] === 0) {
          this.grid[this.index(gx, gy)] = 1;
          added++;
        }
      }
    }
    return added;
  }

  // Primera celda sólida de una columna, escaneando desde arriba.
  topYAt(x: number): number | null {
    const cx = clamp(Math.floor(x / CELL), 0, GRID_W - 1);
    for (let gy = 0; gy < GRID_H; gy++) {
      if (this.grid[this.index(cx, gy)] === 1) return gy * CELL;
    }
    return null;
  }

  // Primera celda sólida en una columna desde una altura dada.
  groundBelow(x: number, fromY: number): number | null {
    const cx = clamp(Math.floor(x / CELL), 0, GRID_W - 1);
    for (let gy = clamp(Math.floor(fromY / CELL), 0, GRID_H - 1); gy < GRID_H; gy++) {
      if (this.grid[this.index(cx, gy)] === 1) return gy * CELL;
    }
    return null;
  }

  hasSupport(x: number, feetY: number): boolean {
    return this.solidAt(x, feetY) || this.solidAt(x, feetY + 2);
  }

  countSolidInCircle(x: number, y: number, radius: number): number {
    let count = 0;
    const cx = x / CELL;
    const cy = y / CELL;
    const r = radius / CELL;
    for (let gy = Math.max(0, Math.floor(cy - r)); gy <= Math.min(GRID_H - 1, Math.ceil(cy + r)); gy++) {
      for (let gx = Math.max(0, Math.floor(cx - r)); gx <= Math.min(GRID_W - 1, Math.ceil(cx + r)); gx++) {
        const dx = gx + 0.5 - cx;
        const dy = gy + 0.5 - cy;
        if (dx * dx + dy * dy <= r * r && this.grid[this.index(gx, gy)] === 1) count++;
      }
    }
    return count;
  }
}

function noise(rng: () => number): number {
  return (rng() - 0.5) * 8;
}

// Genera el terreno de un mapa: base, islas flotantes y plataformas de aparición.
// Devuelve posiciones de aparición ya apoyadas sobre el terreno.
export function buildTerrain(map: MapConfig, seed: number): {
  terrain: Terrain;
  spawnPoints: Vec2[];
} {
  const rng = makeRng(seed);
  const terrain = new Terrain();
  const baseY = map.layout.baseTopY;
  if (map.compact) {
    const {left,right} = map.compact;
    const center = (left+right)/2;
    const half = (right-left)/2;
    for (let x = left; x < right; x += CELL) {
      // Flat starting terraces, a walkable slope and an open central valley.
      const distance = Math.abs(x-center);
      const ridge = clamp((distance-110)/145,0,1);
      const edge = clamp((distance-(half-55))/55,0,1);
      const y = baseY-52*ridge+20*edge;
      const bottom = 954-145*(distance/half)**2 + 8*Math.cos((x-center)*.035);
      for (let gy=Math.round(y/CELL); gy<Math.floor(bottom/CELL); gy++) {
        terrain.setCell(Math.floor(x/CELL),gy,1);
      }
    }
    return {terrain,spawnPoints:map.spawns.map(({x,y})=>({x,y:(terrain.topYAt(x) ?? y)-24}))};
  }

  // Suelo base con leve ondulación.
  for (let gx = 0; gx < GRID_W; gx++) {
    const wave = Math.sin(gx * 0.045) * 6 + Math.sin(gx * 0.013) * 4 + noise(rng);
    const top = Math.round((baseY + wave) / CELL);
    for (let gy = Math.max(0, top); gy < GRID_H; gy++) {
      terrain.setCell(gx, gy, 1);
    }
  }

  // Islas flotantes.
  for (let i = 0; i < map.layout.islands; i++) {
    const cx = 140 + rng() * (WORLD_W - 280);
    const cy = map.layout.islandYRange[0] + rng() * (map.layout.islandYRange[1] - map.layout.islandYRange[0]);
    const rx = (map.layout.islandW[0] + rng() * (map.layout.islandW[1] - map.layout.islandW[0])) / 2;
    const ry = (map.layout.islandH[0] + rng() * (map.layout.islandH[1] - map.layout.islandH[0])) / 2;
    terrain.fillEllipse(cx, cy, rx, ry);
    if (rng() < 0.4) {
      terrain.carveEllipse(cx + rx * 0.3, cy - ry * 0.15, rx * 0.35, ry * 0.45);
    }
    if (rng() < 0.25) {
      // Pequeño cráter natural para variedad visual.
      terrain.carveCircle(cx - rx * 0.4, cy + ry * 0.2, rx * 0.2);
    }
  }

  // Plataformas de aparición garantizadas y equilibradas.
  const spawnPoints: Vec2[] = [];
  const spawnTops: number[] = [];
  for (const spawn of map.spawns) {
    terrain.fillEllipse(spawn.x, spawn.y + 30, 74, 36);
    const top = terrain.topYAt(spawn.x) ?? spawn.y;
    spawnTops.push(top);
    spawnPoints.push({ x: spawn.x, y: top - 24 });
  }

  // Claraboyas de disparo: cielo despejado sobre cada punto de aparición para
  // que ninguna isla generada bloquee los disparos iniciales.
  for (let i = 0; i < map.spawns.length; i++) {
    const { x } = map.spawns[i];
    const top = spawnTops[i];
    const x0 = Math.max(0, Math.floor((x - 230) / CELL));
    const x1 = Math.min(GRID_W - 1, Math.floor((x + 230) / CELL));
    const y1 = Math.max(0, Math.floor(top / CELL) - 1);
    for (let gy = 0; gy <= y1; gy++) {
      for (let gx = x0; gx <= x1; gx++) {
        const idx = terrain.index(gx, gy);
        if (terrain.grid[idx] === 1) terrain.grid[idx] = 0;
      }
    }
  }

  return { terrain, spawnPoints };
}

// ---------- Pintado provisional del terreno ----------

function toHex(color: number): string {
  return '#' + color.toString(16).padStart(6, '0');
}

function shade(color: number, factor: number): string {
  const r = Math.min(255, Math.round(((color >> 16) & 0xff) * factor));
  const g = Math.min(255, Math.round(((color >> 8) & 0xff) * factor));
  const b = Math.min(255, Math.round((color & 0xff) * factor));
  return `rgb(${r},${g},${b})`;
}

export function paintTerrainRegion(
  ctx: CanvasRenderingContext2D,
  terrain: Terrain,
  palette: MapConfig['palette'],
  x: number,
  y: number,
  w: number,
  h: number,
): void {
  const minX = clamp(Math.floor(x / CELL), 0, GRID_W);
  const maxX = clamp(Math.ceil((x + w) / CELL), 0, GRID_W);
  const minY = clamp(Math.floor(y / CELL), 0, GRID_H);
  const maxY = clamp(Math.ceil((y + h) / CELL), 0, GRID_H);
  for (let gy = minY; gy < maxY; gy++) {
    for (let gx = minX; gx < maxX; gx++) {
      const solid = terrain.grid[terrain.index(gx, gy)] === 1;
      if (!solid) continue;
      const isTop = !terrain.solidCell(gx, gy - 1);
      const baseColor = gy * CELL > 900 ? palette.ground2 : palette.ground1;
      const v = 0.92 + ((hashString(`${gx}:${gy}`) % 11) / 11) * 0.16;
      ctx.fillStyle = isTop ? toHex(palette.top) : shade(baseColor, v);
      ctx.fillRect(gx * CELL, gy * CELL, CELL, CELL);
    }
  }
}

export function paintTerrainAll(
  ctx: CanvasRenderingContext2D,
  terrain: Terrain,
  palette: MapConfig['palette'],
): void {
  paintTerrainRegion(ctx, terrain, palette, 0, 0, WORLD_W, WORLD_H);
}
