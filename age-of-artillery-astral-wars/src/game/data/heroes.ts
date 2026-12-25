import type { MapConfig, MobileConfig, ProjectileConfig, ShotConfig } from '../types';
import { getProjectile } from './projectiles';
import { CIELO_MASK } from './cielo-mask';
import { HIELO_MASK, VOLCAN_MASK } from './hd-masks';
import { HERO_ART } from './hero-art';

export { HERO_ART };

/** Tamaño de cada dibujo en el mundo: los Mobiles ocupan cerca del 7% del ancho, como en GunBound Mobile. */
export const scaleOf = (id: string): number => (id === 'coloso' ? 0.78 : 0.52);
/** Las explosiones se reducen en la misma proporción. */
const BLAST = 0.64;

/** El dibujo mide 1672×941 y ocupa esta ventana del mundo. */
export const ART = { x: 252, y: 283, w: 1416, h: 797, iw: 1672, ih: 941, k: 1416 / 1672 };

/** Alarga el mapa por los lados reflejando su borde, hasta llenar el mundo. */
const widen = (mask: number[][]): number[][] => {
  const first = Math.ceil(ART.x / 4) + 1; const last = Math.floor((ART.x + ART.w) / 4) - 2;
  return mask.map((_, x) => mask[x < first ? 2 * first - x : x > last ? 2 * last - x : x]);
};

export const CIELO: MapConfig = {
  id: 'cielo', name: 'Ruinas del Cielo', subtitle: 'Santuario flotante de la diosa alada', theme: 'sakura',
  gravity: 1150, windMax: 14,
  layout: { baseTopY: 760, islands: 0, islandYRange: [0, 0], islandW: [0, 0], islandH: [0, 0], gapChance: 0 },
  spawns: [{ x: 512, y: 700 }, { x: 1492, y: 740 }],
  palette: { sky1: 0x1f2f86, sky2: 0xb7a3ee, far: 0x6f78c8, mid: 0x8d8fd8, ground1: 0x6d4a44, ground2: 0x33233a, top: 0xb8cf3f, accent: 0xff9ed2 },
  phenomenaNote: 'Viento suave y un puente frágil en el centro.',
  mask: widen(CIELO_MASK),
};

export const VOLCAN: MapConfig = {
  ...CIELO, id: 'volcan', name: 'Volcán del Titán', subtitle: 'Un titán de piedra duerme entre ríos de lava', theme: 'inferno', windMax: 18,
  spawns: [{ x: 566, y: 700 }, { x: 1440, y: 740 }, { x: 1512, y: 740 }],
  phenomenaNote: 'Las brasas muestran hacia dónde sopla el viento.', mask: widen(VOLCAN_MASK),
};
export const HIELO: MapConfig = {
  ...CIELO, id: 'hielo', name: 'Fortaleza de Hielo', subtitle: 'Un dragón helado vigila el puente roto', theme: 'glacial', windMax: 22,
  spawns: [{ x: 540, y: 700 }, { x: 1410, y: 740 }], phenomenaNote: 'Viento fuerte y un abismo en el centro.', mask: widen(HIELO_MASK),
};
/** Icono de cada arma: tiro 1, tiro 2 y especial. */
export const WEAPON_ICONS: Record<string, [string, string, string]> = {
  tigre: ['ar_fuego1', 'ar_azul', 'ar_luz2'], dragon: ['ar_fuego1', 'ar_fuego2', 'ar_fuego3'], tortuga: ['ar_fuego2', 'ar_rayo3', 'ar_fuego3'],
  escorpion: ['ar_veneno1', 'ar_veneno2', 'ar_veneno3'], rinoceronte: ['ar_rayo1', 'ar_rayo2', 'ar_rayo3'], ciervo: ['ar_luz1', 'ar_azul', 'ar_luz3'],
};
export const HD_MAPS = [CIELO, VOLCAN, HIELO];

/** El origen real del disparo sale del dibujo del cañón. */
const mount = (id: string) => {
  const a = HERO_ART[id];
  const s = scaleOf(id);
  return { x: (a.pivot[0] * s) / 1.6, y: (a.pivot[1] * s + 24 + 13) / 1.6, length: (a.len * s) / 1.6 };
};

const shot = (id: string, name: string, desc: string, base: string, mods: Partial<ProjectileConfig>, delayCost: number, more: Partial<ShotConfig> = {}): ShotConfig =>
  {
  const p = { ...getProjectile(base), ...mods };
  return { id, name, desc, projectile: { ...p, explosionRadius: p.explosionRadius * BLAST, carveRadius: p.carveRadius * BLAST, size: p.size * 0.72 }, delayCost, ...more };
};

/** Lleva las siluetas de impacto (medidas sobre el dibujo) al tamaño del mundo. */
const fit = (m: MobileConfig): MobileConfig => {
  const s = scaleOf(m.id);
  const c = (h: { x: number; y: number; r: number }) => ({ x: h.x * s, y: (h.y - 24) * s + 24, r: h.r * s });
  return { ...m, hit: m.hit?.map(c), weak: m.weak && c(m.weak) };
};

/** Mobiles del diseño aprobado. Cada uno lleva a su piloto dibujado encima. */
const RAW: MobileConfig[] = [
  {
    id: 'tigre', name: 'TIGRE ASTRAL', title: 'Bestia de asalto lunar', role: 'Equilibrado', element: 'holy',
    lore: 'Un tigre mecánico con núcleo azul y cañón largo.',
    hp: 1000, armor: 20, shieldMax: 0, moveSpeed: 94, moveRange: 210,
    weaponMount: mount('tigre'),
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
    hp: 1000, armor: 20, shieldMax: 0, moveSpeed: 85, moveRange: 190,
    weaponMount: mount('dragon'),
    hit: [{ x: -34, y: -18, r: 42 }, { x: 34, y: -18, r: 40 }, { x: 70, y: -36, r: 24 }, { x: -4, y: -88, r: 34 }],
    angleMin: 5, angleMax: 82, trueAngle: [45, 60], trueBonus: { crit: 0.06, damage: 0.08 }, windAffinity: 1,
    shots: {
      s1: shot('dragon-s1', 'Bola de Fuego', 'Puede quemar al rival.', 'incendiary', { damage: 212, explosionRadius: 84, carveRadius: 46, shape: 'orb', size: 11, status: { kind: 'burn', turns: 2, dps: 16, chance: 0.5 } }, 100),
      s2: shot('dragon-s2', 'Lluvia de Brasas', 'Se abre en cinco brasas.', 'fragment', { damage: 120, carveRadius: 32, fragments: { count: 5, spreadDeg: 70, speed: 300, damage: 34, config: 'fragment_child' } }, 130),
      ss: shot('dragon-ss', 'Infierno Carmesí', 'Una esfera de fuego enorme.', 'explosive', { damage: 390, explosionRadius: 152, carveRadius: 96, size: 23, color: 0xff3d1f, trail: 0xff9a3d }, 190, { ss: { charge: 3, cinematic: 'Infierno Carmesí' } }),
    },
    passive: { type: 'fireResist', value: 0.3, desc: 'Reduce un 30% el daño de fuego.' },
    colors: { primary: 0xc8202a, secondary: 0x1f1a28, glow: 0xff5a2a, accent: 0xffc04a }, silhouette: 'dragon',
  },
  {
    id: 'tortuga', name: 'TORTUGA TITÁN', title: 'Castillo andante', role: 'Tanque', element: 'physical',
    lore: 'Aguanta más que nadie y rompe el suelo, pero camina poco.',
    hp: 1190, armor: 27, shieldMax: 0, moveSpeed: 60, moveRange: 125,
    weaponMount: mount('tortuga'),
    hit: [{ x: -22, y: -46, r: 62 }, { x: 70, y: -34, r: 42 }, { x: -30, y: -112, r: 40 }, { x: 20, y: -152, r: 36 }],
    angleMin: 5, angleMax: 82, trueAngle: [50, 65], trueBonus: { crit: 0.04, damage: 0.08 }, windAffinity: 0.85,
    shots: {
      s1: shot('tortuga-s1', 'Bala de Muralla', 'Pesada: el viento la mueve poco.', 'heavy', { damage: 195, explosionRadius: 82, carveRadius: 48, speedScale: 1, vfx: 'fire' }, 105),
      s2: shot('tortuga-s2', 'Quebrantasuelo', 'Abre un cráter enorme bajo el rival.', 'demolition', { damage: 160, explosionRadius: 106, carveRadius: 86, speedScale: 1, vfx: 'fire' }, 135),
      ss: shot('tortuga-ss', 'Asedio Final', 'Un proyectil de castillo que lo derrumba todo.', 'heavy', { damage: 345, explosionRadius: 154, carveRadius: 104, speedScale: 1, size: 24, color: 0x8fe36a, trail: 0xd8ffb0, vfx: 'fire' }, 195, { ss: { charge: 3, cinematic: 'Asedio Final' }, self: { shield: 120 } }),
    },
    passive: { type: 'armor', value: 0, desc: 'Sin efecto adicional.' },
    colors: { primary: 0x8a7a5c, secondary: 0x3d4a58, glow: 0x4dff8a, accent: 0xc9913f }, silhouette: 'tank',
  },
  {
    id: 'escorpion', name: 'ESCORPIÓN TÓXICO', title: 'Cazador del pantano', role: 'Veneno', element: 'poison',
    lore: 'Pega menos de golpe, pero su veneno sigue quitando vida cada turno.',
    hp: 1000, armor: 18, shieldMax: 0, moveSpeed: 101, moveRange: 225,
    weaponMount: mount('escorpion'),
    hit: [{ x: -14, y: -30, r: 52 }, { x: 74, y: -22, r: 42 }, { x: 8, y: -114, r: 36 }],
    angleMin: 5, angleMax: 82, trueAngle: [45, 62], trueBonus: { crit: 0.05, damage: 0.08 }, windAffinity: 1,
    shots: {
      s1: shot('escorpion-s1', 'Ácido', 'Envenena durante 3 turnos.', 'poison', { damage: 200, explosionRadius: 86, carveRadius: 38, size: 11, status: { kind: 'poison', turns: 3, dps: 28, chance: 0.9 } }, 100),
      s2: shot('escorpion-s2', 'Aguijones', 'Tres púas venenosas.', 'poison', { damage: 116, explosionRadius: 68, carveRadius: 24, status: { kind: 'poison', turns: 2, dps: 20, chance: 0.6 } }, 130, { count: 3, spreadDeg: 5, intervalSec: 0.14 }),
      ss: shot('escorpion-ss', 'Nube Mortal', 'Un estallido tóxico que envenena seguro.', 'poison', { damage: 345, explosionRadius: 158, carveRadius: 78, size: 22, status: { kind: 'poison', turns: 4, dps: 34, chance: 1 } }, 190, { ss: { charge: 3, cinematic: 'Nube Mortal' } }),
    },
    passive: { type: 'poisonResist', value: 0.4, desc: 'Reduce un 40% el veneno recibido.' },
    colors: { primary: 0x6a35a8, secondary: 0x1d1a26, glow: 0x7dff3a, accent: 0xd9a03c }, silhouette: 'spider',
  },
  {
    id: 'rinoceronte', name: 'RINO TRUENO', title: 'Embestida eléctrica', role: 'Golpe fuerte', element: 'electric',
    lore: 'Llama rayos del cielo. Sus disparos rápidos son fáciles de apuntar.',
    hp: 1050, armor: 24, shieldMax: 0, moveSpeed: 92, moveRange: 205,
    weaponMount: mount('rinoceronte'),
    hit: [{ x: -44, y: -40, r: 48 }, { x: 44, y: -44, r: 48 }, { x: 98, y: -58, r: 24 }, { x: -16, y: -122, r: 36 }],
    angleMin: 5, angleMax: 82, trueAngle: [40, 58], trueBonus: { crit: 0.06, damage: 0.08 }, windAffinity: 1,
    shots: {
      s1: shot('rino-s1', 'Descarga', 'Un rayo cae donde impacta.', 'electric', { damage: 198, explosionRadius: 80, carveRadius: 42, size: 11, chain: undefined }, 100),
      s2: shot('rino-s2', 'Relámpago Doble', 'Dos descargas seguidas.', 'electric', { damage: 127, explosionRadius: 72, carveRadius: 34, speedScale: 1.1, chain: undefined }, 135, { count: 2, spreadDeg: 3, intervalSec: 0.2 }),
      ss: shot('rino-ss', 'Juicio del Trueno', 'La tormenta entera en un solo punto.', 'electric', { damage: 405, explosionRadius: 146, carveRadius: 90, size: 23, chain: undefined, status: { kind: 'shock', turns: 1, dps: 0, chance: 0.6 } }, 195, { ss: { charge: 3, cinematic: 'Juicio del Trueno' } }),
    },
    passive: { type: 'electricResist', value: 0.3, desc: 'Reduce un 30% el daño eléctrico.' },
    colors: { primary: 0xe8b030, secondary: 0x4a4e58, glow: 0xffc93a, accent: 0xffe27a }, silhouette: 'tank',
  },
  {
    id: 'ciervo', name: 'CIERVO CELESTE', title: 'Guardián del bosque', role: 'Apoyo', element: 'holy',
    lore: 'Se cura y se cubre con escudos mientras ataca.',
    hp: 980, armor: 18, shieldMax: 0, moveSpeed: 106, moveRange: 230,
    weaponMount: mount('ciervo'),
    hit: [{ x: -18, y: -44, r: 48 }, { x: 52, y: -70, r: 38 }, { x: 74, y: -130, r: 28 }, { x: -8, y: -116, r: 36 }],
    angleMin: 5, angleMax: 82, trueAngle: [50, 66], trueBonus: { crit: 0.05, damage: 0.08 }, windAffinity: 1,
    shots: {
      s1: shot('ciervo-s1', 'Cristal Vivo', 'Te cura un poco al disparar.', 'plasma', { damage: 200, explosionRadius: 82, carveRadius: 40, speedScale: 1, color: 0x4dffb0, trail: 0xb8ffe0, vfx: 'ice' }, 100, { self: { heal: 25 } }),
      s2: shot('ciervo-s2', 'Brote Protector', 'Ataca y te da un escudo.', 'plasma', { damage: 165, explosionRadius: 78, carveRadius: 30, speedScale: 1, color: 0x59d8ff, trail: 0xc4f3ff, vfx: 'ice' }, 130, { self: { shield: 95 } }),
      ss: shot('ciervo-ss', 'Aurora Sagrada', 'Un golpe de luz que además te cura mucho.', 'plasma', { damage: 340, explosionRadius: 146, carveRadius: 80, speedScale: 1, size: 22, color: 0x7dffd0, trail: 0xe0fff4, vfx: 'gravity' }, 190, { ss: { charge: 3, cinematic: 'Aurora Sagrada' }, self: { heal: 160 } }),
    },
    passive: { type: 'armor', value: 0, desc: 'Sin efecto adicional.' },
    colors: { primary: 0xd8dde2, secondary: 0x1f6a48, glow: 0x4dffa8, accent: 0x7de8ff }, silhouette: 'wolf',
  },
];

export const HEROES: MobileConfig[] = RAW.map(fit);

/** Jefe del volcán: no camina y su núcleo recibe 50% más de daño. */
export const BOSS: MobileConfig = fit({
  id: 'coloso', name: 'COLOSO DE LAVA', title: 'Rey del volcán', role: 'Jefe', element: 'fire',
  lore: 'Apunta al núcleo brillante del pecho.',
  hp: 1950, armor: 26, shieldMax: 0, moveSpeed: 0, moveRange: 0,
  weaponMount: mount('coloso'),
  hit: [{ x: 0, y: -124, r: 70 }, { x: 46, y: -204, r: 40 }, { x: 178, y: -106, r: 48 }, { x: -58, y: -30, r: 44 }, { x: 62, y: -30, r: 44 }],
  weak: { x: 30, y: -123, r: 34 },
  angleMin: 5, angleMax: 82, trueAngle: [0, 0], trueBonus: { crit: 0, damage: 0 }, windAffinity: 0.8,
  shots: {
    s1: shot('coloso-s1', 'Meteoro', 'Roca ardiente.', 'incendiary', { damage: 150, explosionRadius: 88, carveRadius: 52, shape: 'orb', size: 16, status: { kind: 'burn', turns: 2, dps: 14, chance: 0.4 } }, 105),
    s2: shot('coloso-s2', 'Lluvia de Magma', 'Se abre en cinco brasas.', 'fragment', { damage: 95, carveRadius: 34, size: 14, fragments: { count: 5, spreadDeg: 70, speed: 300, damage: 26, config: 'fragment_child' } }, 130),
    ss: shot('coloso-ss', 'Erupción', 'El volcán entero responde.', 'explosive', { damage: 250, explosionRadius: 160, carveRadius: 104, size: 28, color: 0xff3d1f, trail: 0xff9a3d }, 200, { ss: { charge: 4, cinematic: 'Erupción' } }),
  },
  passive: { type: 'fireResist', value: 0.1, desc: 'Reduce un 10% el daño de fuego.' },
  colors: { primary: 0x2a2024, secondary: 0x140e10, glow: 0xff7a1c, accent: 0xffc04a }, silhouette: 'colossus',
});
