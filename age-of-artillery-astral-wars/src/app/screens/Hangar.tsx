import { useState } from 'react';
import { MOBILES, getMobile } from '../../game/data/mobiles';
import { PILOTS } from '../../game/data/pilots';
import { ITEMS } from '../../game/data/items';
import { useGame, pilotDisplayName } from '../store';
import AvatarStage from '../components/AvatarStage';
import MobilePortrait from '../components/MobilePortrait';
import PilotPortrait from '../components/PilotPortrait';

export default function Hangar() {
  const selectedMobileId = useGame((s) => s.selectedMobileId);
  const selectedPilotId = useGame((s) => s.selectedPilotId);
  const ownedPilots = useGame((s) => s.ownedPilots);
  const loadout = useGame((s) => s.loadout);
  const setSelectedMobile = useGame((s) => s.setSelectedMobile);
  const setSelectedPilot = useGame((s) => s.setSelectedPilot);
  const setLoadout = useGame((s) => s.setLoadout);
  const mastery = useGame((s) => s.mastery);
  const equip = useGame((s) => s.equip);
  const navigate = useGame((s) => s.navigate);
  const [note, setNote] = useState('');

  const mobile = getMobile(selectedMobileId);
  const pilot = PILOTS.find((p) => p.id === selectedPilotId) ?? null;
  const masteryLevel = Math.min(10, Math.floor((mastery[mobile.id] ?? 0) / 50) + 1);

  const toggleItem = (id: string) => {
    if (loadout.includes(id)) {
      setLoadout(loadout.filter((i) => i !== id));
      return;
    }
    if (loadout.length >= 2) {
      setNote('Máximo dos tipos de objeto por partida. Deselecciona uno primero.');
      window.setTimeout(() => setNote(''), 3000);
      return;
    }
    setLoadout([...loadout, id]);
  };

  return (
    <div className="hangar">
      <section className="hangar-hero panel">
        <div className="hangar-machine">
          <AvatarStage mobile={mobile} pilot={pilot} equip={equip} width={300} />
          <button type="button" className="btn primary" onClick={() => navigate('style')}>Cambiar estilo</button>
        </div>
        <div className="hangar-info">
          <span className="badge">{mobile.role}</span>
          <h2>{mobile.name}</h2>
          <h3>{mobile.title}</h3>
          <p>{mobile.lore}</p>
          <div className="stat-grid">
            <div><span>Vida</span><strong>{mobile.hp}</strong></div>
            <div><span>Armadura</span><strong>{mobile.armor}</strong></div>
            <div><span>Movimiento</span><strong>{mobile.moveRange} px</strong></div>
            <div><span>Ángulo</span><strong>{mobile.angleMin}°–{mobile.angleMax}°</strong></div>
            <div><span>Ángulo verdadero</span><strong>{mobile.trueAngle[0]}°–{mobile.trueAngle[1]}°</strong></div>
            <div><span>Dominio</span><strong>Nv. {masteryLevel}</strong></div>
          </div>
          <div className="passive-line">
            <strong>Pasiva:</strong> {mobile.passive.desc}
          </div>
        </div>
        <div className="hangar-pilot">
          <span className="panel-label">Piloto equipado</span>
          <PilotPortrait pilot={pilot} size={120} />
          <strong>{pilotDisplayName(selectedPilotId)}</strong>
          <span className="muted">{pilot?.passive.desc ?? ''}</span>
        </div>
      </section>

      <section className="panel">
        <h2>Selecciona tu mobile</h2>
        <div className="roster-grid mobiles">
          {MOBILES.map((m) => (
            <button
              key={m.id}
              className={`roster-card${m.id === selectedMobileId ? ' selected' : ''}`}
              onClick={() => setSelectedMobile(m.id)}
            >
              <MobilePortrait mobile={m} size={130} />
              <strong>{m.name}</strong>
              <small>{m.role}</small>
            </button>
          ))}
        </div>
      </section>

      <section className="panel">
        <h2>Pilotos disponibles</h2>
        <p className="muted">Solo puedes equipar pilotos obtenidos en la Invocación. Los bonos de piloto son de progresión, no de combate.</p>
        <div className="roster-grid pilots">
          {PILOTS.map((p) => {
            const owned = ownedPilots.find((o) => o.id === p.id);
            return (
              <button
                key={p.id}
                className={`roster-card${p.id === selectedPilotId ? ' selected' : ''}${owned ? '' : ' locked'}`}
                onClick={() => (owned ? setSelectedPilot(p.id) : setNote('Piloto no obtenido: consíguelo en Invocación.'))}
              >
                <PilotPortrait pilot={p} size={84} />
                <strong>{p.name}</strong>
                <small>{p.rarity} {owned ? `· Afinidad ${owned.affinity}` : '· bloqueado'}</small>
              </button>
            );
          })}
        </div>
      </section>

      <section className="panel">
        <h2>Equipo táctico (2 tipos por partida)</h2>
        <div className="item-grid">
          {ITEMS.map((item) => (
            <button
              key={item.id}
              className={`item-card${loadout.includes(item.id) ? ' selected' : ''}`}
              onClick={() => toggleItem(item.id)}
            >
              <span className="item-icon" style={{ background: `#${item.color.toString(16).padStart(6, '0')}33` }}>
                {item.icon}
              </span>
              <strong>{item.name}</strong>
              <small>{item.desc}</small>
              <em>Delay +{item.delayCost} · máx. {item.maxPerBattle}</em>
            </button>
          ))}
        </div>
        {note && <p className="note">{note}</p>}
      </section>
    </div>
  );
}
