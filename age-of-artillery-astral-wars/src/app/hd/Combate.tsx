import { useEffect, useRef, useState, type PointerEvent as PE, type ReactNode } from 'react';
import Phaser from 'phaser';
import { HdScene } from '../../game/hd-scene';
import { BattleSim } from '../../game/combat/battle';
import { bridge } from '../../game/bridge';
import { hd } from '../../game/hd-art';
import { BOSS, HD_MAPS, HERO_ART, HEROES, WEAPON_ICONS } from '../../game/data/heroes';
import { OUTFITS, RIDERS } from '../../game/data/outfits';
import { PIECES, SLOTS, withAvatar, type Avatar } from '../../game/data/avatars';
import { windDirectionLabel, windEffect } from '../../game/weather/wind';
import { effectiveProjectile } from '../../game/combat/projectile-utils';
import { useGame } from '../store';
import { onBattleMessage, onCutIn, type CutIn } from '../bus';
import Stage, { useStage } from './Stage';

type ShotKey = 's1' | 's2' | 'ss';
interface Line { id: number; who: string; team: number; text: string }
const ITEMS = [
  { id: 'double', img: 'it_doble', name: 'Doble tiro' }, { id: 'windscreen', img: 'it_viento', name: 'Reducir viento' },
  { id: 'shield', img: 'it_escudo', name: 'Escudo' }, { id: 'heal', img: 'it_cura', name: 'Curar' },
];
const KEYS: ShotKey[] = ['s1', 's2', 'ss'];
const LOADOUT = ['double', 'double', 'windscreen', 'windscreen', 'shield', 'heal'];
const TALK = ['¡Buen disparo!', '¡Ataque directo!', '¡Buena partida!', '¡Casi!', '¡Ahí te va!'];

const snap = (sim: BattleSim) => {
  const me = sim.playerMobile(); const active = sim.activeMobile();
  return {
    can: sim.phase === 'aim' && !!active && !active.isBot, phase: sim.phase, turn: sim.turnIndex, time: Math.max(0, sim.turnTime), wind: { ...sim.wind },
    angle: me?.angle ?? 0, power: me?.power ?? 0, charge: me?.charge ?? 0, need: me?.config.shots.ss.ss?.charge ?? 3, items: me?.items ?? [], used: !!me?.itemUsedThisTurn,
    double: sim.shotsRemaining > 1, hp: sim.mobiles.map((m) => [Math.max(0, Math.round(m.hp)), m.maxHp, m.charge, m.config.shots.ss.ss?.charge ?? 3]), winner: sim.winnerTeam, last: me?.prevPower ?? null,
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
  const [airHelp, setAirHelp] = useState(false);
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
    // El rival luce piezas al azar, sin mejoras; las tuyas sí cuentan.
    const deco: Avatar = {};
    if (!boss) for (const { id } of SLOTS) if (Math.random() < 0.55) deco[id] = one(PIECES.filter((p) => p.slot === id)).id;
    bridge.avatars = { [sim.mobiles[0].id]: st.avatar, [sim.mobiles[1].id]: deco };
    const mine = sim.mobiles[0]; mine.config = withAvatar(mine.config, st.avatar); mine.hp = mine.maxHp = mine.config.hp; mine.moveLeft = mine.config.moveRange;
    bridge.sim = sim; bridge.paused = false; granted.current = false;
    setPaused(false); setAirHelp(false); setShot('s1'); setLines([]); setCut(null);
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
  const use = (id: string) => { bridge.sim?.useItem(id); };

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

  // Arrastrar en cualquier parte del campo mueve el tirador, sin taparlo con el dedo.
  const grab = useRef<{ x: number; y: number; hx: number; hy: number } | null>(null);
  const local = (e: PE) => (size.turned ? { x: e.clientY, y: size.h - e.clientX } : { x: e.clientX, y: e.clientY });
  const field = () => game.current?.scene.getScene('hd') as HdScene | null;
  const pull = (e: PE<HTMLDivElement>) => {
    const f = field(); const g = grab.current; if (!f || !g || !hud?.can || paused) return;
    const p = local(e); const k = f.worldPerPixel() * Math.min(window.devicePixelRatio || 1, 2);
    if (Math.hypot(p.x - g.x, p.y - g.y) < 3) return;
    f.aimTo(g.hx + (p.x - g.x) * k, g.hy + (p.y - g.y) * k); if (bridge.sim) setHud(snap(bridge.sim));
  };

  const setPower = (e: PE<HTMLDivElement>) => {
    if (!hud?.can) return;
    const r = e.currentTarget.getBoundingClientRect();
    const t = size.turned ? (e.clientY - r.top) / r.height : (e.clientX - r.left) / r.width;
    bridge.sim?.setPower(Math.round(Math.max(5, Math.min(100, t * 100)))); if (bridge.sim) setHud(snap(bridge.sim));
  };

  // Regla de ángulo: arrastrar hacia arriba sube un grado cada pocos píxeles.
  const ruler = useRef<{ y: number; a: number } | null>(null);
  const slide = (e: PE<HTMLDivElement>) => { if (ruler.current && hud?.can && bridge.sim) { bridge.sim.setAngle(Math.round(ruler.current.a + (ruler.current.y - local(e).y) / 4)); setHud(snap(bridge.sim)); } };

  const n = (id: string) => hud?.items.filter((x) => x === id).length ?? 0;
  const over = hud?.phase === 'over';
  const wind = hud?.wind;
  const [me, foe] = bridge.sim?.mobiles ?? [];
  const face = (m: typeof me) => hd(`cara_${HERO_ART[m.config.id].saddle ? bridge.riders[m.id] : m.config.id}`);
  const icons = me ? WEAPON_ICONS[me.config.id] : null;
  const air = (v: boolean) => { setAirHelp(v); pause(v); };
  const side = wind && me ? windEffect(wind, me.facing, hud!.angle, hud!.power, effectiveProjectile(me, me.config.shots[shot]).windSensitivity) : null;
  const ready = !!hud && hud.charge >= hud.need;

  return (
    <Stage size={size} className={`hd-battle${hud?.can ? ' mine' : ''}`}>
      <div ref={box} className="hd-canvas"
        onPointerDown={(e) => { const h = field()?.handlePoint(); if (!h || !hud?.can) return; e.currentTarget.setPointerCapture(e.pointerId); grab.current = { ...local(e), hx: h.x, hy: h.y }; }}
        onPointerMove={pull} onPointerUp={() => { grab.current = null; }} onPointerCancel={() => { grab.current = null; }} />
      {hud && me && foe && icons && <>
        {([me, foe] as const).map((m, i) => { const [hp, max, charge, need] = hud.hp[i]; return (
          <div key={m.id} className={`gb-card ${i ? 'foe' : 'ally'}`}>
            <img src={face(m)} alt="" />
            <div><b>{bridge.names[m.id]}</b><span className="life"><i style={{ width: `${(hp / max) * 100}%` }} /><em>{hp}</em></span>
              <span className="ss" aria-label={`Especial ${Math.min(charge, need)} de ${need}`}>S{Array.from({ length: need }, (_, k) => <i key={k} className={charge > k ? 'on' : ''} />)}</span></div>
          </div>); })}

        <button type="button" className="gb-wind" onClick={() => air(true)} aria-label={`${wind!.strength ? `Viento ${wind!.strength} hacia el ${windDirectionLabel(wind!.dir)}, ${side!.word}` : 'Sin viento'}. Cómo funciona`}>
          <small>TURNO {Math.max(1, hud.turn)}</small>
          <svg viewBox="-50 -50 100 100">
            <defs><radialGradient id="gbw" cy=".32"><stop offset="0" stopColor="#4a63c8" /><stop offset=".62" stopColor="#18225c" /><stop offset="1" stopColor="#0b1036" /></radialGradient></defs>
            <circle r="37" fill="url(#gbw)" stroke="#e9c46a" strokeWidth="4" /><circle r="32" fill="none" stroke="#fff" strokeOpacity=".22" strokeWidth="1.5" />
            {wind!.strength > 0 && <g transform={`rotate(${-wind!.dir})`}><path d="M31-12 49 0 31 12 35 0Z" fill="#ff8a1f" stroke="#2a0e02" strokeWidth="2.5" strokeLinejoin="round" /></g>}
          </svg>
          <strong>{wind!.strength}</strong>
          <span className={hud.can && hud.time <= 8 ? 'low' : ''}>{hud.can ? `${Math.ceil(hud.time)} s` : hud.phase === 'aim' ? 'Rival' : '···'}</span>
          <em className={side!.tone}>{side!.word}</em>
        </button>

        <div className="hd-chat" aria-live="polite">{lines.map((l) => <p key={l.id} className={l.team === 0 ? 'ally' : 'foe'}><b>{l.who}</b><span>: {l.text}</span></p>)}</div>

        <div className="gb-side">
          <button type="button" className="gb-mini" aria-label="Pausa y ajustes" onClick={() => pause(true)}><svg viewBox="0 0 24 24"><path d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z" /></svg></button>
          <button type="button" className="gb-mini" aria-label="Enviar frase" onClick={() => say(bridge.names[me.id], 0, TALK[talk.current++ % TALK.length])}><svg viewBox="0 0 24 24"><path d="M4 5h16v11h-8l-5 4v-4H4zM8 9.5v2h2v-2zm3 0v2h2v-2zm3 0v2h2v-2z" fillRule="evenodd" /></svg></button>
        </div>

        <div className="gb-angle">
          <Hold className="gb-mini" label="Subir ángulo" disabled={!hud.can} start={() => turn(1)} stop={() => turn(0)}><svg viewBox="0 0 24 24"><path d="M12 6l8 11H4z" /></svg></Hold>
          <div className="rule" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); ruler.current = { y: local(e).y, a: hud.angle }; }} onPointerMove={slide} onPointerUp={() => { ruler.current = null; }} onPointerCancel={() => { ruler.current = null; }}>
            <span style={{ bottom: `${((hud.angle - me.config.angleMin) / (me.config.angleMax - me.config.angleMin)) * 100}%` }} />
          </div>
          <Hold className="gb-mini" label="Bajar ángulo" disabled={!hud.can} start={() => turn(-1)} stop={() => turn(0)}><svg viewBox="0 0 24 24"><path d="M12 18L4 7h16z" /></svg></Hold>
        </div>

        <div className="gb-foot">
          <div className="gb-power"><b>{Math.round(hud.power)}</b>
            <div className="track" role="slider" tabIndex={0} aria-label="Fuerza" aria-valuemin={5} aria-valuemax={100} aria-valuenow={Math.round(hud.power)}
              onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setPower(e); }} onPointerMove={(e) => { if (e.buttons || e.pointerType === 'touch') setPower(e); }}
              onKeyDown={(e) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d && hud.can) { e.stopPropagation(); bridge.sim?.setPower(Math.max(5, Math.min(100, hud.power + d))); } }}>
              <div className="bar"><div className="fill" style={{ clipPath: `inset(0 ${100 - hud.power}% 0 0)` }} />{[25, 50, 75].map((x) => <i key={x} style={{ left: `${x}%` }} />)}</div>
              {hud.last !== null && <em style={{ left: `${hud.last}%` }} title="Tu fuerza anterior" />}<span style={{ left: `${hud.power}%` }} />
            </div>
          </div>
          <div className="gb-row">
            <div className="gb-moves"><Hold className="gb-move" label="Mover a la izquierda" disabled={!hud.can} start={() => move(-1)} stop={() => move(0)}><svg viewBox="0 0 24 24"><path d="M16 5v14L6 12z" /></svg></Hold>
            <Hold className="gb-move" label="Mover a la derecha" disabled={!hud.can} start={() => move(1)} stop={() => move(0)}><svg viewBox="0 0 24 24"><path d="M8 5v14l10-7z" /></svg></Hold></div>
            <div className="gb-group">
            {ITEMS.map((it) => { const count = n(it.id); return (
              <button type="button" key={it.id} className="gb-tile" title={it.name} aria-label={`${it.name}, quedan ${count}`} disabled={!hud.can || !count || hud.used} aria-pressed={it.id === 'double' && hud.double} onClick={() => use(it.id)}><img src={hd(it.img)} alt="" /><b>{count}</b></button>); })}
            </div>
            <button type="button" className={`gb-fire${ready ? ' ready' : ''}`} aria-label="Disparar" disabled={!hud.can} onClick={fire}>
              <svg viewBox="0 0 48 48"><path d="M24 6c6 5 8.500 11 8.500 18v8h-17v-8C15.500 17 18 11 24 6z" fill="#ffe7a8" /><path d="M24 6c6 5 8.500 11 8.500 18v8H24z" fill="#f2b23a" /><path d="M14.500 33.500h19v6h-19z" fill="#8a4a12" /><path d="M15.500 26.500h17v3h-17z" fill="#c4761a" /></svg><span>FIRE</span></button>
            <div className="gb-group arms">
            {KEYS.map((k, i) => <button type="button" key={k} className={`gb-tile arm${k === 'ss' && ready ? ' ready' : ''}`} title={me.config.shots[k].name} aria-label={`${me.config.shots[k].name}${k === 'ss' ? `, carga ${Math.min(hud.charge, hud.need)} de ${hud.need}` : ''}`} aria-pressed={shot === k} disabled={!hud.can || (k === 'ss' && !ready)} onClick={() => pick(k)}><img src={hd(icons[i])} alt="" /><b>{k === 'ss' ? 'SS' : i + 1}</b></button>)}
            </div>
          </div>
        </div>

        {cut && <div className={`hd-cut ${cut.ally ? 'ally' : 'foe'}`}><img className={cut.pilotId ? 'rider' : ''} src={hd(cut.pilotId ? `piloto_${cut.pilotId}` : `${cut.mobileId}_cuerpo`)} alt="" /><strong>{cut.shotName}</strong></div>}

        {airHelp && !over && <div className="hd-veil"><section className="hd-panel wide" role="dialog" aria-label="Cómo funciona el viento">
          <h2>EL VIENTO</h2>
          <p className="now">Ahora: <b className={side!.tone}>{wind!.strength} · {side!.word}</b>. {side!.tip}</p>
          <ul>
            <li><b>La flecha</b> señala hacia dónde empuja y <b>el número</b> cuánto. Cambia en cada turno.</li>
            <li><b>A favor</b> (hacia el rival): llega más lejos, baja la fuerza. <b>En contra</b>: se queda corto, súbela.</li>
            <li><b>Hacia arriba</b> flota y alarga el tiro. <b>Hacia abajo</b> lo hace caer antes.</li>
            <li><b>Los tiros altos</b> pasan más tiempo en el aire: el viento los mueve más. Con viento fuerte, tira más bajo.</li>
            <li><b>La línea de puntos no cuenta el viento</b>: marca dónde caería con viento 0. Por cada punto de viento de lado, corrige cerca de 1 de fuerza a 50°, 1 y medio a 60° y 2 y medio a 70°.</li>
          </ul>
          <button type="button" onClick={() => air(false)}>Entendido</button>
        </section></div>}
        {((paused && !airHelp) || over) && <div className="hd-veil"><section className="hd-panel" role="dialog" aria-label={over ? 'Resultado' : 'Pausa'}>
          <h2 className={over ? (hud.winner === 0 ? 'win' : 'lose') : ''}>{over ? (hud.winner === 0 ? '¡VICTORIA!' : hud.winner === null ? 'EMPATE' : 'DERROTA') : 'PAUSA'}</h2>
          {over && <p className="gain">+{hud.winner === 0 ? (useGame.getState().hdMode === 'jefe' ? 400 : 120) : 40} de oro</p>}
          {!over && <button type="button" onClick={() => pause(false)}>Continuar</button>}
          {!over && <button type="button" aria-pressed={help} onClick={() => { updateSettings({ trajectoryHelp: !help }); if (bridge.sim) bridge.sim.previewEnabled = !help; }}>Guía de tiro: {help ? 'sí' : 'no'}</button>}
          <button type="button" onClick={() => startBattle()}>{over ? 'Revancha' : 'Reiniciar'}</button>
          {over && <button type="button" onClick={() => navigate('armario')}>Ir a la tienda</button>}
          <button type="button" onClick={() => navigate('home')}>Salir al inicio</button>
        </section></div>}
      </>}
    </Stage>
  );
}
