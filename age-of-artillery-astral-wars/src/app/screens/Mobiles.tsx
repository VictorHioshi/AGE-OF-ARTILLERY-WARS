import { useState } from 'react';
import { MOBILES } from '../../game/data/mobiles';
import { useGame } from '../store';
import MobilePortrait from '../components/MobilePortrait';

export default function MobilesScreen() {
  const selectedMobileId = useGame((s) => s.selectedMobileId);
  const setSelectedMobile = useGame((s) => s.setSelectedMobile);
  const mastery = useGame((s) => s.mastery);
  const [focusId, setFocusId] = useState<string>(selectedMobileId);

  const focus = MOBILES.find((m) => m.id === focusId) ?? MOBILES[0];
  const masteryLevel = Math.min(10, Math.floor((mastery[focus.id] ?? 0) / 50) + 1);

  return (
    <div className="roster-page">
      <section className="roster-left panel">
        <h2>Mobiles</h2>
        <div className="roster-grid mobiles">
          {MOBILES.map((m) => (
            <button
              key={m.id}
              className={`roster-card${m.id === focusId ? ' selected' : ''}`}
              onClick={() => setFocusId(m.id)}
            >
              <MobilePortrait mobile={m} size={120} />
              <strong>{m.name}</strong>
              <small>{m.role}</small>
            </button>
          ))}
        </div>
      </section>

      <section className="mobile-detail panel">
        <div className="mobile-detail-art">
          <MobilePortrait mobile={focus} size={320} />
        </div>
        <div className="mobile-detail-info">
          <span className="badge">{focus.element}</span>
          <h2>{focus.name}</h2>
          <h3>{focus.title}</h3>
          <p>{focus.lore}</p>
          <div className="stat-grid">
            <div><span>Vida</span><strong>{focus.hp}</strong></div>
            <div><span>Armadura</span><strong>{focus.armor}</strong></div>
            <div><span>Escudo máx.</span><strong>{focus.shieldMax}</strong></div>
            <div><span>Movimiento</span><strong>{focus.moveRange} px</strong></div>
            <div><span>Ángulo</span><strong>{focus.angleMin}°–{focus.angleMax}°</strong></div>
            <div><span>Ángulo verdadero</span><strong>{focus.trueAngle[0]}°–{focus.trueAngle[1]}°</strong></div>
            <div><span>Afinidad al viento</span><strong>{focus.windAffinity}</strong></div>
            <div><span>Dominio</span><strong>Nv. {masteryLevel}</strong></div>
          </div>
          <div className="shots-list">
            <div className="shot-line">
              <strong>Shot 1 · {focus.shots.s1.name}</strong>
              <span>{focus.shots.s1.desc} (delay +{focus.shots.s1.delayCost})</span>
            </div>
            <div className="shot-line">
              <strong>Shot 2 · {focus.shots.s2.name}</strong>
              <span>{focus.shots.s2.desc} (delay +{focus.shots.s2.delayCost})</span>
            </div>
            <div className="shot-line">
              <strong>SS · {focus.shots.ss.name}</strong>
              <span>{focus.shots.ss.desc} (carga {focus.shots.ss.ss?.charge ?? 3}, delay +{focus.shots.ss.delayCost})</span>
            </div>
          </div>
          <p className="passive-line"><strong>Pasiva:</strong> {focus.passive.desc}</p>
          <div className="result-actions">
            <button
              className="btn primary"
              disabled={selectedMobileId === focus.id}
              onClick={() => setSelectedMobile(focus.id)}
            >
              {selectedMobileId === focus.id ? 'Equipado' : 'Equipar mobile'}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
