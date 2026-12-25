import { useEffect, useRef, useState, type PointerEvent as PE, type ReactNode } from 'react';
import Phaser from 'phaser';
import { HdScene } from '../../game/hd-scene';
import { BattleSim } from '../../game/combat/battle';
import { bridge } from '../../game/bridge';
import { hd } from '../../game/hd-art';
import { BOSS, HD_MAPS, HERO_ART, HEROES } from '../../game/data/heroes';
import { OUTFITS, RIDERS } from '../../game/data/outfits';
import { windDirectionLabel } from '../../game/weather/wind';
import { useGame } from '../store';
import { onBattleMessage, onCutIn, type CutIn } from '../bus';
import Stage, { useStage } from './Stage';

type ShotKey = 's1' | 's2' | 'ss';
interface Line { id: number; who: string; team: number; text: string }
const ITEMS = [
  { id: 'ss', img: 'item1', name: 'Tiro especial' }, { id: 'double', img: 'item2', name: 'Doble tiro' }, { id: 'windscreen', img: 'item3', name: 'Reducir viento' },
  { id: 'shield', img: 'item4', name: 'Escudo' }, { id: 'heal', img: 'item5', name: 'Curar' },
];
const LOADOUT = ['double', 'double', 'windscreen', 'windscreen', 'shield', 'heal'];
const TALK = ['¡Buen disparo!', '¡Ataque directo!', '¡Buena partida!', '¡Casi!', '¡Ahí te va!'];

const snap = (sim: BattleSim) => {
  const me = sim.playerMobile(); const active = sim.activeMobile();
  return {
    can: sim.phase === 'aim' && !!active && !active.isBot, phase: sim.phase, turn: sim.turnIndex, time: Math.max(0, sim.turnTime), wind: { ...sim.wind },
    angle: me?.angle ?? 0, power: me?.power ?? 0, charge: me?.charge ?? 0, need: me?.config.shots.ss.ss?.charge ?? 3, items: me?.items ?? [], used: !!me?.itemUsedThisTurn,
    double: sim.shotsRemaining > 1, move: me ? me.moveLeft / me.config.moveRange : 0, winner: sim.winnerTeam, last: me?.prevPower ?? null,
  };
};

/** Botón que repite la acción mientras se mantiene pulsado. */
function Hold({ className, label, disabled, start, stop, children }: { className: string; label: string; disabled?: boolean; start: () => void; stop?: () => void; children?: ReactNode }) {
  const end = useRef(stop); end.current = stop;
  useEffect(() => () => end.current?.(), []);
  return (
    <button type="button" className={className} aria-label={label} disabled={disabled}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); start(); }}
      onPointerUp={() => stop?.()} onPointerCancel={() => stop?.()} onLostPointerCapture={() => stop?.()} onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => { if (e.key === 'Enter') { start(); stop?.(); } }}>{children}</button>
  );
}

export default function Combate() {
  const size = useStage();
  const session = useGame((s) => s.battleSession);
  const { startBattle, navigate, updateSettings, grantBattle, addCoins } = useGame.getState();
  const help = useGame((s) => s.settings.trajectoryHelp);
  const box = useRef<HTMLDivElement>(null);
  const game = useRef<Phaser.Game | null>(null);
  const [hud, setHud] = useState<ReturnType<typeof snap> | null>(null);
  const [shot, setShot] = useState<ShotKey>('s1');
  const [lines, setLines] = useState<Line[]>([]);
  const [paused, setPaused] = useState(false);
  const [cut, setCut] = useState<CutIn | null>(null);
  const talk = useRef(0); const lineId = useRef(0); const repeat = useRef(0); const granted = useRef(false); const shotRef = useRef<ShotKey>('s1');
  shotRef.current = shot;

  const say = (who: string, team: number, text: string) => setLines((l) => [...l.slice(-3), { id: ++lineId.current, who, team, text }]);
  const pick = (k: ShotKey) => { setShot(k); bridge.sim?.setPreviewShot(k); };
  const pause = (v: boolean) => { bridge.paused = v; bridge.sim?.setMoveDir(0); setPaused(v); };

  useEffect(() => {
    const el = box.current; if (!el) return;
    const st = useGame.getState();
    const hero = HEROES.find((h) => h.id === st.heroId) ?? HEROES[0];
    const one = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
    const boss = st.hdMode === 'jefe';
    const rival = boss ? BOSS : one(HEROES.filter((h) => h.id !== hero.id));
    const mapId = boss ? 'volcan' : HD_MAPS.find((m) => m.id === st.hdMap)?.id ?? one(HD_MAPS).id;
    const foe = RIDERS.find((r) => r.id !== st.rider)!;
    const sim = new BattleSim({
      mapId, seed: Math.floor(Math.random() * 1e9), mode: 'solo', friendlyFire: 'none', turnSeconds: 30, fields: false,
      players: [
        { mobileId: hero.id, team: 0, pilotId: null, isBot: false, items: LOADOUT, spawnIndex: 0 },
        { mobileId: rival.id, team: 1, pilotId: null, isBot: true, difficulty: st.battleConfig.difficulty, items: boss ? ['shield'] : LOADOUT, spawnIndex: boss ? 2 : 1 },
      ],
    });
    sim.previewEnabled = st.settings.trajectoryHelp;
    bridge.names = { [sim.mobiles[0].id]: st.playerName.trim() || 'Piloto', [sim.mobiles[1].id]: HERO_ART[rival.id].pilot || foe.name };
    bridge.riders = { [sim.mobiles[0].id]: `${st.rider}_${st.outfit}`, [sim.mobiles[1].id]: `${foe.id}_${one(OUTFITS).id}` };
    bridge.sim = sim; bridge.paused = false; granted.current = false;
    setPaused(false); setShot('s1'); setLines([]); setCut(null);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const dims = () => ({ width: Math.max(320, Math.round(el.clientWidth * dpr)), height: Math.max(180, Math.round(el.clientHeight * dpr)) });
    let dead = false;
    // El texto del lienzo necesita la fuente ya cargada.
    void Promise.race([document.fonts?.load('900 32px Nunito', 'BOOM 62°') ?? Promise.resolve(), new Promise((r) => setTimeout(r, 1500))]).then(() => {
      if (dead) return;
      game.current = new Phaser.Game({ type: Phaser.AUTO, parent: el, ...dims(), backgroundColor: '#4f63c4', scale: { mode: Phaser.Scale.NONE, zoom: 1 / dpr }, scene: [HdScene], antialias: true, loader: { imageLoadType: 'HTMLImageElement' }, input: { mouse: false, touch: false, keyboard: false }, banner: false });
    });
    const ro = new ResizeObserver(() => { const d = dims(); game.current?.scale.resize(d.width, d.height); });
    ro.observe(el);
    return () => { dead = true; ro.disconnect(); game.current?.destroy(true); game.current = null; bridge.sim = null; bridge.scene = null; };
  }, [session]);

  useEffect(() => { const id = window.setInterval(() => { if (bridge.sim) setHud(snap(bridge.sim)); }, 60); return () => window.clearInterval(id); }, [session]);
  useEffect(() => onBattleMessage((t) => { const [who, team, text] = t.split('|'); if (text) say(who, Number(team), text); }), []);
  useEffect(() => { let id = 0; const off = onCutIn((c) => { setCut(c); window.clearTimeout(id); id = window.setTimeout(() => setCut(null), 1400); }); return () => { off(); window.clearTimeout(id); }; }, []);
  useEffect(() => { if (hud && !hud.can && shot === 'ss' && hud.charge < hud.need) pick('s1'); }, [hud?.can]);
  useEffect(() => {
    if (hud?.phase !== 'over' || granted.current) return;
    granted.current = true; grantBattle(hud.winner === 0, bridge.sim?.playerMobile()?.shotsFired ?? 0);
    if (hud.winner === 0 && useGame.getState().hdMode === 'jefe') addCoins(280);
  }, [hud?.phase]);

  const fire = () => { if (bridge.sim?.fire(shotRef.current)) setHud(snap(bridge.sim)); };
  const move = (d: -1 | 0 | 1) => { const s = bridge.sim; if (!s || (d && !hud?.can)) return; if (d) s.setFacing(d); s.setMoveDir(d); };
  const turn = (d: number) => {
    window.clearInterval(repeat.current); if (!d || !hud?.can) return;
    const step = () => { bridge.sim?.adjustAngle(d); }; step();
    const wait = window.setTimeout(() => { repeat.current = window.setInterval(step, 45); }, 300); repeat.current = wait;
  };
  const use = (id: string) => { if (id === 'ss') { if (hud && hud.charge >= hud.need) pick(shot === 'ss' ? 's1' : 'ss'); } else bridge.sim?.useItem(id); };

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest?.('input')) return;
      const s = bridge.sim; const m = s?.activeMobile(); if (!s || !m || m.isBot || s.phase !== 'aim' || bridge.paused) return;
      const go: Record<string, () => void> = {
        ArrowLeft: () => { s.setFacing(-1); s.setMoveDir(-1); }, ArrowRight: () => { s.setFacing(1); s.setMoveDir(1); }, ArrowUp: () => s.adjustAngle(1), ArrowDown: () => s.adjustAngle(-1),
        KeyQ: () => s.setPower(m.power - 2), KeyE: () => s.setPower(m.power + 2), Space: () => { if (!e.repeat) s.fire(shotRef.current); }, KeyS: () => pick(shotRef.current === 's1' ? 's2' : 's1'),
      };
      if (go[e.code]) { e.preventDefault(); go[e.code](); }
    };
    const up = (e: KeyboardEvent) => { if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') bridge.sim?.setMoveDir(0); };
    const blur = () => bridge.sim?.setMoveDir(0);
    window.addEventListener('keydown', down); window.addEventListener('keyup', up); window.addEventListener('blur', blur);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', blur); };
  }, []);

  const setPower = (e: PE<HTMLDivElement>) => {
    if (!hud?.can) return;
    const r = e.currentTarget.getBoundingClientRect();
    const t = size.turned ? (e.clientY - r.top) / r.height : (e.clientX - r.left) / r.width;
    bridge.sim?.setPower(Math.round(Math.max(5, Math.min(100, t * 100)))); if (bridge.sim) setHud(snap(bridge.sim));
  };

  const n = (id: string) => hud?.items.filter((x) => x === id).length ?? 0;
  const over = hud?.phase === 'over';
  const wind = hud?.wind; const level = wind ? wind.strength / 14 : 0;
  const mine = bridge.sim?.playerMobile();

  return (
    <Stage size={size} className={`hd-battle${hud?.can ? ' mine' : ''}`}>
      <div ref={box} className="hd-canvas" />
      {hud && <>
        <div className="hd-chat" aria-live="polite">{lines.map((l) => <p key={l.id} className={l.team === 0 ? 'ally' : 'foe'}><b>{l.who}</b><span>: {l.text}</span></p>)}</div>

        <div className="hd-wind" role="img" aria-label={wind!.strength ? `Viento ${wind!.strength} hacia el ${windDirectionLabel(wind!.dir)}` : 'Sin viento'}>
          <img src={hd('viento')} alt="" />
          {wind!.strength > 0 && <svg viewBox="-12 -12 24 24" style={{ transform: `rotate(${-wind!.dir}deg)` }}><path d="M-10-3.4H1V-8.6L11 0 1 8.6V3.4H-10Z" /></svg>}
          <strong>{wind!.strength}</strong>
          <div className="bars">{[0, 1, 2, 3].map((i) => <i key={i} className={level > i / 4 ? 'on' : ''} />)}</div>
        </div>

        <div className="hd-turn">
          <img src={hd('turno')} alt="" />
          <svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" pathLength="100" strokeDasharray={`${(hud.time / 30) * 100} 100`} className={hud.time <= 8 ? 'low' : ''} /></svg>
          <strong>{Math.max(1, hud.turn)}</strong><small className={hud.can && hud.time <= 8 ? 'low' : ''}>{hud.can ? `${Math.ceil(hud.time)} s` : hud.phase === 'aim' ? 'Rival' : ''}</small>
        </div>

        <div className="hd-top">
          <button type="button" aria-label="Ajustes" onClick={() => pause(true)}><img src={hd('ajustes')} alt="" /></button>
          <button type="button" aria-label="Amigos" onClick={() => say('Sistema', 2, 'El modo en línea aún no está listo')}><img src={hd('amigos')} alt="" /></button>
          <button type="button" aria-label="Enviar frase" onClick={() => mine && say(bridge.names[mine.id], 0, TALK[talk.current++ % TALK.length])}><img src={hd('emoji')} alt="" /></button>
          <button type="button" aria-label="Pausa" onClick={() => pause(true)}><img src={hd('pausa')} alt="" /></button>
        </div>

        <div className="hd-move">
          <Hold className="mv" label="Mover a la izquierda" disabled={!hud.can} start={() => move(-1)} stop={() => move(0)}><img src={hd('izq')} alt="" /></Hold>
          <Hold className="mv" label="Mover a la derecha" disabled={!hud.can} start={() => move(1)} stop={() => move(0)}><img src={hd('der')} alt="" /></Hold>
          <div className="fuel" title="Movimiento restante"><i style={{ width: `${hud.move * 100}%` }} /></div>
        </div>

        <div className="hd-items">
          {ITEMS.map((it) => {
            const ss = it.id === 'ss'; const ready = ss && hud.charge >= hud.need; const count = n(it.id);
            const off = !hud.can || (ss ? !ready : !count || hud.used);
            return <button type="button" key={it.id} title={it.name} aria-label={ss ? `${it.name}, carga ${Math.min(hud.charge, hud.need)} de ${hud.need}` : `${it.name}, quedan ${count}`} disabled={off} aria-pressed={ss ? shot === 'ss' : it.id === 'double' && hud.double} className={ready ? 'ready' : ''} onClick={() => use(it.id)}>
              <img src={hd(it.img)} alt="" /><b>{ss ? (ready ? '¡YA!' : `${hud.charge}/${hud.need}`) : count}</b></button>;
          })}
        </div>

        <div className="hd-power">
          <img src={hd('fuerza')} alt="" />
          <button type="button" className="kind" aria-label={`Disparo ${shot === 's1' ? '1' : shot === 's2' ? '2' : 'especial'}. Tocar para cambiar`} disabled={!hud.can} onClick={() => pick(shot === 's1' ? 's2' : 's1')}>{shot === 'ss' ? 'SS' : shot === 's1' ? '1' : '2'}</button>
          <div className="track" role="slider" tabIndex={0} aria-label="Fuerza" aria-valuemin={5} aria-valuemax={100} aria-valuenow={Math.round(hud.power)}
            onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setPower(e); }} onPointerMove={(e) => { if (e.buttons || e.pointerType === 'touch') setPower(e); }}
            onKeyDown={(e) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d && hud.can) { e.stopPropagation(); bridge.sim?.setPower(Math.max(5, Math.min(100, hud.power + d))); } }}>
            <div className="fill" style={{ clipPath: `inset(0 ${100 - hud.power}% 0 0 round .3em)` }} />{[25, 50, 75].map((x) => <i key={x} style={{ left: `${x}%` }} />)}
            {hud.last !== null && <em style={{ left: `${hud.last}%` }} title="Tu fuerza anterior" />}<span style={{ left: `${hud.power}%` }} />
          </div>
        </div>

        <div className="hd-angle"><img src={hd('angulo')} alt="" /><strong>{Math.round(hud.angle)}°</strong>
          <Hold className="up" label="Subir ángulo" disabled={!hud.can} start={() => turn(1)} stop={() => turn(0)} /><Hold className="dn" label="Bajar ángulo" disabled={!hud.can} start={() => turn(-1)} stop={() => turn(0)} /></div>
        <button type="button" className="hd-fire" aria-label="Disparar" disabled={!hud.can} onClick={fire}><img src={hd('fuego')} alt="" /></button>

        {cut && <div className={`hd-cut ${cut.ally ? 'ally' : 'foe'}`}><img className={cut.pilotId ? 'rider' : ''} src={hd(cut.pilotId ? `piloto_${cut.pilotId}` : `${cut.mobileId}_cuerpo`)} alt="" /><strong>{cut.shotName}</strong></div>}

        {(paused || over) && <div className="hd-veil"><section className="hd-panel" role="dialog" aria-label={over ? 'Resultado' : 'Pausa'}>
          <h2 className={over ? (hud.winner === 0 ? 'win' : 'lose') : ''}>{over ? (hud.winner === 0 ? '¡VICTORIA!' : hud.winner === null ? 'EMPATE' : 'DERROTA') : 'PAUSA'}</h2>
          {over && <p className="gain">+{hud.winner === 0 ? (useGame.getState().hdMode === 'jefe' ? 400 : 120) : 40} de oro</p>}
          {!over && <button type="button" onClick={() => pause(false)}>Continuar</button>}
          {!over && <button type="button" aria-pressed={help} onClick={() => { updateSettings({ trajectoryHelp: !help }); if (bridge.sim) bridge.sim.previewEnabled = !help; }}>Guía de tiro: {help ? 'sí' : 'no'}</button>}
          <button type="button" onClick={() => startBattle()}>{over ? 'Revancha' : 'Reiniciar'}</button>
          {over && <button type="button" onClick={() => navigate('armario')}>Ir al armario</button>}
          <button type="button" onClick={() => navigate('home')}>Salir al inicio</button>
        </section></div>}
      </>}
    </Stage>
  );
}
