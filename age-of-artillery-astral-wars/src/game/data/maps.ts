import type { MapConfig } from '../types';
import { HD_MAPS } from './heroes';

// Mapas generados proceduralmente a partir de esta configuración. El arte visual
// es provisional (formas y paletas) hasta incorporar los assets finales.
export const CLASSIC_MAP_ID = 'puerta-amanecer';

const BASE_MAPS: MapConfig[] = [
  {
    id: CLASSIC_MAP_ID,
    name: 'Puerta del Amanecer',
    subtitle: 'Arena clásica · dos terrazas y un valle central',
    theme: 'solaris',
    gravity: 1150,
    windMax: 18,
    layout: { baseTopY: 776, islands: 0, islandYRange: [0,0], islandW: [0,0], islandH: [0,0], gapChance: 0 },
    spawns: [{x:480,y:724},{x:680,y:724},{x:1240,y:724},{x:1440,y:724}],
    palette: { sky1:0x152039,sky2:0x826177,far:0x384465,mid:0x574862,ground1:0x55465c,ground2:0x312c46,top:0xffc297,accent:0xffd9a3 },
    compact: {left:320,right:1600,trainingX:1240},
    phenomenaNote: 'Viento legible, terreno simétrico y cielo despejado para tiros altos.',
  },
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

const FIELD_ARENAS = [
  { id: 'vortex', name: 'Paso del Vendaval', subtitle: 'Puentes rotos en una garganta de viento', kind: 'tornado',
    gravity: 1130, top: 815, islands: 3, gap: .34, colors: [0x112938,0x205c63,0x183e49,0x376974,0x28444a,0x15252a,0x92e8bf,0x5be0c6] },
  { id: 'stormspire', name: 'Torres de Tormenta', subtitle: 'Bastiones violetas alrededor de la columna eléctrica', kind: 'thunder',
    gravity: 1190, top: 798, islands: 4, gap: .18, colors: [0x121630,0x34386d,0x1d2246,0x434880,0x313858,0x161a32,0xc5baff,0x9ba4ff] },
  { id: 'prism', name: 'Observatorio Prisma', subtitle: 'La luz encendida de una estación abandonada', kind: 'laser',
    gravity: 1160, top: 820, islands: 3, gap: .15, colors: [0x251325,0x623569,0x3b2547,0x75415d,0x4e3459,0x2b1731,0xffb1da,0xf486c7] },
  { id: 'sunwell', name: 'Templo de Luz Solar', subtitle: 'Terrazas de obsidiana al amanecer', kind: 'solar',
    gravity: 1200, top: 770, islands: 3, gap: .23, colors: [0x3a1730,0x96523b,0x61303b,0xa75e44,0x5c3b40,0x2f222d,0xffd894,0xffcf70] },
  { id: 'moonwake', name: 'Jardín de Luz Lunar', subtitle: 'Islas pálidas flotando en el ocaso', kind: 'lunar',
    gravity: 980, top: 860, islands: 6, gap: .28, colors: [0x101e3f,0x314d81,0x263359,0x40638d,0x2b4764,0x162539,0xb9e9ff,0xa4d1f9] },
] as const;

const EXTRA_MAPS = FIELD_ARENAS.map((m,i): MapConfig => {
  const [sky1,sky2,far,mid,ground1,ground2,top,accent] = m.colors;
  const center = [950,1080,850,1020,935][i];
  return {
    id:m.id,name:m.name,subtitle:m.subtitle,theme: i === 3 ? 'solaris' : i === 4 ? 'astral' : 'neotokyo',
    gravity:m.gravity,windMax: [26,23,18,21,17][i],
    layout:{baseTopY:m.top,islands:m.islands,islandYRange:[489+i*14,685+i*8],islandW:[155+i*10,240+i*9],islandH:[58,90+i*4],gapChance:m.gap},
    spawns:[{x:320,y:m.top-42},{x:620,y:m.top-42},{x:1300,y:m.top-42},{x:1600,y:m.top-42}],
    palette:{sky1,sky2,far,mid,ground1,ground2,top,accent},phenomenaNote:m.subtitle,
    zone:{kind:m.kind,x:center,width:[150,126,86,216,218][i],top:[153,135,140,95,110][i],bottom:m.top-20},
  };
});

export const MAPS: MapConfig[] = [...BASE_MAPS,...EXTRA_MAPS];

export const MAP_MAP: Record<string, MapConfig> = Object.fromEntries([...MAPS, ...HD_MAPS].map((m) => [m.id, m]));

export function getMap(id: string): MapConfig {
  const m = MAP_MAP[id];
  if (!m) throw new Error(`Mapa desconocido: ${id}`);
  return m;
}
