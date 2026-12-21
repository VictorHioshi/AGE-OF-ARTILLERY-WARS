import { useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import Phaser from 'phaser';
import { BattleScene } from '../../game/scene';
import { BattleSim } from '../../game/combat/battle';
import { dragShotAim, touchAimAt, type ShotAim } from '../../game/combat/aim-input';
import { bridge, setBridgeZoom } from '../../game/bridge';
import { onBattleMessage } from '../bus';
import { getLesson } from '../../game/data/lessons';
import { MOBILES } from '../../game/data/mobiles';
import { PILOTS } from '../../game/data/pilots';
import { getItem } from '../../game/data/items';
import { FIELD_INFO } from '../../game/weather/field';
import { formatShift, landingShift, PRACTICE_WIND_LEVELS } from '../../game/combat/aim-grid';
import { shotRank } from '../../game/combat/shot-rank';
import { windDirectionLabel } from '../../game/weather/wind';
import { LESSONS } from '../../game/data/lessons';
import type { LessonConfig, PilotConfig } from '../../game/types';
import { battleLoadoutItems, useGame } from '../store';
import WindCompass from '../components/WindCompass';
import PilotPortrait from '../components/PilotPortrait';

type ShotKey = 's1' | 's2' | 'ss';
const TOUCH_LAYOUT = '(max-width: 650px), (max-height: 550px) and (max-width: 1050px)';

interface HudSnapshot {
  phase: string;
  mode: string;
  turnTime: number;
  turnIndex: number;
  wind: { strength: number; dir: number; gust: number };
  prevWind: { strength: number; dir: number } | null;
  queue: Array<{ id: string; name: string; team: number; nextAt: number; isBot: boolean }>;
  activeName: string;
  activeIsBot: boolean;
  activeId: string | null;
  angle: number;
  power: number;
  prevAngle: number | null;
  prevPower: number | null;
  charge: number;
  ssNeed: number;
  shotsRemaining: number;
  hp: number;
  maxHp: number;
  shield: number;
  statuses: string;
  items: string[];
  shotsFired: number;
  playerTeam: number;
  teamMobiles: Array<{ id: string; name: string; team: number; hp: number; maxHp: number; alive: boolean; shield: number }>;
  lessonShots: number;
  lessonResult: 'success' | 'fail' | null;
  lessonMaxShots: number;
  winnerTeam: number | null;
  projectiles: number;
  canAct: boolean;
  field: {name:string; description:string} | null;
  shotBonus: {label:string; percent:number} | null;
}

function buildSnapshot(sim: BattleSim): HudSnapshot {
  const active = sim.activeMobile();
  const player = sim.playerMobile();
  const lesson = sim.lesson;
  const ss = player?.config.shots.ss;
  return {
    phase: sim.phase,
    mode: sim.mode,
    turnTime: sim.turnTime,
    turnIndex: sim.turnIndex,
    wind: { strength: sim.wind.strength, dir: sim.wind.dir, gust: sim.wind.gust },
    prevWind: sim.prevWind ? { strength: sim.prevWind.strength, dir: sim.prevWind.dir } : null,
    queue: sim.turnQueue(),
    activeName: active?.config.name ?? '',
    activeIsBot: !!active?.isBot,
    activeId: sim.activeId,
    angle: player?.angle ?? 0,
    power: player?.power ?? 0,
    prevAngle: player?.prevAngle ?? null,
    prevPower: player?.prevPower ?? null,
    charge: player?.charge ?? 0,
    ssNeed: ss?.ss?.charge ?? 3,
    shotsRemaining: sim.shotsRemaining,
    hp: player?.hp ?? 0,
    maxHp: player?.maxHp ?? 0,
    shield: player?.shield ?? 0,
    statuses: player ? sim.statusLabel(player) : '',
    items: player?.items ?? [],
    shotsFired: player?.shotsFired ?? 0,
    playerTeam: player?.team ?? 0,
    teamMobiles: sim.mobiles
      .filter((m) => !m.isDummy)
      .map((m) => ({
        id: m.id, name: m.config.name, team: m.team,
        hp: m.hp, maxHp: m.maxHp, alive: m.alive, shield: m.shield,
      })),
    lessonShots: sim.lessonShots,
    lessonResult: sim.lessonResult,
    lessonMaxShots: lesson?.goal.maxShots ?? 0,
    winnerTeam: sim.winnerTeam,
    projectiles: sim.projectiles.length,
    canAct: sim.phase === 'aim' && !!active && !active.isBot,
    field: sim.field ? FIELD_INFO[sim.field.kind] : null,
    shotBonus:sim.lastPlayerBonus,
  };
}

function goalText(lesson: LessonConfig): string {
  const g = lesson.goal;
  switch (g.type) {
    case 'hitTarget': return 'Daña al objetivo.';
    case 'hitZone': return 'Haz impactar dentro de la zona marcada.';
    case 'minDistance': return `Logra un disparo de al menos ${g.minPx} px.`;
    case 'angleBand': return `Dispara entre ${g.band[0]}° y ${g.band[1]}° y acierta.`;
    case 'carve': return `Destruye al menos ${g.minCells} celdas de terreno.`;
    case 'fallTarget': return 'Haz que el objetivo caiga del mapa.';
    case 'itemAndHit': return `Usa ${getItem(g.itemId).name} y acierta.`;
    case 'protectAlly': return 'Daña al objetivo sin herir a tu aliado.';
    default: return '';
  }
}

export default function BattleScreen() {
  const session = useGame((s) => s.battleSession);
  const navigate = useGame((s) => s.navigate);
  const startBattle = useGame((s) => s.startBattle);
  const grantBattle = useGame((s) => s.grantBattle);
  const completeLesson = useGame((s) => s.completeLesson);
  const closeLesson = useGame((s) => s.closeLesson);
  const activeLessonId = useGame((s) => s.activeLessonId);
  const matchConfig = useGame((s) => s.battleConfig);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const fullScreenRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const grantedRef = useRef(false);
  const selectedShotRef = useRef<ShotKey>('s1');
  const firePointer = useRef<number | null>(null);
  const instantFire = useRef(false);
  const movePointer = useRef<number | null>(null);
  const aimPointer = useRef<number | null>(null);
  const aimBaseline = useRef<(ShotAim & {x: number; y: number; worldPerPixel: number; mobileId: string; turn: number; dragging: boolean}) | null>(null);
  const keyboardCharge = useRef(false);
  const [selectedShot, setSelectedShot] = useState<ShotKey>('s1');
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [messages, setMessages] = useState<string[]>([]);
  const [zoom, setZoomState] = useState(1);
  const [controlsOpen, setControlsOpen] = useState(false);
  const [fullScreen, setFullScreen] = useState(false);
  const [fullScreenError, setFullScreenError] = useState(false);
  const [followCamera, setFollowCamera] = useState(false);
  const [grid, setGrid] = useState(true);
  const [compare, setCompare] = useState(false);
  const [assistError, setAssistError] = useState(false);
  const [calibration, setCalibration] = useState<{title:string;rows:Array<{strength:number;shift:number|null}>} | null>(null);
  const toggleGrid = () => { bridge.aimGrid = !bridge.aimGrid; setGrid(bridge.aimGrid); };
  const toggleCompare = () => { bridge.compareWind = !bridge.compareWind; setCompare(bridge.compareWind); };

  useEffect(() => {
    const sync = () => setFullScreen(document.fullscreenElement === fullScreenRef.current);
    document.addEventListener('fullscreenchange',sync);
    return () => document.removeEventListener('fullscreenchange',sync);
  },[]);

  const toggleFullScreen = async () => {
    setFullScreenError(false);
    try {
      if (document.fullscreenElement === fullScreenRef.current) await document.exitFullscreen();
      else if (fullScreenRef.current?.requestFullscreen) await fullScreenRef.current.requestFullscreen();
      else setFullScreenError(true);
    } catch {
      setFullScreenError(true);
    }
  };

  const toggleFollow = () => {
    bridge.followCamera = !bridge.followCamera;
    setFollowCamera(bridge.followCamera);
  };

  useEffect(() => {
    selectedShotRef.current = selectedShot;
  }, [selectedShot]);

  useEffect(() => {
    const unsub = onBattleMessage((text) => {
      setMessages((prev) => [...prev.slice(-2), text]);
    });
    return unsub;
  }, []);

  useEffect(() => {
    grantedRef.current = false;
    firePointer.current = null;
    movePointer.current = null;
    aimPointer.current = null;
    aimBaseline.current = null;
    bridge.touchAim = false;
    bridge.followCamera = false;
    bridge.compareWind = false;
    bridge.windShift = null;
    setCompare(false);
    setAssistError(false);
    setCalibration(null);
    setFollowCamera(false);
    keyboardCharge.current = false;
    setSelectedShot('s1');
    bridge.previewWeapon = 's1';
    setControlsOpen(false);
  }, [session]);

  // Crea la simulación y el juego de Phaser. La escena es la única que llama sim.step().
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const st = useGame.getState();
    const cfg = st.battleConfig;
    const lesson = st.activeLessonId ? getLesson(st.activeLessonId) : null;
    const items = battleLoadoutItems(st.loadout);
    const conditions = {
      fixedWind:cfg.windMode === 'zero' ? {strength:0,dir:0,gust:1} : undefined,
      fields:cfg.fieldEffects,
    };
    const seed = Math.floor(Math.random() * 1e9);
    let sim: BattleSim;

    if (lesson) {
      sim = new BattleSim({
        mapId: 'sakura',
        seed: 1000 + lesson.index,
        mode: 'lesson',
        friendlyFire: 'half',
        turnSeconds: 120,
        lesson,
        fixedWind: { ...lesson.wind, gust: 1 },
        players: [{
          mobileId: lesson.mobileId,
          team: 0,
          pilotId: st.selectedPilotId,
          isBot: false,
          items: [...items, ...(lesson.items ?? [])],
          spawnIndex: 0,
        }],
      });
    } else {
      const botPool = MOBILES.map((m) => m.id).filter((id) => id !== st.selectedMobileId);
      const bot = (team: number, spawnIndex: number) => ({
        mobileId: botPool[Math.floor(Math.random() * botPool.length)],
        team,
        pilotId: PILOTS[Math.floor(Math.random() * PILOTS.length)].id,
        isBot: true,
        difficulty: cfg.difficulty,
        items: ['heal', 'heal', 'shield', 'double', 'windscreen'],
        spawnIndex,
      });
      const player = {
        mobileId: st.selectedMobileId,
        team: 0,
        pilotId: st.selectedPilotId,
        isBot: false,
        items,
        spawnIndex: 0,
      };
      if (cfg.mode === 'training') {
        sim = new BattleSim({
          ...conditions, mapId: cfg.mapId, seed, mode: 'training', friendlyFire: 'none',
          turnSeconds: 3600, players: [player],
        });
      } else if (cfg.mode === '2v2') {
        sim = new BattleSim({
          ...conditions, mapId: cfg.mapId, seed, mode: 'team', friendlyFire: 'half',
          turnSeconds: 30,
          players: [player, bot(0, 1), bot(1, 2), bot(1, 3)],
        });
      } else {
        sim = new BattleSim({
          ...conditions, mapId: cfg.mapId, seed, mode: 'solo', friendlyFire: 'none',
          turnSeconds: 30, players: [player, bot(1, 1)],
        });
      }
    }
    bridge.realPracticeGuide = sim.mode === 'training' && cfg.guideWithWind;
    sim.previewEnabled = (st.settings.trajectoryHelp || bridge.realPracticeGuide) && (sim.mode === 'training' || sim.mode === 'lesson');
    bridge.sim = sim;
    const phoneLayout = window.matchMedia(TOUCH_LAYOUT);
    const syncGuide = () => { bridge.mobileShotGuide = phoneLayout.matches; };
    syncGuide();
    phoneLayout.addEventListener('change',syncGuide);
    const viewSize = () => {
      const rect = container.getBoundingClientRect();
      const ratio = rect.width / Math.max(1, rect.height);
      if (!phoneLayout.matches) return { width: 1920, height: 1080 };
      if (ratio > 16/9) return { width: 1920, height: Math.max(410, Math.round(1920 / ratio)) };
      return { width: Math.min(1920, Math.max(960, Math.round(1080 * ratio))), height: 1080 };
    };
    const initialZoom = 1;
    bridge.zoom = initialZoom;
    setZoomState(initialZoom);

    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: container,
      ...viewSize(),
      backgroundColor: '#0a0718',
      scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
      scene: [BattleScene],
      render: { antialias: true },
    });
    gameRef.current = game;
    const resize = new ResizeObserver(() => {
      const next = viewSize();
      if (game.scale.gameSize.width !== next.width || game.scale.gameSize.height !== next.height) {
        game.scale.setGameSize(next.width,next.height);
      } else {
        game.scale.refresh();
      }
    });
    resize.observe(container);

    return () => {
      resize.disconnect();
      phoneLayout.removeEventListener('change',syncGuide);
      bridge.mobileShotGuide = false;
      bridge.realPracticeGuide = false;
      game.destroy(true);
      bridge.sim = null;
      bridge.scene = null;
      bridge.touchAim = false;
      gameRef.current = null;
      setHud(null);
    };
    // La sesión cambia para forzar una partida nueva.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session]);

  // Sondeo del estado para el HUD (la simulación corre a paso fijo en la escena).
  useEffect(() => {
    const id = window.setInterval(() => {
      const sim = bridge.sim;
      if (sim) setHud(buildSnapshot(sim));
    }, 60);
    return () => window.clearInterval(id);
  }, [session]);

  // Controles de teclado.
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement | null)?.closest?.('button,input,select,textarea,[contenteditable]')) return;
      const sim = bridge.sim;
      if (!sim) return;
      const active = sim.activeMobile();
      const canAct = sim.phase === 'aim' && !!active && !active.isBot;
      switch (e.code) {
        case 'ArrowLeft': if (canAct) sim.setMoveDir(-1); e.preventDefault(); break;
        case 'ArrowRight': if (canAct) sim.setMoveDir(1); e.preventDefault(); break;
        case 'KeyA': if (canAct) sim.setMoveDir(-1); break;
        case 'KeyD': if (canAct) sim.setMoveDir(1); break;
        case 'ArrowUp': case 'KeyW': if (canAct) sim.adjustAngle(1); e.preventDefault(); break;
        case 'ArrowDown': case 'KeyS': if (canAct) sim.adjustAngle(-1); e.preventDefault(); break;
        case 'KeyQ': if (canAct && active) sim.setPower(active.power - 5); break;
        case 'KeyE': if (canAct && active) sim.setPower(active.power + 5); break;
        case 'KeyF': if (canAct && !e.repeat) sim.setFacing(); break;
        case 'Digit1': setSelectedShot('s1'); sim.setPreviewShot('s1'); break;
        case 'Digit2': setSelectedShot('s2'); sim.setPreviewShot('s2'); break;
        case 'Digit3': setSelectedShot('ss'); sim.setPreviewShot('ss'); break;
        case 'Space':
          if (!e.repeat && canAct && firePointer.current === null) {
            if (sim.assistedPracticeAim) sim.fire(selectedShotRef.current);
            else keyboardCharge.current = sim.beginCharge();
          }
          e.preventDefault(); break;
        case 'Enter': if (canAct) sim.manualEndTurn(); e.preventDefault(); break;
        default: break;
      }
    };
    const up = (e: KeyboardEvent) => {
      const sim = bridge.sim;
      if (!sim) return;
      if (['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(e.code)) sim.setMoveDir(0);
      if (e.code === 'Space' && keyboardCharge.current) {
        keyboardCharge.current = false;
        sim.release(selectedShotRef.current);
        e.preventDefault();
      }
    };
    const cancelInputs = () => {
      keyboardCharge.current = false;
      firePointer.current = null;
      movePointer.current = null;
      aimPointer.current = null;
      const initial = aimBaseline.current;
      const sim = bridge.sim;
      if (bridge.mobileShotGuide && initial && sim?.phase === 'aim' &&
          initial.turn === sim.turnIndex && initial.mobileId === sim.activeId) {
        sim.setFacing(initial.facing);
        sim.setAngle(initial.angle);
        sim.setPower(initial.power);
      }
      aimBaseline.current = null;
      bridge.touchAim = false;
      bridge.sim?.cancelCharge();
      bridge.sim?.setMoveDir(0);
    };
    const onVisibility = () => { if (document.hidden) cancelInputs(); };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', cancelInputs);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      cancelInputs();
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', cancelInputs);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [session]);

  // Recompensas y progreso (una sola vez por sesión).
  useEffect(() => {
    if (grantedRef.current || !bridge.sim) return;
    const sim = bridge.sim;
    if (sim.mode === 'lesson' && sim.lessonResult) {
      grantedRef.current = true;
      completeLesson((sim.lesson as LessonConfig).id, sim.lessonResult === 'success');
    } else if ((sim.mode === 'solo' || sim.mode === 'team') && sim.phase === 'over') {
      grantedRef.current = true;
      const player = sim.playerMobile();
      const win = sim.winnerTeam !== null && player !== null && sim.winnerTeam === player.team;
      grantBattle(win, player?.shotsFired ?? 0);
    }
  }, [hud?.phase, hud?.lessonResult, completeLesson, grantBattle]);

  const lesson = activeLessonId ? getLesson(activeLessonId) : null;
  const sim = bridge.sim;
  const pilot: PilotConfig | null = sim?.playerMobile()?.pilotId
    ? PILOTS.find((p) => p.id === sim.playerMobile()?.pilotId) ?? null
    : null;

  const applyZoom = (z: number) => {
    setZoomState(z);
    setBridgeZoom(z);
  };

  const selectShot = (key: ShotKey) => {
    setAssistError(false);
    setSelectedShot(key);
    bridge.previewWeapon = key;
    bridge.sim?.setPreviewShot(key);
  };

  const aimAtPointer = (e: ReactPointerEvent<HTMLDivElement>) => {
    const player = sim?.activeMobile();
    const scene = bridge.scene;
    const canvas = gameRef.current?.canvas;
    if (!player || !player.alive || player.isBot || !sim || sim.phase !== 'aim' || !scene || !canvas ||
        firePointer.current !== null || keyboardCharge.current) return;
    const baseline = aimBaseline.current;
    if (bridge.mobileShotGuide) {
      if (!baseline || baseline.mobileId !== player.id || baseline.turn !== sim.turnIndex) return;
      const delta = {x:e.clientX-baseline.x,y:e.clientY-baseline.y};
      baseline.dragging ||= Math.hypot(delta.x,delta.y) >= 5;
      if (!baseline.dragging) return;
      const next = dragShotAim(baseline,{
        x: delta.x * baseline.worldPerPixel,
        y: delta.y * baseline.worldPerPixel,
      },player.config,player.facing);
      if (next.facing !== player.facing || next.angle !== player.angle || next.power !== player.power) {
        sim.clearPracticeAim();
        setAssistError(false);
        sim.setFacing(next.facing);
        sim.setAngle(next.angle);
        sim.setPower(next.power);
        setHud(buildSnapshot(sim));
      }
      return;
    }
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const x = (e.clientX-rect.left)/rect.width;
    const y = (e.clientY-rect.top)/rect.height;
    if (x < 0 || x > 1 || y < 0 || y > 1) return;
    const aim = touchAimAt(player,scene.aimWorldAt(x,y));
    if (!aim) return;
    sim.setFacing(aim.facing);
    sim.setAngle(aim.angle);
    setHud(buildSnapshot(sim));
  };

  const aimStart = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || !hud?.canAct || controlsOpen || aimPointer.current !== null ||
        firePointer.current !== null || movePointer.current !== null || keyboardCharge.current) return;
    const player = sim?.activeMobile();
    const box = gameRef.current?.canvas.getBoundingClientRect();
    if (!sim || !player || player.isBot || !box || e.clientX < box.left || e.clientX > box.right ||
        e.clientY < box.top || e.clientY > box.bottom) return;
    const scene = bridge.scene;
    if (!scene || box.width <= 0) return;
    const worldWidth = scene.aimWorldAt(1,0).x - scene.aimWorldAt(0,0).x;
    aimBaseline.current = { x:e.clientX,y:e.clientY,angle:player.angle,power:player.power,facing:player.facing,
      mobileId:player.id,turn:sim.turnIndex,worldPerPixel:worldWidth/box.width,dragging:false };
    aimPointer.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    bridge.touchAim = true;
    if (!bridge.mobileShotGuide) aimAtPointer(e);
  };

  const aimStop = (e: ReactPointerEvent<HTMLDivElement>, release: boolean) => {
    if (aimPointer.current !== e.pointerId) return;
    if (release) aimAtPointer(e);
    else if (bridge.mobileShotGuide && sim?.phase === 'aim') {
      const initial = aimBaseline.current;
      if (initial && initial.turn === sim.turnIndex && initial.mobileId === sim.activeId) {
        sim.setFacing(initial.facing);
        sim.setAngle(initial.angle);
        sim.setPower(initial.power);
        setHud(buildSnapshot(sim));
      }
    }
    aimPointer.current = null;
    aimBaseline.current = null;
    bridge.touchAim = false;
  };

  const moveStart = (e: ReactPointerEvent<HTMLButtonElement>, dir: -1 | 1) => {
    if (e.button !== 0 || !hud?.canAct || movePointer.current !== null || aimPointer.current !== null) return;
    movePointer.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    sim?.setMoveDir(dir);
  };
  const moveStop = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (movePointer.current !== e.pointerId) return;
    movePointer.current = null;
    sim?.setMoveDir(0);
  };
  const fireStart = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 || firePointer.current !== null || aimPointer.current !== null || keyboardCharge.current || !sim || !hud?.canAct) return;
    const instant = bridge.mobileShotGuide || !!sim.assistedPracticeAim;
    if (!instant && !sim.beginCharge()) return;
    instantFire.current = instant;
    firePointer.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const fireStop = (e: ReactPointerEvent<HTMLButtonElement>, cancel: boolean) => {
    if (firePointer.current !== e.pointerId) return;
    firePointer.current = null;
    if (!sim || cancel || !hud?.canAct || sim.activeMobile()?.isBot) { sim?.cancelCharge(); return; }
    if (instantFire.current) {
      const box = e.currentTarget.getBoundingClientRect();
      if (e.clientX >= box.left && e.clientX <= box.right && e.clientY >= box.top && e.clientY <= box.bottom) {
        sim.fire(selectedShotRef.current);
        setHud(buildSnapshot(sim));
      }
    } else sim.release(selectedShotRef.current);
  };

  const itemButtons = (() => {
    const counts = new Map<string, number>();
    for (const id of hud?.items ?? []) counts.set(id, (counts.get(id) ?? 0) + 1);
    return [...counts.entries()];
  })();

  const showBattleResult = !!hud && hud.phase === 'over' && (hud.mode === 'solo' || hud.mode === 'team');
  const showLessonResult = !!hud && hud.lessonResult !== null && hud.mode === 'lesson';
  const playerWin = !!hud && hud.winnerTeam !== null && hud.winnerTeam === hud.playerTeam;
  const measureWind = () => {
    if (sim?.mode !== 'training' || !hud?.canAct) return;
    const mobile = sim.activeMobile();
    if (!mobile) return;
    const base = sim.getTrajectoryPreview('noWind');
    setCalibration({
      title: `${mobile.config.name} · ${sim.previewShot.toUpperCase()} · ${mobile.angle}° · ${mobile.power}% · ${windDirectionLabel(sim.wind.dir)}`,
      rows: PRACTICE_WIND_LEVELS.filter(strength=>strength<=sim.map.windMax).map(strength=>({
        strength,
        shift: landingShift(base,sim.getTrajectoryPreview('compare',{strength,dir:sim.wind.dir,gust:1})),
      })),
    });
  };

  const practiceTools = sim?.mode === 'training' && hud && (
    <div className="practice-wind-tools">
      <button type="button" className="btn small" aria-pressed={compare} onClick={toggleCompare}>Comparar viento</button>
      <div className="practice-wind-presets">
        {PRACTICE_WIND_LEVELS.filter(n=>n<=sim.map.windMax).map(n=><button type="button" key={n}
          className="btn small" disabled={!hud.canAct} aria-pressed={n===hud.wind.strength}
          onClick={()=>sim.setPracticeWind(n,hud.wind.dir)}>Viento {n}</button>)}
      </div>
      <label>Dirección
        <select aria-label="Dirección de viento en práctica" value={hud.wind.dir} disabled={!hud.canAct}
          onChange={e=>{sim.setPracticeWind(hud.wind.strength,Number(e.currentTarget.value));setCalibration(null);}}>
          {hud.wind.dir%45 !== 0 && <option value={hud.wind.dir}>{windDirectionLabel(hud.wind.dir)} · {hud.wind.dir}°</option>}
          {[0,45,90,135,180,225,270,315].map(dir=><option value={dir} key={dir}>{windDirectionLabel(dir)}</option>)}
        </select>
      </label>
      <button type="button" className="btn small" disabled={!hud.canAct} onClick={measureWind}>Medir tiro actual</button>
      {calibration && <div className="practice-wind-table" aria-label="Tabla de desvío">
        <strong>{calibration.title}</strong>
        <ul>{calibration.rows.map(row=><li key={row.strength}>Viento {row.strength}: <b>{formatShift(row.shift)}</b></li>)}</ul>
        <small>Estimación del proyectil principal en este terreno.</small>
      </div>}
    </div>
  );

  const assisted = sim?.assistedPracticeAim;
  const practiceAssist = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!sim || aimPointer.current !== null || movePointer.current !== null || firePointer.current !== null) return;
    const plan = sim.aimAtPracticeTarget();
    setAssistError(!plan);
    setHud(buildSnapshot(sim));
    // The same view is keyboard-operable; only drop focus for a pointer click.
    if (plan && e.detail > 0) e.currentTarget.blur();
  };

  const guideWithWind = matchConfig.mode === 'training' && matchConfig.guideWithWind && !lesson;

  return (
    <div ref={fullScreenRef} className={`battle-screen${lesson ? ' battle-lesson' : ''}`}>
      <div ref={containerRef} className="battle-canvas"
        onPointerDown={aimStart}
        onPointerMove={(e) => { if(aimPointer.current === e.pointerId) aimAtPointer(e); }}
        onPointerUp={(e) => aimStop(e,true)}
        onPointerCancel={(e) => aimStop(e,false)}
        onLostPointerCapture={(e) => aimStop(e,false)}
      />
      {fullScreenError && <div className="fullscreen-error" role="status">Abre el juego en Chrome para usar pantalla completa.</div>}

      {hud && (
        <div className="hud">
          <div className="touch-rotate-note">Gira el teléfono para ver más del campo</div>
          <header className="touch-status">
            <div className="touch-status-reading">
              <strong>{hud.phase === 'flying' ? 'En vuelo' : hud.activeIsBot ? 'Turno rival' : 'Tu turno'}</strong>
              <span>{hud.mode === 'training' ? '∞' : `${Math.max(0, Math.ceil(hud.turnTime))} s`}</span>
              <span title="Vida">♥ {Math.round(hud.hp)}</span>
            </div>
            <div className="touch-wind" aria-label={hud.wind.strength === 0 ? 'Viento cero' :
              `Viento ${hud.wind.strength} hacia ${windDirectionLabel(hud.wind.dir)}`}>
              {hud.wind.strength > 0 && <span className="touch-wind-arrow" style={{transform:`rotate(${-hud.wind.dir}deg)`}}>➜</span>}
              <span>Viento</span> <strong>{hud.wind.strength}</strong>
            </div>
            <button type="button" className="btn fullscreen-toggle" onClick={() => void toggleFullScreen()}
              aria-label={fullScreen ? 'Salir de pantalla completa' : 'Pantalla completa'} aria-pressed={fullScreen}>⛶</button>
            <button type="button" className="btn" onClick={() => setControlsOpen(!controlsOpen)}
              aria-expanded={controlsOpen} aria-controls="battle-extras">Opciones</button>
          </header>
          {hud.canAct && hud.mode === 'training' && (
            <div className="practice-assist">
              <button type="button" className="btn small practice-assist-btn" onClick={practiceAssist}>Apuntar al objetivo</button>
              {assisted && <span role="status">Tiro {assisted.kind === 'direct' ? 'directo' : 'de área'} listo · {assisted.angle}° · {assisted.power}% · Pulsa Disparar</span>}
              {!assisted && assistError && <span role="status">No encontré un tiro con este disparo. Prueba S1 o mueve el Mobile.</span>}
            </div>
          )}
          {hud.canAct && !assisted && !assistError && (hud.mode !== 'training' || compare) && <div className={compare ? "wind-compare-hint practice-compare-label" : "touch-aim-hint"}>
            {compare ? `Oro: sin viento · Azul: con viento · ${formatShift(bridge.windShift)}` : "Arrastra la mira azul · Suelta y dispara"}
          </div>}
          {hud.field && <div className="touch-field" title={hud.field.description}>{hud.field.name}</div>}
          {controlsOpen && (
            <div className="touch-extras-backdrop">
              <section id="battle-extras" className="touch-extras panel" aria-label="Opciones de combate">
                <div className="touch-extras-head"><strong>Opciones de combate</strong>
                  <button type="button" className="btn" onClick={() => setControlsOpen(false)}>Volver</button></div>
                <p>{hud.field ? `${hud.field.name}: ${hud.field.description}` : 'Este campo no tiene fenómeno activo.'}</p>
                <p>Cámara</p>
                <button type="button" className="btn" aria-pressed={followCamera} onClick={toggleFollow}>
                  {followCamera ? 'Siguiendo el disparo' : 'Mapa fijo y centrado'}
                </button>
                <p>Zoom del campo</p>
                <div className="touch-extra-row">
                  {[1, 1.25, 1.5].map((z) => <button key={z} type="button" className="btn"
                    aria-pressed={zoom === z} onClick={() => applyZoom(z)}>{z}×</button>)}
                </div>
                <button type="button" className="btn" aria-pressed={grid} onClick={toggleGrid}>Cuadrícula</button>
                <p>1 casilla = 1 Mobile estándar. La × rosa marca tu primer impacto del tiro anterior.</p>
                {practiceTools}
                <p>Arrastra la mira azul: gírala para cambiar el ángulo, aléjala para dar fuerza y acércala para quitarla. Suelta para fijar.</p>
                <div className="touch-extra-row">
                  <button className="btn" aria-label="Bajar ángulo un grado" disabled={!hud.canAct} onClick={() => sim?.adjustAngle(-1)}>−1°</button>
                  <button className="btn" aria-label="Subir ángulo un grado" disabled={!hud.canAct} onClick={() => sim?.adjustAngle(1)}>+1°</button>
                  <button className="btn" aria-label="Bajar potencia un punto" disabled={!hud.canAct} onClick={() => sim?.setPower(Math.max(5,hud.power-1))}>−1%</button>
                  <button className="btn" aria-label="Subir potencia un punto" disabled={!hud.canAct} onClick={() => sim?.setPower(Math.min(100,hud.power+1))}>+1%</button>
                  <button className="btn" disabled={!hud.canAct} onClick={() => { sim?.setFacing(); setControlsOpen(false); }}>Girar Mobile</button>
                </div>
                <p>Objetos</p>
                <div className="touch-extra-row">
                  {itemButtons.length === 0 ? <span>Sin objetos</span> : itemButtons.map(([id, count]) => (
                    <button key={id} className="btn" disabled={!hud.canAct} title={getItem(id).desc}
                      onClick={() => { sim?.useItem(id); setControlsOpen(false); }}>
                      {getItem(id).name} · {count}
                    </button>
                  ))}
                </div>
                {lesson && <div className="touch-lesson-hint">{lesson.theory[0]} <strong>{lesson.hint}</strong></div>}
                <details className="touch-round-details">
                  <summary>Información de la partida</summary>
                  <p>Orden: {hud.queue.slice(0,6).map((q) => q.name).join(' → ')}</p>
                  <ul>{hud.teamMobiles.map((m) => <li key={m.id}>{m.name}: {Math.round(m.hp)} / {m.maxHp} PV</li>)}</ul>
                  <p>Tiro anterior: {sim?.playerMobile()?.prevAngle ?? '—'}° · {sim?.playerMobile()?.prevPower ?? '—'}%</p>
                  {messages.length > 0 && <p>{messages[messages.length - 1]}</p>}
                </details>
                <div className="touch-extra-row">
                  <button type="button" className="btn" disabled={!hud.canAct}
                    onClick={() => { sim?.manualEndTurn(); setControlsOpen(false); }}>Terminar turno</button>
                  <button type="button" className="btn" onClick={() => { closeLesson(); navigate('home'); }}>Salir</button>
                </div>
              </section>
            </div>
          )}
          <div className="hud-top-left">
            <div className="panel queue-panel">
              <div className="panel-label">Orden de turnos</div>
              <div className="queue">
                {hud.queue.slice(0, 6).map((q) => (
                  <div
                    key={q.id}
                    className={`queue-chip${q.id === hud.activeId ? ' active' : ''}${q.team === hud.playerTeam ? ' ally' : ' enemy'}`}
                  >
                    <span>{q.name}</span>
                    <small>{q.isBot ? ' · bot' : ''}</small>
                  </div>
                ))}
              </div>
            </div>
            <div className="panel teams-panel">
              <div className="panel-label">Mobiles</div>
              {hud.teamMobiles.map((m) => (
                <div key={m.id} className={`team-row${m.alive ? '' : ' dead'}${m.team === hud.playerTeam ? ' ally' : ' enemy'}`}>
                  <span className="team-name">{m.name}</span>
                  <div className="mini-bar">
                    <div className="mini-fill" style={{ width: `${Math.max(0, (m.hp / m.maxHp) * 100)}%` }} />
                    {m.shield > 0 && <div className="mini-shield" style={{ width: `${Math.min(100, (m.shield / m.maxHp) * 100)}%` }} />}
                  </div>
                  <small>{Math.round(m.hp)}</small>
                </div>
              ))}
            </div>
          </div>

          <div className="hud-top-center">
            <WindCompass wind={hud.wind} prev={hud.prevWind} />
            <div className="wind-caption">
              {`Viento ${hud.wind.strength} · ${hud.wind.dir}°`}
            </div>
          </div>

          <div className="hud-top-right">
            <button type="button" className="btn small" aria-pressed={grid} onClick={toggleGrid}>Cuadrícula</button>
            {hud.mode === 'training' && <details className="desktop-practice-tools panel">
              <summary>Medidor de viento</summary>{practiceTools}
            </details>}
            <div className="panel timer-panel">
              <span className="timer-label">{hud.mode === 'training' ? '∞' : `${Math.max(0, Math.ceil(hud.turnTime))}s`}</span>
              <span className="timer-sub">{hud.phase === 'flying' ? 'Proyectil en vuelo' : hud.activeIsBot ? 'Turno del bot' : `Turno ${hud.turnIndex}`}</span>
            </div>
            <div className="zoom-controls">
              {[1, 1.25, 1.5].map((z) => (
                <button key={z} className={zoom === z ? 'active' : ''} onClick={() => applyZoom(z)}>
                  {z}x
                </button>
              ))}
            </div>
            <button className="btn small" aria-pressed={followCamera} onClick={toggleFollow}>
              {followCamera ? 'Siguiendo disparo' : 'Mapa fijo'}
            </button>
            <button className="btn small" aria-pressed={fullScreen} onClick={() => void toggleFullScreen()}>
              {fullScreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
            </button>
            <button className="btn small" onClick={() => { closeLesson(); navigate('home'); }}>Salir</button>
          </div>

          <div className="hud-bottom-left panel">
            <div className="control-row">
              <button className="hold-btn" aria-label="Mover a la izquierda" disabled={!hud.canAct}
                onPointerDown={(e) => moveStart(e,-1)}
                onPointerUp={moveStop} onPointerCancel={moveStop} onLostPointerCapture={moveStop}
              >◀</button>
              <button className="hold-btn" aria-label="Mover a la derecha" disabled={!hud.canAct}
                onPointerDown={(e) => moveStart(e,1)}
                onPointerUp={moveStop} onPointerCancel={moveStop} onLostPointerCapture={moveStop}
              >▶</button>
              <button className="btn small mobile-optional-control" disabled={!hud.canAct} onClick={() => sim?.setFacing()}>Girar</button>
            </div>
            <div className="control-row mobile-optional-control">
              <button className="hold-btn" aria-label="Subir el ángulo" disabled={!hud.canAct} onClick={() => sim?.adjustAngle(1)}>▲</button>
              <span className="readout" aria-label="Ángulo actual">{Math.round(hud.angle)}°</span>
              <button className="hold-btn" aria-label="Bajar el ángulo" disabled={!hud.canAct} onClick={() => sim?.adjustAngle(-1)}>▼</button>
            </div>
          </div>

          <div className="hud-bottom-center panel">
            <span className="touch-angle-value" aria-label="Ángulo actual">{Math.round(hud.angle)}°</span>
            <div className="power-label">
              <span>Potencia</span>
              <strong>{Math.round(hud.power)}%</strong>
            </div>
            <div className="power-bar">
              <div className="power-fill" style={{ width: `${hud.power}%` }} />
              {hud.prevPower !== null && <span className="previous-power-marker"
                aria-label={`Potencia anterior ${Math.round(hud.prevPower)}%`}
                style={{ left: `${hud.prevPower}%` }} />}
            </div>
            <span className="touch-guide-label">{assisted ? 'Asistencia con viento' : compare ? 'Comparando viento' : guideWithWind ? 'Guía con viento' : 'Guía sin viento'}</span>
            <span className="touch-rank" title="Bonus solo al dañar a un rival">
              {hud.shotBonus ? `${hud.shotBonus.label} +${hud.shotBonus.percent}%` : shotRank(hud.angle).label}
            </span>
            <div className="previous-shot-reference" aria-label="Último disparo">
              {hud.prevAngle === null || hud.prevPower === null ? 'Sin tiro anterior' :
                `Anterior: ${Math.round(hud.prevAngle)}° · ${Math.round(hud.prevPower)}%`}
            </div>
            <div className="shot-meta">
              {hud.shotBonus && <span>{hud.shotBonus.label} +{hud.shotBonus.percent}%</span>}
              <span>Anterior: {sim?.playerMobile()?.prevAngle ?? '—'}° · {sim?.playerMobile()?.prevPower ?? '—'}%</span>
              <span>Disparos restantes: {hud.shotsRemaining}</span>
            </div>
          </div>

          <div className="hud-bottom-right panel">
            <div className="shot-row">
              {(['s1', 's2', 'ss'] as ShotKey[]).map((key) => {
                const shot = sim?.playerMobile()?.config.shots[key];
                const disabled = !hud.canAct || (key === 'ss' && hud.charge < hud.ssNeed);
                return (
                  <button
                    key={key}
                    className={`shot-btn${selectedShot === key ? ' selected' : ''}`}
                    disabled={disabled}
                    onClick={() => selectShot(key)}
                    aria-pressed={selectedShot === key}
                    title={shot?.name ? `${shot.name}: ${shot.desc}` : undefined}
                  >
                    <strong>{key === 'ss' ? 'SS' : key.toUpperCase()}</strong>
                    <small>{shot?.name ?? ''}</small>
                    {key === 'ss' && <em>{hud.charge}/{hud.ssNeed}</em>}
                  </button>
                );
              })}
            </div>
            <div className="item-row desktop-battle-secondary">
              {itemButtons.map(([id, count]) => (
                <button key={id} className="item-btn" disabled={!hud.canAct}
                  onClick={() => sim?.useItem(id)} title={getItem(id).desc}>
                  {getItem(id).icon} · {count}
                </button>
              ))}
            </div>
            <div className="fire-row">
              <button
                className="fire-btn"
                disabled={!hud.canAct}
                onPointerDown={fireStart}
                onPointerUp={(e) => fireStop(e,false)}
                onPointerCancel={(e) => fireStop(e,true)}
                onLostPointerCapture={(e) => fireStop(e,true)}
                onClick={(e) => { if (e.detail === 0 && hud.canAct && !keyboardCharge.current) sim?.fire(selectedShotRef.current); }}
              >
                Disparar
              </button>
              <button className="btn small desktop-battle-secondary" disabled={!hud.canAct} onClick={() => sim?.manualEndTurn()}>
                Terminar turno
              </button>
            </div>
          </div>

          <div className="hud-status panel">
            <div className="status-head">
              <span>{sim?.playerMobile()?.config.name ?? ''}</span>
              <small>{hud.statuses}</small>
            </div>
            <div className="hp-bar">
              <div className="hp-fill" style={{ width: `${Math.max(0, (hud.hp / hud.maxHp) * 100)}%` }} />
              {hud.shield > 0 && <div className="hp-shield" style={{ width: `${Math.min(100, (hud.shield / hud.maxHp) * 100)}%` }} />}
            </div>
            <div className="status-meta">
              <span>{Math.round(hud.hp)} / {hud.maxHp}</span>
              {hud.shield > 0 && <span>Escudo {Math.round(hud.shield)}</span>}
              <span>Disparos: {hud.shotsFired}</span>
            </div>
          </div>

          {lesson && hud.lessonResult === null && (
            <div className="panel lesson-panel">
              <div className="lesson-title">{lesson.title}</div>
              <div className="lesson-goal">{goalText(lesson)}</div>
              <div className="lesson-progress">
                Intentos: {hud.lessonShots} / {hud.lessonMaxShots}
              </div>
              <details>
                <summary>Teoría y pista</summary>
                <p>{lesson.theory[0]}</p>
                <p className="hint">{lesson.hint}</p>
              </details>
            </div>
          )}

          {pilot && (
            <div className="hud-pilot">
              <PilotPortrait pilot={pilot} size={72} />
            </div>
          )}

          <div className="hud-log">
            {messages.slice(-2).map((m, i) => <div key={`${i}-${m}`}>{m}</div>)}
          </div>
        </div>
      )}

      {showBattleResult && (
        <div className="overlay">
          <div className="result-card">
            <h2>{playerWin ? 'Victoria' : 'Derrota'}</h2>
            <p className="result-sub">
              {playerWin
                ? 'El escuadrón rival quedó fuera de combate. La física estaba de tu lado.'
                : 'Tu mobile fue destruido. Ajusta el ángulo, compensa el viento y vuelve a intentarlo.'}
            </p>
            <div className="reward-line">
              <span>+{playerWin ? 120 : 40} monedas</span>
              <span>+{playerWin ? 80 : 30} XP</span>
              <span>+{playerWin ? 10 : 3} gemas</span>
            </div>
            <div className="result-actions">
              <button className="btn primary" onClick={() => { navigate('home'); }}>Lobby</button>
              <button className="btn" onClick={() => startBattle()}>Revancha</button>
            </div>
          </div>
        </div>
      )}

      {showLessonResult && lesson && (
        <div className="overlay">
          <div className="result-card">
            <h2>{hud?.lessonResult === 'success' ? 'Lección superada' : 'Lección no superada'}</h2>
            <p className="result-sub">
              {hud?.lessonResult === 'success'
                ? 'Demostraste el principio y el motor verificó el impacto.'
                : 'Revisa la teoría y la pista; el ejercicio se puede repetir sin penalización.'}
            </p>
            <ul className="theory-list">
              {lesson.theory.map((t) => <li key={t}>{t}</li>)}
            </ul>
            <div className="result-actions">
              <button className="btn" onClick={() => startBattle()}>Repetir</button>
              {LESSONS[lesson.index] && (
                <button className="btn primary" onClick={() => {
                  const next = LESSONS[lesson.index];
                  closeLesson();
                  useGame.getState().openLesson(next.id);
                }}>
                  Siguiente lección
                </button>
              )}
              <button className="btn" onClick={() => { closeLesson(); navigate('academy'); }}>Academia</button>
            </div>
          </div>
        </div>
      )}

      {hud && hud.mode === 'training' && hud.lessonResult === null && (
        <div className="training-note panel">
          Entrenamiento: objetivo infinito, trayectoria visible y sin límite de tiempo.
        </div>
      )}

      {hud && hud.mode === 'training' && (
        <div className="hud-projectiles">
          Proyectiles en vuelo: {hud.projectiles}
        </div>
      )}
    </div>
  );
}
