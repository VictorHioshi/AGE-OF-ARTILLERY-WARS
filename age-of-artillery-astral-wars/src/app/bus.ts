// Pequeño bus de mensajes entre la escena de combate y la interfaz React.
type Listener = (text: string) => void;
const listeners = new Set<Listener>();

export function onBattleMessage(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function pushBattleMessage(text: string): void {
  listeners.forEach((l) => l(text));
}

// Cinemática del disparo especial.
export interface CutIn { mobileId: string; pilotId: string | null; shotName: string; ally: boolean }
const cutInListeners = new Set<(c: CutIn) => void>();
export function onCutIn(listener: (c: CutIn) => void): () => void {
  cutInListeners.add(listener);
  return () => { cutInListeners.delete(listener); };
}
export function pushCutIn(c: CutIn): void { cutInListeners.forEach((l) => l(c)); }
