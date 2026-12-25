import { useState } from 'react';
import { useGame } from '../store';
import { hd } from '../../game/hd-art';
import { HERO_ART } from '../../game/data/heroes';
import { OUTFITS, RIDERS } from '../../game/data/outfits';
import Stage, { useStage } from './Stage';
import HeroView from './HeroView';

export default function Armario() {
  const size = useStage();
  const s = useGame();
  const [trying, setTrying] = useState(s.outfit);
  const own = s.ownedOutfits.includes(trying);
  const set = OUTFITS.find((o) => o.id === trying)!;
  const short = set.price - s.profile.coins;
  const free = !!HERO_ART[s.heroId]?.saddle;
  return (
    <Stage size={size} className="hd-home hd-closet">
      <img className="hd-bg" src={hd('hielo_cielo')} alt="" />
      <header className="hd-head">
        <button type="button" className="hd-back" onClick={() => s.navigate('home')}>Volver</button>
        <h1 className="hd-title"><span>ARMARIO</span></h1>
        <span className="hd-gold" aria-label={`Tienes ${s.profile.coins} de oro`}><i />{s.profile.coins}</span>
      </header>
      <section className="hd-try">
        <HeroView id={free ? s.heroId : 'rinoceronte'} rider={`${s.rider}_${trying}`} size={1.75} />
        <div className="hd-seg" role="group" aria-label="Piloto">
          {RIDERS.map((r) => <button type="button" key={r.id} aria-pressed={s.rider === r.id} onClick={() => s.setHd({ rider: r.id })}>{r.name}</button>)}
        </div>
      </section>
      <section className="hd-sets">
        <div className="hd-grid">
          {OUTFITS.map((o) => { const mine = s.ownedOutfits.includes(o.id); return (
            <button type="button" key={o.id} className="hd-set" aria-pressed={trying === o.id} onClick={() => setTrying(o.id)}>
              <img src={hd(`piloto_${s.rider}_${o.id}`)} alt="" /><span><strong>{o.name}</strong><em>{o.note}</em><b className={mine ? 'mine' : ''}>{s.outfit === o.id ? 'Puesto' : mine ? 'Tuyo' : <><i />{o.price}</>}</b></span>
            </button>); })}
        </div>
        <button type="button" className="hd-play" disabled={s.outfit === trying || (!own && short > 0)} onClick={() => s.wearOutfit(trying)}>
          {s.outfit === trying ? 'Ya lo llevas' : own ? 'Ponérmelo' : short > 0 ? `Te faltan ${short} de oro` : `Comprar por ${set.price}`}</button>
        {!free && <p>El Tigre y el Dragón tienen piloto fijo: elige otro Mobile para lucir tu set.</p>}
      </section>
    </Stage>
  );
}
