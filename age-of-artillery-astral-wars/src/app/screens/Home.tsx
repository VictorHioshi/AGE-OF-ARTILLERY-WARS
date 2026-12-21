import { useState } from 'react';
import { MAPS } from '../../game/data/maps';
import { MOBILES } from '../../game/data/mobiles';
import { getPilot } from '../../game/data/pilots';
import { useGame, levelForXp } from '../store';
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
  const cfg = useGame((s) => s.battleConfig);
  const setCfg = useGame((s) => s.setBattleConfig);
  const mastery = useGame((s) => s.mastery);
  const [showSetup, setShowSetup] = useState(false);
  const [showPicker, setShowPicker] = useState(false);

  const pilot = getPilot(selectedPilotId);
  const mobile = MOBILES.find((m) => m.id === selectedMobileId) ?? MOBILES[0];
  const masteryLevel = Math.min(10, Math.floor((mastery[mobile.id] ?? 0) / 50) + 1);

  return (
    <div className="home">
      {showPicker && (
        <div className="mobile-picker-backdrop">
          <section className="mobile-picker panel" aria-labelledby="mobile-picker-title">
            <header className="picker-head">
              <div><h2 id="mobile-picker-title">Elige tu Mobile</h2><p>{MODES.find(m => m.id === cfg.mode)?.label} · {MAPS.find(m => m.id === cfg.mapId)?.name}</p></div>
              <button className="btn" type="button" onClick={() => setShowPicker(false)}>Volver</button>
            </header>
            <div className="picker-mobiles">
              {MOBILES.map((m) => (
                <button type="button" key={m.id} className={`picker-mobile${m.id === mobile.id ? ' selected' : ''}`}
                  aria-label={`Elegir ${m.name}`} aria-pressed={m.id === mobile.id} onClick={() => setSelectedMobile(m.id)}>
                  <MobilePortrait mobile={m} size={48} />
                  <span><strong>{m.name}</strong><small>{m.role}</small></span>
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
          <span className="badge">Prototipo jugable · Fase A</span>
          <h1>Age of Artillery<br /><em>Astral Wars</em></h1>
          <p>
            Artillería estratégica por turnos con balística real: viento, ángulo, potencia,
            terreno destructible y delay. Ninguna trayectoria está predeterminada.
          </p>
          <div className="hero-actions">
            <button className="btn primary big" onClick={() => setShowPicker(true)}>Jugar</button>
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
          <PilotPortrait pilot={pilot} size={230} />
          <div className="hero-mobile">
            <MobilePortrait mobile={mobile} size={300} />
          </div>
        </div>
      </section>

      <section id="match-setup" className={`panel setup${showSetup ? ' mobile-setup-open' : ''}`}>
        <div className="section-title">
          <h2>Preparar partida</h2>
          <button type="button" className="btn mobile-setup-close" onClick={() => setShowSetup(false)}>Volver</button>
          <p>Partida local contra bots con el motor balístico real. El multijugador online queda preparado para la Fase C.</p>
        </div>
        <div className="setup-grid">
          <div className="setup-block">
            <h3>Mapa</h3>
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
                  <span className="map-wind">Viento máx. {m.windMax} · Gravedad {m.gravity}</span>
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
            <button className="btn primary wide" onClick={() => { setShowSetup(false); setShowPicker(true); }}>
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
