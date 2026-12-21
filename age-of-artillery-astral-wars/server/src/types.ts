// Contratos del servidor autoritativo (referencia de Fase C, no compilado).
// El cliente envía intenciones; el servidor valida y simula con BattleSim.

export type ShotKind = 's1' | 's2' | 'ss';

export interface PlayerIntent {
  type: 'aim' | 'fire' | 'move' | 'useItem' | 'endTurn' | 'setFacing';
  playerId: string;
  roomId: string;
  seq: number;
  angle?: number;
  power?: number;
  facing?: 1 | -1;
  shot?: ShotKind;
  itemId?: string;
  moveDir?: -1 | 0 | 1;
  clientTick: number;
}

export interface MatchSnapshot {
  roomId: string;
  tick: number;
  seed: number;
  turn: { activeId: string; timeLeft: number; index: number };
  wind: { strength: number; dir: number; gust: number };
  mobiles: Array<{
    id: string; team: number; x: number; y: number; facing: number;
    hp: number; maxHp: number; shield: number; charge: number;
    alive: boolean; statuses: string[]; nextAt: number;
  }>;
  terrainHash: string;
  projectiles: number;
  phase: 'idle' | 'aim' | 'flying' | 'over';
  winnerTeam: number | null;
}

export interface MatchEvent {
  type: string;
  payload: Record<string, unknown>;
  tick: number;
}

export interface RoomState {
  id: string;
  mode: '1v1' | '2v2';
  players: Array<{ id: string; team: number; ready: boolean; mobileId: string }>;
  spectators: string[];
  seed: number;
  started: boolean;
}
