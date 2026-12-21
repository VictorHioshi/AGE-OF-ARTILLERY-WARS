import type { MapConfig } from '../types';

// Mapas generados proceduralmente a partir de esta configuración. El arte visual
// es provisional (formas y paletas) hasta incorporar los assets finales.
export const MAPS: MapConfig[] = [
  {
    id: 'sakura',
    name: 'Santuario Sakura',
    subtitle: 'Islas flotantes entre templos y corrientes ascendentes',
    theme: 'sakura',
    gravity: 1150,
    windMax: 24,
    layout: { baseTopY: 780, islands: 4, islandYRange: [560, 700], islandW: [170, 280], islandH: [70, 105], gapChance: 0.2 },
    spawns: [
      { x: 300, y: 740 }, { x: 620, y: 740 }, { x: 1300, y: 740 }, { x: 1620, y: 740 },
    ],
    palette: { sky1: 0x1b1035, sky2: 0x4a2c6b, far: 0x2a1a45, mid: 0x6b3f7d, ground1: 0x3b2a4a, ground2: 0x241631, top: 0xf7a8c4, accent: 0xffb3c6 },
    phenomenaNote: 'Corrientes ascendentes frecuentes; el viento vertical es más común en este mapa.',
  },
  {
    id: 'inferno',
    name: 'Abismo Infernal',
    subtitle: 'Roca volcánica y plataformas frágiles sobre un mar de lava',
    theme: 'inferno',
    gravity: 1250,
    windMax: 30,
    layout: { baseTopY: 800, islands: 5, islandYRange: [540, 720], islandW: [150, 260], islandH: [65, 100], gapChance: 0.3 },
    spawns: [
      { x: 300, y: 760 }, { x: 640, y: 760 }, { x: 1280, y: 760 }, { x: 1620, y: 760 },
    ],
    palette: { sky1: 0x1a0b0b, sky2: 0x4a1512, far: 0x2a0d0a, mid: 0x6b2418, ground1: 0x3a1f1a, ground2: 0x20100c, top: 0xff8c42, accent: 0xff5400 },
    phenomenaNote: 'Gravedad alta y viento extremo. Las caídas son letales.',
  },
  {
    id: 'neotokyo',
    name: 'Neo Tokyo',
    subtitle: 'Edificios futuristas bajo luces de neón',
    theme: 'neotokyo',
    gravity: 1150,
    windMax: 28,
    layout: { baseTopY: 820, islands: 6, islandYRange: [520, 720], islandW: [140, 240], islandH: [60, 95], gapChance: 0.25 },
    spawns: [
      { x: 300, y: 780 }, { x: 620, y: 780 }, { x: 1300, y: 780 }, { x: 1620, y: 780 },
    ],
    palette: { sky1: 0x0a0f24, sky2: 0x1b2350, far: 0x101636, mid: 0x2a2f6b, ground1: 0x1f2438, ground2: 0x0f1220, top: 0x22d3ee, accent: 0xff2d95 },
    phenomenaNote: 'Campos electromagnéticos: los proyectiles eléctricos se sienten más estables.',
  },
  {
    id: 'astral',
    name: 'Mar Astral',
    subtitle: 'Islas cristalinas en un océano de gravedad variable',
    theme: 'astral',
    gravity: 900,
    windMax: 32,
    layout: { baseTopY: 840, islands: 7, islandYRange: [480, 760], islandW: [130, 230], islandH: [55, 90], gapChance: 0.35 },
    spawns: [
      { x: 300, y: 800 }, { x: 620, y: 800 }, { x: 1300, y: 800 }, { x: 1620, y: 800 },
    ],
    palette: { sky1: 0x061a2a, sky2: 0x0e4a5c, far: 0x082a3a, mid: 0x12707d, ground1: 0x1b3a44, ground2: 0x0c1f26, top: 0x7fffd4, accent: 0x9bf6ff },
    phenomenaNote: 'Gravedad reducida: los arcos son más largos y el tiempo de vuelo mayor.',
  },
  {
    id: 'glacial',
    name: 'Reino Glacial',
    subtitle: 'Montañas congeladas y plataformas de hielo',
    theme: 'glacial',
    gravity: 1150,
    windMax: 20,
    layout: { baseTopY: 760, islands: 5, islandYRange: [540, 700], islandW: [160, 270], islandH: [65, 100], gapChance: 0.2 },
    spawns: [
      { x: 300, y: 720 }, { x: 620, y: 720 }, { x: 1300, y: 720 }, { x: 1620, y: 720 },
    ],
    palette: { sky1: 0x0b1b2b, sky2: 0x2a5a7a, far: 0x143a52, mid: 0x4a7a9a, ground1: 0x2a4a5c, ground2: 0x122530, top: 0xdff6ff, accent: 0xa5f3fc },
    phenomenaNote: 'El viento es moderado, pero las superficies heladas favorecen los rebotes.',
  },
  {
    id: 'solaris',
    name: 'Ruinas de Solaris',
    subtitle: 'Arquitectura dorada bajo tormentas de arena',
    theme: 'solaris',
    gravity: 1200,
    windMax: 26,
    layout: { baseTopY: 790, islands: 5, islandYRange: [540, 710], islandW: [160, 260], islandH: [65, 100], gapChance: 0.25 },
    spawns: [
      { x: 300, y: 750 }, { x: 620, y: 750 }, { x: 1300, y: 750 }, { x: 1620, y: 750 },
    ],
    palette: { sky1: 0x2a1a08, sky2: 0x7a4a12, far: 0x4a2a08, mid: 0x8a5a1a, ground1: 0x5a3a12, ground2: 0x2a1a06, top: 0xffe08a, accent: 0xffd166 },
    phenomenaNote: 'Tormentas de arena anunciadas que aumentan la deriva del viento.',
  },
];

export const MAP_MAP: Record<string, MapConfig> = Object.fromEntries(MAPS.map((m) => [m.id, m]));

export function getMap(id: string): MapConfig {
  const m = MAP_MAP[id];
  if (!m) throw new Error(`Mapa desconocido: ${id}`);
  return m;
}
