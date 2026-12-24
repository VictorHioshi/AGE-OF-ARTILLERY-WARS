import PilotPortrait from './PilotPortrait';
import { getPilot } from '../../game/data/pilots';
import { windDirectionLabel } from '../../game/weather/wind';

interface Fighter { id: string; name: string; pilotId: string | null; team: number; hp: number; maxHp: number; alive: boolean; shield: number }
interface Props {
  mobiles: Fighter[];
  playerTeam: number;
  activeId: string | null;
  wind: { strength: number; dir: number; gust: number };
  clock: string;
  urgent: boolean;
  state: string;
}

function Plate({ m, active }: { m: Fighter; active: boolean }) {
  const pilot = getPilot(m.pilotId);
  const ratio = Math.max(0, m.hp / m.maxHp);
  return (
    <div className={`plate${active ? ' active' : ''}${m.alive ? '' : ' out'}`}>
      <div className="plate-face"><PilotPortrait pilot={pilot} size={46} face mood={!m.alive ? 'hurt' : ratio < 0.3 ? 'fierce' : 'idle'} /></div>
      <div className="plate-body">
        <div className="plate-name"><strong>{pilot?.name ?? m.name}</strong><span>{Math.round(m.hp)}</span></div>
        <div className={`plate-hp${ratio <= 0.25 ? ' low' : ratio <= 0.55 ? ' mid' : ''}`} role="meter" aria-label={`Vida de ${pilot?.name ?? m.name}`} aria-valuemin={0} aria-valuemax={m.maxHp} aria-valuenow={Math.round(m.hp)}>
          <i className="lag" style={{ width: `${ratio * 100}%` }} /><i style={{ width: `${ratio * 100}%` }} />
          {m.shield > 0 && <b style={{ width: `${Math.min(100, (m.shield / m.maxHp) * 100)}%` }} />}
        </div>
      </div>
    </div>
  );
}

export default function DuelBar({ mobiles, playerTeam, activeId, wind, clock, urgent, state }: Props) {
  const allies = mobiles.filter((m) => m.team === playerTeam);
  const rivals = mobiles.filter((m) => m.team !== playerTeam);
  return (
    <div className="duel-bar">
      <div className="duel-side ally">{allies.map((m) => <Plate key={m.id} m={m} active={m.id === activeId} />)}</div>
      <div className="duel-center">
        <div className={`wind-dial-2${wind.gust > 1 ? ' gust' : ''}`} role="img"
          aria-label={wind.strength === 0 ? 'Sin viento' : `Viento ${wind.strength} hacia el ${windDirectionLabel(wind.dir)}${wind.gust > 1 ? ', con ráfaga' : ''}`}>
          <svg viewBox="-50 -50 100 100" aria-hidden="true">
            <circle r="44" className="dial-rim" />
            {wind.strength > 0 && <g transform={`rotate(${-wind.dir})`}><path className="dial-arrow" d="M49 0 L25 -17 L30 0 L25 17 Z" /></g>}
            <circle r="27" className="dial-core" />
          </svg>
          <strong>{wind.strength}</strong>
        </div>
        <div className={`duel-clock${urgent ? ' urgent' : ''}`}><strong>{clock}</strong><small>{state}</small></div>
      </div>
      <div className="duel-side rival">{rivals.map((m) => <Plate key={m.id} m={m} active={m.id === activeId} />)}</div>
    </div>
  );
}
