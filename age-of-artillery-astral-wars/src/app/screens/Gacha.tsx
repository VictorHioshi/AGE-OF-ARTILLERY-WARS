import { useState } from 'react';
import { PILOTS, getPilot } from '../../game/data/pilots';
import { useGame } from '../store';
import { GACHA_RATES, MULTI_COST, SINGLE_COST } from '../../services/gacha';
import type { PullResult } from '../../services/gacha';
import PilotPortrait from '../components/PilotPortrait';

const RARITY_COLOR: Record<string, string> = {
  R: '#9aa5b1', SR: '#74c0fc', SSR: '#b197fc', UR: '#ffd166',
};

export default function Gacha() {
  const profile = useGame((s) => s.profile);
  const gacha = useGame((s) => s.gacha);
  const owned = useGame((s) => s.ownedPilots);
  const performSummon = useGame((s) => s.performSummon);
  const [results, setResults] = useState<PullResult[] | null>(null);
  const [error, setError] = useState('');

  const pull = (times: number) => {
    setError('');
    const res = performSummon(times);
    if (!res) {
      setError(`Gemas insuficientes. Necesitas ${times === 10 ? MULTI_COST : SINGLE_COST}.`);
      setResults(null);
      return;
    }
    setResults(res);
  };

  return (
    <div className="gacha">
      <section className="gacha-banner panel">
        <div className="gacha-text">
          <span className="badge">Invocación Astral</span>
          <h2>Pilotos del firmamento</h2>
          <p>
            Invocación local con probabilidades visibles y pity garantizado. No hay pagos reales:
            las gemas se obtienen jugando y completando misiones.
          </p>
          <div className="gacha-buttons">
            <button className="btn" onClick={() => pull(1)}>Invocar ×1 · {SINGLE_COST} gemas</button>
            <button className="btn primary" onClick={() => pull(10)}>Invocar ×10 · {MULTI_COST} gemas</button>
          </div>
          {error && <p className="note error">{error}</p>}
          <div className="gacha-pity">
            <span>Gemas: <strong>{profile.gems}</strong></span>
            <span>Pity UR: <strong>{gacha.pityUR} / 80</strong></span>
            <span>Pity SR+: <strong>{gacha.pitySR} / 10</strong></span>
            <span>Invocaciones: <strong>{gacha.pulls}</strong></span>
          </div>
        </div>
        <div className="rates-card">
          <h3>Probabilidades reales</h3>
          <ul>
            <li><span style={{ color: RARITY_COLOR.R }}>R</span><strong>{GACHA_RATES.R}%</strong></li>
            <li><span style={{ color: RARITY_COLOR.SR }}>SR</span><strong>{GACHA_RATES.SR}%</strong></li>
            <li><span style={{ color: RARITY_COLOR.SSR }}>SSR</span><strong>{GACHA_RATES.SSR}%</strong></li>
            <li><span style={{ color: RARITY_COLOR.UR }}>UR</span><strong>{GACHA_RATES.UR}%</strong></li>
          </ul>
          <p className="muted">UR garantizado a las 80 invocaciones sin UR. SR o superior garantizado cada 10.</p>
        </div>
      </section>

      {results && (
        <section className="panel pull-results">
          <h2>Resultados</h2>
          <div className="pull-grid">
            {results.map((r, i) => {
              const pilot = getPilot(r.pilotId);
              return (
                <div key={`${r.pilotId}-${i}`} className="pull-card" style={{ borderColor: RARITY_COLOR[r.rarity] }}>
                  <PilotPortrait pilot={pilot} size={110} mood="happy" />
                  <strong>{pilot?.name}</strong>
                  <span style={{ color: RARITY_COLOR[r.rarity] }}>{r.rarity}</span>
                  <small>{r.isNew ? 'NUEVO' : 'Duplicado · +40 monedas'}</small>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <section className="panel">
        <h2>Historial</h2>
        {gacha.history.length === 0 && <p className="muted">Aún no hay invocaciones.</p>}
        <div className="history-list">
          {gacha.history.slice(0, 12).map((h, i) => (
            <div key={`${h.pilotId}-${h.at}-${i}`} className="history-row">
              <span style={{ color: RARITY_COLOR[h.rarity] }}>{h.rarity}</span>
              <span>{getPilot(h.pilotId)?.name}</span>
              <small>{new Date(h.at).toLocaleString('es-CO')}</small>
            </div>
          ))}
        </div>
      </section>

      <section className="panel">
        <h2>Colección</h2>
        <div className="roster-grid pilots">
          {PILOTS.map((p) => {
            const has = owned.find((o) => o.id === p.id);
            return (
              <div key={p.id} className={`roster-card static${has ? '' : ' locked'}`}>
                <PilotPortrait pilot={p} size={84} />
                <strong>{p.name}</strong>
                <small style={{ color: RARITY_COLOR[p.rarity] }}>{p.rarity}</small>
                <small>{has ? `Afinidad ${has.affinity} · ${has.count} copia(s)` : 'No obtenido'}</small>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
