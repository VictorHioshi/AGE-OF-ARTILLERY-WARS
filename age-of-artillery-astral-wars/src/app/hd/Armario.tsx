import { useState } from 'react';
import { useGame } from '../store';
import { hd } from '../../game/hd-art';
import { HERO_ART } from '../../game/data/heroes';
import { OUTFITS, RIDERS } from '../../game/data/outfits';
import { PIECES, SLOTS, bonusOf, bonusText, type Slot } from '../../game/data/avatars';
import Stage, { useStage } from './Stage';
import HeroView, { Efecto } from './HeroView';

/** Tienda de avatares: todo se puede probar antes de comprar. */
export default function Armario() {
  const size = useStage();
  const s = useGame();
  const [tab, setTab] = useState<'sets' | Slot>('alas');
  const [set, setSet] = useState(s.outfit);
  const [piece, setPiece] = useState<string | null>(null);
  const free = !!HERO_ART[s.heroId]?.saddle;
  const sets = tab === 'sets';
  const trying = sets ? set : piece;
  const item = sets ? OUTFITS.find((o) => o.id === set)! : PIECES.find((p) => p.id === piece) ?? null;
  const mine = (id: string) => (sets ? s.ownedOutfits : s.ownedPieces).includes(id);
  const worn = (id: string) => (sets ? s.outfit === id : s.avatar[tab as Slot] === id);
  const look = sets || !piece ? s.avatar : { ...s.avatar, [tab]: piece };
  const short = item ? item.price - s.profile.coins : 0;
  const open = (t: 'sets' | Slot) => { setTab(t); setPiece(t === 'sets' ? null : s.avatar[t] ?? null); setSet(s.outfit); };
  const total = bonusText(bonusOf(look));
  const act = () => { if (!trying) return; if (sets) s.wearOutfit(trying); else if (worn(trying)) { s.removePiece(tab as Slot); setPiece(null); } else s.wearPiece(trying); };
  const off = !item || (sets && worn(item.id)) || (!mine(item.id) && short > 0);
  const text = !item ? 'Toca una pieza para probarla' : worn(item.id) ? (sets ? 'Ya lo llevas' : 'Quitármelo') : mine(item.id) ? 'Ponérmelo' : short > 0 ? `Te faltan ${short} de oro` : `Comprar por ${item.price}`;
  const cards = sets ? OUTFITS.map((o) => ({ ...o, info: o.note })) : PIECES.filter((p) => p.slot === tab).map((p) => ({ ...p, info: bonusText(p.bonus) }));
  return (
    <Stage size={size} className="hd-home hd-closet">
      <img className="hd-bg" src={hd('hielo_cielo')} alt="" />
      <header className="hd-head">
        <button type="button" className="hd-back" onClick={() => s.navigate('home')}>Volver</button>
        <h1 className="hd-title"><span>TIENDA DE AVATARES</span></h1>
        <span className="hd-gold" aria-label={`Tienes ${s.profile.coins} de oro`}><i />{s.profile.coins}</span>
      </header>
      <section className="hd-try">
        <HeroView id={sets && !free ? 'rinoceronte' : s.heroId} rider={`${s.rider}_${sets ? set : s.outfit}`} size={1.42} avatar={look} live walk />
        <p className="hd-bonus">{total || 'Sin mejoras puestas'}</p>
        <div className="hd-seg" role="group" aria-label="Piloto">
          {RIDERS.map((r) => <button type="button" key={r.id} aria-pressed={s.rider === r.id} onClick={() => s.setHd({ rider: r.id })}>{r.name}</button>)}
        </div>
      </section>
      <section className="hd-sets">
        <div className="hd-seg" role="group" aria-label="Tipo de pieza">
          {SLOTS.map((x) => <button type="button" key={x.id} aria-pressed={tab === x.id} onClick={() => open(x.id)}>{x.name}</button>)}
          <button type="button" aria-pressed={sets} onClick={() => open('sets')}>Ropa</button>
        </div>
        <div className="hd-grid">
          {cards.map((o) => (
            <button type="button" key={o.id} className="hd-set" aria-pressed={trying === o.id} onClick={() => (sets ? setSet(o.id) : setPiece(o.id))}>
              {sets ? <img src={hd(`piloto_${s.rider}_${o.id}`)} alt="" /> : <Efecto id={o.id} />}
              <span><strong>{o.name}</strong><em>{o.info}</em><b className={mine(o.id) ? 'mine' : ''}>{worn(o.id) ? 'Puesto' : mine(o.id) ? 'Tuyo' : <><i />{o.price}</>}</b></span>
            </button>))}
        </div>
        <button type="button" className="hd-play" disabled={off} onClick={act}>{text}</button>
        {sets && !free && <p>El Tigre y el Dragón tienen piloto fijo: la ropa se ve en los otros Mobiles.</p>}
      </section>
    </Stage>
  );
}
