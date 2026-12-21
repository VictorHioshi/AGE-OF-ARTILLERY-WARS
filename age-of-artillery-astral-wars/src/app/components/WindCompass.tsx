import type { WindState } from '../../game/types';

interface Props {
  wind: WindState;
  prev: { strength: number; dir: number } | null;
}

export default function WindCompass({ wind, prev }: Props) {
  const gust = wind.gust > 1;
  return (
    <div className={`wind-box${gust ? ' gust' : ''}`}>
      <div className="wind-dial">
        <svg width="96" height="96" viewBox="-50 -50 100 100">
          <circle r="47" fill="rgba(10,7,24,0.7)" stroke="#5c7cfa" strokeWidth="2" />
          <circle r="35" fill="none" stroke="#34345c" strokeWidth="1" strokeDasharray="3 5" />
          <line x1="0" y1="-40" x2="0" y2="-34" stroke="#5c7cfa" strokeWidth="2" />
          <line x1="0" y1="34" x2="0" y2="40" stroke="#5c7cfa" strokeWidth="2" />
          <line x1="-40" y1="0" x2="-34" y2="0" stroke="#5c7cfa" strokeWidth="2" />
          <line x1="34" y1="0" x2="40" y2="0" stroke="#5c7cfa" strokeWidth="2" />
          {wind.strength > 0 && (
            <g transform={`rotate(${-wind.dir})`}>
              <line x1="0" y1="0" x2="26" y2="0" stroke="#9bf6ff" strokeWidth="4" strokeLinecap="round" />
              <polygon points="36,0 22,-8 22,8" fill="#9bf6ff" />
            </g>
          )}
          <circle r="4" fill="#f8f5ec" />
        </svg>
        <div className="wind-number">{wind.strength}</div>
      </div>
      <div className="wind-info">
        <div className="wind-label">
          {wind.strength === 0 ? 'Sin viento' : wind.strength <= 5 ? 'Leve' : wind.strength <= 10 ? 'Moderado' : wind.strength <= 20 ? 'Fuerte' : 'Extremo'}
        </div>
        <div className="wind-dir">{wind.dir}°</div>
        {gust && <div className="gust-badge">Ráfaga anunciada</div>}
        {prev && (
          <div className="wind-prev">
            Anterior: {prev.strength} / {prev.dir}°
          </div>
        )}
      </div>
    </div>
  );
}
