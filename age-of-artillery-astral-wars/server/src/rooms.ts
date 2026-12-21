// Esqueleto de gestión de salas (Fase C). No compilado ni ejecutado.
// Referencia para implementar el bucle autoritativo con WebSocket.

import type { MatchEvent, MatchSnapshot, PlayerIntent, RoomState } from './types';
import { validateIntent, ValidationError } from './validation';

export interface RoomConfig {
  id: string;
  mode: '1v1' | '2v2';
  seed: number;
}

// Referencia: la implementación real debe usar BattleSim y su step fijo.
export class Room {
  state: RoomState;
  private seqByPlayer = new Map<string, number>();
  private listeners: Array<(ev: MatchEvent) => void> = [];

  constructor(private config: RoomConfig) {
    this.state = {
      id: config.id,
      mode: config.mode,
      players: [],
      spectators: [],
      seed: config.seed,
      started: false,
    };
  }

  join(playerId: string, team: number, mobileId: string): void {
    if (this.state.started) throw new ValidationError('ROOM_STARTED', 'La partida ya empezó.');
    const maxPlayers = this.config.mode === '1v1' ? 2 : 4;
    if (this.state.players.length >= maxPlayers) throw new ValidationError('ROOM_FULL', 'Sala llena.');
    this.state.players.push({ id: playerId, team, ready: false, mobileId });
    this.seqByPlayer.set(playerId, 0);
  }

  markReady(playerId: string): void {
    const p = this.state.players.find((x) => x.id === playerId);
    if (p) p.ready = true;
    if (this.state.players.every((x) => x.ready)) this.state.started = true;
  }

  handleIntent(intent: PlayerIntent, snapshot: MatchSnapshot): void {
    // Protección contra comandos duplicados: la secuencia debe crecer.
    const last = this.seqByPlayer.get(intent.playerId) ?? 0;
    if (intent.seq <= last) throw new ValidationError('DUPLICATE', 'Comando duplicado.');
    validateIntent(intent, snapshot);
    this.seqByPlayer.set(intent.playerId, intent.seq);
    // Aquí se aplicaría la intención a BattleSim y se difundiría el nuevo snapshot.
  }

  broadcast(ev: MatchEvent): void {
    this.listeners.forEach((l) => l(ev));
  }

  onEvent(cb: (ev: MatchEvent) => void): () => void {
    this.listeners.push(cb);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== cb);
    };
  }
}
