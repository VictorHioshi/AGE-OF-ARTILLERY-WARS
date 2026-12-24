import { useEffect, useRef, type CSSProperties } from 'react';
import { pixelate } from '../../game/art/pixel';

interface Props {
  /** Tamaño del espacio de dibujo. */
  w: number;
  h: number;
  /** Ancho en pantalla, en px CSS. */
  size: number;
  /** Ancho del sprite en píxeles de arte. */
  px?: number;
  label?: string;
  className?: string;
  style?: CSSProperties;
  /** Cambia cuando el dibujo debe repetirse. */
  art: string;
  draw: (ctx: CanvasRenderingContext2D) => void;
}

const cache = new Map<string, HTMLCanvasElement>();

export default function ArtCanvas({ w, h, size, px, label, className, style, art, draw }: Props) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const cols = Math.round(px ?? Math.max(40, size / 2.6));
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const key = `${art}|${cols}|${w}x${h}`;
    let sprite = cache.get(key);
    if (!sprite) {
      sprite = pixelate(cols, (cols * h) / w, draw, cols / w);
      cache.set(key, sprite);
    }
    canvas.width = sprite.width;
    canvas.height = sprite.height;
    canvas.getContext('2d')?.drawImage(sprite, 0, 0);
    // `art` identifica el dibujo; `draw` se crea en cada render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [art, cols, w, h]);
  return <canvas ref={ref} className={className} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}
    style={{ width: size, aspectRatio: `${w} / ${h}`, imageRendering: 'pixelated', ...style }} />;
}
