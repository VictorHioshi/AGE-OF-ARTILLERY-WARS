import { useState } from 'react';
import { PILOTS } from '../../game/data/pilots';
import { useGame } from '../store';
import PilotPortrait from '../components/PilotPortrait';

const RARITY_COLOR: Record<string, string> = {
  R: '#9aa5b1', SR: '#74c0fc', SSR: '#b197fc', UR: '#ffd166',
};

export default function Pilots() {
  const owned = useGame((s) => s.ownedPilots);
  const selectedPilotId = useGame((s) => s.selectedPilotId);
  const setSelectedPilot = useGame((s) => s.setSelectedPilot);
  const navigate = useGame((s) => s.navigate);
  const [focusId, setFocusId] = useState<string | null>(selectedPilotId ?? 'seraphina');

  const focus = PILOTS.find((p) => p.id === focusId) ?? PILOTS[0];
  const isOwned = owned.some((o) => o.id === focus.id);
  const affinity = owned.find((o) => o.id === focus.id)?.affinity ?? 0;

  return (
    <div className="roster-page">
      <section className="roster-left panel">
        <h2>Pilotos astrales</h2>
        <div className="roster-grid pilots">
          {PILOTS.map((p) => {
            const has = owned.some((o) => o.id === p.id);
            return (
              <button
                key={p.id}
                className={`roster-card${p.id === focusId ? ' selected' : ''}${has ? '' : ' locked'}`}
                onClick={() => setFocusId(p.id)}
              >
                <PilotPortrait pilot={p} size={86} face />
                <strong>{p.name}</strong>
                <small style={{ color: RARITY_COLOR[p.rarity] }}>{p.rarity}</small>
              </button>
            );
          })}
        </div>
      </section>

      <section className="pilot-detail panel">
        <div className="pilot-detail-art">
          <PilotPortrait pilot={focus} size={260} mood="happy" />
        </div>
        <div className="pilot-detail-info">
          <div className="rarity-tag" style={{ color: RARITY_COLOR[focus.rarity] }}>{focus.rarity}</div>
          <h2>{focus.name}</h2>
          <h3>{focus.title}</h3>
          <p className="quote">“{focus.quote}”</p>
          <p>{focus.story}</p>
          <div className="detail-grid">
            <div><span>Facción</span><strong>{focus.faction}</strong></div>
            <div><span>Elemento</span><strong>{focus.element}</strong></div>
            <div><span>Personalidad</span><strong>{focus.personality}</strong></div>
            <div><span>Pasiva</span><strong>{focus.passive.desc}</strong></div>
            <div><span>Afinidad</span><strong>{isOwned ? affinity : 'No obtenido'}</strong></div>
          </div>
          <div className="result-actions">
            {isOwned ? (
              <button
                className="btn primary"
                disabled={selectedPilotId === focus.id}
                onClick={() => setSelectedPilot(focus.id)}
              >
                {selectedPilotId === focus.id ? 'Equipado' : 'Equipar piloto'}
              </button>
            ) : (
              <button className="btn" onClick={() => navigate('gacha')}>Ir a Invocación</button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
