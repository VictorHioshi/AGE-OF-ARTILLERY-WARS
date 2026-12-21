import type { BattleSim } from './combat/battle';

export type QualityLevel = 'low' | 'medium' | 'high' | 'ultra';

// Punto de encuentro entre la simulación, la escena de Phaser y la interfaz.
export const bridge = {
  sim: null as BattleSim | null,
  scene: null as { setZoom: (z: number) => void } | null,
  zoom: 1,
  quality: 'high' as QualityLevel,
};

export function setBridgeZoom(z: number): void {
  bridge.zoom = z;
  bridge.scene?.setZoom(z);
}
