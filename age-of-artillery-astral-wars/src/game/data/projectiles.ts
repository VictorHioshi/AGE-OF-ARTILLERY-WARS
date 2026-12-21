import type { ProjectileConfig } from '../types';

// Biblioteca de proyectiles. Cada entrada define un comportamiento mecánico real
// (viento, gravedad, rebotes, perforación, fragmentación, estados, curación, etc.).
const base = (over: Partial<ProjectileConfig>): ProjectileConfig => ({
  id: 'base',
  name: 'Proyectil',
  element: 'neutral',
  damage: 200,
  explosionRadius: 70,
  carveRadius: 34,
  speedScale: 1,
  gravityScale: 1,
  windSensitivity: 1,
  drag: 0.02,
  bounces: 0,
  pierce: 0,
  knockback: 90,
  size: 10,
  color: 0xffd166,
  trail: 0xffe8a3,
  shape: 'orb',
  vfx: 'smoke',
  sfx: 'shot',
  ...over,
});

export const PROJECTILES: Record<string, ProjectileConfig> = {
  standard: base({
    id: 'standard', name: 'Bala estándar', damage: 200, explosionRadius: 70, carveRadius: 34,
    color: 0xffd166, trail: 0xffe8a3,
  }),
  heavy: base({
    id: 'heavy', name: 'Bala pesada', element: 'physical', damage: 270, explosionRadius: 88,
    carveRadius: 48, speedScale: 0.92, windSensitivity: 0.68, drag: 0.01, knockback: 170,
    size: 14, color: 0xc08552, trail: 0xe8cfa4, shape: 'shell', sfx: 'heavy',
  }),
  light: base({
    id: 'light', name: 'Bala ligera', damage: 150, explosionRadius: 56, carveRadius: 26,
    speedScale: 1.16, windSensitivity: 1.38, drag: 0.03, knockback: 60, size: 7,
    color: 0x9bf6ff, trail: 0xc3faf5, shape: 'crystal', vfx: 'none', sfx: 'laser',
  }),
  explosive: base({
    id: 'explosive', name: 'Bala explosiva', element: 'fire', damage: 240, explosionRadius: 105,
    carveRadius: 56, knockback: 150, size: 12, color: 0xff7b00, trail: 0xffc078,
    vfx: 'fire', sfx: 'explode',
  }),
  piercing: base({
    id: 'piercing', name: 'Bala perforante', element: 'physical', damage: 170, explosionRadius: 42,
    carveRadius: 18, speedScale: 1.1, windSensitivity: 0.9, pierce: 2, size: 8,
    color: 0xe9ecef, trail: 0xf1f3f5, shape: 'bolt', vfx: 'none', sfx: 'laser',
  }),
  fragment: base({
    id: 'fragment', name: 'Bala fragmentada', element: 'fire', damage: 150, explosionRadius: 60,
    carveRadius: 24, fragments: { count: 5, spreadDeg: 70, speed: 300, damage: 70, config: 'fragment_child' },
    size: 9, color: 0xffa94d, trail: 0xffd8a8, vfx: 'fire', sfx: 'explode',
  }),
  fragment_child: base({
    id: 'fragment_child', name: 'Fragmento', element: 'fire', damage: 70, explosionRadius: 40,
    carveRadius: 14, windSensitivity: 1.2, knockback: 40, size: 5,
    color: 0xffc078, trail: 0xffe8cc, vfx: 'fire',
  }),
  cluster: base({
    id: 'cluster', name: 'Bala de racimo', element: 'physical', damage: 120, explosionRadius: 62,
    carveRadius: 24, cluster: { count: 4, spreadDeg: 50, speed: 260, damage: 60, config: 'bomblet' },
    size: 10, color: 0xd0bfff, trail: 0xe5dbff, vfx: 'smoke',
  }),
  bomblet: base({
    id: 'bomblet', name: 'Submunición', element: 'physical', damage: 60, explosionRadius: 42,
    carveRadius: 12, windSensitivity: 1.1, knockback: 40, size: 5, color: 0xb197fc, trail: 0xd0bfff,
    vfx: 'smoke',
  }),
  bounce: base({
    id: 'bounce', name: 'Bala de rebote', element: 'physical', damage: 190, explosionRadius: 60,
    carveRadius: 26, bounces: 2, speedScale: 1.05, windSensitivity: 0.9, size: 9,
    color: 0x74c0fc, trail: 0xa5d8ff, shape: 'crystal', vfx: 'none', sfx: 'shot',
  }),
  incendiary: base({
    id: 'incendiary', name: 'Proyectil incendiario', element: 'fire', damage: 180, explosionRadius: 70,
    carveRadius: 30, status: { kind: 'burn', turns: 2, dps: 22, chance: 0.8 },
    size: 10, color: 0xff5400, trail: 0xffa94d, shape: 'seed', vfx: 'fire',
  }),
  poison: base({
    id: 'poison', name: 'Proyectil venenoso', element: 'poison', damage: 150, explosionRadius: 60,
    carveRadius: 22, status: { kind: 'poison', turns: 4, dps: 14, chance: 0.85 },
    size: 9, color: 0x74b816, trail: 0xa9e34b, shape: 'seed', vfx: 'poison',
  }),
  ice: base({
    id: 'ice', name: 'Proyectil glacial', element: 'ice', damage: 160, explosionRadius: 65,
    carveRadius: 24, status: { kind: 'slow', turns: 2, dps: 0, chance: 0.8 },
    size: 9, color: 0xa5f3fc, trail: 0xd0ebff, shape: 'crystal', vfx: 'ice',
  }),
  electric: base({
    id: 'electric', name: 'Descarga eléctrica', element: 'electric', damage: 170, explosionRadius: 55,
    carveRadius: 20, chain: { count: 2, radius: 220, damage: 70 }, size: 8,
    color: 0xffe066, trail: 0xfff3bf, shape: 'bolt', vfx: 'electric', sfx: 'laser',
  }),
  gravity: base({
    id: 'gravity', name: 'Esfera gravitatoria', element: 'gravity', damage: 140, explosionRadius: 60,
    carveRadius: 22, curve: 260, size: 11, color: 0x9775fa, trail: 0xb197fc, vfx: 'gravity',
  }),
  plasma: base({
    id: 'plasma', name: 'Proyectil de plasma', element: 'holy', damage: 230, explosionRadius: 82,
    carveRadius: 40, speedScale: 1.2, windSensitivity: 1.15, drag: 0.005, size: 11,
    color: 0x66d9e8, trail: 0x99e9f2, shape: 'star', vfx: 'holy', sfx: 'laser',
  }),
  demolition: base({
    id: 'demolition', name: 'Bala de demolición', element: 'physical', damage: 160, explosionRadius: 130,
    carveRadius: 95, speedScale: 0.82, windSensitivity: 0.62, knockback: 130, size: 16,
    color: 0x846358, trail: 0xd0b0a0, shape: 'shell', vfx: 'smoke', sfx: 'heavy',
  }),
  mine: base({
    id: 'mine', name: 'Mina', element: 'physical', damage: 230, explosionRadius: 78,
    carveRadius: 32, fuse: 1.4, knockback: 120, size: 10, color: 0xffc078, trail: 0xffe8cc,
    shape: 'shell', vfx: 'smoke',
  }),
  heal: base({
    id: 'heal', name: 'Semilla de curación', element: 'holy', damage: 0, explosionRadius: 130,
    carveRadius: 0, speedScale: 0.95, windSensitivity: 0.8, knockback: 0, heal: 220, size: 10,
    color: 0x69db7c, trail: 0xb2f2bb, shape: 'seed', vfx: 'holy', sfx: 'shot',
  }),
  shield: base({
    id: 'shield', name: 'Orbe de escudo', element: 'holy', damage: 0, explosionRadius: 130,
    carveRadius: 0, speedScale: 0.95, windSensitivity: 0.8, knockback: 0, shield: 160, size: 10,
    color: 0x74c0fc, trail: 0xa5d8ff, shape: 'orb', vfx: 'holy', sfx: 'shot',
  }),
  teleport: base({
    id: 'teleport', name: 'Ancla de teleportación', element: 'gravity', damage: 80, explosionRadius: 32,
    carveRadius: 0, speedScale: 1.1, teleport: true, knockback: 30, size: 9,
    color: 0xd0bfff, trail: 0xe5dbff, shape: 'star', vfx: 'gravity', sfx: 'laser',
  }),
  timefuse: base({
    id: 'timefuse', name: 'Carga retardada', element: 'gravity', damage: 260, explosionRadius: 92,
    carveRadius: 50, fuse: 1.1, knockback: 110, size: 10, color: 0x5c7cfa, trail: 0x91a7ff,
    shape: 'crystal', vfx: 'gravity', sfx: 'shot',
  }),
};

export function getProjectile(id: string): ProjectileConfig {
  const p = PROJECTILES[id];
  if (!p) throw new Error(`Proyectil desconocido: ${id}`);
  return p;
}
