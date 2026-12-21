import { describe, expect, it } from 'vitest';
import { Terrain, buildTerrain, CELL, GRID_W, WORLD_W } from './terrain';
import { CLASSIC_MAP_ID, getMap } from '../data/maps';

describe('terreno destructible', () => {
  it('carveCircle elimina celdas y cambia la colisión', () => {
    const t = new Terrain();
    t.fillEllipse(500, 500, 100, 50);
    expect(t.solidAt(500, 500)).toBe(true);
    const removed = t.carveCircle(500, 500, 30);
    expect(removed).toBeGreaterThan(0);
    expect(t.solidAt(500, 500)).toBe(false);
  });

  it('fillCircle reconstruye celdas', () => {
    const t = new Terrain();
    expect(t.solidAt(300, 300)).toBe(false);
    const added = t.fillCircle(300, 300, 20);
    expect(added).toBeGreaterThan(0);
    expect(t.solidAt(300, 300)).toBe(true);
  });

  it('buildTerrain genera spawns apoyados en el suelo', () => {
    const map = getMap('sakura');
    const { terrain, spawnPoints } = buildTerrain(map, 42);
    expect(spawnPoints.length).toBe(map.spawns.length);
    for (const p of spawnPoints) {
      expect(terrain.hasSupport(p.x, p.y + 22)).toBe(true);
    }
  });

  it('buildTerrain es determinista con la misma semilla', () => {
    const map = getMap('inferno');
    const a = buildTerrain(map, 7).terrain;
    const b = buildTerrain(map, 7).terrain;
    expect(Array.from(a.grid)).toEqual(Array.from(b.grid));
    const c = buildTerrain(map, 8).terrain;
    expect(Array.from(a.grid)).not.toEqual(Array.from(c.grid));
  });

  it('respeta los límites de la rejilla', () => {
    const t = new Terrain();
    t.fillCircle(0, 0, 100);
    expect(t.solidAt(-10, -10)).toBe(false);
    expect(t.solidAt(WORLD_W + 10, 0)).toBe(false);
    expect(t.solidCell(GRID_W, 0)).toBe(false);
    expect(CELL).toBe(4);
  });
  it('mantiene la clásica simétrica, compacta, sin techo y con suelo destructible', () => {
    const map=getMap(CLASSIC_MAP_ID);
    const {terrain,spawnPoints}=buildTerrain(map,42);
    const bounds=map.compact!;
    expect(bounds.right-bounds.left).toBeLessThan(WORLD_W*.7);
    expect(terrain.topYAt(bounds.left-CELL)).toBeNull();
    expect(terrain.topYAt(bounds.right)).toBeNull();
    expect(terrain.groundBelow(960,0)).toBe(776);
    expect(spawnPoints.map(p=>p.y)).toEqual([700,700,700,700]);
    for (const {x,y} of spawnPoints) {
      expect(terrain.topYAt(x)).toBe(y+24);
      expect(terrain.solidAt(x,y-100)).toBe(false);
    }
    expect(terrain.carveCircle(960,780,34)).toBeGreaterThan(0);
    expect(terrain.topYAt(960)).toBeGreaterThan(800);
  });

});
