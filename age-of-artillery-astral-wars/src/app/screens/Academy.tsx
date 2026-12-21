import { useState } from 'react';
import { LESSONS } from '../../game/data/lessons';
import { getMobile } from '../../game/data/mobiles';
import { useGame } from '../store';

function goalSummary(l: (typeof LESSONS)[number]): string {
  const g = l.goal;
  switch (g.type) {
    case 'hitTarget': return `Acierta al objetivo en ${g.maxShots} disparos.`;
    case 'hitZone': return `Impacta en la zona marcada (${g.maxShots} disparos).`;
    case 'minDistance': return `Alcanza ${g.minPx} px (${g.maxShots} disparos).`;
    case 'angleBand': return `Dispara entre ${g.band[0]}° y ${g.band[1]}° (${g.maxShots} disparos).`;
    case 'carve': return `Destruye ${g.minCells} celdas (${g.maxShots} disparos).`;
    case 'fallTarget': return `Precipita al objetivo (${g.maxShots} disparos).`;
    case 'itemAndHit': return `Usa el objeto y acierta (${g.maxShots} disparos).`;
    case 'protectAlly': return `Acierta sin herir aliados (${g.maxShots} disparos).`;
    default: return '';
  }
}

export default function Academy() {
  const progress = useGame((s) => s.lessonProgress);
  const openLesson = useGame((s) => s.openLesson);
  const navigate = useGame((s) => s.navigate);
  const [focusId, setFocusId] = useState<string>('movimiento');

  const focus = LESSONS.find((l) => l.id === focusId) ?? LESSONS[0];
  const done = LESSONS.filter((l) => progress[l.id] === 'success').length;
  const failed = LESSONS.filter((l) => progress[l.id] === 'fail').length;

  return (
    <div className="academy">
      <section className="panel academy-head">
        <div>
          <span className="badge">Astral Academy</span>
          <h2>Academia de artillería</h2>
          <p>
            22 lecciones con ejercicio real evaluado por el motor balístico. Cada lección
            usa viento fijo, un objetivo real y condiciones reproducibles.
          </p>
        </div>
        <div className="academy-progress">
          <div><strong>{done}</strong><span>superadas</span></div>
          <div><strong>{failed}</strong><span>fallidas</span></div>
          <div><strong>{LESSONS.length}</strong><span>total</span></div>
        </div>
      </section>

      <div className="academy-body">
        <section className="panel lesson-list">
          <h3>Lecciones</h3>
          <div className="lesson-grid">
            {LESSONS.map((l) => {
              const state = progress[l.id];
              return (
                <button
                  key={l.id}
                  className={`lesson-card${focusId === l.id ? ' selected' : ''}${state === 'success' ? ' done' : state === 'fail' ? ' failed' : ''}`}
                  onClick={() => setFocusId(l.id)}
                >
                  <span className="lesson-index">{l.index}</span>
                  <span className="lesson-name">{l.title}</span>
                  <span className="lesson-mobile">{getMobile(l.mobileId).name}</span>
                  <span className={`lesson-state${state === 'success' ? ' ok' : state === 'fail' ? ' bad' : ''}`}>
                    {state === 'success' ? 'Superada' : state === 'fail' ? 'Fallida' : 'Pendiente'}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="panel lesson-detail">
          <span className="badge">Lección {focus.index}</span>
          <h2>{focus.title}</h2>
          <p className="muted">Mobile de práctica: <strong>{getMobile(focus.mobileId).name}</strong></p>
          <div className="theory-list">
            {focus.theory.map((t) => <p key={t}>{t}</p>)}
          </div>
          <div className="lesson-objective">
            <strong>Objetivo:</strong> {goalSummary(focus)}
          </div>
          <p className="hint">{focus.hint}</p>
          <div className="lesson-conditions">
            <span>Viento: {focus.wind.strength} ({focus.wind.dir}°)</span>
            <span>Gravedad: {focus.gravity}</span>
          </div>
          <div className="result-actions">
            <button className="btn primary" onClick={() => openLesson(focus.id)}>Comenzar lección</button>
            <button className="btn" onClick={() => navigate('lab')}>Abrir laboratorio</button>
          </div>
        </section>
      </div>
    </div>
  );
}
