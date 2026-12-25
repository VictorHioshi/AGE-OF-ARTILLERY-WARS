import { useGame } from '../store';
import { hd } from '../../game/hd-art';
import { HD_MAPS, HERO_ART, HEROES } from '../../game/data/heroes';
import type { BotDifficulty } from '../../game/types';
import Stage, { useStage } from './Stage';
import HeroView from './HeroView';

const LEVELS: Array<[BotDifficulty, string]> = [['beginner', 'Fácil'], ['normal', 'Normal'], ['hard', 'Difícil']];

export default function Inicio() {
  const size = useStage();
  const s = useGame();
  const hero = HEROES.find((h) => h.id === s.heroId) ?? HEROES[0];
  const boss = s.hdMode === 'jefe';
  const map = boss ? 'volcan' : s.hdMap === 'azar' ? 'cielo' : s.hdMap;
  const pre = map === 'cielo' ? '' : `${map}_`;
  return (
    <Stage size={size} className="hd-home">
      <img className="hd-bg" src={hd(`${pre}cielo`)} alt="" /><img className="hd-bg" src={hd(`${pre}suelo`)} alt="" />
      <header className="hd-head">
        <h1 className="hd-title"><span>AGE OF ARTILLERY</span> <small>ASTRAL WARS</small></h1>
        <span className="hd-gold" aria-label={`Tienes ${s.profile.coins} de oro`}><i />{s.profile.coins}</span>
        <button type="button" className="hd-shop" onClick={() => s.navigate('armario')}><img src={hd(`cara_${s.rider}_${s.outfit}`)} alt="" />Tienda</button>
      </header>
      <div className="hd-picks">
        {HEROES.map((h) => (
          <button type="button" key={h.id} className="hd-pick" aria-pressed={hero.id === h.id} onClick={() => s.setHero(h.id)}>
            <HeroView id={h.id} rider={`${s.rider}_${s.outfit}`} size={0.8} live={hero.id === h.id} walk avatar={hero.id === h.id ? s.avatar : {}} />
            <strong>{h.name}</strong><em>{h.role}</em>
          </button>
        ))}
      </div>
      <p className="hd-about">{hero.lore}{!HERO_ART[hero.id].saddle && ` Lo monta siempre ${HERO_ART[hero.id].pilot}.`}</p>
      <div className="hd-start">
        <div className="hd-opts">
          <div className="hd-seg" role="group" aria-label="Modo">
            <button type="button" aria-pressed={!boss} onClick={() => s.setHd({ hdMode: 'duelo' })}>Duelo</button>
            <button type="button" aria-pressed={boss} onClick={() => s.setHd({ hdMode: 'jefe' })}>Jefe</button>
          </div>
          <div className="hd-seg" role="group" aria-label="Dificultad del rival">
            {LEVELS.map(([id, t]) => <button type="button" key={id} aria-pressed={s.battleConfig.difficulty === id} onClick={() => s.setBattleConfig({ difficulty: id })}>{t}</button>)}
          </div>
          <input aria-label="Tu nombre" value={s.playerName} maxLength={12} onChange={(e) => s.setPlayerName(e.currentTarget.value)} />
        </div>
        <div className="hd-maps" role="group" aria-label="Mapa">
          {boss ? <p className="hd-boss"><img src={hd('cara_coloso')} alt="" /><span><b>Coloso de Lava</b>Apunta al núcleo de su pecho</span></p> : <>
            {HD_MAPS.map((m) => { const p = m.id === 'cielo' ? '' : `${m.id}_`; return (
              <button type="button" key={m.id} aria-pressed={s.hdMap === m.id} onClick={() => s.setHd({ hdMap: m.id })}><img src={hd(`${p}cielo`)} alt="" /><img src={hd(`${p}suelo`)} alt="" /><span>{m.name}</span></button>); })}
            <button type="button" className="any" aria-pressed={s.hdMap === 'azar'} onClick={() => s.setHd({ hdMap: 'azar' })}><b>?</b><span>Al azar</span></button>
          </>}
        </div>
        <button type="button" className="hd-play" onClick={() => s.startBattle()}>JUGAR</button>
      </div>
    </Stage>
  );
}
