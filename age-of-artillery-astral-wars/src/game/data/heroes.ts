import type { MapConfig, MobileConfig, ProjectileConfig, ShotConfig } from '../types';
import { getProjectile } from './projectiles';
import { CIELO_MASK } from './cielo-mask';

/** El dibujo mide 1672×941 y ocupa esta ventana del mundo. */
export const ART = { x: 252, y: 283, w: 1416, h: 797, iw: 1672, ih: 941, k: 1416 / 1672 };

export const CIELO: MapConfig = {
  id: 'cielo', name: 'Ruinas del Cielo', subtitle: 'Santuario flotante de la diosa alada', theme: 'sakura',
  gravity: 1150, windMax: 14,
  layout: { baseTopY: 760, islands: 0, islandYRange: [0, 0], islandW: [0, 0], islandH: [0, 0], gapChance: 0 },
  spawns: [{ x: 512, y: 700 }, { x: 1492, y: 740 }],
  palette: { sky1: 0x1f2f86, sky2: 0xb7a3ee, far: 0x6f78c8, mid: 0x8d8fd8, ground1: 0x6d4a44, ground2: 0x33233a, top: 0xb8cf3f, accent: 0xff9ed2 },
  phenomenaNote: 'Viento suave y un puente frágil en el centro.',
  mask: CIELO_MASK,
};

const shot = (id: string, name: string, desc: string, base: string, mods: Partial<ProjectileConfig>, delayCost: number, more: Partial<ShotConfig> = {}): ShotConfig =>
  ({ id, name, desc, projectile: { ...getProjectile(base), ...mods }, delayCost, ...more });

/** Mobiles del diseño aprobado. Cada uno lleva a su piloto dibujado encima. */
export const HEROES: MobileConfig[] = [
  {
    id: 'tigre', name: 'TIGRE ASTRAL', title: 'Bestia de asalto lunar', role: 'Equilibrado', element: 'holy',
    lore: 'Un tigre mecánico con núcleo azul y cañón largo.',
    hp: 1000, armor: 20, shieldMax: 0, moveSpeed: 82, moveRange: 150,
    weaponMount: { x: 25, y: -30, length: 45 },
    hit: [{ x: -28, y: -22, r: 42 }, { x: 44, y: -18, r: 42 }, { x: 88, y: -34, r: 24 }, { x: 8, y: -102, r: 36 }],
    angleMin: 5, angleMax: 82, trueAngle: [50, 65], trueBonus: { crit: 0.05, damage: 0.08 }, windAffinity: 1,
    shots: {
      s1: shot('tigre-s1', 'Cometa Dorado', 'Un cometa preciso.', 'explosive', { damage: 230, explosionRadius: 82, carveRadius: 46, color: 0xffb52e, trail: 0xffd257 }, 100),
      s2: shot('tigre-s2', 'Garra Triple', 'Tres disparos abiertos.', 'plasma', { damage: 130, explosionRadius: 66, carveRadius: 28, speedScale: 1, color: 0x59c8ff, trail: 0x9fe3ff, vfx: 'ice' }, 130, { count: 3, spreadDeg: 5, intervalSec: 0.14 }),
      ss: shot('tigre-ss', 'Rugido Lunar', 'Una luna azul que arrasa el terreno.', 'plasma', { damage: 400, explosionRadius: 150, carveRadius: 92, speedScale: 1, size: 22, color: 0x4d9bff, trail: 0xa9dcff, vfx: 'gravity' }, 190, { ss: { charge: 3, cinematic: 'Rugido Lunar' } }),
    },
    passive: { type: 'armor', value: 0, desc: 'Sin efecto adicional.' },
    colors: { primary: 0xf2efe6, secondary: 0x20202c, glow: 0x3fa9ff, accent: 0xe7a93a }, silhouette: 'wolf',
  },
  {
    id: 'dragon', name: 'DRAGÓN CARMESÍ', title: 'Tanque alado de fuego', role: 'Ofensivo', element: 'fire',
    lore: 'Un dragón acorazado sobre ruedas, con alas de guerra.',
    hp: 1000, armor: 20, shieldMax: 0, moveSpeed: 74, moveRange: 135,
    weaponMount: { x: 12, y: -26, length: 38 },
    hit: [{ x: -34, y: -18, r: 42 }, { x: 34, y: -18, r: 40 }, { x: 70, y: -36, r: 24 }, { x: -4, y: -88, r: 34 }],
    angleMin: 5, angleMax: 82, trueAngle: [45, 60], trueBonus: { crit: 0.06, damage: 0.08 }, windAffinity: 1,
    shots: {
      s1: shot('dragon-s1', 'Bola de Fuego', 'Puede quemar al rival.', 'incendiary', { damage: 200, explosionRadius: 84, carveRadius: 46, shape: 'orb', size: 11, status: { kind: 'burn', turns: 2, dps: 16, chance: 0.5 } }, 100),
      s2: shot('dragon-s2', 'Lluvia de Brasas', 'Se abre en cinco brasas.', 'fragment', { damage: 120, carveRadius: 32, fragments: { count: 5, spreadDeg: 70, speed: 300, damage: 34, config: 'fragment_child' } }, 130),
      ss: shot('dragon-ss', 'Infierno Carmesí', 'Una esfera de fuego enorme.', 'explosive', { damage: 390, explosionRadius: 152, carveRadius: 96, size: 23, color: 0xff3d1f, trail: 0xff9a3d }, 190, { ss: { charge: 3, cinematic: 'Infierno Carmesí' } }),
    },
    passive: { type: 'fireResist', value: 0.3, desc: 'Reduce un 30% el daño de fuego.' },
    colors: { primary: 0xc8202a, secondary: 0x1f1a28, glow: 0xff5a2a, accent: 0xffc04a }, silhouette: 'dragon',
  },
];

/** Medidas de los recortes en píxeles del dibujo: [x, y, ancho, alto] dentro del marco del personaje. */
export const HERO_ART: Record<string, { body: number[]; gun: number[]; pivot: number[]; foot: number[]; rest: number; core: number[]; pilot: string }> = {
  tigre: { body: [10, 10.3, 291, 200.7], gun: [231.3, 79.3, 78.7, 39.7], pivot: [222, 110], foot: [175, 210], rest: 14, core: [160, 160], pilot: 'Alise' },
  dragon: { body: [12.3, 10, 255.3, 167], gun: [201, 63, 62, 34], pivot: [193, 82], foot: [170, 176], rest: 9.5, core: [128, 148], pilot: 'Zero' },
};
