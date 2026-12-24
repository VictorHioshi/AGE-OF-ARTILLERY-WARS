import { useGame } from '../store';
import { hd } from '../../game/hd-art';
import { HEROES } from '../../game/data/heroes';
import type { BotDifficulty } from '../../game/types';
import Stage, { useStage } from './Stage';

const LEVELS: Array<[BotDifficulty, string]> = [['beginner', 'Fácil'], ['normal', 'Normal'], ['hard', 'Difícil']];

export default function Inicio() {
  const size = useStage();
  const s = useGame();
  return (
    <Stage size={size} className="hd-home">
      <img className="hd-bg" src={hd('cielo')} alt="" /><img className="hd-bg" src={hd('suelo')} alt="" />
      <h1 className="hd-title"><span>AGE OF ARTILLERY</span><small>ASTRAL WARS</small></h1>
      <div className="hd-picks">
        {HEROES.map((h) => (
          <button type="button" key={h.id} className={`hd-pick ${h.id}`} aria-pressed={s.heroId === h.id} onClick={() => s.setHero(h.id)}>
            <span className="hd-pick-art"><img src={hd(`${h.id}_canon`)} className="gun" alt="" /><img src={hd(`${h.id}_cuerpo`)} alt="" /></span>
            <strong>{h.name}</strong><em>{h.role}</em>
          </button>
        ))}
      </div>
      <div className="hd-start">
        <label>Tu nombre<input value={s.playerName} maxLength={12} onChange={(e) => s.setPlayerName(e.currentTarget.value)} /></label>
        <div className="hd-levels" role="group" aria-label="Dificultad del rival">
          {LEVELS.map(([id, t]) => <button type="button" key={id} aria-pressed={s.battleConfig.difficulty === id} onClick={() => s.setBattleConfig({ difficulty: id })}>{t}</button>)}
        </div>
        <button type="button" className="hd-play" onClick={() => s.startBattle()}>JUGAR</button>
      </div>
    </Stage>
  );
}
