import { useState } from 'react';
import { CLASSIC_MAP_ID, MAPS } from '../../game/data/maps';
import { MOBILES } from '../../game/data/mobiles';
import { getPilot } from '../../game/data/pilots';
import { FIELD_INFO } from '../../game/weather/field';
import { useGame } from '../store';
import PilotPortrait from '../components/PilotPortrait';
import MobilePortrait from '../components/MobilePortrait';

const MODES = [
  { id: 'training', label: 'Práctica', desc: 'Objetivo inmóvil y sin límite de turnos' },
  { id: '1v1', label: '1 vs 1', desc: 'Duelo contra un bot' },
  { id: '2v2', label: '2 vs 2', desc: 'Combate por equipos con bots' },
] as const;
const DIFFS = [
  { id: 'beginner', label: 'Principiante' },
  { id: 'normal', label: 'Normal' },
  { id: 'hard', label: 'Difícil' },
  { id: 'expert', label: 'Experto' },
  { id: 'master', label: 'Maestro' },
] as const;
const hex = (c: number) => '#' + c.toString(16).padStart(6, '0');

export default function MatchSetup() {
  const cfg = useGame(s => s.battleConfig);
  const setCfg = useGame(s => s.setBattleConfig);
  const navigate = useGame(s => s.navigate);
  const arena = MAPS.find(m => m.id === cfg.mapId) ?? MAPS[0];
  const practice = cfg.mode === 'training';
  return (
    <section className="astral-preflight" aria-labelledby="setup-title">
      <div className="preflight-head">
        <div><span className="lobby-kicker">PREPARACIÓN · 1 DE 2</span><h1 id="setup-title">Elige la arena</h1></div>
        <button className="btn" type="button" onClick={() => navigate('home')}>Volver al inicio</button>
      </div>
      <div className="preflight-layout">
        <div className="panel preflight-field">
          <div className="astral-map-banner" style={{background: `linear-gradient(150deg,${hex(arena.palette.sky1)},${hex(arena.palette.mid)})`}}>
            <svg aria-hidden="true" viewBox="0 0 400 120" preserveAspectRatio="none"><path d="M0 108 52 73 99 91 157 44 230 88 292 58 400 95V120H0Z" fill={hex(arena.palette.sky1)} opacity=".8" /></svg>
            <div><strong>{arena.name}</strong><span>{arena.subtitle}</span></div>
          </div>
          <label className="preflight-select">Mapa
            <select value={arena.id} onChange={e => setCfg({mapId: e.target.value})}>
              {MAPS.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </label>
          {arena.id !== CLASSIC_MAP_ID && <button type="button" className="btn small" onClick={() => setCfg({mapId: CLASSIC_MAP_ID})}>Elegir arena clásica</button>}
          <p className="note">{arena.zone && cfg.fieldEffects ? FIELD_INFO[arena.zone.kind].description : 'Sin fenómeno activo'}</p>
          <label className="toggle-row"><input type="checkbox" checked={cfg.fieldEffects} onChange={e => setCfg({fieldEffects: e.target.checked})}/> Fenómenos del campo</label>
        </div>
        <div className="panel preflight-rules">
          <div className="flight-modes" aria-label="Modo de partida">
            {MODES.map(m => <button type="button" key={m.id} className="chip-btn" aria-pressed={cfg.mode === m.id}
              onClick={() => setCfg({mode: m.id})}>{m.label}</button>)}
          </div>
          <p className="match-context">{MODES.find(m => m.id === cfg.mode)?.desc}</p>
          {!practice && <label className="preflight-select">Dificultad de bots
            <select value={cfg.difficulty} onChange={e => setCfg({difficulty: DIFFS.find(d => d.id === e.target.value)?.id ?? 'normal'})}>
              {DIFFS.map(d => <option key={d.id} value={d.id}>{d.label}</option>)}
            </select>
          </label>}
          <label className="preflight-select">Viento
            <select value={cfg.windMode} onChange={e => setCfg({windMode: e.target.value === 'zero' ? 'zero' : 'map'})}>
              <option value="map">Viento del mapa</option><option value="zero">Viento 0</option>
            </select>
          </label>
          <p className="note">La cruz dorada es tu referencia sin viento. Usa la regla para corregir el tiro.</p>
        </div>
      </div>
      <div className="preflight-action"><button type="button" className="btn primary" onClick={() => navigate('loadout')}>Elegir Mobile y piloto</button></div>
    </section>
  );
}

export function MatchLoadout() {
  const navigate = useGame(s => s.navigate);
  const startBattle = useGame(s => s.startBattle);
  const selectedPilotId = useGame(s => s.selectedPilotId);
  const selectedMobileId = useGame(s => s.selectedMobileId);
  const setSelectedMobile = useGame(s => s.setSelectedMobile);
  const setSelectedPilot = useGame(s => s.setSelectedPilot);
  const ownedPilots = useGame(s => s.ownedPilots);
  const cfg = useGame(s => s.battleConfig);
  const [pickerTab, setPickerTab] = useState<'mobile' | 'pilot'>('mobile');
  const pilot = getPilot(selectedPilotId);
  const mobile = MOBILES.find(m => m.id === selectedMobileId) ?? MOBILES[0];
  const arena = MAPS.find(m => m.id === cfg.mapId) ?? MAPS[0];
  return (
    <div className="astral-preflight">
      <span className="lobby-kicker">PREPARACIÓN · 2 DE 2</span>
          <section className="astral-loadout panel" aria-labelledby="mobile-picker-title">
            <header className="picker-head">
              <div><h2 id="mobile-picker-title">{pickerTab === 'mobile' ? 'Elige tu Mobile' : 'Elige tu piloto'}</h2>
                <p className="match-context">{MODES.find(m => m.id === cfg.mode)?.label} · {arena.name} · {cfg.windMode === 'zero' ? 'Viento 0' : 'Viento del mapa'}</p>
              </div>
              <button className="btn" type="button" onClick={() => navigate('prepare')}>Volver a la arena</button>
            </header>
            <div className="picker-switch">
              <button type="button" className="btn" aria-pressed={pickerTab === 'mobile'} onClick={() => setPickerTab('mobile')}>Mobiles</button>
              <button type="button" className="btn" aria-pressed={pickerTab === 'pilot'} onClick={() => setPickerTab('pilot')}>Pilotos · {pilot?.name ?? 'Ninguno'}</button>
            </div>
            <div className="picker-mobiles">
              {pickerTab === 'mobile' ? MOBILES.map((m) => (
                <button type="button" key={m.id} className={`picker-mobile${m.id === mobile.id ? ' selected' : ''}`}
                  aria-label={`Elegir ${m.name}`} aria-pressed={m.id === mobile.id} onClick={() => setSelectedMobile(m.id)}>
                  <MobilePortrait mobile={m} size={48} />
                  <span><strong>{m.name}</strong><small>{m.role}</small></span>
                </button>
              )) : ownedPilots.map(({id}) => getPilot(id)).filter(p => !!p).map(p => (
                <button type="button" key={p.id} className={`picker-mobile${p.id === selectedPilotId ? ' selected' : ''}`}
                  aria-label={`Equipar a ${p.name}`} aria-pressed={p.id === selectedPilotId} onClick={() => setSelectedPilot(p.id)}>
                  <PilotPortrait pilot={p} size={48} />
                  <span><strong>{p.name}</strong><small>{p.passive.desc}</small></span>
                </button>
              ))}
            </div>
            <footer className="picker-footer">
              <div className="picker-shots" aria-label="Disparos del Mobile">
                <strong>{mobile.name}</strong>
                <span>S1 · {mobile.shots.s1.name}</span><span>S2 · {mobile.shots.s2.name}</span><span>SS · {mobile.shots.ss.name}</span>
              </div>
              <button className="btn primary" type="button" onClick={() => startBattle()}>Entrar a la partida</button>
            </footer>
          </section>
    </div>
  );
}
