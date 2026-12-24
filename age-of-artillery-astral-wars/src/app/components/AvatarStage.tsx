import { useEffect, useRef } from 'react';
import { composeAvatar } from '../../game/art/avatar';
import type { Equip } from '../../game/data/cosmetics';
import type { MobileConfig, PilotConfig } from '../../game/types';

interface Props { mobile: MobileConfig; pilot: PilotConfig | null; equip: Equip; width: number }
const W = 272;
const H = 224;

/** Avatar animado con la misma composición que en combate. */
export default function AvatarStage({ mobile, pilot, equip, width }: Props) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const { aura, wings, pet, skin, trail } = equip;
  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let last = -1;
    const paint = (now: number) => {
      const step = Math.floor(now / 100);
      if (step !== last) {
        last = step;
        ctx.clearRect(0, 0, W, H);
        composeAvatar(ctx, mobile, pilot, { aura, wings, pet, skin, trail }, 150, 168, still ? 1.2 : step / 10);
      }
      if (!still) raf = requestAnimationFrame(paint);
    };
    paint(performance.now());
    return () => cancelAnimationFrame(raf);
  }, [mobile, pilot, aura, wings, pet, skin, trail]);
  return <canvas ref={ref} className="avatar-stage" width={W} height={H} role="img" aria-label={`${mobile.name} con ${pilot?.name ?? 'sin piloto'}`} style={{ width, aspectRatio: `${W} / ${H}`, imageRendering: 'pixelated' }} />;
}
