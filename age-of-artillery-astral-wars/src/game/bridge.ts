import type { BattleSim } from './combat/battle';

export type QualityLevel = 'low' | 'medium' | 'high' | 'ultra';

// Punto de encuentro entre la simulación, la escena de Phaser y la interfaz.
export const bridge = {
  sim: null as BattleSim | null,
  scene: null as { setZoom: (z: number) => void; aimWorldAt: (x: number, y: number) => { x: number; y: number } } | null,
  followCamera: false,
  touchAim: false,
  mobileShotGuide: false,
  realPracticeGuide: false,
  aimGrid: true,
  compareWind: false,
  liveImpact: null as {x:number;y:number;cells:number;direct:boolean} | null,
  windShift: null as number | null,
  previewWeapon: 's1' as 's1' | 's2' | 'ss',
  zoom: 1,
  quality: 'high' as QualityLevel,
};

export function setBridgeZoom(z: number): void {
  bridge.zoom = z;
  bridge.scene?.setZoom(z);
}
