import type { CSSProperties } from 'react';
import { hd } from '../../game/hd-art';
import { HERO_ART, RIDER_ART } from '../../game/data/hero-art';

/** Mobile con su piloto, armado con las mismas piezas del combate. `size` = píxeles del diseño por unidad del mundo. */
export default function HeroView({ id, rider, size, aim = 18 }: { id: string; rider: string; size: number; aim?: number }) {
  const a = HERO_ART[id];
  const at = (x: number, y: number, w: number, h: number): CSSProperties => ({ left: `calc(${x * size}*var(--u))`, top: `calc(${y * size}*var(--u))`, width: `calc(${w * size}*var(--u))`, height: `calc(${h * size}*var(--u))` });
  const gun = a.gun && <img alt="" src={hd(`${id}_canon`)} style={{ ...at(a.pivot[0] - a.gun[0] * a.gun[2], a.pivot[1] - a.gun[1] * a.gun[3], a.gun[0], a.gun[1]), transformOrigin: `${a.gun[2] * 100}% ${a.gun[3] * 100}%`, transform: `rotate(${a.rest - aim}deg)` }} />;
  const body = <img alt="" src={hd(`${id}_cuerpo`)} style={at(a.body[0], a.body[1], a.body[2], a.body[3])} />;
  const seat = RIDER_ART[rider[0] === 'h' ? 'h' : 'm']; const s = RIDER_ART.size;
  return (
    <span className="hero-view">
      {a.saddle ? <>{body}{gun}<img alt="" src={hd(`piloto_${rider}`)} style={at(a.saddle[0] - s * seat[0], a.saddle[1] - s * seat[1], s, s)} /></> : <>{gun}{body}</>}
    </span>
  );
}
