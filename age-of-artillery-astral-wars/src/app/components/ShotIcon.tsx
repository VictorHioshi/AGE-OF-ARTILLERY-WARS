import type { ProjectileConfig } from '../../game/types';
import { cel, E, fill, P } from '../../game/art/ink';
import ArtCanvas from './ArtCanvas';

const SHAPES: Partial<Record<ProjectileConfig['shape'], string>> = {
  shell: 'M8 12 H22 Q34 14 36 20 Q34 26 22 28 H8 Z',
  crystal: 'M4 20 L20 9 L36 20 L20 31 Z',
  bolt: 'M23 3 L8 23 H18 L14 37 L32 16 H22 Z',
  seed: 'M4 20 Q16 6 28 10 Q36 14 36 20 Q36 26 28 30 Q16 34 4 20 Z',
  star: 'M20 2 L25 15 L38 20 L25 25 L20 38 L15 25 L2 20 L15 15 Z',
};

/** Icono del proyectil que sale con cada disparo. */
export default function ShotIcon({ projectile }: { projectile: ProjectileConfig }) {
  const d = SHAPES[projectile.shape];
  return <ArtCanvas className="shot-icon" w={40} h={40} size={26} px={18} art={`shot|${projectile.shape}|${projectile.color}|${projectile.fragments || projectile.cluster ? 'x' : ''}`}
    draw={(ctx) => {
      if (projectile.fragments || projectile.cluster) for (const [x, y] of [[7, 30], [33, 31], [32, 8]]) cel(ctx, E(x, y, 5), projectile.color, { lw: 3 });
      cel(ctx, d ? P(d) : E(20, 20, 14), projectile.color, { lw: 3.4 });
      fill(ctx, E(15, 14, 3.6, 3), '#ffffff');
    }} />;
}
