// Núcleo de tipos compartido por el motor, los datos y la interfaz.
// Convenciones: unidades en píxeles del mundo de referencia 1920x1080, y hacia abajo.
// Ángulos en grados; 0° = horizontal hacia el frente del mobile, 90° = vertical.

export interface Vec2 {
  x: number;
  y: number;
}

export type Element =
  | 'neutral' | 'fire' | 'ice' | 'electric' | 'poison'
  | 'holy' | 'dark' | 'gravity' | 'physical';

export type StatusKind = 'burn' | 'poison' | 'slow' | 'shock';

export type VfxKind =
  | 'fire' | 'ice' | 'electric' | 'poison' | 'holy'
  | 'dark' | 'gravity' | 'smoke' | 'none';

export type ProjectileShape = 'orb' | 'shell' | 'crystal' | 'bolt' | 'seed' | 'star';

export interface ProjectileConfig {
  id: string;
  name: string;
  element: Element;
  damage: number;
  explosionRadius: number;
  carveRadius: number;
  speedScale: number;
  gravityScale: number;
  windSensitivity: number;
  drag: number;
  bounces: number;
  pierce: number;
  fragments?: { count: number; spreadDeg: number; speed: number; damage: number; config: string };
  cluster?: { count: number; spreadDeg: number; speed: number; damage: number; config: string };
  fuse?: number;
  airFuse?: number;
  curve?: number;
  status?: { kind: StatusKind; turns: number; dps: number; chance: number };
  heal?: number;
  shield?: number;
  chain?: { count: number; radius: number; damage: number };
  teleport?: boolean;
  knockback: number;
  size: number;
  color: number;
  trail: number;
  shape: ProjectileShape;
  vfx: VfxKind;
  sfx: 'shot' | 'heavy' | 'laser' | 'explode';
}

export interface ShotConfig {
  id: string;
  name: string;
  desc: string;
  projectile: ProjectileConfig;
  count?: number;
  spreadDeg?: number;
  intervalSec?: number;
  delayCost: number;
  ss?: { charge: number; cinematic: string };
  /** Efecto sobre quien dispara. */
  self?: { heal?: number; shield?: number };
}

export type PassiveType =
  | 'fireResist' | 'shieldRegen' | 'poisonResist' | 'slowResist'
  | 'speed' | 'armor' | 'darkResist' | 'electricResist'
  | 'coopHeal' | 'gravityResist' | 'frontalGuard' | 'delayReduce';

export interface PassiveConfig {
  type: PassiveType;
  value: number;
  desc: string;
}

export interface MobileConfig {
  id: string;
  name: string;
  title: string;
  role: string;
  element: Element;
  lore: string;
  hp: number;
  armor: number;
  shieldMax: number;
  moveSpeed: number;
  moveRange: number;
  weaponMount?: { x: number; y: number; length: number };
  /** Círculos de impacto propios, relativos al centro y mirando a la derecha. */
  hit?: Array<{ x: number; y: number; r: number }>;
  /** Punto débil: una explosión encima hace 50% más de daño. */
  weak?: { x: number; y: number; r: number };
  angleMin: number;
  angleMax: number;
  trueAngle: [number, number];
  trueBonus: { crit: number; damage: number };
  windAffinity: number;
  shots: { s1: ShotConfig; s2: ShotConfig; ss: ShotConfig };
  passive: PassiveConfig;
  colors: { primary: number; secondary: number; glow: number; accent: number };
  silhouette:
    | 'dragon' | 'angel' | 'spider' | 'shark' | 'fox'
    | 'colossus' | 'ghost' | 'wolf' | 'flower' | 'orb' | 'tank' | 'clock';
}

export type PilotPassiveType = 'xpBonus' | 'coinBonus' | 'affinityStart' | 'chargeBonus';

export interface PilotConfig {
  id: string;
  name: string;
  rarity: 'R' | 'SR' | 'SSR' | 'UR';
  element: Element;
  faction: string;
  title: string;
  story: string;
  personality: string;
  quote: string;
  colors: { hair: number; eyes: number; outfit: number; accent: number };
  passive: { type: PilotPassiveType; value: number; desc: string };
}

export interface MapLayout {
  baseTopY: number;
  islands: number;
  islandYRange: [number, number];
  islandW: [number, number];
  islandH: [number, number];
  gapChance: number;
}

export type FieldKind = 'tornado' | 'thunder' | 'laser' | 'solar' | 'lunar';
export interface FieldZone { kind: FieldKind; x: number; width: number; top: number; bottom: number; }

export interface MapConfig {
  id: string;
  name: string;
  subtitle: string;
  theme: 'sakura' | 'inferno' | 'neotokyo' | 'astral' | 'glacial' | 'solaris';
  gravity: number;
  windMax: number;
  layout: MapLayout;
  spawns: Vec2[];
  palette: {
    sky1: number; sky2: number; far: number; mid: number;
    ground1: number; ground2: number; top: number; accent: number;
  };
  phenomenaNote: string;
  zone?: FieldZone;
  compact?: { left: number; right: number; trainingX: number };
  /** Suelo dibujado a mano: pares [inicio, fin) por columna. */
  mask?: number[][];
}

export interface ItemConfig {
  id: string;
  name: string;
  desc: string;
  delayCost: number;
  maxPerBattle: number;
  icon: string;
  color: number;
}

export type LessonGoal =
  | { type: 'hitTarget'; maxShots: number }
  | { type: 'hitZone'; zone: Vec2; radius: number; maxShots: number }
  | { type: 'minDistance'; minPx: number; maxShots: number }
  | { type: 'angleBand'; band: [number, number]; maxShots: number }
  | { type: 'carve'; minCells: number; maxShots: number }
  | { type: 'fallTarget'; maxShots: number }
  | { type: 'itemAndHit'; itemId: string; maxShots: number }
  | { type: 'protectAlly'; maxShots: number };

export interface LessonConfig {
  id: string;
  index: number;
  title: string;
  theory: string[];
  wind: { strength: number; dir: number };
  gravity: number;
  mobileId: string;
  targetX: number;
  targetY: number;
  playerX?: number;
  extraTargets?: Vec2[];
  ally?: boolean;
  items?: string[];
  ssReady?: boolean;
  goal: LessonGoal;
  hint: string;
}

// ---------- Estado de combate ----------

export interface StatusInstance {
  kind: StatusKind;
  turns: number;
  dps: number;
}

export interface ProjectileRuntime {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  config: ProjectileConfig;
  ownerId: string;
  ownerTeam: number;
  shotId: string;
  t: number;
  steps: number;
  bouncesLeft: number;
  pierceLeft: number;
  piercedTargets: string[];
  fieldTouched?: boolean;
  stuck: boolean;
  fuseLeft: number;
  dead: boolean;
  trail: Vec2[];
  isFragment: boolean;
  isCluster: boolean;
}

export interface BattleMobile {
  id: string;
  team: number;
  config: MobileConfig;
  pilotId: string | null;
  x: number;
  y: number;
  facing: 1 | -1;
  angle: number;
  power: number;
  hp: number;
  maxHp: number;
  shield: number;
  charge: number;
  nextAt: number;
  statuses: StatusInstance[];
  alive: boolean;
  eliminatedBy: 'destroyed' | 'fall' | null;
  items: string[];
  itemUsedThisTurn: boolean;
  prevAngle: number | null;
  prevPower: number | null;
  vx: number;
  vy: number;
  onGround: boolean;
  moveLeft: number;
  isBot: boolean;
  botDifficulty: BotDifficulty | null;
  shotsFired: number;
  windShield?: boolean;
  isDummy?: boolean;
}

export type BotDifficulty = 'beginner' | 'normal' | 'hard' | 'expert' | 'master';

export interface WindState {
  strength: number;
  dir: number;
  gust: number;
}

export type BattlePhase = 'idle' | 'aim' | 'flying' | 'over';

export type BattleEvent =
  | { type: 'turnStart'; mobileId: string; wind: WindState }
  | { type: 'windGust'; factor: number }
  | { type: 'field'; kind: FieldKind; x: number; y: number }
  | { type: 'shotBonus'; label: string; percent: number; targetId: string }
  | { type: 'shot'; mobileId: string; shotId: string; angle: number; power: number }
  | { type: 'explosion'; x: number; y: number; radius: number; config: ProjectileConfig }
  | { type: 'hit'; targetId: string; damage: number; crit: boolean; absorbed: number; weak?: boolean }
  | { type: 'bounce'; x: number; y: number }
  | { type: 'pierce'; x: number; y: number }
  | { type: 'terrainRepair'; x: number; y: number; radius: number }
  | { type: 'status'; targetId: string; kind: StatusKind }
  | { type: 'heal'; targetId: string; amount: number }
  | { type: 'shield'; targetId: string; amount: number }
  | { type: 'teleport'; mobileId: string; x: number; y: number }
  | { type: 'fall'; mobileId: string }
  | { type: 'item'; mobileId: string; itemId: string }
  | { type: 'ss'; mobileId: string }
  | { type: 'turnEnd'; mobileId: string; reason: string }
  | { type: 'gameOver'; winnerTeam: number | null }
  | { type: 'message'; text: string };

export interface BattleOptions {
  mapId: string;
  seed: number;
  mode: 'solo' | 'team' | 'training' | 'lesson';
  friendlyFire: 'none' | 'half' | 'full';
  players: Array<{
    mobileId: string;
    team: number;
    pilotId: string | null;
    isBot: boolean;
    difficulty?: BotDifficulty;
    items?: string[];
    spawnIndex: number;
  }>;
  fixedWind?: WindState;
  fields?: boolean;
  turnSeconds: number;
  lesson?: LessonConfig;
  targetOnly?: boolean;
}

export interface ShotResult {
  angle: number;
  power: number;
  impact: Vec2 | null;
  exploded: boolean;
}

export interface GachaRates {
  R: number;
  SR: number;
  SSR: number;
  UR: number;
}

export interface OwnedPilot {
  id: string;
  affinity: number;
  count: number;
}
