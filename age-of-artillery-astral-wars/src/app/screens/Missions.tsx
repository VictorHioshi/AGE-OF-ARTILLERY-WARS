import { MISSION_DEFS } from '../../game/data/missions';
import { useGame } from '../store';

export default function Missions() {
  const missions = useGame((s) => s.missions);
  const claimMission = useGame((s) => s.claimMission);

  return (
    <div className="missions-page">
      <section className="panel missions-head">
        <div>
          <span className="badge">Misiones diarias</span>
          <h2>Misiones del día</h2>
          <p>
            Se reinician cada día (fecha local). Las recompensas se acreditan al reclamarlas.
            No hay misiones semanales en esta fase.
          </p>
        </div>
        <div className="mission-date">Fecha: {missions.date}</div>
      </section>

      <section className="panel">
        <div className="mission-list">
          {MISSION_DEFS.map((m) => {
            const progress = missions.progress[m.id] ?? 0;
            const complete = progress >= m.target;
            const claimed = missions.claimed.includes(m.id);
            return (
              <div key={m.id} className={`mission-card${claimed ? ' claimed' : ''}`}>
                <div className="mission-info">
                  <h3>{m.title}</h3>
                  <p>{m.desc}</p>
                  <div className="mission-progress">
                    <div className="mission-bar">
                      <div className="mission-fill" style={{ width: `${Math.min(100, (progress / m.target) * 100)}%` }} />
                    </div>
                    <span>{Math.min(progress, m.target)} / {m.target}</span>
                  </div>
                </div>
                <div className="mission-reward">
                  <span>◉ {m.reward.coins}</span>
                  <span>◆ {m.reward.gems}</span>
                  <button
                    className="btn small"
                    disabled={!complete || claimed}
                    onClick={() => claimMission(m.id)}
                  >
                    {claimed ? 'Reclamada' : complete ? 'Reclamar' : 'En progreso'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
