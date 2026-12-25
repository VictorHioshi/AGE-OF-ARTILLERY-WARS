import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';

export interface StageSize { w: number; h: number; turned: boolean }
const measure = (): StageSize => {
  const w = window.innerWidth; const h = window.innerHeight; const turned = h > w * 1.05;
  return turned ? { w: h, h: w, turned } : { w, h, turned };
};

/** Escenario siempre horizontal: con el teléfono en vertical se dibuja girado. */
export function useStage(): StageSize {
  const [s, set] = useState(measure);
  useEffect(() => {
    const f = () => set(measure());
    window.addEventListener('resize', f); window.addEventListener('orientationchange', f);
    return () => { window.removeEventListener('resize', f); window.removeEventListener('orientationchange', f); };
  }, []);
  return s;
}

export default function Stage({ size, className, children }: { size: StageSize; className: string; children: ReactNode }) {
  // --u: un píxel del diseño original (1672×941) en esta pantalla.
  const u = Math.min(size.w / 1672, (size.h / 941) * 1.22);
  const style = { width: size.w, height: size.h, '--u': `${u}px`, '--h': Math.min(size.h, size.w / 1.62), ...(size.turned ? { transform: `translateX(${size.h}px) rotate(90deg)` } : {}) } as CSSProperties;
  return <div className={`hd-stage ${className}`} style={style}>{children}</div>;
}
