import config from './manifest.json';

export const CLIP_NAMES = [
  'idle','move','turn','aim','charge','shot1','shot2','ss','transform',
  'recoil','hurt','critical','guard','fall','land','destroyed','win','lose',
] as const;
export type ClipName = (typeof CLIP_NAMES)[number];
export type Clip = { start: number; end: number; fps: number; loop?: boolean };
export type Sheet = {
  file: string; frameWidth: number; frameHeight: number; frameCount: number; pivotX: number; pivotY: number;
  worldHeight: number; clips: Partial<Record<ClipName,Clip>>;
};
export type MobileArt = { portrait?: string; sheet?: Sheet; credit: string };
export type PilotArt = { portrait: string; credit: string };
export type MapArt = { background: string; credit: string };
export type VisualAsset = { file: string; credit: string };
export type Registry = {
  version: 1;
  mobiles: Record<string,MobileArt>;
  pilots: Record<string,PilotArt>;
  maps: Record<string,MapArt>;
  projectiles: Record<string,VisualAsset>;
  effects: Record<string,VisualAsset>;
  audio: Record<string,VisualAsset>;
};

const validKey = /^[a-z][a-z0-9_-]*$/;
const image = /^assets\/(?:[a-z0-9_-]+\/)+[a-z0-9_-]+\.(?:png|webp)$/;
const sound = /^assets\/(?:[a-z0-9_-]+\/)+[a-z0-9_-]+\.(?:ogg|mp3|wav)$/;
const groupKeys = ['mobiles','pilots','maps','projectiles','effects','audio'] as const;
const obj = (x: unknown): x is Record<string,unknown> => x !== null && typeof x === 'object' && !Array.isArray(x);
const int = (x: unknown, min: number, max: number): x is number => typeof x==='number' && Number.isInteger(x) && x>=min && x<=max;
const finite = (x: unknown, min: number, max: number): x is number => typeof x==='number' && Number.isFinite(x) && x>=min && x<=max;
const match = (value: unknown, pattern: RegExp): value is string => typeof value==='string' && pattern.test(value);

export function validateRegistry(value: unknown): Registry {
  if (!obj(value) || value.version !== 1) throw new Error('El manifiesto de recursos debe declarar version: 1.');
  for (const group of groupKeys) {
    const entries = value[group];
    if (!obj(entries)) throw new Error(`Falta la sección ${group}.`);
    for (const [id, entry] of Object.entries(entries)) {
      const key = `${group}/${id}`;
      if (!validKey.test(id) || !obj(entry) || typeof entry.credit !== 'string' || !entry.credit.trim()) throw new Error(`ID o autoría inválida: ${key}.`);
      if (group === 'mobiles') {
        if (!entry.portrait && !entry.sheet) throw new Error(`Falta el retrato o atlas: ${key}.`);
        if (entry.portrait !== undefined && !match(entry.portrait,image)) throw new Error(`Retrato inválido: ${key}.`);
        if (entry.sheet !== undefined) {
          const sh = entry.sheet;
          if (!obj(sh) || !match(sh.file,image) || !int(sh.frameWidth,16,1024) || !int(sh.frameHeight,16,1024) ||
              !int(sh.frameCount,1,128) || sh.frameCount*sh.frameWidth*sh.frameHeight > 4_194_304 ||
              !finite(sh.pivotX,0,1) || !finite(sh.pivotY,0,1) || !finite(sh.worldHeight,24,240) ||
              !obj(sh.clips) || !obj(sh.clips.idle)) throw new Error(`Atlas, pivote o tamaño inválido: ${key}.`);
          for (const [name,clip] of Object.entries(sh.clips)) {
            if (!(CLIP_NAMES as readonly string[]).includes(name) || !obj(clip) ||
                !int(clip.start,0,sh.frameCount-1) || !int(clip.end,clip.start,sh.frameCount-1) ||
                !int(clip.fps,1,30) || (clip.loop!==undefined && typeof clip.loop!=='boolean')) {
              throw new Error(`Secuencia inválida: ${key}/${name}.`);
            }
          }
        }
      } else {
        const field = group==='pilots'?'portrait':group==='maps'?'background':'file';
        if (!match(entry[field],group==='audio'?sound:image)) throw new Error(`Ruta inválida: ${key}.`);
      }
    }
  }
  return value as unknown as Registry;
}

export const assets = validateRegistry(config);
export const assetUrl = (file: string) => import.meta.env.BASE_URL + file;
