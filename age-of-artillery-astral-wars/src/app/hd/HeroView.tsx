import type { CSSProperties } from 'react';
import { hd } from '../../game/hd-art';
import { HERO_ART, RIDER_ART } from '../../game/data/hero-art';
import { RIG, WHEELS, legKind } from '../../game/data/hero-rig';
import { SLOTS, spotOf, type Avatar, type Slot } from '../../game/data/avatars';

/** Hoja animada de una pieza de avatar. */
export function Efecto({ id, style }: { id: string; style?: CSSProperties }) {
  return <span className={`efecto${id === 'aura_runas' ? ' lento' : ''}`} style={{ ...style, backgroundImage: `url("${hd(id)}")` }} />;
}

/** Mobile con su piloto y su avatar, armado con las mismas piezas del combate. `size` = píxeles del diseño por unidad del mundo. */
export default function HeroView({ id, rider, size, aim = 18, avatar = {}, live = false, walk = false }: { id: string; rider: string; size: number; aim?: number; avatar?: Avatar; live?: boolean; walk?: boolean }) {
  const a = HERO_ART[id];
  const at = (x: number, y: number, w: number, h: number): CSSProperties => ({ left: `calc(${x * size}*var(--u))`, top: `calc(${y * size}*var(--u))`, width: `calc(${w * size}*var(--u))`, height: `calc(${h * size}*var(--u))` });
  const gun = a.gun && <img alt="" src={hd(`${id}_canon`)} style={{ ...at(a.pivot[0] - a.gun[0] * a.gun[2], a.pivot[1] - a.gun[1] * a.gun[3], a.gun[0], a.gun[1]), transformOrigin: `${a.gun[2] * 100}% ${a.gun[3] * 100}%`, transform: `rotate(${a.rest - aim}deg)` }} />;
  const rig = live ? RIG[id] ?? [] : [];
  const limb = (front: boolean) => rig.filter((p) => p.front === front).map((p) => {
    const leg = legKind(p.kind); const t = leg ? 0.95 : p.kind === 'ala' ? 2.6 : 3.4;
    return <img key={p.k} alt="" src={hd(`${id}_${p.k}`)} className={leg ? (walk ? 'paso' : '') : 'vaiven'} style={{ ...at(p.box[0], p.box[1], p.box[2], p.box[3]), transformOrigin: `${((p.pivot[0] - p.box[0]) / p.box[2]) * 100}% ${((p.pivot[1] - p.box[1]) / p.box[3]) * 100}%`, '--a': `${p.amp}deg`, animationDuration: `${t}s`, animationDelay: `${-t * p.ph}s` } as CSSProperties} />;
  });
  const w = WHEELS[id];
  const wheel = live && walk && w && <span className="rueda" style={at(w[0] - w[2], w[1] - w[2], w[2] * 2, w[2] * 2)} />;
  const body = <img alt="" src={hd(`${id}_${live && RIG[id] ? 'tronco' : 'cuerpo'}`)} style={at(a.body[0], a.body[1], a.body[2], a.body[3])} />;
  const seat = RIDER_ART[rider[0] === 'h' ? 'h' : 'm']; const s = RIDER_ART.size;
  const fx = (slot: Slot) => { const k = avatar[slot]; if (!k) return null; const p = spotOf(id, rider, k); return <Efecto key={slot} id={k} style={{ ...at(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size), ...(p.flip ? { scale: '-1 1' } : {}) }} />; };
  const [alas, aura, cabeza, bandera, mascota] = SLOTS.map((x) => fx(x.id));
  return (
    <span className={`hero-view${live ? ' vivo' : ''}`}>
      {a.saddle
        ? <>{aura}{bandera}{limb(false)}{body}{wheel}{limb(true)}{gun}{alas}<img alt="" src={hd(`piloto_${rider}`)} style={at(a.saddle[0] - s * seat[0], a.saddle[1] - s * seat[1], s, s)} />{cabeza}{mascota}</>
        : <>{aura}{bandera}{alas}{limb(false)}{gun}{body}{wheel}{limb(true)}{cabeza}{mascota}</>}
    </span>
  );
}
