import type { Equip } from './data/cosmetics';
import type { Avatar } from './data/avatars';
import type { BattleSim } from './combat/battle';

export type QualityLevel = 'low' | 'medium' | 'high' | 'ultra';

// Punto de encuentro entre la simulación, la escena de Phaser y la interfaz.
export const bridge = {
  /** Cosméticos por id de mobile en la partida actual. */
  looks: {} as Record<string, Equip>,
  sim: null as BattleSim | null,
  scene: null as { setZoom: (z: number) => void; aimWorldAt: (x: number, y: number) => { x: number; y: number } } | null,
  paused: false,
  names: {} as Record<string, string>,
  /** Piloto con su ropa (por ejemplo «h_ninja») de cada Mobile con silla libre. */
  riders: {} as Record<string, string>,
  avatars: {} as Record<string, Avatar>,
  followCamera: false,
  touchAim: false,
  aimGrid: false,
  compareWind: false,
  referenceImpact: null as {x:number;y:number} | null,
  practiceImpact: null as {x:number;y:number} | null,
  windShift: null as number | null,
  previewWeapon: 's1' as 's1' | 's2' | 'ss',
  zoom: 1,
  quality: 'high' as QualityLevel,
};

export function setBridgeZoom(z: number): void {
  bridge.zoom = z;
  bridge.scene?.setZoom(z);
}
