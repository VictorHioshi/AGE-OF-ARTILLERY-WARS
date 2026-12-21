import { useState } from 'react';
import { MAPS } from '../../game/data/maps';
import { MOBILES } from '../../game/data/mobiles';
import { getPilot } from '../../game/data/pilots';
import { useGame, levelForXp, type BattleMode } from '../store';
import { FIELD_INFO } from '../../game/weather/field';
import PilotPortrait from '../components/PilotPortrait';
import MobilePortrait from '../components/MobilePortrait';

function hex(c: number): string {
  return '#' + c.toString(16).padStart(6, '0');
}

const MODES = [
  { id: 'training', label: 'Entrenamiento', desc: 'Objetivo infinito y trayectoria visible' },
  { id: '1v1', label: '1 vs 1', desc: 'Duelo contra un bot' },
  { id: '2v2', label: '2 vs 2', desc: 'Duelo por equipos con fuego aliado reducido' },
] as const;

const DIFFS = [
  { id: 'beginner', label: 'Principiante' },
  { id: 'normal', label: 'Normal' },
  { id: 'hard', label: 'Difícil' },
  { id: 'expert', label: 'Experto' },
  { id: 'master', label: 'Maestro' },
] as const;

export default function Home() {
  const navigate = useGame((s) => s.navigate);
  const startBattle = useGame((s) => s.startBattle);
  const profile = useGame((s) => s.profile);
  const selectedPilotId = useGame((s) => s.selectedPilotId);
  const selectedMobileId = useGame((s) => s.selectedMobileId);
  const setSelectedMobile = useGame((s) => s.setSelectedMobile);
  const setSelectedPilot = useGame((s) => s.setSelectedPilot);
  const ownedPilots = useGame((s) => s.ownedPilots);
  const cfg = useGame((s) => s.battleConfig);
  const setCfg = useGame((s) => s.setBattleConfig);
  const mastery = useGame((s) => s.mastery);
  const [showSetup, setShowSetup] = useState(false);
  const [showPicker, setShowPicker] = useState(false);
  const [pickerTab, setPickerTab] = useState<'mobile' | 'pilot'>('mobile');
  const chooseLoadout = (mode?: BattleMode) => {
    if (mode) setCfg({mode});
    setShowSetup(false);
    setPickerTab('mobile');
    setShowPicker(true);
  };

  const pilot = getPilot(selectedPilotId);
  const mobile = MOBILES.find((m) => m.id === selectedMobileId) ?? MOBILES[0];
  const arena = MAPS.find(m => m.id === cfg.mapId) ?? MAPS[0];
  const field = arena.zone && cfg.fieldEffects ? FIELD_INFO[arena.zone.kind] : null;
  const masteryLevel = Math.min(10, Math.floor((mastery[mobile.id] ?? 0) / 50) + 1);

  return (
    <div className="home">
      {showPicker && (
        <div className="mobile-picker-backdrop">
          <section className="mobile-picker panel" aria-labelledby="mobile-picker-title">
            <header className="picker-head">
              <div><h2 id="mobile-picker-title">{pickerTab === 'mobile' ? 'Elige tu Mobile' : 'Elige tu piloto'}</h2>
                <p>{MODES.find(m => m.id === cfg.mode)?.label} · {arena.name} · {cfg.windMode === 'zero' ? 'Viento 0' : 'Viento del mapa'}</p>
              </div>
              <button className="btn" type="button" onClick={() => setShowPicker(false)}>Volver</button>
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
      )}
      <section className="hero">
        <div className="hero-text">
          <span className="lobby-kicker">CENTRO DE MANDO · ASTRAL AWAKENING</span>
          <h1>Age of Artillery<br /><em>Astral Wars</em></h1>
          <p>
            Elige tu Mobile, lee el viento y domina la arena.
            Duelo por turnos contra bots sobre terreno destructible.
          </p>
          <div className="hero-actions">
            <button className="btn primary big" onClick={() => chooseLoadout('1v1')}>Duelo contra bot</button>
            <button className="btn" onClick={() => chooseLoadout('training')}>Práctica</button>
            <button type="button" className="btn mobile-setup-toggle" aria-expanded={showSetup} aria-controls="match-setup"
              onClick={() => setShowSetup(!showSetup)}>Configurar partida</button>
            <button className="btn" onClick={() => navigate('academy')}>Academia Astral</button>
            <button className="btn" onClick={() => navigate('lab')}>Laboratorio</button>
          </div>
          <div className="hero-meta">
            <span>Piloto: <strong>{pilot?.name ?? 'Sin piloto'}</strong></span>
            <span>Mobile: <strong>{mobile.name}</strong></span>
            <span>Dominio: <strong>Nv. {masteryLevel}</strong></span>
            <span>Cuenta: <strong>Nv. {levelForXp(profile.xp)}</strong></span>
          </div>
        </div>
        <div className="hero-art">
          <div className="hero-aura" />
          <svg className="lobby-orbit" viewBox="0 0 420 270" aria-hidden="true">
            <defs><linearGradient id="lobby-rift" x1="0" y1="0" x2="1" y2="1">
              <stop stopColor="#ac8aff" stopOpacity=".7"/><stop offset="1" stopColor="#6eeac6" stopOpacity=".14"/>
            </linearGradient></defs>
            <path d="M35 170 C80 67 286 24 380 95 C454 154 308 231 153 229 C47 229 18 200 35 170Z" fill="none" stroke="url(#lobby-rift)" strokeWidth="2"/>
            <ellipse cx="220" cy="135" rx="145" ry="95" fill="none" stroke="#a9e4ff" strokeOpacity=".2" strokeDasharray="3 9"/>
            <path d="M27 214L67 180L103 217L148 201L213 222L277 185L306 212L374 179L419 214V270H0V229Z" fill="#0c102b" fillOpacity=".75"/>
            <path d="M45 106h10m-5-5v10m320 12h12m-6-6v12M303 53h8m-4-4v8" stroke="#fdd882" strokeWidth="2"/>
            <circle cx="340" cy="46" r="17" fill="#f6bc73" fillOpacity=".2"/>
          </svg>
          <div className="lobby-pilot-art"><PilotPortrait pilot={pilot} size={180} /></div>
          <div className="hero-mobile"><MobilePortrait mobile={mobile} size={242} /></div>
          <div className="lobby-stage-ticket">
            <span>ARENA ACTIVA</span><strong>{arena.name}</strong>
            <small>{field?.name ?? 'Sin fenómeno'} · {cfg.windMode === 'zero' ? 'Viento 0' : 'Viento variable'}</small>
          </div>
        </div>
      </section>

      <section id="match-setup" className={`panel setup${showSetup ? ' mobile-setup-open' : ''}`}>
        <div className="section-title">
          <h2>Preparar partida</h2>
          <button type="button" className="btn mobile-setup-close" onClick={() => setShowSetup(false)}>Volver</button>
          <p>Configura el mapa, el rival y las reglas del campo.</p>
        </div>
        <div className="setup-grid">
          <div className="setup-block">
            <h3>Mapa</h3>
            <label className="mobile-map-select">Arena
              <select value={cfg.mapId} onChange={e => setCfg({mapId:e.target.value})}>
                {MAPS.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
              <small>{arena.zone ? FIELD_INFO[arena.zone.kind].description : arena.subtitle}</small>
            </label>
            <div className="map-list">
              {MAPS.map((m) => (
                <button
                  key={m.id}
                  className={`map-card${cfg.mapId === m.id ? ' selected' : ''}`}
                  onClick={() => setCfg({ mapId: m.id })}
                  style={{ background: `linear-gradient(135deg, ${hex(m.palette.sky1)}, ${hex(m.palette.mid)})` }}
                >
                  <span className="map-name">{m.name}</span>
                  <span className="map-sub">{m.subtitle}</span>
                  <span className="map-wind">{m.zone ? FIELD_INFO[m.zone.kind].name : `Viento máx. ${m.windMax}`} · Gravedad {m.gravity}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="setup-block">
            <h3>Modo</h3>
            <div className="mode-list">
              {MODES.map((m) => (
                <button
                  key={m.id}
                  className={`mode-card${cfg.mode === m.id ? ' selected' : ''}`}
                  onClick={() => setCfg({ mode: m.id })}
                >
                  <strong>{m.label}</strong>
                  <span>{m.desc}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="setup-block">
            <h3>Dificultad de bots</h3>
            <div className="diff-list">
              {DIFFS.map((d) => (
                <button
                  key={d.id}
                  className={`chip-btn${cfg.difficulty === d.id ? ' selected' : ''}`}
                  onClick={() => setCfg({ difficulty: d.id })}
                >
                  {d.label}
                </button>
              ))}
            </div>
            <h3>Condiciones</h3>
            <div className="diff-list">
              <button className="chip-btn" aria-pressed={cfg.windMode === 'map'} onClick={() => setCfg({windMode:'map'})}>Viento del mapa</button>
              <button className="chip-btn" aria-pressed={cfg.windMode === 'zero'} onClick={() => setCfg({windMode:'zero'})}>Viento 0</button>
            </div>
            <label className="toggle-row setup-rule"><input type="checkbox" checked={cfg.fieldEffects} onChange={e => setCfg({fieldEffects:e.target.checked})} /> Fenómenos del campo</label>
            <label className="toggle-row setup-rule"><input type="checkbox" checked={cfg.guideWithWind} disabled={cfg.mode !== 'training'}
              onChange={e => setCfg({guideWithWind:e.target.checked})} /> Guía con viento (solo práctica)</label>
            <button className="btn primary wide" onClick={() => chooseLoadout()}>
              Iniciar partida
            </button>
            <p className="note">Los bots usan el mismo motor balístico: no leen el resultado ni teletransportan proyectiles.</p>
          </div>
        </div>
      </section>

      <section className="panel quicknav">
        <h2>Hangar y progresión</h2>
        <div className="nav-grid">
          <button onClick={() => navigate('hangar')}><strong>Hangar</strong><span>Equipa mobile, piloto y objetos</span></button>
          <button onClick={() => navigate('pilots')}><strong>Pilotos</strong><span>Colección anime y afinidad</span></button>
          <button onClick={() => navigate('mobiles')}><strong>Mobiles</strong><span>12 máquinas con roles distintos</span></button>
          <button onClick={() => navigate('academy')}><strong>Academia</strong><span>22 lecciones con evaluación real</span></button>
          <button onClick={() => navigate('lab')}><strong>Laboratorio</strong><span>Prueba ángulos, viento y masa</span></button>
          <button onClick={() => navigate('gacha')}><strong>Invocación</strong><span>Pilotos con pity visible</span></button>
          <button onClick={() => navigate('missions')}><strong>Misiones</strong><span>Diarias con recompensas</span></button>
          <button onClick={() => navigate('settings')}><strong>Ajustes</strong><span>Gráficos y ayuda de trayectoria</span></button>
        </div>
      </section>

      <section className="panel status-strip">
        <h2>Estado del prototipo</h2>
        <ul className="status-list">
          <li>Motor balístico determinista con viento, gravedad, arrastre y colisiones por submuestreo.</li>
          <li>Terreno destructible real: cada explosión modifica las colisiones y el render.</li>
          <li>Sistema de turnos por delay acumulado, doble disparo, objetos y SS cargables.</li>
          <li>Arte vectorial provisional, sin audio implementado todavía; ver Ajustes.</li>
          <li>Multijugador online: armazón documentado, no simulado en esta fase.</li>
        </ul>
      </section>
    </div>
  );
}
