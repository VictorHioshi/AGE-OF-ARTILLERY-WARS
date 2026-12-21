import { useGame } from '../store';
import type { SettingsState } from '../store';

const QUALITY: Array<{ id: SettingsState['quality']; label: string; desc: string }> = [
  { id: 'low', label: 'Baja', desc: 'Menos partículas y efectos' },
  { id: 'medium', label: 'Media', desc: 'Equilibrio' },
  { id: 'high', label: 'Alta', desc: 'Más partículas y estelas' },
  { id: 'ultra', label: 'Ultra', desc: 'Mayor densidad visual; misma simulación' },
];

export default function Settings() {
  const settings = useGame((s) => s.settings);
  const updateSettings = useGame((s) => s.updateSettings);
  const resetProgress = useGame((s) => s.resetProgress);
  const navigate = useGame((s) => s.navigate);

  return (
    <div className="settings-page">
      <section className="panel">
        <h2>Gráficos</h2>
        <div className="settings-grid">
          {QUALITY.map((q) => (
            <button
              key={q.id}
              className={`settings-card${settings.quality === q.id ? ' selected' : ''}`}
              onClick={() => updateSettings({ quality: q.id })}
            >
              <strong>{q.label}</strong>
              <span>{q.desc}</span>
            </button>
          ))}
        </div>
        <p className="muted">La calidad afecta la cantidad de chispas y partículas ambientales del combate.</p>
      </section>

      <section className="panel">
        <h2>Guía de disparo</h2>
        <label className="toggle-row">
          <input
            type="checkbox"
            checked={settings.trajectoryHelp}
            onChange={(e) => updateSettings({ trajectoryHelp: e.target.checked })}
          />
          <span>Mostrar el arco punteado</span>
        </label>
        <p className="muted">
          La cruz dorada marca el impacto sin viento. En Práctica, «Comparar viento» añade el impacto previsto con viento.
        </p>
      </section>

      <section className="panel">
        <h2>Controles</h2>
        <table className="controls-table">
          <tbody>
            <tr><td>Moverse</td><td>A / D o ← / →</td></tr>
            <tr><td>Ángulo</td><td>↑ / ↓ o W / S</td></tr>
            <tr><td>Potencia manual</td><td>Q / E</td></tr>
            <tr><td>Cambiar orientación</td><td>F</td></tr>
            <tr><td>Seleccionar disparo</td><td>1 / 2 / 3</td></tr>
            <tr><td>Apuntar con el ratón</td><td>Arrastrar en el campo</td></tr>
            <tr><td>Disparar</td><td>Espacio o botón Disparar</td></tr>
            <tr><td>Terminar turno</td><td>Enter</td></tr>
          </tbody>
        </table>
      </section>

      <section className="panel">
        <h2>Datos y sistema</h2>
        <p className="muted">
          El progreso se guarda en IndexedDB en este dispositivo. El sistema de audio (música, efectos
          y voces) está pendiente de implementación; los ajustes de volumen se habilitarán con el gestor
          de audio de la Fase B.
        </p>
        <div className="result-actions">
          <button
            className="btn danger"
            onClick={() => {
              if (window.confirm('Esto borra pilotos, gacha, progreso y misiones. ¿Continuar?')) {
                resetProgress();
                navigate('home');
              }
            }}
          >
            Reiniciar progreso
          </button>
        </div>
      </section>
    </div>
  );
}
