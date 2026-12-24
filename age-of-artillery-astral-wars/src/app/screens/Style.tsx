import { useRef, useState } from 'react';
import { COSMETICS, cosmeticKey, findCosmetic, SLOTS, type Equip, type Slot } from '../../game/data/cosmetics';
import { getMobile } from '../../game/data/mobiles';
import { getPilot } from '../../game/data/pilots';
import AvatarStage from '../components/AvatarStage';
import CosmeticThumb from '../components/CosmeticThumb';
import SceneBackdrop from '../components/SceneBackdrop';
import { useGame } from '../store';

export default function Style() {
  const equip = useGame((s) => s.equip);
  const owned = useGame((s) => s.ownedCosmetics);
  const coins = useGame((s) => s.profile.coins);
  const mapId = useGame((s) => s.battleConfig.mapId);
  const mobile = getMobile(useGame((s) => s.selectedMobileId));
  const pilot = getPilot(useGame((s) => s.selectedPilotId));
  const setCosmetic = useGame((s) => s.setCosmetic);
  const buy = useGame((s) => s.buyCosmetic);
  const picker = useRef<HTMLElement | null>(null);
  const [slot, setSlot] = useState<Slot>('aura');
  // Lo que se prueba sin haberlo desbloqueado: se ve aquí, pero no se lleva al combate.
  const [trying, setTrying] = useState<Partial<Equip>>({});
  const shown: Equip = { ...equip, ...trying };
  const item = findCosmetic(slot, shown[slot]);
  const has = item ? owned.includes(cosmeticKey(item)) : true;

  const choose = (id: string) => {
    if (owned.includes(`${slot}:${id}`)) {
      setCosmetic(slot, id);
      setTrying(({ [slot]: _gone, ...rest }) => rest);
    } else setTrying((t) => ({ ...t, [slot]: id }));
  };
  const unlock = () => {
    if (item && buy(item.slot, item.id)) setTrying(({ [item.slot]: _gone, ...rest }) => rest);
  };

  return (
    <div className="style-page">
      <section className="style-stage" aria-label="Vista previa">
        <SceneBackdrop mapId={mapId} className="map-art" />
        <AvatarStage mobile={mobile} pilot={pilot} equip={shown} width={440} />
        <div className="style-caption">
          <div><strong>{item?.name}</strong><small>{item?.desc}</small></div>
          {!has && item && <button type="button" className="btn primary" disabled={coins < item.price} onClick={unlock}>
            {coins < item.price ? `Faltan ${item.price - coins} monedas` : `Desbloquear · ${item.price}`}</button>}
        </div>
      </section>
      <section className="panel style-picker" ref={picker}>
        <div className="picker-switch" role="group" aria-label="Tipo de cosmético">
          {SLOTS.map((s) => <button type="button" key={s.id} className="btn small" aria-pressed={slot === s.id} onClick={() => { setSlot(s.id); picker.current?.scrollTo(0, 0); }}>{s.label}</button>)}
        </div>
        <div className="cosmetic-grid">
          {COSMETICS.filter((x) => x.slot === slot).map((x) => {
            const mine = owned.includes(cosmeticKey(x));
            return (
              <button type="button" key={x.id} className={`cosmetic${shown[slot] === x.id ? ' selected' : ''}`} aria-pressed={equip[slot] === x.id} onClick={() => choose(x.id)}>
                <CosmeticThumb item={x} mobile={mobile} />
                <strong>{x.name}</strong>
                <small>{equip[slot] === x.id ? 'Puesto' : mine ? 'Tuyo' : `◉ ${x.price}`}</small>
              </button>
            );
          })}
        </div>
        <p className="note">Todo es visual: no cambia daño, vida ni puntería. Las monedas se ganan jugando.</p>
      </section>
    </div>
  );
}
