import { useEffect, useRef } from 'react';
import { getMap } from '../../game/data/maps';
import { pixelScene } from '../../game/art/pixel';
import { paintBackdrop, sceneOf } from '../../game/art/scenery';

/** Escenario ilustrado de un mapa, recortado para llenar su contenedor. */
export default function SceneBackdrop({ mapId, className = 'scene-backdrop' }: { mapId: string; className?: string }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    canvas.width = 800;
    canvas.height = 450;
    ctx.drawImage(pixelScene(800, 450, (c) => paintBackdrop(c, sceneOf(getMap(mapId))), 800 / 1920), 0, 0);
  }, [mapId]);
  return <canvas ref={ref} className={className} style={{ imageRendering: 'pixelated' }} aria-hidden="true" />;
}
